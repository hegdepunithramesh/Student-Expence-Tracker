import fs from 'fs';
import path from 'path';
import db from '../utils/db.js';

const runMigrations = async () => {
  try {
    const migrationsDir = path.join(process.cwd(), 'db', 'migrations');
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

    for (const file of files) {
      const migrationPath = path.join(migrationsDir, file);
      console.log('Applying migration:', file);
      const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
      await db.query(migrationSQL);
    }

    console.log('All migrations applied successfully');
  } catch (error) {
    console.error('Error running migrations:', error);
    process.exit(1);
  }
};

runMigrations(); 