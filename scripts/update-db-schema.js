/**
 * Custom migration script to update the database schema with new columns
 */
import pg from 'pg';
const { Pool } = pg;

async function main() {
  // Create a new PostgreSQL client
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Connecting to database...');
    await pool.connect();
    console.log('Connected to database');

    // Add migration: Add contact method fields to scheduled_meetings
    console.log('Starting migration for scheduled_meetings...');

    // Check if contact_method column exists
    const checkColumnResult = await pool.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'scheduled_meetings' AND column_name = 'contact_method';
    `);

    if (checkColumnResult.rows.length === 0) {
      console.log('Adding contact_method column to scheduled_meetings...');
      await pool.query(`
        ALTER TABLE scheduled_meetings 
        ADD COLUMN IF NOT EXISTS contact_method TEXT NOT NULL DEFAULT 'phone';
      `);
      console.log('Added contact_method column');
    } else {
      console.log('contact_method column already exists');
    }

    // Check if meeting_link column exists
    const checkLinkResult = await pool.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'scheduled_meetings' AND column_name = 'meeting_link';
    `);

    if (checkLinkResult.rows.length === 0) {
      console.log('Adding meeting_link column to scheduled_meetings...');
      await pool.query(`
        ALTER TABLE scheduled_meetings 
        ADD COLUMN IF NOT EXISTS meeting_link TEXT;
      `);
      console.log('Added meeting_link column');
    } else {
      console.log('meeting_link column already exists');
    }

    console.log('Migration completed successfully');
  } catch (error) {
    console.error('Error during migration:', error);
    throw error;
  } finally {
    await pool.end();
    console.log('Database connection closed');
  }
}

main()
  .then(() => {
    console.log('Migration script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration script failed:', error);
    process.exit(1);
  });