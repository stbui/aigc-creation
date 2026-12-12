import { createPrismaClient } from '../src/prisma/create-prisma-client';
(async () => {
  const p = createPrismaClient(process.env.DATABASE_URL!);
  const rows = await p.$queryRawUnsafe<any[]>("select backend, active, \"updatedBy\", \"updatedAt\", length(\"configCipher\") as len from \"StorageConfig\"");
  for (const r of rows) console.log(JSON.stringify(r));
  await p.$disconnect();
})().catch(e => { console.error(e.message); process.exit(1); });
