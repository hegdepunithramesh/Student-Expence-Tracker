import db from '../utils/db.js';

const list = async () => {
  try {
    const [rows] = await db.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);
    console.log(rows.map(row => row.tablename));
    process.exit(0);
  } catch (err) {
    console.error('Error listing tables:', err);
    process.exit(1);
  }
};

list();
