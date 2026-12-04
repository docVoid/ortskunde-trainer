import pg from "pg";
import type { SqlClient } from "./sqlClient";

type Queryable = Pick<pg.Pool, "query">;

function queriesOn(target: Queryable): Pick<SqlClient, "query" | "execute"> {
  return {
    async query<Row>(text: string, params: readonly unknown[] = []) {
      const result = await target.query(text, [...params]);
      return result.rows as Row[];
    },
    async execute(script: string) {
      await target.query(script);
    },
  };
}

function transactionClient(connection: pg.PoolClient): SqlClient {
  const client: SqlClient = {
    ...queriesOn(connection),
    transaction: (work) => work(client),
  };
  return client;
}

export function createPgClient(connectionString: string): SqlClient {
  const pool = new pg.Pool({ connectionString });
  return {
    ...queriesOn(pool),
    async transaction(work) {
      const connection = await pool.connect();
      try {
        await connection.query("begin");
        const result = await work(transactionClient(connection));
        await connection.query("commit");
        return result;
      } catch (error) {
        await connection.query("rollback");
        throw error;
      } finally {
        connection.release();
      }
    },
  };
}
