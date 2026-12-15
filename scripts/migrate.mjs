import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from '@neondatabase/serverless';

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL_UNPOOLED или DATABASE_URL не задан');
  process.exit(1);
}

const pool = new Pool({ connectionString });
const client = await pool.connect();

try {
  await client.query(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `);

  const { rows: appliedRows } = await client.query('select name from schema_migrations');
  const applied = new Set(appliedRows.map((row) => row.name));

  const migrationsDir = path.resolve('db/migrations');
  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  let count = 0;
  for (const file of files) {
    if (applied.has(file)) continue;

    const sqlText = await readFile(path.join(migrationsDir, file), 'utf8');
    await client.query('begin');
    try {
      await client.query(sqlText);
      await client.query('insert into schema_migrations (name) values ($1)', [file]);
      await client.query('commit');
      console.log(`Применена миграция: ${file}`);
      count += 1;
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
  }

  if (count === 0) {
    console.log('Миграции актуальны');
  }

  if (process.argv.includes('--seed')) {
    const { rows } = await client.query('select count(*)::int as cnt from categories');
    if (rows[0].cnt === 0) {
      const seedSql = await readFile(path.resolve('db/seed.sql'), 'utf8');
      await client.query('begin');
      try {
        await client.query(seedSql);
        await client.query('commit');
        console.log('Тестовые данные добавлены');
      } catch (error) {
        await client.query('rollback');
        throw error;
      }
    } else {
      console.log('Тестовые данные уже есть, пропуск seed');
    }
  }
} finally {
  client.release();
  await pool.end();
}
