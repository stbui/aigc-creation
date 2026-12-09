import { spawnSync } from 'node:child_process';

const docker = spawnSync('docker', ['compose', 'version'], { stdio: 'ignore' });
if (docker.error || docker.status !== 0) {
  console.error('无法执行 docker compose，请先安装 Docker Engine 与 Compose v2。');
  process.exit(1);
}

// 两个编排都是完整应用编排（代码与数据从宿主机 bind mount，不进镜像/卷）。
// 构建也由 Docker 完成（--profile build 的一次性服务）。
// 生产编排的 POSTGRES_PASSWORD 用占位值注入，只为结构校验，不连库。
const checks = [
  {
    label: '本地开发编排',
    args: ['-f', 'dockers/docker-compose.dev.yml', 'config', '--quiet'],
  },
  {
    label: '本地测试编排',
    args: ['-f', 'dockers/docker-compose.dev.yml', '--profile', 'test', 'config', '--quiet'],
  },
  {
    label: '本地构建编排',
    args: ['-f', 'dockers/docker-compose.dev.yml', '--profile', 'build', 'config', '--quiet'],
  },
  {
    label: '生产编排',
    args: ['-f', 'dockers/docker-compose.yml', 'config', '--quiet'],
    env: {
      POSTGRES_PASSWORD: 'verify-only-placeholder',
      BACKEND_ENV_FILE: '../backend/.env.production.example',
    },
  },
  {
    label: '生产构建编排',
    args: ['-f', 'dockers/docker-compose.yml', '--profile', 'build', 'config', '--quiet'],
    env: {
      POSTGRES_PASSWORD: 'verify-only-placeholder',
      BACKEND_ENV_FILE: '../backend/.env.production.example',
    },
  },
];

for (const check of checks) {
  const result = spawnSync('docker', ['compose', ...check.args], {
    stdio: 'inherit',
    env: { ...process.env, ...check.env },
  });
  if (result.error || result.status !== 0) {
    console.error(`✗ ${check.label}校验失败`);
    process.exit(result.status || 1);
  }
  console.log(`✓ ${check.label}`);
}

console.log('Compose 配置校验通过 ✓');
