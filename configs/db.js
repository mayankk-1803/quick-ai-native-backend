import { neon } from "@neondatabase/serverless";

/**
 * Neon PostgreSQL client
 * Uses DATABASE_URL from .env
 */
const sql = neon(process.env.DATABASE_URL);

export default sql;
