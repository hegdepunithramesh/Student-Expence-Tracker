import dotenv from 'dotenv';
import db from './utils/db.js';

dotenv.config();

const config = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'root',
    database: process.env.DB_NAME || 'expense_tracker_db'
};

async function testConnection() {
    console.log('\n========================================');
    console.log('  Database Connection Test');
    console.log('========================================\n');
    
    console.log('Configuration:');
    console.log(`  Host: ${config.host}:${config.port}`);
    console.log(`  User: ${config.user}`);
    console.log(`  Database: ${config.database}`);
    console.log('');

    try {
        console.log('[1] Testing PostgreSQL connection...');
        const [connectionInfo] = await db.query('SELECT current_database() AS database_name, current_user AS user_name');
        console.log(`✓ Connected to database successfully: ${connectionInfo[0].database_name} (user: ${connectionInfo[0].user_name})\n`);

        console.log('[2] Checking Tables...');
        const [tables] = await db.query(`
            SELECT tablename
            FROM pg_tables
            WHERE schemaname = 'public'
            ORDER BY tablename
        `);
        
        if (tables.length === 0) {
            console.log('✗ No tables found in database');
            console.log('  Run migrations to create tables\n');
        } else {
            console.log(`✓ Found ${tables.length} tables:`);
            tables.forEach(table => {
                console.log(`  - ${table.tablename}`);
            });
            console.log('');
        }

        console.log('[3] Checking Users Table...');
        try {
            const [users] = await db.query('SELECT COUNT(*) AS count FROM users');
            console.log(`✓ Users table exists with ${users[0].count} users\n`);
        } catch (error) {
            console.log('✗ Users table check failed:', error.message, '\n');
        }

        console.log('========================================');
        console.log('  ✓ Database Connection: SUCCESS');
        console.log('========================================\n');
        
        process.exit(0);

    } catch (error) {
        console.error('\n✗ Connection Failed!');
        console.error('Error:', error.message);
        console.error('\nPossible solutions:');
        console.error('  1. Check if PostgreSQL/Supabase is reachable');
        console.error('  2. Verify username and password');
        console.error('  3. Ensure the database name and SSL settings are correct');
        console.error('  4. Check firewall settings\n');
        process.exit(1);
    }
}

testConnection();
