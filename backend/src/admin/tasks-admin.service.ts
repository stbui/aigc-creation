import { Inject, Injectable, Logger } from '@nestjs/common';
import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import { PrismaService } from '../prisma/prisma.service';
import { GenerateService } from '../generate/generate.service';
import { AppError } from '../common/app.exception';
import { runBatch } from '../common/batch';
import { CSV_EXPORT_MAX_ROWS, toCsv } from '../common/csv';
import { safeJsonOr } from '../common/text';
import { CAPABILITIES, getCapability } from '../capabilities/capability.registry';
import { buildPage, paginate, type PageQueryInput, type PageResult } from '../common/dto/page-query.dto';
import { AssetUrlService } from '../storage/asset-url.service';
import { retryBlockOf } from '../model/tasks/task-lifecycle.service';

/** 任务列表查询入参（HTTP 层传 TaskListQueryInput，结构兼容） */
export interface TaskListQueryInput extends PageQueryInput {
  status?: 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';
  capability?: string;
  email?: string;
  projectId?: string;
  errorCode?: string;
  from?: string;
  to?: string;
}

/** 可排序列白名单: status/createdAt/updatedAt 都是库内的真实列 */
const SORTABLE = ['createdAt', 'updatedAt', 'status', 'capability'] as const;

/**
 * 拥堵告警阈值 (admin-prd.md B-31)。
 *
 * running 超过此值即视为「排队已经堆起来了」—— 生成任务并发受会员等级限制,
 * 单用户并发上限之外还受模型通道实际吞吐约束, running 长期不降说明
 * 通道侧跟不上提交速度, 此时用户端表现为"一直转圈"。
 *
 * 取 50 而非更小值: 阈值太低会让正常业务高峰频繁误报, 告警一旦养成
 * 无视习惯就失去意义。
 */
const RUNNING_ALERT_THRESHOLD = 50;

/** 近 1 小时失败数统计窗口 */
const RECENT_FAIL_WINDOW_MS = 3600 * 1000;

/**
 * 任务监控 (admin-prd.md B-28~B-33 / admin-detailed-design.md §5)。
 *
 * 与相邻两个模块的分工:
 *   - 「模型调用记录」记的是**每次调模型**的明细 (含回落与提示词)
 *   - 本模块记的是**任务实体**本身: 状态、输入、参数、产出、重试链
 *
 * 重试与终止都会真实改变用户可见的任务状态与积分核算口径,
 * 因此分别使用独立权限点。
 */
@Injectable()
export class TasksAdminService {
  private readonly logger = new Logger(TasksAdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly generate: GenerateService,
    private readonly assetUrls: AssetUrlService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  /**
   * 任务列表 + 拥堵统计 + 筛选项。
   *
   * ⚠ 拥堵统计**刻意不受筛选条件影响**: 它的用途是回答"系统现在堵不堵",
   * 一旦跟随筛选, 运营筛了 status=failed 后 running 恒为 0, 拥堵信号
   * 反而在最需要的时候消失。筛选项同理从全量聚合, 避免前端硬编码清单过期。
   */
  /**
   * 筛选项缓存（60 秒）。
   *
   * capability 的 groupBy 是全表聚合，与当前页筛选无关。
   * 每翻一页都扫两遍全表会随任务量增长越来越慢，而筛选项的计数并不需要
   * 秒级准确 —— 一分钟足够。拥堵指标仍实时查询。
   */
  private static readonly FACET_CACHE_KEY = 'admin:task-facets';
  private static readonly FACET_TTL_MS = 60_000;

  async list(query: TaskListQueryInput): Promise<{
    result: PageResult<unknown>;
    congestion: {
      queued: number;
      running: number;
      failedLastHour: number;
      runningThreshold: number;
    };
    capabilities: Array<{ capability: string; count: number }>;
    failureGroups: Array<{ errorCode: string; count: number }>;
  }> {
    const page = buildPage(query, [...SORTABLE], 'createdAt:desc');
    const where = this.listWhere(query);

    const [rows, total, facets, congestion] = await Promise.all([
      this.prisma.generationTask.findMany({
        where,
        skip: page.skip,
        take: page.take,
        orderBy: page.orderBy,
        /*
         * owner/project 用于列表的「用户」「项目」两列; outputAsset 取缩略图。
         * 三者都是必填外键或带唯一索引的 1:1, select 是单次 join 而非 N+1 ——
         * 监控页默认 20 行, N+1 会打出 60 条查询, 列表明显变卡。
         *
         * 同时显式选列：任务行上的 `pendingResult` 可能保存整份上游产出
         * （含内联 base64），列表用不到，不能随每页 20 行一起读出来。
         */
        select: {
          id: true,
          capability: true,
          status: true,
          errorCode: true,
          modelKey: true,
          creditCost: true,
          retriedFromId: true,
          createdAt: true,
          updatedAt: true,
          owner: { select: { id: true, email: true } },
          project: { select: { id: true, name: true } },
          outputAsset: {
            select: { sourceUrl: true, format: true, storageBackend: true, storageKey: true },
          },
        },
      }),
      this.prisma.generationTask.count({ where }),
      this.facets(),
      this.congestion(),
    ]);

    /*
     * 账单结果不明是「不可重试」的首要原因，但它在 BillingOrder 而非
     * GenerationTask 上。这里按当前页任务 ID 一次性批量取，避免逐行查询；
     * 判定口径统一交给 retryBlockOf，前端只消费结论。
     */
    const uncertainBills = rows.length
      ? await this.prisma.billingOrder.findMany({
          where: { taskId: { in: rows.map((t) => t.id) }, status: 'uncertain' },
          select: { taskId: true },
        })
      : [];
    const uncertainTaskIds = new Set(uncertainBills.map((b) => b.taskId));

    return {
      result: paginate(
        await Promise.all(
          rows.map(async (t) => {
            const def = getCapability(t.capability);
            const retryBlock = retryBlockOf(t, uncertainTaskIds.has(t.id));
            return {
              id: t.id,
              capability: t.capability,
              capabilityName: def?.name ?? t.capability,
              status: t.status,
              errorCode: t.errorCode,
              retryable: retryBlock === null,
              retryBlockCode: retryBlock?.code ?? null,
              retryBlockedReason: retryBlock?.reason ?? null,
              creditCost: t.creditCost,
              retriedFromId: t.retriedFromId,
              user: { id: t.owner.id, email: t.owner.email },
              project: { id: t.project.id, name: t.project.name },
              // 耗时 = updatedAt - createdAt (detailed-design §5.4)。
              // 对 running 任务这个值会持续增长, 前端标注为"已进行"避免误读为已完成耗时。
              durationMs: t.updatedAt.getTime() - t.createdAt.getTime(),
              createdAt: t.createdAt,
              updatedAt: t.updatedAt,
              // 缩略图: 排障时一眼认出是哪个任务, 比读 id 快得多
              thumbnailUrl: t.outputAsset ? await this.assetUrls.preview(t.outputAsset, 640) : null,
            };
          }),
        ),
        total,
        page,
      ),
      congestion,
      capabilities: facets.capabilities,
      failureGroups: facets.failureGroups,
    };
  }

  /**
   * 能力筛选项。
   *
   * 全表 groupBy 的结果按 60 秒缓存。
   */
  private async facets(): Promise<{
    capabilities: Array<{ capability: string; count: number }>;
    failureGroups: Array<{ errorCode: string; count: number }>;
  }> {
    const cached = await this.cache.get<{
      capabilities: Array<{ capability: string; count: number }>;
      failureGroups: Array<{ errorCode: string; count: number }>;
    }>(TasksAdminService.FACET_CACHE_KEY);
    if (cached !== undefined) return cached;

    const since = new Date(Date.now() - 24 * 3_600_000);
    const [capGroups, failureGroups] = await Promise.all([
      this.prisma.generationTask.groupBy({
        by: ['capability'],
        _count: { _all: true },
      }),
      this.prisma.generationTask.groupBy({
        by: ['errorCode'],
        where: { status: 'failed', createdAt: { gte: since }, errorCode: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { errorCode: 'desc' } },
        take: 12,
      }),
    ]);

    const facets = {
      capabilities: capGroups
        .map((g) => ({ capability: g.capability, count: g._count._all }))
        .sort((a, b) => b.count - a.count),
      failureGroups: failureGroups
        .map((g) => ({ errorCode: g.errorCode ?? '', count: g._count._all }))
        .filter((g) => g.errorCode),
    };
    await this.cache.set(TasksAdminService.FACET_CACHE_KEY, facets, TasksAdminService.FACET_TTL_MS);
    return facets;
  }

  /**
   * 列表筛选条件。列表、导出与后续统计共用同一份构造器 ——
   * 分开写会出现「列表筛出 32 条、导出 400 条」的口径漂移。
   */
  private listWhere(query: TaskListQueryInput): Record<string, unknown> {
    const where: Record<string, unknown> = {};
    if (query.status) where['status'] = query.status;
    if (query.capability) where['capability'] = query.capability;
    // 邮箱是运营与用户沟通时的自然标识，与列表「用户」列展示口径一致；
    // Email 为唯一索引，等值查询走索引，不用 contains 全表扫。
    if (query.email) where['owner'] = { email: query.email };
    if (query.projectId) where['projectId'] = query.projectId;
    if (query.errorCode) where['errorCode'] = query.errorCode;
    if (query.from || query.to) {
      const createdAt: Record<string, Date> = {};
      const from = parseDate(query.from);
      const to = parseDate(query.to);
      if (from) createdAt['gte'] = from;
      if (to) createdAt['lte'] = to;
      if (Object.keys(createdAt).length > 0) where['createdAt'] = createdAt;
    }
    return where;
  }

  /**
   * 导出任务 (CSV)。
   *
   * 上限 5000 行，与其它后台导出保持一致：导出是为了核对列表上的那批数据，
   * 不是导全库。超过上限时宁可在文件里少几行，也不把库拖到无法响应。
   * 与列表共用 `listWhere`，筛什么就导出什么。
   */
  async exportCsv(query: TaskListQueryInput): Promise<string> {
    const rows = await this.prisma.generationTask.findMany({
      where: this.listWhere(query),
      orderBy: { createdAt: 'desc' },
      take: CSV_EXPORT_MAX_ROWS,
      select: {
        id: true,
        capability: true,
        status: true,
        errorCode: true,
        creditCost: true,
        createdAt: true,
        updatedAt: true,
        owner: { select: { email: true } },
        project: { select: { name: true } },
      },
    });

    return toCsv(
      [
        { label: '任务 ID', value: (r) => r.id },
        { label: '能力', value: (r) => getCapability(r.capability)?.name ?? r.capability },
        { label: '状态', value: (r) => r.status },
        { label: '错误码', value: (r) => r.errorCode ?? '' },
        { label: '用户邮箱', value: (r) => r.owner.email },
        { label: '项目', value: (r) => r.project.name },
        { label: '消耗积分', value: (r) => r.creditCost },
        { label: '耗时(ms)', value: (r) => r.updatedAt.getTime() - r.createdAt.getTime() },
        { label: '创建时间', value: (r) => r.createdAt },
        { label: '更新时间', value: (r) => r.updatedAt },
      ],
      rows,
    );
  }

  /**
   * 拥堵指标 (B-31)。
   *
   * 三个数字答三个不同的问题:
   *   queued       —— 提交了还没开始, 说明根本没被调度起来
   *   running      —— 正在跑, 超阈值说明通道吞吐跟不上提交速度
   *   failedLastHour —— 近 1 小时失败数, 失败率突增往往先于拥堵出现
   *
   * 独立方法而非在 list 里内联: 顶部告警条要高频刷新, 不该为它重算列表。
   */
  async congestion() {
    const [queued, running, failedLastHour] = await Promise.all([
      this.prisma.generationTask.count({ where: { status: 'queued' } }),
      this.prisma.generationTask.count({ where: { status: 'running' } }),
      this.prisma.generationTask.count({
        where: {
          status: 'failed',
          createdAt: { gte: new Date(Date.now() - RECENT_FAIL_WINDOW_MS) },
        },
      }),
    ]);
    return { queued, running, failedLastHour, runningThreshold: RUNNING_ALERT_THRESHOLD };
  }

  /**
   * 任务详情 (B-30)。
   *
   * 输入素材**按 inputAssetIds 原序**返回: 多图能力(爆款复刻/多图融合)
   * 依赖提交顺序语义, 打乱顺序会让运营对着详情页判断"哪张是商品图"时看错。
   */
  async detail(id: string) {
    const task = await this.prisma.generationTask.findUnique({
      where: { id },
      // 详情页用不到 pendingResult（可能存着整份上游产出），显式选列避免整行读取
      select: {
        id: true,
        capability: true,
        status: true,
        errorCode: true,
        modelKey: true,
        creditCost: true,
        retriedFromId: true,
        createdAt: true,
        updatedAt: true,
        inputAssetIds: true,
        params: true,
        owner: { select: { id: true, email: true } },
        project: { select: { id: true, name: true } },
        outputAsset: {
          select: {
            id: true,
            sourceUrl: true,
            storageBackend: true,
            storageKey: true,
            width: true,
            height: true,
            format: true,
            sizeBytes: true,
          },
        },
      },
    });
    if (!task) throw new AppError(40400, '任务不存在', 404);

    const inputIds = safeJsonOr<string[]>(task.inputAssetIds, []);
    const [assets, attempts, uncertainBill] = await Promise.all([
      this.prisma.asset.findMany({
        where: { id: { in: inputIds } },
        select: {
          id: true,
          sourceUrl: true,
          storageBackend: true,
          storageKey: true,
          width: true,
          height: true,
          kind: true,
        },
      }),
      this.prisma.routeAttempt.findMany({
        where: { taskId: id },
        orderBy: [{ routeRun: 'asc' }, { attemptNumber: 'asc' }],
      }),
      this.prisma.billingOrder.findFirst({
        where: { taskId: id, status: 'uncertain' },
        select: { id: true },
      }),
    ]);
    const byId = new Map(assets.map((a) => [a.id, a]));

    const def = getCapability(task.capability);
    const output = task.outputAsset;
    const retryBlock = retryBlockOf(task, Boolean(uncertainBill));

    return {
      id: task.id,
      capability: task.capability,
      capabilityName: def?.name ?? task.capability,
      status: task.status,
      errorCode: task.errorCode,
      retryable: retryBlock === null,
      retryBlockCode: retryBlock?.code ?? null,
      retryBlockedReason: retryBlock?.reason ?? null,
      creditCost: task.creditCost,
      retriedFromId: task.retriedFromId,
      user: { id: task.owner.id, email: task.owner.email },
      project: { id: task.project.id, name: task.project.name },
      durationMs: task.updatedAt.getTime() - task.createdAt.getTime(),
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      /*
       * 状态流转时间线 (detailed-design §5.3)。
       *
       * ⚠ 只有两个真实时间点: GenerationTask 未落 startedAt,
       * 「开始执行」的时刻**无法从库中还原**。这里不编造中间节点 ——
       * 补一个估算值会让运营误以为是系统记录的事实。
       * 若后续需要完整链路, 应在 processTask 入口写 startedAt 字段。
       */
      timeline: [
        { key: 'created', label: '创建', at: task.createdAt, done: true },
        {
          key: 'finished',
          label:
            task.status === 'succeeded'
              ? '完成'
              : task.status === 'failed'
                ? '失败'
                : task.status === 'cancelled'
                  ? '已终止'
                  : task.status === 'running'
                    ? '执行中'
                    : '等待中',
          at: task.status === 'queued' || task.status === 'running' ? null : task.updatedAt,
          done: task.status === 'succeeded' || task.status === 'failed' || task.status === 'cancelled',
        },
      ],
      params: safeJsonOr<Record<string, unknown>>(task.params, {}),
      inputAssets: await Promise.all(
        inputIds
          .map((assetId) => byId.get(assetId))
          .filter((a) => a !== undefined)
          .map(async (a) => ({ ...a, sourceUrl: await this.assetUrls.url(a) })),
      ),
      /*
       * 线路尝试是任务详情「全链路」的核心事实：按 routeRun / attemptNumber
       * 排序返回，前端即可还原同一轮内的切线和跨轮重试。RouteAttempt 属于
       * task.read 的排障数据；账单金额不在这里返回，仍由 billing_order.read
       * 的独立接口加载。
       */
      routeAttempts: attempts.map((attempt) => ({
        id: attempt.id,
        routeRun: attempt.routeRun,
        attemptNumber: attempt.attemptNumber,
        capabilityId: attempt.capabilityId,
        modelKey: attempt.modelKey,
        channelId: attempt.channelId,
        channelModelId: attempt.channelModelId,
        status: attempt.status,
        dispatchState: attempt.dispatchState,
        providerRequestId: attempt.providerRequestId,
        failureCode: attempt.failureCode,
        failureMessage: attempt.failureMessage,
        startedAt: attempt.startedAt,
        completedAt: attempt.completedAt,
      })),
      outputAsset: output
        ? {
            id: output.id,
            sourceUrl: await this.assetUrls.url(output),
            width: output.width,
            height: output.height,
            format: output.format,
            sizeBytes: output.sizeBytes,
          }
        : null,
    };
  }

  /**
   * 失败重试 (B-32)。
   *
   * 语义全部收在 `GenerateService.retryTask`：新建任务、复用模型快照、
   * `routeRun + 1`、不二次扣费。重试改变的是用户可见的任务状态，
   * 调用方必须先通过独立的高危权限校验。
   */
  async retry(id: string) {
    /*
     * 结果不明的账单必须先结清。`retryTask` 已拦 `errorCode=42206`，但超时/5xx
     * 等失败也可能留下 `BillingOrder.status='uncertain'`；此时重试会再次真实
     * 调用上游，而上游可能已经计费 —— 属于二次计费。
     *
     * 判定与列表、详情共用 `retryBlockOf`，避免三处各写一份阈值漂移。
     */
    const [task, uncertain] = await Promise.all([
      this.prisma.generationTask.findUnique({
        where: { id },
        select: { status: true, errorCode: true, modelKey: true },
      }),
      this.prisma.billingOrder.findFirst({
        where: { taskId: id, status: 'uncertain' },
        select: { id: true },
      }),
    ]);
    if (!task) throw new AppError(40400, '任务不存在', 404);

    const blocked = retryBlockOf(task, Boolean(uncertain));
    if (blocked) {
      const conflict = blocked.code === 'billing_uncertain' || blocked.code === 'result_uncertain';
      throw new AppError(conflict ? 40901 : 40000, blocked.reason, conflict ? 409 : 400);
    }

    const result = await this.generate.retryTask(id);
    this.logger.log(`任务 ${id} 重试为新任务 ${result.taskId}`);
    return result;
  }

  /**
   * 终止任务 (B-33)。
   *
   * 是否退款由 `TaskLifecycleService` 按 attempt 的派发状态决定：请求还没
   * 发出去的直接退款，已经发出去的任务置 `cancelled` 并把账单转人工核对 ——
   * 上游可能正在生成并计费，自动退款会让平台白付一次调用。
   */
  async cancel(id: string) {
    const result = await this.generate.cancelTask(id);
    this.logger.warn(`任务 ${id} 被后台终止，计费状态 ${result.billing}`);
    return result;
  }

  /**
   * 删除已结束任务。
   *
   * 复用用户端 `removeTask`：它会把父任务的子任务、产出素材记录与存储文件
   * 一并清理，但保留输入素材。后台额外限制排队中/执行中的任务不可直接删，
   * 必须先终止 —— 否则 worker 可能在删除后继续回写任务结果。
   */
  async remove(id: string) {
    const task = await this.prisma.generationTask.findUnique({
      where: { id },
      select: { ownerId: true },
    });
    if (!task) throw new AppError(40400, '任务不存在', 404);

    const family = await this.prisma.generationTask.findMany({
      where: { OR: [{ id }, { parentTaskId: id }] },
      select: { status: true },
    });
    if (family.some((row) => row.status === 'queued' || row.status === 'running')) {
      throw new AppError(40000, '排队中或执行中的任务不能直接删除，请先终止', 400);
    }

    const result = await this.generate.removeTask(task.ownerId, id);
    this.logger.warn(`任务 ${id} 被后台删除，产出素材已一并清理`);
    return result;
  }

  /**
   * 批量重试 / 终止 / 删除（B7）。
   *
   * 逐条复用单条实现，所以「仅失败任务可重试」「仅排队/执行中可终止」
   * 「仅已结束任务可删除」这些状态限制对批量同样生效 —— 批量失败往往是
   * 选了不同状态的任务，逐条原因正好把这件事讲清楚。
   */
  async batchAction(ids: string[], action: 'retry' | 'cancel' | 'delete') {
    // 显式给 unknown: 三个动作的返回形状不同 (retry 回新任务 id, cancel 回状态,
    // delete 回删除结果), 让 TS 从第一个分支推断会把后续分支判成类型不符
    return runBatch<unknown>(ids, async (id) => {
      if (action === 'retry') return this.retry(id);
      if (action === 'cancel') return this.cancel(id);
      return this.remove(id);
    });
  }

  /** 已知能力 id 全集 (供前端筛选下拉, 与后端校验口径一致) */
  capabilityOptions() {
    return CAPABILITIES.map((def) => ({ id: def.id, name: def.name }));
  }
}

function parseDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/**
 * JSON 列的安全解析。
 *
 * 入库列是 String, 历史上可能存进非法 JSON (早期脚本直写)。解析失败
 * 返回兜底值而非抛错 —— 后台是排障入口, 在这里抛异常会让运营连任务
 * 详情都打不开, 反而看不到最关键的 errorCode。
 */
