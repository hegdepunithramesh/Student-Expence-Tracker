import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../utils/db.js';

const runMigrations = async () => {
  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const schemaPath = path.resolve(__dirname, '../../COMPLETE_DATABASE_WITH_BUDGET_REFUND.sql');

    console.log('Applying schema:', path.basename(schemaPath));
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    await db.query(schemaSQL);

    console.log('Database schema applied successfully');
  } catch (error) {
    console.error('Error running migrations:', error);
    process.exit(1);
  }
};

runMigrations(); 