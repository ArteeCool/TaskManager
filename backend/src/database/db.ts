import pg from "pg";

let pool: pg.Pool;

export const dbInit = async () => {
    const dbConnectionData = {
        host: process.env.POSTGRES_HOST,
        port: Number(process.env.POSTGRES_PORT) || 5432,
        user: process.env.POSTGRES_USER,
        password: process.env.POSTGRES_PASSWORD,
        database: process.env.POSTGRES_DB,
    };

    pool = new pg.Pool(dbConnectionData);

    pool.on("error", (err, client) => {
        console.error("Unexpected Postgres pool error:", err);
    });

    await runMigrations();
};

// Idempotent schema updates for databases created before these features existed.
const runMigrations = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS tags (
            id SERIAL PRIMARY KEY,
            board_id INT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
            name VARCHAR(50) NOT NULL,
            color VARCHAR(20) NOT NULL DEFAULT '#6366f1',
            created_at TIMESTAMP DEFAULT NOW(),
            UNIQUE (board_id, name)
        );

        CREATE TABLE IF NOT EXISTS task_tags (
            task_id INT REFERENCES tasks(id) ON DELETE CASCADE,
            tag_id INT REFERENCES tags(id) ON DELETE CASCADE,
            PRIMARY KEY (task_id, tag_id)
        );

        ALTER TABLE comments ADD COLUMN IF NOT EXISTS images TEXT[] NOT NULL DEFAULT '{}';
    `);
};

export const queryDB = async (query: string, values?: any) => {
    if (!pool) throw new Error("Database pool not initialized");

    try {
        return await pool.query(query, values);
    } catch (err) {
        console.error("Query error:", err);
        throw err;
    }
};

export const disconnectDB = async () => {
    if (pool) {
        await pool.end();
        console.log("Database pool closed");
    }
};
