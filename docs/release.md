# 发布与版本规范

本文件规定**版本号、发布单元、发布记录与兼容性边界**。执行动作（备份、发布、回滚判定）以 [`development-workflow.md`](development-workflow.md) §2.13 为准，运维命令以 [`docker-deployment.md`](docker-deployment.md) §5 为准，数据库变更约束见 [`database.md`](database.md) §9。三处不重复描述同一件事。

## 1. 发布单元与版本号

一次发布 = **一个 Git 提交（带 tag）+ 固定版本的运行时基础镜像 + 当次数据库状态 + 当次环境变量**。四者必须一起记录，缺一项就无法复现或回滚。没有自定义业务镜像——官方 node / postgres / redis 镜像挂项目目录，代码与依赖都在宿主机的 commit 里。

| 标识 | 规则 | 当前状态 |
| --- | --- | --- |
| 产品版本 | 根 `package.json` 的 `version`，语义化版本 | `1.0.0` |
| 子包版本 | `backend` / `frontend` / `agent` 与产品版本同步 | 已同步为 `1.0.0`，由 `verify:conventions` 检查 |
| Git tag | `v<产品版本>`，附注写明运行时基础镜像版本与备份位置 | 仓库当前没有 tag |
| 运行时基础镜像 | `node:26.14.0`（与 `.node-version` 一致）、`postgres:16-alpine`、`redis:7-alpine`，固定版本、不用 `latest` | 已在两个 compose 中固定 |

版本号规则：

- **MAJOR**：破坏性 API 变更、需要停机/恢复备份的数据库变更、鉴权或计费语义变更。
- **MINOR**：向后兼容的新能力、新页面、新接口。
- **PATCH**：向后兼容的修复、文案与样式调整。
- 一次发布只升一次版本；同一天多次发布以 Git commit 区分，产品版本按实际变更升位。
- 发布前把根、backend、frontend、agent 的 `version` 同步到同一产品版本。
- 官方镜像只提供运行时；业务代码、依赖与数据在宿主机项目目录，通过 bind mount 进入容器，不进镜像。

## 2. 发布前置

- [ ] PR 已合并到 `main`，CI 的 `quality` / `e2e-smoke` / `docker-build` 全绿。
- [ ] PR 模板的「风险与回滚」已填写；涉及钱、权限、合规、数据库结构必须写清。
- [ ] 产品确认单已签；回归通过。
- [ ] 生产环境门禁核对：`JWT_SECRET`、`DATABASE_URL`、`CORS_ORIGINS`、`ASSET_SIGNING_SECRET`、`MODEL_SECRET_KEY`、`PAYMENT_SECRET_KEY`。
- [ ] 数据库与上传目录已备份，备份可恢复（SHA-256 与恢复验证通过）。
- [ ] Schema 变更已在测试档用生产库副本演练；写不出演练方案时必须先写回滚判定。
- [ ] 目标 commit 已确认，宿主机代码就位；记录后端发布 commit 与前端 OSS 产物对应 commit；两者可独立回滚。
- [ ] 运行时基础镜像版本已记录（node / postgres / redis 固定 tag，不用 `latest`；代码由宿主机 bind mount，随 commit 走）。
- [ ] 发布记录草稿已建（版本 / 时间 / commit / 备份位置 / 冒烟标准 / 回滚判定）。

## 3. 发布执行

后端按 [`docker-deployment.md`](docker-deployment.md) §3、§5 发布：服务器 Nginx 以
`api.431103.com` 终止 HTTPS 并反代到 Docker backend；前端按本地构建并上传 OSS、由
`431103.com` CDN 回源的独立流程发布：

```bash
# 1. 拉代码，在 Docker 里构建后端（镜像不含代码，产物写回宿主机）
git pull
docker compose -f dockers/docker-compose.yml --profile build run --rm backend-build

# 2. 起后端容器；migrate 先执行 prisma migrate deploy
docker compose -f dockers/docker-compose.yml up -d --force-recreate backend migrate
```

- 数据库迁移由 `migrate` 任务执行，失败则 backend 不启动，不带病放流量。
- 前端按以下独立流程发布到 OSS/CDN：

  ```bash
  # 1. 生产构建；成功后产物位于 frontend/dist
  npm --prefix frontend run build:prod

  # 2. 上传到绑定 431103.com 的前端专用 OSS Bucket
  OSS_REGION=cn-guangzhou OSS_BUCKET=<前端静态桶> \
  OSS_ACCESS_KEY_ID=<RAM AccessKey ID> OSS_ACCESS_KEY_SECRET=<RAM Secret> \
  node scripts/publish-frontend-oss.mjs
  ```

  上传时先写入带 hash 的静态资源，再覆盖 `index.html`；生产 Bucket 不使用 `--prune`。上传完成后刷新 `431103.com` 的 CDN 首页、HTML 与 React Router 错误回源缓存。CDN 刷新使用阿里云 CDN 控制台或具备对应权限的发布工具执行，并记录刷新任务 ID / 结果。

  发布完成后验证 `https://431103.com/` 返回成功、关键前端路由可直接访问并刷新、JS/CSS/字体等静态资源返回正确的 `Content-Type`，且浏览器可访问 `https://api.431103.com/api/v1/health/ready` 或等价只读 API。构建、上传、刷新或验证任一步失败，都不得报告发布完成。
- 上线后只做后端只读冒烟：`/health`、`/health/ready`、`/capabilities` 的 `runtime`、登录、一次只读列表；生产不跑写入用例与 E2E。
- 观察窗口覆盖一个完整生成链路与一次支付回调周期；没有真实流量时盯任务失败率、5xx、`[rid=]` 错误日志、退款与对账差异。

## 4. 发布记录

分两份，职责不同：

| 记录 | 内容 | 位置 |
| --- | --- | --- |
| 变更日志 | 用户可见的新增、变更、修复、破坏性变更 | 仓库 `CHANGELOG.md` |
| 发布记录 | 版本、时间、提交、运行时基础镜像版本、备份位置与 SHA、冒烟结果、数据库变更、回滚决定 | 发布单 / 运维记录，不入 `docs/` |

`CHANGELOG.md` 采用 Keep a Changelog 结构，按版本倒序，只写用户可感知的变化，不写内部重构细节。发布记录必须能回答「当时部署的是哪个 commit、哪个运行时基础镜像版本、哪份库」。

## 5. 兼容性边界

- **API**：全局前缀 `/api/v1`，当前没有并行版本。破坏性接口变更必须评估客户端发布节奏，不能假设前后端同时上线。
- **数据库**：结构变更由 Prisma Migrate 管理（`prisma/migrations`），**没有自动 down migration**；删列、改类型、收紧唯一约束属于不可逆变更，必须按 expand → migrate → contract 分批，先备份、先回填、再切换。
- **环境变量**：新增必填变量必须先写入宿主机 env 文件再部署应用；缺失时生产启动门禁会拒绝启动。
- **前端与后端**：前端正式部署为本地构建 `frontend/dist` → OSS → `431103.com` CDN → OSS；后端部署为 Docker 编排。两者可以独立发布，但接口变更必须保持兼容；需要配套回滚时先确定前后端的兼容版本组合。
- **代码与镜像**：官方镜像只提供运行时，代码与依赖都由宿主机 bind mount；回滚代码只需切回上一个 commit 并在 Docker 里重新构建，无需换镜像 tag；只有基础镜像版本变更才需要同步切换。
- **模型与协议**：渠道模型 `protocol` 存 provider id；协议插件升级必须验证历史渠道模型仍能派发。

## 6. 回滚

后端与前端是两条独立发布链路，回滚动作也必须分开记录。应用代码回滚**不会回滚数据库结构
或已写入的数据**；前端回滚只切换 OSS 上的静态入口和 CDN 缓存。

触发条件（任一即回滚）：

- 登录不可用、核心链路断（建任务 / 支付 / 退款）。
- 资金或数据错误（金额、积分、订单状态）。
- 5xx 或失败率显著高于发布前。

### 6.1 后端 Docker 回滚

1. 确认回滚目标 commit、运行时基础镜像版本、数据库迁移状态和备份位置。
2. 若数据库结构未变更：切回上一个已验证 commit，在 Docker 中重新构建后端并重启：

   ```bash
   docker compose -f dockers/docker-compose.yml --profile build run --rm backend-build
   docker compose -f dockers/docker-compose.yml up -d --force-recreate backend
   ```

3. 若数据库已执行新迁移：先停止写入并评估旧代码是否兼容；不可兼容时按已验证备份恢复方案恢复数据库，再构建并启动目标后端。禁止假设 Prisma 会自动 down migration。
4. 验收 `health/ready`、登录、核心只读接口和关键业务链路；记录迁移、备份恢复和冒烟结果。

### 6.2 前端 OSS/CDN 回滚

1. 保留并确认上一版 `frontend/dist` 或至少上一版 `index.html`、对应 hash 资源和发布 commit；不要依赖重新构建出完全相同的产物。
2. 将上一版静态产物上传到前端专用 OSS Bucket。优先先上传旧版本 hash 资源，再覆盖 `index.html`；不要对生产 Bucket 使用 `--prune`。
3. 刷新 `431103.com` CDN 的 `index.html`、React Router 错误回源和必要的 HTML 路由缓存。带 hash 的旧资源应继续保留，避免旧页面加载不到依赖。
4. 验收 `https://431103.com/`、关键页面刷新、静态资源响应类型，以及前端调用的 `https://api.431103.com` 接口。
5. 若问题只在前端，保持后端不变；若旧前端依赖旧 API，先将后端回滚到兼容版本，再回滚前端，或先发布兼容后端。

### 6.3 联动回滚原则

- 前端静态资源回滚不等于后端回滚；OSS/CDN 不保存数据库状态。
- 后端数据库恢复属于停机操作，必须由运维执行并记录；前端 OSS/CDN 回滚通常可独立完成。
- 基础镜像版本变更导致的后端回滚，同时切回上一版 node / postgres / redis tag。
- 回滚后 24 小时内复盘，更新发布记录与告警。

禁止：用 `git revert` 代替数据库恢复；在未备份时执行不可逆迁移；把前端 CDN 回滚当成后端回滚；在接口不兼容时只回滚其中一侧。

## 7. 热修

- 从 `main` 切 `fix/*`，按 PATCH 升版本，走同一套 CI 与发布检查单，不跳过备份与冒烟。
- 生产紧急修复可先合并、后补产品确认，但必须在 24 小时内补齐。
- 热修同样更新 `CHANGELOG.md` 与发布记录；不允许「只改线上、不回仓库」。

## 8. 版本可见性

- `/health` 返回 backend `package.json` 的 `version`；这是当前唯一的运行期版本暴露。
- 前端没有版本号注入，出问题时无法从页面确认部署版本（见 §11）。

新增发布相关能力时：

- 前端构建注入版本号，页脚或设置页可查。
- `/health` 同时返回版本与 commit。

## 9. CI/CD 现状

- `quality`：安装依赖、静态检查、构建、单测。
- `e2e-smoke`：测试档起服务跑后台冒烟。
- `docker-build`：只校验编排结构（`npm run verify:compose`）；所有服务用官方镜像挂项目目录，没有自定义镜像可构建。
- `deploy-frontend-oss`（独立 workflow）：main 上前端相关路径改动或手动触发时构建并上传 OSS，需 GitHub
  production Environment 的 `OSS_*` Secret 与 `OSS_BUCKET` Variable；正式路径仍是本地构建发布（§3），
  该 workflow 是可选自动化。
- **CI 不推送镜像、不打 Git tag、不生成 CHANGELOG**；后端发布仍由运维执行。
- 没有 SBOM、镜像签名与漏洞扫描。

## 10. 发布检查清单

- [ ] 版本号已按 MAJOR/MINOR/PATCH 升级，四个 `package.json` 已同步（`npm run verify:conventions` 通过）。
- [ ] `CHANGELOG.md` 已更新，破坏性变更已标注。
- [ ] CI 三项全绿，PR 风险与回滚已填写。
- [ ] 生产环境变量齐全，密钥长度与来源符合要求。
- [ ] 数据库已备份且验证可恢复；schema 变更已演练。
- [ ] 后端 commit、前端 OSS 产物 commit、运行时基础镜像均已记录；基础镜像为固定版本（非 `latest`）。
- [ ] 发布记录已建，包含 commit / 基础镜像版本 / 备份 / 冒烟标准。
- [ ] 上线后只读冒烟通过，观察窗口内无阻断级异常。
- [ ] 后端回滚判定、前端 OSS/CDN 回滚判定已分别写明；后端 commit、前端静态产物、基础镜像版本与数据库备份可随时取用。

## 11. 已知缺口

- **无统一发布脚本**：版本一致性已由 `verify:conventions` 检查，但升级仍需手工同步四个 `package.json` 与锁文件。
- **无 Git tag、无 CHANGELOG**：发布历史无法从仓库回溯。
- **无自定义镜像 tag**：代码与依赖都在宿主机按 commit 管理，发布记录只能靠 commit + 基础镜像版本定位，没有业务镜像可回溯。
- **CI 不产出发布物**：不推镜像、不打 tag、不生成变更日志。
- **无 OCI 版本标签与前端版本展示**：线上只能靠部署记录确认版本。
- **无 SBOM / 镜像签名 / 漏洞扫描**。
- **数据库无 down migration**：回滚应用不代表回滚结构，恢复只能靠备份。
- **无特性开关与灰度**：发布即全量，无法按用户或比例放量。
- **无发布记录存放规范**：当前只约定「发布单 / 运维记录」，仓库内没有模板或目录。
