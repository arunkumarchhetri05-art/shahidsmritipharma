import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL || '';

console.log('Database URL:', databaseUrl);

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: {
    rejectUnauthorized: false
  }
});

const testConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('Database connected successfully!');
    
    // Test a simple query
    const result = await client.query('SELECT version()');
    console.log('Database version:', result.rows[0].version);
    
    client.release();
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Database connection failed:', err);
    await pool.end();
    process.exit(1);
  }
};

testConnection();