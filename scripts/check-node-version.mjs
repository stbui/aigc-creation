import { readFileSync } from 'node:fs';

const required = readFileSync(new URL('../.node-version', import.meta.url), 'utf8').trim();

if (process.versions.node !== required) {
  console.error(`需要 Node ${required}，当前为 ${process.versions.node}`);
  process.exit(1);
}

console.log(`Node ${process.versions.node} ✓`);
