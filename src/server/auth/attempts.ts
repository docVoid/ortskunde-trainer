export interface AttemptPolicy {
  maxAttempts: number;
  windowMs: number;
  lockMs: number;
}

export interface AttemptState {
  count: number;
  windowStartedAt: Date;
  lockedUntil: Date | null;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const ATTEMPT_RETENTION_MS = DAY_MS;

export const ATTEMPT_POLICIES = {
  unlockPerClient: { maxAttempts: 5, windowMs: 15 * MINUTE_MS, lockMs: 15 * MINUTE_MS },
  unlockPerCatalog: { maxAttempts: 50, windowMs: HOUR_MS, lockMs: HOUR_MS },
  editorPerClient: { maxAttempts: 5, windowMs: 15 * MINUTE_MS, lockMs: 30 * MINUTE_MS },
  adminPerClient: { maxAttempts: 5, windowMs: 15 * MINUTE_MS, lockMs: HOUR_MS },
  createPerClient: { maxAttempts: 5, windowMs: DAY_MS, lockMs: DAY_MS },
  createGlobal: { maxAttempts: 30, windowMs: DAY_MS, lockMs: DAY_MS },
  createInDevelopment: { maxAttempts: 1000, windowMs: DAY_MS, lockMs: MINUTE_MS },
} satisfies Record<string, AttemptPolicy>;

export function isLocked(state: AttemptState | undefined, now: Date): boolean {
  return !!state?.lockedUntil && state.lockedUntil > now;
}

export function emptyAttemptState(now: Date): AttemptState {
  return { count: 0, windowStartedAt: now, lockedUntil: null };
}

export function afterAttempt(state: AttemptState | undefined, now: Date, policy: AttemptPolicy): AttemptState {
  const windowExpired = !state || now.getTime() - state.windowStartedAt.getTime() >= policy.windowMs;
  const base = windowExpired || !state ? emptyAttemptState(now) : state;
  const count = base.count + 1;
  const lockedUntil = count >= policy.maxAttempts ? new Date(now.getTime() + policy.lockMs) : base.lockedUntil;
  return { count, windowStartedAt: base.windowStartedAt, lockedUntil };
}

export function afterRefund(state: AttemptState, policy: AttemptPolicy): AttemptState {
  const count = Math.max(state.count - 1, 0);
  return { count, windowStartedAt: state.windowStartedAt, lockedUntil: count < policy.maxAttempts ? null : state.lockedUntil };
}
