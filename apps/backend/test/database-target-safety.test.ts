import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assertSafeDatabaseTargets } from './helpers/database-target-safety.js';

describe('database integration target safety', () => {
  it('allows matching staging targets that differ from production', () => {
    const stagingUrl = 'postgresql://localhost:5432/lohws_staging?schema=public';
    const productionUrl = 'postgresql://localhost:5432/lohws_production?schema=public';

    assert.doesNotThrow(() => assertSafeDatabaseTargets(stagingUrl, stagingUrl, productionUrl));
  });

  it('treats direct and pooled Neon endpoints as the same host', () => {
    const directUrl = 'postgresql://ep-project.example.test:5432/lohws';
    const pooledUrl = 'postgresql://ep-project-pooler.example.test:5432/lohws';
    const productionUrl = 'postgresql://ep-production.example.test:5432/lohws';

    assert.doesNotThrow(() => assertSafeDatabaseTargets(directUrl, pooledUrl, productionUrl));
  });

  it('rejects a test target that matches production', () => {
    const productionUrl = 'postgresql://localhost:5432/lohws_production?schema=public';

    assert.throws(
      () => assertSafeDatabaseTargets(productionUrl, productionUrl, productionUrl),
      /TEST_DATABASE_URL targets production/,
    );
  });

  it('rejects different runtime and test targets', () => {
    const databaseUrl = 'postgresql://localhost:5432/lohws_staging';
    const testDatabaseUrl = 'postgresql://localhost:5432/other_database';
    const productionUrl = 'postgresql://localhost:5432/lohws_production';

    assert.throws(
      () => assertSafeDatabaseTargets(databaseUrl, testDatabaseUrl, productionUrl),
      /must target the same staging database/,
    );
  });
});
