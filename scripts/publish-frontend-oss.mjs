#!/usr/bin/env node
/**
 * 前端 OSS 发布脚本
 *
 * 用途：把 `frontend/dist` 构建产物镜像到阿里云 OSS，目录结构保持一致。
 * 生产站点 `431103.com` 直接绑定该前端 Bucket，Vite 使用根路径 `/` 加载资源。
 * 本脚本就是 OSS 静态网站的"上传"环节。
 *
 * 配置（全部走环境变量，凭据不入库）：
 *   OSS_ACCESS_KEY_ID     必填。建议使用仅授权目标 bucket 读写 + referer 白名单的子账号 RAM AccessKey
 *   OSS_ACCESS_KEY_SECRET 必填
 *   OSS_REGION            必填。如 cn-hangzhou（带不带 oss- 前缀均可）
 *   OSS_BUCKET            必填。与 CDN 域名绑定的 bucket
 *   OSS_PREFIX            可选。对象 key 前缀，默认 ''（bucket 根 = dist 根）
 *   OSS_ENDPOINT          可选。自定义 endpoint，默认按 region 推导
 *   OSS_STS_TOKEN         可选。STS 临时凭据（发布 CI 用临时票据时）
 *
 * 用法：
 *   node scripts/publish-frontend-oss.mjs                 # 全量上传
 *   node scripts/publish-frontend-oss.mjs --dry-run       # 只统计，不上传
 *   node scripts/publish-frontend-oss.mjs --prune         # 上传后删除远端多余对象（bucket 根即 dist 镜像时用）
 *   node scripts/publish-frontend-oss.mjs --dist <path>   # 指定产物目录，默认 frontend/dist
 *   node scripts/publish-frontend-oss.mjs --env-file <f>  # 从 KEY=VALUE 文件读取凭据（如 .env.publish-oss.local，不入库）
 *
 * env 文件格式：每行 KEY=VALUE，# 开头为注释，忽略空行；值不加引号。
 *
 * 缓存策略（与 Vite 产物形态配套）：
 *   · *.html                                  → no-cache（入口必须回源校验，避免发版后白屏）
 *   · assets/* 带内容哈希（-C78Ufmua.js 等形态）→ immutable 一年
 *   · 其余（brand / static / landing / mp4 等，文件名不带哈希）→ max-age=86400
 */
import { createReadStream } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { argv, env, exit } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import OSS from 'ali-oss';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');

const args = new Set(argv.slice(2));
const dryRun = args.has('--dry-run');
const prune = args.has('--prune');
function argValue(name) {
  const idx = argv.indexOf(name);
  return idx >= 0 && argv[idx + 1] ? argv[idx + 1] : undefined;
}
const distDir = path.resolve(repoRoot, argValue('--dist') || path.join('frontend', 'dist'));

function fail(message) {
  console.error(`✗ ${message}`);
  exit(1);
}

/*
 * --env-file：本地凭据文件（KEY=VALUE 每行一条）。只在本进程内生效，
 * 不写回 process.env 之外的任何地方；文件本身不入库（.gitignore 已覆盖 *.local）。
 * 优先级：已导出的环境变量 > env 文件，避免 CI 里被本地文件意外覆盖。
 */
const envFile = argValue('--env-file');
if (envFile) {
  const filePath = path.resolve(repoRoot, envFile);
  let content;
  try {
    content = await readFile(filePath, 'utf8');
  } catch {
    fail(`无法读取 env 文件: ${filePath}`);
  }
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    if (!(key in env)) env[key] = value;
  }
}

const required = ['OSS_ACCESS_KEY_ID', 'OSS_ACCESS_KEY_SECRET', 'OSS_REGION', 'OSS_BUCKET'];
const missing = required.filter((k) => !env[k]);
if (missing.length > 0) {
  fail(`缺少环境变量: ${missing.join(', ')}。凭据不入库，请在 shell 或 CI secret 中提供。`);
}

const region = env.OSS_REGION.startsWith('oss-') ? env.OSS_REGION : `oss-${env.OSS_REGION}`;
const prefix = env.OSS_PREFIX || '';

const client = new OSS({
  region,
  bucket: env.OSS_BUCKET,
  accessKeyId: env.OSS_ACCESS_KEY_ID,
  accessKeySecret: env.OSS_ACCESS_KEY_SECRET,
  stsToken: env.OSS_STS_TOKEN,
  endpoint: env.OSS_ENDPOINT,
});

/** 递归收集 dist 下所有文件，返回 { key, file, size } */
const CONCURRENCY = 8;

async function collectFiles(dir) {
  const out = [];
  async function walk(current) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      const info = await stat(full);
      const rel = path.relative(distDir, full).split(path.sep).join('/');
      out.push({ key: `${prefix}${rel}`, file: full, size: info.size });
    }
  }
  await walk(dir);
  return out;
}

const HTML_TYPES = new Set(['text/html; charset=utf-8']);

function headersFor(key) {
  // 入口 HTML 必须回源校验：哈希资源才是 immutable 的，html 永远可能被替换
  if (key.endsWith('.html')) {
    return {
      'Content-Type': HTML_TYPES.values().next().value,
      'Cache-Control': 'no-cache',
    };
  }
  // Vite 构建的带哈希产物（assets/xxx-C78Ufmua.js 形态），内容变名字就变
  if (
    /\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/i.test(key) ||
    /^assets\/[^/]+-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/i.test(key)
  ) {
    return { 'Cache-Control': 'public, max-age=31536000, immutable' };
  }
  // 非哈希静态资源（brand / landing / static / mp4 等）：缓存一天，发版后最迟次日生效
  return { 'Cache-Control': 'public, max-age=86400' };
}

async function uploadOne(item) {
  const headers = headersFor(item.key);
  await client.put(item.key, createReadStream(item.file), {
    headers,
    mime: undefined, // 交给 ali-oss 按扩展名推导，html 上面已显式指定
  });
}

async function run() {
  console.log(`dist 目录:   ${distDir}`);
  console.log(`目标 bucket: ${env.OSS_BUCKET} @ ${region}${endpointLabel()}`);
  console.log(`key 前缀:    ${prefix === '' ? '(根)' : prefix}`);
  console.log('');

  const files = await collectFiles(distDir);
  if (files.length === 0) {
    fail('dist 目录为空——先执行 npm run build:frontend 再发布。');
  }
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  const htmlCount = files.filter((f) => f.key.endsWith('.html')).length;
  const hashedCount = files.filter((f) =>
    headersFor(f.key)['Cache-Control']?.includes('immutable'),
  ).length;
  console.log(
    `待发布 ${files.length} 个文件 / ${(totalBytes / 1024 / 1024).toFixed(1)} MB（入口 html ${htmlCount}，immutable 哈希资源 ${hashedCount}，其余 ${files.length - htmlCount - hashedCount}）`,
  );
  console.log('');

  if (dryRun) {
    console.log('dry-run：未上传、未删除。');
    return;
  }

  // 简单并发池：一次放 CONCURRENCY 个，完成一个补一个
  let done = 0;
  let failed = 0;
  const failures = [];
  const queue = [...files];
  async function worker() {
    for (;;) {
      const item = queue.shift();
      if (!item) return;
      try {
        await uploadOne(item);
        done++;
        process.stdout.write(`\r上传 ${done}/${files.length} ${item.key}`);
      } catch (error) {
        failed++;
        failures.push({ key: item.key, error });
        process.stdout.write('\n');
        console.error(`✗ ${item.key}: ${error.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker));
  process.stdout.write('\n');

  if (failed > 0) {
    fail(
      `${failed} 个文件上传失败，本次发布不完整：\n${failures.map((f) => `  ${f.key}`).join('\n')}`,
    );
  }
  console.log(`✓ 上传完成：${files.length} 个文件`);

  if (prune) {
    // 删除远端有、本地 dist 没有的对象。bucket 根就是 dist 镜像时使用；
    // bucket 若还承载其他内容，先确认 OSS_PREFIX 圈定范围再开。
    const remoteKeys = new Set();
    let marker;
    for (;;) {
      const res = await client.list({ prefix, 'max-keys': 1000, marker });
      for (const obj of res.objects || []) {
        remoteKeys.add(obj.name);
      }
      if (!res.isTruncated) break;
      marker = res.nextMarker;
    }
    const localKeys = new Set(files.map((f) => f.key));
    const stale = [...remoteKeys].filter((k) => !localKeys.has(k));
    if (stale.length === 0) {
      console.log('✓ 远端无多余对象');
      return;
    }
    console.log(`删除远端多余对象 ${stale.length} 个（--prune）：`);
    for (const key of stale) {
      console.log(`  - ${key}`);
    }
    const res = await client.deleteMulti(stale.map((k) => ({ key: k })));
    const deletedErrors = (res.deleted || []).filter((d) => 'err' in d && d.err);
    if (deletedErrors.length > 0) {
      fail(`删除失败 ${deletedErrors.length} 个：${JSON.stringify(deletedErrors)}`);
    }
    console.log(`✓ 已删除 ${stale.length} 个多余对象`);
  }
}

function endpointLabel() {
  return env.OSS_ENDPOINT ? ` endpoint=${env.OSS_ENDPOINT}` : '';
}

run().catch((error) => {
  fail(error.stack || error.message);
});
