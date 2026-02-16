import mysql from 'mysql2/promise';

// Database configuration
const config = {
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'Punith@875',
    database: 'student_expense_tracker',
    multipleStatements: true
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
        console.log('[1] Testing MySQL Connection...');
        const connection = await mysql.createConnection({
            host: config.host,
            port: config.port,
            user: config.user,
            password: config.password
        });
        console.log('✓ MySQL Server connected successfully!\n');

        console.log('[2] Checking Database...');
        const [databases] = await connection.query(
            `SHOW DATABASES LIKE '${config.database}'`
        );
        
        if (databases.length === 0) {
            console.log(`✗ Database '${config.database}' does NOT exist!`);
            console.log('  Run: setup_database.bat to create it\n');
            await connection.end();
            process.exit(1);
        }
        
        console.log(`✓ Database '${config.database}' exists!\n`);
        await connection.end();

        console.log('[3] Testing Database Connection...');
        const dbConnection = await mysql.createConnection(config);
        console.log('✓ Connected to database successfully!\n');

        console.log('[4] Checking Tables...');
        const [tables] = await dbConnection.query('SHOW TABLES');
        
        if (tables.length === 0) {
            console.log('✗ No tables found in database');
            console.log('  Run migrations to create tables\n');
        } else {
            console.log(`✓ Found ${tables.length} tables:`);
            tables.forEach(table => {
                const tableName = Object.values(table)[0];
                console.log(`  - ${tableName}`);
            });
            console.log('');
        }

        console.log('[5] Checking Users Table...');
        try {
            const [users] = await dbConnection.query('SELECT COUNT(*) as count FROM users');
            console.log(`✓ Users table exists with ${users[0].count} users\n`);
        } catch (error) {
            console.log('✗ Users table check failed:', error.message, '\n');
        }

        await dbConnection.end();

        console.log('========================================');
        console.log('  ✓ Database Connection: SUCCESS');
        console.log('========================================\n');
        
        process.exit(0);

    } catch (error) {
        console.error('\n✗ Connection Failed!');
        console.error('Error:', error.message);
        console.error('\nPossible solutions:');
        console.error('  1. Check if MySQL is running');
        console.error('  2. Verify username and password');
        console.error('  3. Ensure database exists (run setup_database.bat)');
        console.error('  4. Check firewall settings\n');
        process.exit(1);
    }
}

testConnection();
