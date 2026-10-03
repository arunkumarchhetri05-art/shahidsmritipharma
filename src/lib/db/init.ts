import { testConnection, initializeTables } from '@/lib/db';
import { initializeSampleMedicines } from '@/lib/db/medicines';
import { initializeCompanyInfo } from '@/lib/db/company';

export const initializeDatabase = async () => {
  try {
    console.log('Initializing database...');
    
    // Test database connection
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Failed to connect to database');
    }
    
    // Initialize tables
    await initializeTables();
    
    // Initialize sample data only in local development
    if (process.env.NODE_ENV === 'development') {
      await initializeSampleMedicines();
    } else {
      console.log('Production environment detected: Skipping sample medicines auto-seeding.');
    }
    await initializeCompanyInfo();
    
    console.log('Database initialized successfully!');
  } catch (err) {
    console.error('Error initializing database:', err);
    throw err;
  }
};