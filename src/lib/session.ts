import { AppError } from './errors';
import type { Role } from './types';

export interface Actor {
  uid: string;
  name: string;
  role: Role;
}

let actor: Actor | null = null;

/** Set by AuthProvider whenever the signed-in profile changes. */
export function setActor(next: Actor | null) {
  actor = next;
}

export function currentActor(): Actor | null {
  return actor;
}

export function requireActor(): Actor {
  if (!actor) throw new AppError('auth/not-signed-in');
  return actor;
}
