import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { AsyncLocalStorage } from 'async_hooks';
import dns from 'dns';

// Ensure .env from backend folder is loaded regardless of current working directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const transactionStore = new AsyncLocalStorage();
const databaseUrl = process.env.DATABASE_URL?.trim();
const shouldUseSsl = process.env.DB_SSL === 'true' || (process.env.DB_HOST && /supabase|neon|render|railway|aiven/i.test(process.env.DB_HOST));
const isNetworkTimeoutError = (error) => ['ETIMEDOUT', 'EHOSTUNREACH', 'ENETUNREACH', 'ECONNREFUSED'].includes(error?.code);
const resolveHostToIp = async (hostname) => {
    if (!hostname) {
        return null;
    }

    if (/^\[?[0-9a-f:]+\]?$/i.test(hostname)) {
        return hostname.replace(/^\[(.*)\]$/, '$1');
    }

    try {
        const ipv6Records = await dns.promises.resolve6(hostname);
        if (ipv6Records.length > 0) {
            return ipv6Records[0];
        }
    } catch (ipv6Error) {
        // Fall through to IPv4 lookup.
    }

    try {
        const ipv4Records = await dns.promises.resolve4(hostname);
        if (ipv4Records.length > 0) {
            return ipv4Records[0];
        }
    } catch (ipv4Error) {
        throw ipv4Error;
    }

    return null;
};

const buildPoolConfig = async (connectionUrl, { allowPoolerFallback = true } = {}) => {
    const parsedUrl = new URL(connectionUrl);
    const resolvedHost = await resolveHostToIp(parsedUrl.hostname);
    const normalizedPassword = (() => {
        try {
            return decodeURIComponent(parsedUrl.password);
        } catch {
            return parsedUrl.password;
        }
    })();

    return {
        host: resolvedHost || parsedUrl.hostname,
        port: Number(parsedUrl.port || 5432),
        user: parsedUrl.username || process.env.DB_USER || 'postgres',
        password: normalizedPassword || process.env.DB_PASSWORD,
        database: parsedUrl.pathname ? parsedUrl.pathname.replace(/^\//, '') : (process.env.DB_NAME || 'postgres'),
        max: 10,
        connectionTimeoutMillis: 10000,
        ssl: shouldUseSsl ? { rejectUnauthorized: false } : undefined,
        allowPoolerFallback,
        sourceHost: parsedUrl.hostname
    };
};

const buildSupabasePoolerConfig = async (poolConfig) => {
    const hostMatch = poolConfig.sourceHost?.match(/^db\.([^.]+)\.supabase\.co$/i);

    if (!hostMatch) {
        return null;
    }

    const projectRef = hostMatch[1];
    const poolerHost = `aws-0-${projectRef}.pooler.supabase.com`;
    const resolvedPoolerHost = await resolveHostToIp(poolerHost);

    return {
        host: resolvedPoolerHost || poolerHost,
        port: 6543,
        user: `${poolConfig.user}.${projectRef}`,
        password: poolConfig.password,
        database: poolConfig.database,
        max: poolConfig.max,
        ssl: poolConfig.ssl,
        allowPoolerFallback: false,
        sourceHost: poolConfig.sourceHost
    };
};

const createPool = async () => {
    if (databaseUrl) {
        const primaryConfig = await buildPoolConfig(databaseUrl);

        try {
            return new Pool(primaryConfig);
        } catch (error) {
            if (primaryConfig.allowPoolerFallback && isNetworkTimeoutError(error)) {
                const poolerConfig = await buildSupabasePoolerConfig(primaryConfig);

                if (poolerConfig) {
                    return new Pool(poolerConfig);
                }
            }

            throw error;
        }
    }

    const host = process.env.DB_HOST || 'localhost';
    const resolvedHost = await resolveHostToIp(host);

    return new Pool({
        host: resolvedHost || host,
        port: Number(process.env.DB_PORT || 5432),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME || 'expense_tracker_db',
        max: 10,
        ssl: shouldUseSsl ? { rejectUnauthorized: false } : undefined
    });
};

const pool = await createPool();

const normalizeSql = (sql) => {
    let normalized = sql.replace(/`/g, '');
    let placeholderIndex = 1;
    let inSingleQuote = false;
    let result = '';

    for (let index = 0; index < normalized.length; index += 1) {
        const character = normalized[index];
        const nextCharacter = normalized[index + 1];

        if (character === "'") {
            result += character;
            if (inSingleQuote && nextCharacter === "'") {
                result += nextCharacter;
                index += 1;
            } else {
                inSingleQuote = !inSingleQuote;
            }
            continue;
        }

        if (character === '?' && !inSingleQuote) {
            result += `$${placeholderIndex}`;
            placeholderIndex += 1;
            continue;
        }

        result += character;
    }

    return result;
};

const inferInsertId = (row) => {
    if (!row || typeof row !== 'object') {
        return undefined;
    }

    const preferredKeys = ['id'];
    const rowKeys = Object.keys(row);

    for (const key of preferredKeys) {
        if (Object.prototype.hasOwnProperty.call(row, key)) {
            return row[key];
        }
    }

    const idKey = rowKeys.find((key) => key.endsWith('_id'));
    return idKey ? row[idKey] : undefined;
};

const formatResult = (sql, result) => {
    const trimmedSql = sql.trim().replace(/;$/, '');
    const command = (result.command || '').toUpperCase();

    if (/^(SELECT|WITH|SHOW|VALUES)/i.test(trimmedSql)) {
        return [result.rows, result.fields];
    }

    if (command === 'INSERT') {
        const insertedRow = result.rows && result.rows.length > 0 ? result.rows[0] : null;
        return [{
            insertId: inferInsertId(insertedRow),
            affectedRows: result.rowCount,
            rowCount: result.rowCount,
            rows: result.rows || []
        }, result.fields];
    }

    if (command === 'UPDATE' || command === 'DELETE') {
        return [{
            affectedRows: result.rowCount,
            rowCount: result.rowCount,
            rows: result.rows || []
        }, result.fields];
    }

    return [result.rows, result.fields];
};

const runQuery = async (sql, params = []) => {
    const normalizedSql = normalizeSql(sql);
    const trimmedSql = normalizedSql.trim().replace(/;$/, '');
    const upperSql = trimmedSql.toUpperCase();
    const store = transactionStore.getStore();

    if (upperSql === 'START TRANSACTION' || upperSql === 'BEGIN') {
        if (store?.client) {
            return [[], []];
        }

        const client = await pool.connect();
        await client.query('BEGIN');
        transactionStore.enterWith({ client });
        return [[], []];
    }

    if (upperSql === 'COMMIT' || upperSql === 'ROLLBACK') {
        const client = store?.client;

        if (!client) {
            return [[], []];
        }

        try {
            await client.query(upperSql);
        } finally {
            client.release();
            transactionStore.enterWith({ client: null });
        }

        return [[], []];
    }

    const executionSql = /^\s*INSERT\b/i.test(trimmedSql) && !/\bRETURNING\b/i.test(trimmedSql)
        ? `${trimmedSql} RETURNING *`
        : trimmedSql;

    const executionTarget = store?.client || pool;
    const result = await executionTarget.query(executionSql, params);
    return formatResult(executionSql, result);
};

const db = {
    query: runQuery,
    execute: runQuery,
    end: () => pool.end(),
    getConnection: async () => pool.connect()
};

pool.on('error', (error) => {
    console.error('⚠ Unexpected PostgreSQL pool error:', error.message);
});

// Test database connection (non-blocking)
runQuery('SELECT 1')
    .then(() => {
        console.log('✓ Database connected successfully');
    })
    .catch((error) => {
        console.error('⚠ Warning: Database connection failed:', error.message);
        console.error('⚠ Server will start, but database operations will fail until connection is established.');
        console.error('⚠ Please check your PostgreSQL/Supabase configuration.');
    });

export default db;