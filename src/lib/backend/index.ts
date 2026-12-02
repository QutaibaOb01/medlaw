import { isFirebaseMode } from '../../config';
import type { Backend } from './types';

let instance: Backend | null = null;

/** Picks the Firebase driver when credentials exist, otherwise the local demo driver. */
export async function initBackend(): Promise<Backend> {
  if (instance) return instance;
  if (isFirebaseMode) {
    const { createFirebaseBackend } = await import('./firebase');
    instance = createFirebaseBackend();
  } else {
    const { createDemoBackend } = await import('./demo');
    instance = createDemoBackend();
  }
  return instance;
}

export function backend(): Backend {
  if (!instance) throw new Error('Backend used before initBackend()');
  return instance;
}
