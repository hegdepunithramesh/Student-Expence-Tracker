import db from '../utils/db.js';

const list = async () => {
  try {
    const [rows] = await db.query('SHOW TABLES');
    console.log(rows);
    process.exit(0);
  } catch (err) {
    console.error('Error listing tables:', err);
    process.exit(1);
  }
};

list();
