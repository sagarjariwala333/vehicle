import { initializeDatabase } from './lib/database';

async function main(): Promise<void> {
  console.log('🚀 Starting Vehicle Management System...');

  // Initialize database connection
  await initializeDatabase();

  console.log('🎉 Application started successfully!');
}

// Start the application
main().catch((error) => {
  console.error('💥 Application failed to start:', error);
  process.exit(1);
});
