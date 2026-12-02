/**
 * Storage-agnostic backend interfaces.
 *
 * The app talks to these interfaces only, so Firebase can later be replaced by another
 * backend (own server, Supabase, …) by writing a new driver — without touching pages.
 */

export type WhereOp = '==' | '!=' | 'in' | 'array-contains' | '<' | '<=' | '>' | '>=';

export interface QueryOptions {
  where?: Array<[field: string, op: WhereOp, value: unknown]>;
  orderBy?: [field: string, direction: 'asc' | 'desc'];
  limit?: number;
}

export type DocData = Record<string, unknown>;

export type BatchOp =
  | { kind: 'set'; path: string; id: string; data: DocData; merge?: boolean }
  | { kind: 'update'; path: string; id: string; data: DocData };

export interface DataDriver {
  /** Reads one document; returns it with its `id`, or null. */
  get<T>(path: string, id: string): Promise<T | null>;
  /** Lists a collection (path may be a sub-collection: "requests/abc/updates"). */
  list<T>(path: string, opts?: QueryOptions): Promise<T[]>;
  set(path: string, id: string, data: DocData, merge?: boolean): Promise<void>;
  /** Partial update; supports dotted paths for nested fields ("conflictCheck.status"). */
  update(path: string, id: string, data: DocData): Promise<void>;
  /** Atomic multi-document write. */
  batch(ops: BatchOp[]): Promise<void>;
  newId(path: string): string;
  /** Server-side atomic increment sentinel for update/batch. */
  increment(by: number): unknown;
}

export interface SessionUser {
  uid: string;
  email: string;
  phoneNumber: string | null;
}

export interface PhoneVerification {
  confirm(code: string): Promise<void>;
}

export interface AuthDriver {
  onChange(cb: (user: SessionUser | null) => void): () => void;
  current(): SessionUser | null;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<SessionUser>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  /** Sends an SMS code and links the phone number to the signed-in account. */
  startPhoneVerification(phoneE164: string, recaptchaContainerId: string): Promise<PhoneVerification>;
  /**
   * Admin only: creates a login for someone else (e.g. a lawyer) without signing the admin out,
   * and emails them a link to choose their own password.
   */
  createAccountForOther(email: string): Promise<{ uid: string; tempPassword?: string }>;
}

export interface StorageDriver {
  upload(path: string, file: File, onProgress?: (percent: number) => void): Promise<void>;
  url(path: string): Promise<string>;
}

export interface Backend {
  mode: 'firebase' | 'demo';
  db: DataDriver;
  auth: AuthDriver;
  storage: StorageDriver;
  /** Demo only: wipes local data back to the sample seed. */
  resetDemo?: () => void;
}
