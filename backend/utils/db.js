import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Ensure .env from backend folder is loaded regardless of current working directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'expense_tracker_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true,
    ssl: process.env.DB_HOST && process.env.DB_HOST.includes('aivencloud') ? {
        rejectUnauthorized: true
    } : undefined
});

// Test database connection (non-blocking)
const testConnection = async () => {
    try {
        const connection = await pool.getConnection();
        console.log('✓ Database connected successfully');
        connection.release();
    } catch (error) {
        console.error('⚠ Warning: Database connection failed:', error.message);
        console.error('⚠ Server will start, but database operations will fail until connection is established.');
        console.error('⚠ Please check your database configuration and ensure MySQL is running.');
        // Don't exit - allow server to start even if DB is not available
    }
};

// Test connection asynchronously without blocking server startup
testConnection();

export default pool;