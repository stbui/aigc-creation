# Docker 部署（本地 / 生产）

> 本文是容器部署的操作事实源。环境变量语义仍以
> [`environments.md`](environments.md) 为准；变量总表在
> `backend/src/config/env.validation.ts` 的 `ENV_SPECS`。
>
> 前置：Docker Engine 24+、Compose v2.20+（需要
> `service_completed_successfully`）。**宿主机不需要安装 Node/npm**。

## 1. 边界：官方镜像 + 宿主机 bind mount

生产形态使用官方镜像，不构建业务镜像：Node 镜像只负责构建前后端和运行后端，Nginx 镜像只负责提供宿主机上的前端产物并代理 API。
源码、依赖、构建产物、上传、日志、PostgreSQL 和 Redis 数据均通过宿主机 bind mount 或宿主机目录保存，`docker compose down` 不会删除这些数据。

| 层 | 宿主机 | 容器内挂载点 |
|---|---|---|
| 后端项目目录 | `backend/`（源码 + node_modules + dist） | `/app`（Node） |
| 前端构建产物 | `frontend/dist/` | `/usr/share/nginx/html`（Nginx，只读） |
| Nginx 配置 | `dockers/nginx.conf.template` | `/etc/nginx/templates/default.conf.template`（只读） |
| PostgreSQL 数据 | `./data/postgres` | `/var/lib/postgresql/data` |
| Redis AOF | `./data/redis-prod` | `/data` |
| 后端业务数据 | `./backend/uploads`、`./backend/backups`、`./backend/logs` | `/app/uploads`、`/app/backups`、`/app/logs` |
| 就绪探针 | `dockers/healthcheck.js` | `/opt/huojue/healthcheck.js`（只读） |

当前正式前端部署链路是：本地构建 `frontend/dist`，上传到 OSS，用户访问 `431103.com` 时先经过 CDN，再由 CDN 回源 OSS。API 独立使用 `api.431103.com`。Docker frontend Nginx 仅作为自托管备用模式，两种模式不要同时作为同一个域名的 DNS 目标。

正式后端部署在服务器上：`api.431103.com` 的 DNS 指向服务器公网 IP，服务器 Nginx 负责 HTTPS 终止和反向代理，
再转发到 Docker 暴露在回环地址上的 backend；PostgreSQL 和 Redis 运行在 Docker 内部网络，不能直接暴露公网：

```text
客户端
  ├── https://431103.com       → CDN → 前端 OSS
  └── https://api.431103.com  → 服务器 Nginx → 127.0.0.1:4100 → Docker backend
                                                       ├→ PostgreSQL（Docker 内网）
                                                       └→ Redis（Docker 内网）
```

| 文件 | 用途 | 默认入口 |
|---|---|---|
| `dockers/docker-compose.yml` | 生产编排：postgres + redis + migrate + backend + seed；frontend 仅自托管备用模式 | 正式 `127.0.0.1:4100`（服务器 Nginx 反代）；备用模式 frontend 占宿主机 `:80` |
| `dockers/docker-compose.dev.yml` | 本地：redis + backend + frontend + migrate | `4100` / `5100` |
| `dockers/docker-compose.dev.yml --profile test` | 测试档（默认端口同开发，不能同起） | `4100` / `5100` |
| `dockers/*-compose.yml --profile build` | 使用 Node 镜像装依赖 + 构建，一次性 `run --rm` | — |
| `dockers/nginx.conf.template` | 前端 Nginx 配置模板（envsubst 渲染） | — |
| `dockers/healthcheck.js` | backend 容器就绪探针（挂 `/opt/huojue/`） | — |
| `dockers/backend.dockerignore` / `dockers/frontend.dockerignore` | 存档的 ignore 规则；当前无自定义镜像构建，不参与运行 | — |

> Docker 相关文件统一收在 `dockers/`。compose 以**编排文件所在目录**（`dockers/`）为项目目录解析相对路径，所以文件内挂载仓库根目录时写 `../backend`、`../frontend`、`../data`；执行命令时从仓库根加 `-f dockers/...`。`.env`（`POSTGRES_PASSWORD` 插值用）也按 compose 项目目录解析，实际指 `dockers/.env`，见 §3.1。

自托管 Docker 模式的 frontend 不运行 Vite preview，而是使用 `nginx:1.27-alpine`。当前正式 OSS 模式由部署者在本地完成生产构建并上传 `frontend/dist`；`431103.com` 绑定 CDN，CDN 回源到前端专用 OSS Bucket，构建使用根路径 `/`；API 使用 `https://api.431103.com`。用户上传和生成图片仍由后台 OSS 存储配置的 `publicBaseUrl` 提供。

### 1.1 OSS 静态资源发布（431103.com）

生产前端由 CDN 回源 OSS 静态网站提供，后端独立运行在现有 Docker 服务中。域名边界如下：

```text
https://431103.com       页面、JS、CSS、字体和前端静态资源（CDN → OSS）
https://api.431103.com  NestJS API、登录、任务、上传接口
```

前端专用 OSS Bucket 不与用户上传 / 模型生成素材共用。Bucket 根目录应与 `frontend/dist` 内容一一对应；CDN 的回源地址指向该 Bucket，回源 Host、HTTPS、缓存规则和自定义错误页由 CDN 配置。将 CDN 默认首页设为 `index.html`，并将前端路由的错误回源规则配置为返回 `index.html`，以支持 React Router；`/assets/*` 和 `/static/*` 的真实文件必须存在，否则应返回真实 404，不要把缺失的 JS/CSS 伪装成 HTML。

本地发布是正式操作路径：安装依赖、生产构建、上传 `frontend/dist`。生产构建将 API 地址编译为 `https://api.431103.com`，静态资源使用当前站点的 `/` 路径。发布脚本会为 HTML 设置 `no-cache`，为带 hash 的 `assets/*` 设置一年 immutable 缓存，其他静态文件设置一天缓存。仓库提供 `.github/workflows/deploy-frontend-oss.yml` 作为可选自动化发布方式，不改变“构建产物上传到 OSS、域名经 CDN 回源 OSS”的运行链路。

GitHub 仓库需要配置 production Environment：

| 类型 | 名称 | 值 |
|---|---|---|
| Secret | `OSS_ACCESS_KEY_ID` | 仅授权目标 Bucket 的 RAM AccessKey ID |
| Secret | `OSS_ACCESS_KEY_SECRET` | 对应 Secret |
| Variable | `OSS_BUCKET` | 绑定 `431103.com` 的前端专用 Bucket 名称 |

阿里云侧需要完成：前端 Bucket、`431103.com` 的 CDN 加速域名与 OSS 回源、HTTPS 证书、React Router 的错误回源规则、`api.431103.com` 到后端的 DNS/反向代理、API CORS（允许 `https://431103.com` 和 `https://www.431103.com`），以及 RAM 最小权限。不要把 AccessKey 或业务 OSS 凭据写进 `VITE_*` 变量。

手动发布前先构建，再执行：

```bash
npm --prefix frontend run build:prod
OSS_REGION=cn-guangzhou OSS_BUCKET=<绑定 431103.com 的前端静态桶> \
OSS_ACCESS_KEY_ID=<RAM AccessKey ID> OSS_ACCESS_KEY_SECRET=<RAM Secret> \
node scripts/publish-frontend-oss.mjs
```

发布顺序是先上传 hash 资源、再覆盖 `index.html`，然后按需刷新 CDN 的 HTML / 路由缓存；不要在生产前端 Bucket 上使用 `--prune`，除非确认该 Bucket 只承载当前 `dist` 镜像且没有其他版本对象。回滚时恢复上一版 `index.html` 并刷新对应 CDN 缓存即可，旧 hash 资源应保留。

> Node 版本固定 `node:26.14.0`（与 `.node-version` 一致），不用 `latest` 以免漂移。

校验编排结构（CI 门禁同名命令）：

```bash
npm run verify:compose
```

## 2. 本地开发与测试

```bash
# 1. 首次装依赖 + 构建（挂目录，产物落在宿主机 backend/、frontend/）
docker compose -f dockers/docker-compose.dev.yml --profile build run --rm backend-build
docker compose -f dockers/docker-compose.dev.yml --profile build run --rm frontend-build

# 2. 起容器
docker compose -f dockers/docker-compose.dev.yml up -d
docker compose -f dockers/docker-compose.dev.yml ps -a

# 3. 验收（dev 前端是 vite dev server，不提供 /healthz；就绪走 /api 代理到 backend）
curl -fsS http://127.0.0.1:5100/api/v1/health/ready
curl -fsS http://127.0.0.1:4100/api/v1/health/ready
```

测试档（默认端口与开发相同，需先停开发；并行请覆盖 `*_TEST_HOST_PORT`）：

```bash
docker compose -f dockers/docker-compose.dev.yml --profile build run --rm frontend-build  # 已含 build:test
docker compose -f dockers/docker-compose.dev.yml --profile test up -d
```

`backend-migrate` / `backend-migrate-test` 是一次性任务，成功退出码 0 后停住属正常。
数据落宿主机 `./data/dev`、`./data/test`（上传 + 备份 + 日志；开发 PostgreSQL 数据在 `./data/postgres-dev`），
`docker compose down` 不删；开发与测试各自独立，Redis 用 0 / 1 号库隔离。

改了源码后**只需重启**（本地前端跑 vite dev、后端跑 dist；后端改源码需重新 build）：

```bash
docker compose -f dockers/docker-compose.dev.yml --profile build run --rm backend-build
docker compose -f dockers/docker-compose.dev.yml up -d --force-recreate backend
```

npm registry 默认走 `https://registry.npmmirror.com`，可用 `NPM_REGISTRY` 覆盖。

## 3. 生产部署

### 3.1 准备配置

```bash
cp backend/.env.production.example backend/.env.production
chmod 600 backend/.env.production
```

至少填写并核对：

| 变量 | 要求 |
|---|---|
| `JWT_SECRET` | 强随机，不能为空；否则后端拒绝启动 |
| `ASSET_SIGNING_SECRET` | ≥ 32 字符；为空会让 `/uploads` 退化为公开 |
| `CORS_ORIGINS` | 线上 HTTPS 域名白名单，逗号分隔 |
| `PAYMENT_SECRET_KEY` | base64 的 32 字节密钥；支付通道凭据在后台「支付配置 → 收款设置」按通道配置（缺凭据发起支付返回 503） |
| `MODEL_SECRET_KEY` | 渠道凭证加密密钥（base64 32 字节）；留空用文件密钥 |

其余运行期配置走系统设置（后台「系统设置」页，落库即生效）：站点公网地址 `system.webBase`（邮件重置与 OAuth 链接）、限流开关与 `system.rateLimitTrustProxy`、异常告警 `system.errorWebhookUrl` 等。素材公网地址用后台存储配置 `publicBaseUrl`（模型网关访问上传 / 生成素材，不要填前端静态文件 CDN）。

数据库密码不写进 env 文件，用 shell 或 compose 项目目录（`dockers/`）下的 `.env` 提供给 compose：

```bash
printf 'POSTGRES_PASSWORD=%s\n' '<强密码>' > dockers/.env
chmod 600 dockers/.env
```

> compose 的 env 插值 `.env` 按**项目目录**（编排文件所在 `dockers/`）查找，不是仓库根。
> 旧部署把 `.env` 放在仓库根的，需要挪到 `dockers/.env`；否则 `POSTGRES_PASSWORD` 未设置、编排拒绝启动。
> `.gitignore` 已同时兜底仓库根与 `dockers/` 两层的 `.env`。
> backend 的 env 文件路径本身可用 `BACKEND_ENV_FILE` 覆盖（默认 `../backend/.env.production`，
> 见 compose 的 `env_file`）；`verify:compose` 就指向 `.env.production.example` 做结构校验。

`DATABASE_URL` / `REDIS_URL` / `UPLOAD_DIR` 等由 compose 覆盖成容器形态
（`postgres:5432`、`redis:6379`、`/app/*`），不需要在 env 文件里改成宿主机路径。

### 3.2 构建后端

后端构建服务挂项目目录，在 Docker 内执行 `npm ci && npm run build`，依赖与产物直接落在宿主机
`backend/`。宿主机不需装 Node。正式前端的本地构建与 OSS 发布是独立流程，不在这里执行：

```bash
docker compose -f dockers/docker-compose.yml --profile build run --rm backend-build
mkdir -p data/prod/uploads data/prod/backups data/prod/logs data/postgres data/redis-prod
```

后端 `npm run build` 内含 `prisma generate`（Prisma 7 产物在 `backend/src/generated`），
随整个 backend 目录挂载进运行容器。

### 3.3 数据库迁移、启动与验收

首次部署或包含 Prisma migration 的发布，先备份数据库，再启动编排。`migrate` 是一次性服务，
执行 `prisma migrate deploy`；只有迁移成功退出后，backend 才会启动。PostgreSQL 和 Redis
必须先健康，不能跳过迁移直接启动 backend：

```bash
# 先确认代码已构建，且 data/prod、data/postgres、data/redis-prod 已准备好
# 正式模式（前端走 OSS/CDN）：只起底座与 backend；服务器 Nginx 占宿主机 80，
# 不带服务名的 up -d 会连带启动 frontend 容器抢 80 端口
docker compose -f dockers/docker-compose.yml up -d postgres redis backend
# 自托管备用模式才起 frontend（见 §3.5）
docker compose -f dockers/docker-compose.yml ps -a

# 后端就绪探针和 API 只读冒烟
curl -fsS http://127.0.0.1:4100/api/v1/health/ready
curl -fsS https://api.431103.com/api/v1/capabilities
```

预期：`postgres`、`redis`、`backend` 为 `healthy`，`migrate` 退出码为 0。首次生产部署必须执行
`seed` profile；它会创建角色和后台管理员，并在日志中只输出一次生产管理员密码。重复执行安全幂等：

```bash
docker compose -f dockers/docker-compose.yml --profile seed run --rm seed
```

管理员初始密码只输出一次，请立即保存。

### 3.4 服务器 Nginx 与 API 域名

服务器 Nginx 只代理 API 域名。Docker Compose 将 backend 绑定到服务器回环地址
`127.0.0.1:4100`，PostgreSQL `5432` 和 Redis `6379` 也只绑定回环；公网防火墙只放行
`80/443`，不放行 `4100/5432/6379`。正式模式下宿主机 `80/443` 归服务器 Nginx，
**不要启动 compose 的 frontend 容器**（它默认占 `0.0.0.0:80`，会与服务器 Nginx 抢端口）；
需要该容器时见 §3.5 备用模式。

DNS 和证书准备完成后，Nginx 配置可按以下方式部署（证书路径按服务器实际位置调整）：

```nginx
server {
    listen 80;
    server_name api.431103.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.431103.com;

    ssl_certificate     /etc/letsencrypt/live/api.431103.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.431103.com/privkey.pem;
    client_max_body_size 25m;

    location / {
        proxy_pass http://127.0.0.1:4100;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

`proxy_pass` 不追加 `/api`，因为 backend 自身已经使用全局前缀 `/api/v1`；客户端请求
`https://api.431103.com/api/v1/...` 应原样转发到 backend。配置完成后执行 `nginx -t`
并 reload，再从公网验收：

```bash
curl -fsS https://api.431103.com/api/v1/health/ready
curl -fsS https://api.431103.com/api/v1/capabilities
```

### 3.5 Docker frontend 自托管备用模式

Docker 前端模式中，frontend 容器使用 Nginx 提供静态文件并代理 `/api`、`/uploads`，默认直接占用宿主机 80；backend、PostgreSQL、Redis 只绑定回环。若生产公网入口由外层反代提供，则把外层反代指向 frontend 的宿主机端口，不要再把 `/api`、`/uploads` 分流到 backend 端口，否则会绕过 frontend Nginx 的转发头和静态资源配置。

| 服务 | 宿主机 | 用途 |
|---|---|---|
| backend | `127.0.0.1:4100` | `/api`、`/uploads`、`/health` |
| frontend | `0.0.0.0:80`（可用 `FRONTEND_BIND_ADDR` / `FRONTEND_HOST_PORT` 覆盖） | 静态产物、`/api` 与 `/uploads` 反代 |
| postgres | `127.0.0.1:5432` | 仅本机运维（`pg_dump` 等） |
| redis | `127.0.0.1:6379` | 仅本机运维 |

前端容器内的 Nginx 已按路径分流。需要 HTTPS 时，由外层反代（Caddy / Nginx /
云负载均衡）终结 TLS，并将整个站点转发到 frontend：

```text
全部请求     → 127.0.0.1:80    （frontend Nginx 再按 /api、/uploads 分流）
```

外层反代片段示例（只转发到 frontend；转发头务必齐全）：

```nginx
server {
    listen 443 ssl;
    server_name 431103.com;
    client_max_body_size 25m;

    location / {
        proxy_pass http://127.0.0.1:80;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_read_timeout 3600s;      # SSE / 长任务
    }
}
```

限流是否信任转发 IP 只读后台系统设置 `system.rateLimitTrustProxy`：compose 里虽然仍写了
`RATE_LIMIT_TRUST_PROXY` 环境变量，但代码已不再读取它，必须去后台打开，否则按 IP 限流会把
所有请求算成反代机一个 IP；同时外层反代要像上面那样带全 `X-Forwarded-For` 等转发头。
`CORS_ORIGINS` 填对外 HTTPS 域名（同源部署时填同一域名即可）。

要改变监听地址或端口，用 `FRONTEND_BIND_ADDR` / `FRONTEND_HOST_PORT` /
`BACKEND_HOST_PORT` 覆盖：

```bash
FRONTEND_BIND_ADDR=0.0.0.0 FRONTEND_HOST_PORT=8080 \
  docker compose -f dockers/docker-compose.yml up -d
```

> Docker 生产前端不是 `vite preview`，而是 `nginx:1.27-alpine`。frontend Nginx 自带 SPA
> 回退和 `/api`、`/uploads` 代理；外层反代只负责 TLS 和把请求转给 frontend。

## 4. 数据、备份与恢复

业务数据在宿主机 `./data/prod/{uploads,backups,logs}`，底座数据在 `./data/postgres`、
`./data/redis-prod`。全部是宿主机目录，直接用宿主机工具备份。

优先用后台「数据备份」功能。冷备份 PG：

```bash
docker compose -f dockers/docker-compose.yml exec -T postgres \
  pg_dump -U huojue huojue_prod > data/prod/backups/huojue-$(date +%Y%m%d-%H%M%S).sql
```

恢复前先保留当前库的另一份备份，停服务后导入。备份必须复制到其他路径或对象存储，
**只放在同盘 `./data/` 无法抵御磁盘损坏**。

## 5. 升级与回滚

版本号与发布记录规范见 [`release.md`](release.md)。

```bash
# 1. 先备份（见上一节）
# 2. 拉取新代码，先备份数据库，再在 Docker 里重新构建后端
git pull
docker compose -f dockers/docker-compose.yml --profile build run --rm backend-build

# 3. 重启后端；migrate 会先跑，迁移失败时 backend 不会启动
docker compose -f dockers/docker-compose.yml up -d --force-recreate backend migrate

# 4. 验收后端
curl -fsS http://127.0.0.1:4100/api/v1/health/ready
curl -fsS https://api.431103.com/api/v1/capabilities
```

回滚代码只回滚应用，**不会回滚已执行的表结构变更**。结构变更由 `prisma/migrations`
管理，没有自动 down migration；不可逆变更必须先备份并在维护窗口验证恢复路径。

## 6. 日常运维

```bash
# 状态与日志
docker compose -f dockers/docker-compose.yml ps -a
docker compose -f dockers/docker-compose.yml logs -f --tail=200 backend

# 单独重跑建表（幂等）
docker compose -f dockers/docker-compose.yml run --rm migrate

# 重启应用（保留数据）
docker compose -f dockers/docker-compose.yml restart backend frontend

# 停止（保留容器与数据）
docker compose -f dockers/docker-compose.yml stop
```

应用层日志同时落宿主机 `LOG_DIR`（`./data/prod/logs`）并按天轮转，
容器日志由 `json-file` 驱动轮转，单文件 10 MB、保留 5 份。

## 7. 排障清单

| 症状 | 先查 |
|---|---|
| `compose config` 报 `POSTGRES_PASSWORD` 未设置 | 未导出变量或 `dockers/.env` 缺失；占位值仅用于 `verify:compose` |
| backend 起不来 / 找不到 dist | 是否跑过 `--profile build run --rm backend-build`；`./backend/dist` 是否存在 |
| Prisma client 报错 | build 服务是否跑过 `prisma generate`；`backend/src/generated` 是否随 src 挂载 |
| 线上 `/api` 502 或 404 | Docker 模式检查外层反代是否指向 frontend、frontend 是否 healthy、backend 是否 healthy；OSS 模式检查 `api.431103.com` 反代与 CORS |
| 子页面刷新 404 | 外层反代 `location /` 是否回退到 `index.html`；frontend 容器是否 healthy |
| 上传图 403/404 | `ASSET_SIGNING_SECRET`、后台存储配置 `publicBaseUrl`、`UPLOAD_DIR` 挂载与权限；反代是否分流 `/uploads` |
| 权限 EACCES | 宿主机 `./data/**` 目录属主是否对容器用户（node，uid 1000）可写 |

## 8. 已知边界

- 业务代码与数据靠 bind mount，**路径不能改**：改挂载点须同步 compose、文档与部署脚本。
- 构建依赖宿主机有源码：`backend-build` / `frontend-build` 把源码挂进容器、产物写回宿主机；部署前必须先跑构建服务。
- 镜像就是官方 node / postgres / redis 运行时（连依赖都在宿主机 `node_modules`），脱离宿主机项目目录无法独立运行 —— 这是「代码不进镜像」的必然结果。
- 生产 PostgreSQL 由编排内单实例提供；多副本需换外部托管 PG 并改 `DATABASE_URL`。
- 编排不生成或续期 TLS 证书，证书与域名由宿主机外层反代管理。
- 密钥通过受控 env 文件 / shell 注入；更高安全等级应改用云密钥管理。
- 当前未配置自动镜像漏洞扫描、SBOM 与签名；应纳入 CI/CD 发布流程。
