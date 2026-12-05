export interface SqlClient {
  query<Row>(text: string, params?: readonly unknown[]): Promise<Row[]>;
  execute(script: string): Promise<void>;
  transaction<T>(work: (client: SqlClient) => Promise<T>): Promise<T>;
}
