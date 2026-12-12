#!/usr/bin/env node
/**
 * 一次性脚本：把 SQLite `dev.db` 的全量数据导入当前档位的 PostgreSQL 库
 * （默认 NODE_ENV=development → `huojue_dev`）。
 *
 * 做法
 * ----
 * 1. 逐表读 SQLite（不依赖 sqlite3 命令行，用 Node 内置 `node:sqlite`）。
 *    表结构与列名和 PG 完全一致，按同名列直搬；日期列 SQLite 存的是
 *    ISO 字符串或毫秒整数，PG 侧按 timestamp 解析，整数毫秒需转 Date。
 * 2. 按表内 FK 依赖做拓扑排序；导入顺序 = 拓扑序。
 *    `--force` 允许目标库已有数据时继续（逐表 TRUNCATE 后重灌，幂等）。
 * 3. 逐表事务导入：先 `TRUNCATE … RESTART IDENTITY CASCADE` 再整批 INSERT。
 *    CASCADE 会清空依赖表，所以全部导完后最后统一复核行数。
 * 4. 结束逐表核对 SQLite 与 PG 行数，任何不一致都以非零码退出。
 *
 * 用法
 * ----
 *   cd backend && node scripts/migrate-sqlite-to-pg.js            # 开发档
 *   SOURCE_DB=/path/to.db node scripts/migrate-sqlite-to-pg.js    # 自定义源库
 *   DRY_RUN=1 node scripts/migrate-sqlite-to-pg.js                # 只打印顺序与行数
 *   node scripts/migrate-sqlite-to-pg.js --force                   # 目标库非空也重灌
 */
'use strict';

const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { Pool } = require('pg');
const { loadEnvOnce, resolveDbUrl } = require('./db-url');

loadEnvOnce();
const SOURCE_DB = process.env.SOURCE_DB || path.resolve(__dirname, '..', 'dev.db');
const DRY_RUN = process.env.DRY_RUN === '1';
const FORCE = process.argv.includes('--force');

/** SQLite 值 → PG 参数值（布尔转 0/1，其余原样） */
function toPgValue(v) {
  if (typeof v === 'boolean') return v ? 1 : 0;
  return v === undefined ? null : v;
}

/** 列名 / 表名加引号（含双引号转义） */
function q(ident) {
  return `"${String(ident).replace(/"/g, '""')}"`;
}

function main() {
  const sqlite = new DatabaseSync(SOURCE_DB, { readOnly: true });
  const pgUrl = resolveDbUrl();
  const pg = new Pool({ connectionString: pgUrl });

  const tables = sqlite
    .prepare(
      "select name from sqlite_master where type='table' and name not like 'sqlite_%' order by name",
    )
    .all()
    .map((r) => r.name);

  // 每表列名、列类型与 FK 目标
  const meta = new Map();
  for (const t of tables) {
    const colInfo = sqlite.prepare(`pragma table_info(${q(t)})`).all();
    const cols = colInfo.map((c) => c.name);
    const isTimestamp = colInfo
      .filter((c) => /time|date/i.test(c.type))
      .map((c) => c.name);
    const fks = sqlite
      .prepare(`pragma foreign_key_list(${q(t)})`)
      .all()
      .filter((fk) => tables.includes(fk.table))
      .map((fk) => fk.table);
    meta.set(t, { cols, isTimestamp, fks: [...new Set(fks)] });
  }

  // 拓扑排序（Kahn；出现环说明 FK 有循环依赖，直接报错人工处理）
  const ordered = [];
  const remaining = new Map(meta);
  while (remaining.size > 0) {
    const ready = [...remaining.keys()].filter((t) => remaining.get(t).fks.every((f) => !remaining.has(f)));
    if (ready.length === 0) {
      throw new Error(`外键存在循环依赖，无法拓扑排序：${[...remaining.keys()].join(', ')}`);
    }
    ready.sort();
    for (const t of ready) {
      ordered.push(t);
      remaining.delete(t);
    }
  }

  const counts = new Map();
  for (const t of tables) {
    counts.set(t, sqlite.prepare(`select count(*) as c from ${q(t)}`).get().c);
  }

  console.log(`源库: ${SOURCE_DB}`);
  console.log(`目标: ${pgUrl.replace(/:[^:@/]+@/, ':***@')}`);
  console.log(`导入顺序（外键拓扑序，共 ${ordered.length} 表）`);
  if (DRY_RUN) {
    for (const t of ordered) console.log(`  ${t}: ${counts.get(t)}`);
    sqlite.close();
    return pg.end();
  }

  // 安全门禁：目标库业务数据必须为空（_prisma_migrations 除外）
  return (async () => {
    const client = await pg.connect();
    try {
      const nonEmpty = [];
      for (const t of tables) {
        if (t === '_prisma_migrations') continue; // 迁移记录表本就应有记录，跳过
        const {
          rows: [{ c }],
        } = await client.query(`select count(*)::text as c from public.${q(t)}`);
        if (Number(c) > 0) nonEmpty.push(`${t}(${c})`);
      }
      if (nonEmpty.length > 0 && !FORCE) {
        throw new Error(`目标库已有数据，拒绝导入（避免混库）：${nonEmpty.join(', ')}`);
      }
      if (nonEmpty.length > 0) {
        console.warn(`--force：目标库已有数据，将逐表 TRUNCATE 后重灌（${nonEmpty.length} 表非空）`);
      }

      for (const t of ordered) {
        const { cols, isTimestamp } = meta.get(t);
        const rows = sqlite.prepare(`select * from ${q(t)}`).all();
        await client.query('begin');
        try {
          await client.query(`truncate table public.${q(t)} restart identity cascade`);
          if (rows.length > 0) {
            const colList = cols.map(q).join(', ');
            // 分批插入，避免单条 SQL 过大
            const BATCH = 500;
            for (let i = 0; i < rows.length; i += BATCH) {
              const values = [];
              const params = [];
              rows.slice(i, i + BATCH).forEach((row, ri) => {
                const placeholders = cols.map((_, ci) => {
                  let v = toPgValue(row[cols[ci]]);
                  // timestamp 列：SQLite 可能存毫秒整数，转成 Date 给 pg 驱动
                  if (
                    v !== null &&
                    typeof v === 'number' &&
                    isTimestamp.includes(cols[ci])
                  ) {
                    v = new Date(v);
                  }
                  params.push(v);
                  return '$' + (ri * cols.length + ci + 1);
                });
                values.push(`(${placeholders.join(', ')})`);
              });
              await client.query(
                `insert into public.${q(t)} (${colList}) values ${values.join(', ')}`,
                params,
              );
            }
          }
          await client.query('commit');
        } catch (err) {
          await client.query('rollback');
          throw new Error(`导入表 ${t} 失败: ${err.message}`);
        }
        console.log(`  ${t}: ${rows.length} 行`);
      }
    } finally {
      client.release();
    }

    // 逐表核对
    console.log('\n逐表核对（sqlite → pg）:');
    let bad = 0;
    for (const t of ordered) {
      const {
        rows: [{ c }],
      } = await pg.query(`select count(*)::text as c from public.${q(t)}`);
      const pgCount = Number(c);
      const sqliteCount = counts.get(t);
      const ok = pgCount === sqliteCount;
      if (!ok) bad += 1;
      console.log(`  ${ok ? 'OK ' : 'MISMATCH'} ${t}: ${sqliteCount} → ${pgCount}`);
    }
    await pg.end();
    sqlite.close();
    if (bad > 0) {
      console.error(`\n${bad} 张表行数不一致，请人工检查。`);
      process.exitCode = 1;
    } else {
      console.log('\n全部表行数一致，迁移完成。');
    }
  })();
}

main();
