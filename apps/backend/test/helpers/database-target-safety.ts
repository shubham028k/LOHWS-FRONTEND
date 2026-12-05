function databaseTarget(connectionString: string) {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error('Database integration URLs must be valid PostgreSQL URLs.');
  }
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('Database integration URLs must use PostgreSQL.');
  }

  const host = url.hostname.toLowerCase().replace(/-pooler(?=\.|$)/, '');
  const port = url.port || '5432';
  const database = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  const schema = url.searchParams.get('schema') ?? 'public';
  if (!host || !database) {
    throw new Error('Database integration URLs must include a host and database name.');
  }
  return `${host}|${port}|${database}|${schema}`;
}

export function assertSafeDatabaseTargets(
  databaseUrl: string,
  testDatabaseUrl: string,
  productionDatabaseUrl: string,
) {
  const databaseTargetKey = databaseTarget(databaseUrl);
  const testDatabaseTargetKey = databaseTarget(testDatabaseUrl);
  const productionDatabaseTargetKey = databaseTarget(productionDatabaseUrl);

  if (databaseTargetKey !== testDatabaseTargetKey) {
    throw new Error('DATABASE_URL and TEST_DATABASE_URL must target the same staging database.');
  }
  if (testDatabaseTargetKey === productionDatabaseTargetKey) {
    throw new Error('Refusing database integration tests because TEST_DATABASE_URL targets production.');
  }
}
