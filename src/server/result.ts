export type Failure =
  | { kind: "invalid"; message: string; details?: string[] }
  | { kind: "notFound" }
  | { kind: "unauthorized" }
  | { kind: "wrongCredentials" }
  | { kind: "tooManyAttempts" }
  | { kind: "creationLimit" }
  | { kind: "slugTaken" }
  | { kind: "tooLarge" }
  | { kind: "conflict"; currentVersion: number };

export type Result<T> = { ok: true; value: T } | { ok: false; failure: Failure };

export function success<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function failure<T = never>(reason: Failure): Result<T> {
  return { ok: false, failure: reason };
}
