import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/schema/*',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || 'postgresql://localhost:5432/aibos',
  },
  verbose: true,
  strict: true,
  migrations: {
    table: 'drizzle_migrations',
  },
});
