import 'dotenv/config';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { after, describe, it } from 'node:test';
import { parse } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaRepository } from '../src/prisma-repository.js';
import { assertSafeDatabaseTargets } from './helpers/database-target-safety.js';

const databaseUrl = process.env.DATABASE_URL;
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl || !testDatabaseUrl) {
  throw new Error('Set TEST_DATABASE_URL to a disposable PostgreSQL database before running database integration tests.');
}

const productionEnvPath = resolve(process.cwd(), '.env');
const productionDatabaseUrl = parse(readFileSync(productionEnvPath)).DATABASE_URL;
if (!productionDatabaseUrl) {
  throw new Error('Could not verify the production database target; refusing database integration tests.');
}
assertSafeDatabaseTargets(databaseUrl, testDatabaseUrl, productionDatabaseUrl);

const prisma = new PrismaClient({ datasourceUrl: testDatabaseUrl });
const repository = new PrismaRepository(prisma);

after(async () => {
  await prisma.$disconnect();
});

describe('Prisma repository integration', () => {
  it('creates, reads and updates a user and profile using the migrated schema', async () => {
    const phone = `integration-test-${randomUUID()}`;

    try {
      const created = await repository.createUser(phone, 'donor');
      assert.equal(created.phone, phone);
      assert.deepEqual(created.roles, ['donor']);
      assert.equal(created.profile.language, 'en');

      const loaded = await repository.getUserByPhone(phone);
      assert.equal(loaded?.id, created.id);

      const updated = await repository.updateProfile(created.id, {
        name: 'Database Integration Test',
        city: 'Jabalpur',
        language: 'hi',
      });
      assert.equal(updated.profile.name, 'Database Integration Test');
      assert.equal(updated.profile.city, 'Jabalpur');
      assert.equal(updated.profile.language, 'hi');

      const roles = await repository.setUserRoles(created.id, ['donor', 'seeker', 'donor']);
      assert.deepEqual(roles?.roles, ['donor', 'seeker']);
    } finally {
      await prisma.user.deleteMany({ where: { phone } });
    }
  });
});
