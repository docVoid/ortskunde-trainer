import type { SqlClient } from "@/server/db/sqlClient";
import { afterAttempt, afterRefund, emptyAttemptState, isLocked, ATTEMPT_RETENTION_MS, type AttemptPolicy, type AttemptState } from "./attempts";

export interface AttemptScope {
  key: string;
  policy: AttemptPolicy;
}

function inLockOrder(scopes: AttemptScope[]): AttemptScope[] {
  return [...scopes].sort((a, b) => a.key.localeCompare(b.key));
}

async function lockAttempt(sql: SqlClient, key: string, now: Date): Promise<AttemptState> {
  const empty = emptyAttemptState(now);
  await sql.query(
    `insert into failed_attempts (scope_key, failure_count, window_started_at, locked_until) values ($1, $2, $3, $4)
     on conflict (scope_key) do nothing`,
    [key, empty.count, empty.windowStartedAt, empty.lockedUntil],
  );
  const rows = await sql.query<AttemptState>(
    `select failure_count as "count", window_started_at as "windowStartedAt", locked_until as "lockedUntil"
     from failed_attempts where scope_key = $1 for update`,
    [key],
  );
  return rows[0] ?? empty;
}

async function saveAttempt(sql: SqlClient, key: string, state: AttemptState): Promise<void> {
  await sql.query("update failed_attempts set failure_count = $2, window_started_at = $3, locked_until = $4 where scope_key = $1", [
    key,
    state.count,
    state.windowStartedAt,
    state.lockedUntil,
  ]);
}

async function lockAll(sql: SqlClient, scopes: AttemptScope[], now: Date): Promise<AttemptState[]> {
  const states: AttemptState[] = [];
  for (const scope of scopes) states.push(await lockAttempt(sql, scope.key, now));
  return states;
}

export function reserveAttempt(sql: SqlClient, scopes: AttemptScope[], now: Date): Promise<boolean> {
  const ordered = inLockOrder(scopes);
  return sql.transaction(async (transaction) => {
    const states = await lockAll(transaction, ordered, now);
    if (states.some((state) => isLocked(state, now))) return false;
    for (const [index, scope] of ordered.entries()) await saveAttempt(transaction, scope.key, afterAttempt(states[index], now, scope.policy));
    return true;
  });
}

export function releaseAttempt(sql: SqlClient, scopes: AttemptScope[], now: Date): Promise<void> {
  const ordered = inLockOrder(scopes);
  return sql.transaction(async (transaction) => {
    const states = await lockAll(transaction, ordered, now);
    for (const [index, scope] of ordered.entries()) await saveAttempt(transaction, scope.key, afterRefund(states[index], scope.policy));
  });
}

export async function deleteStaleAttempts(sql: SqlClient, now: Date): Promise<void> {
  const cutoff = new Date(now.getTime() - ATTEMPT_RETENTION_MS);
  await sql.query("delete from failed_attempts where window_started_at < $1 and (locked_until is null or locked_until < $2)", [cutoff, now]);
}
