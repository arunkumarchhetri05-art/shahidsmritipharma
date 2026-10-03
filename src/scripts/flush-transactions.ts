import { flushOperationalData } from '@/lib/db/reset-data';
import { pool } from '@/lib/db';

async function main() {
  console.log('====================================================');
  console.log('Starting Transactional Data Flush & Sequence Reset...');
  console.log('Preserving: Master Items, Categories, Company Info, Chart of Accounts');
  console.log('====================================================\n');

  try {
    const summary = await flushOperationalData();

    console.log('✓ Successfully flushed operational records:');
    console.table(summary.deletedRecords);

    console.log('\n✓ Preserved Master Records:');
    console.table(summary.preservedRecords);

    console.log('\n✓ Restarted PostgreSQL Sequences to 1:');
    console.log(summary.restartedSequences.join(', '));

    console.log('\n✓ Reset Counters to 1:');
    console.table(summary.resetCounters);

    console.log('\n====================================================');
    console.log('Database is now clean and ready for smooth testing!');
    console.log('Next Bill Number will be 1, Next PO Number will be 1.');
    console.log('====================================================');
  } catch (error) {
    console.error('Data flush failed:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
