import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
const { Pool } = pg;
import * as schema from '@shared/schema';

// Create a PostgreSQL connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Important for connections to services like Neon or hosted PostgreSQL
  }
});

// Create a drizzle client with the schema
export const db = drizzle(pool, { schema });

// Export the pool for use in other parts of the application
export { pool };