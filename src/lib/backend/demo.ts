import { DEMO_OTP_CODE } from '../../config';
import { AppError } from '../errors';
import { randomCode } from '../format';
import { buildSeed, SEED_VERSION, type DemoStore } from './seed';
import type { Backend, DataDriver, DocData, QueryOptions, SessionUser } from './types';

/**
 * Local demo backend: same interface as Firebase, data kept in the browser's localStorage.
 * Lets anyone click through the platform before Firebase is configured.
 * NOTE: demo passwords are stored in plain text — never use real credentials here.
 */

const KEY = 'medlaw-demo-v1';
const INC = '__increment__';

function loadStore(): DemoStore {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoStore;
      if (parsed.version === SEED_VERSION) return parsed;
    }
  } catch {
    /* storage unavailable — fall back to memory */
  }
  return buildSeed();
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));

function getPath(obj: DocData, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') return (acc as DocData)[key];
    return undefined;
  }, obj);
}

function setPath(obj: DocData, path: string, value: unknown) {
  const keys = path.split('.');
  let target = obj;
  for (const key of keys.slice(0, -1)) {
    if (!target[key] || typeof target[key] !== 'object') target[key] = {};
    target = target[key] as DocData;
  }
  const last = keys[keys.length - 1];
  if (value && typeof value === 'object' && INC in (value as DocData)) {
    target[last] = (Number(target[last]) || 0) + Number((value as DocData)[INC]);
  } else if (value === undefined) {
    delete target[last];
  } else {
    target[last] = clone(value);
  }
}

function matches(doc: DocData, [field, op, value]: [string, string, unknown]): boolean {
  const v = getPath(doc, field);
  switch (op) {
    case '==':
      return v === value;
    case '!=':
      return v !== value;
    case 'in':
      return Array.isArray(value) && value.includes(v);
    case 'array-contains':
      return Array.isArray(v) && v.includes(value);
    case '<':
      return (v as number) < (value as number);
    case '<=':
      return (v as number) <= (value as number);
    case '>':
      return (v as number) > (value as number);
    case '>=':
      return (v as number) >= (value as number);
    default:
      return false;
  }
}

export function createDemoBackend(): Backend {
  let store = loadStore();
  const persist = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(store));
    } catch {
      /* ignore quota / private mode */
    }
  };
  persist();

  const col = (path: string) => (store.collections[path] ??= {});

  const db: DataDriver = {
    async get<T>(path: string, id: string) {
      await wait(60);
      const d = store.collections[path]?.[id];
      return d ? ({ id, ...clone(d) } as T) : null;
    },
    async list<T>(path: string, opts: QueryOptions = {}) {
      await wait(90);
      let docs = Object.entries(store.collections[path] ?? {}).map(([id, d]) => ({ id, ...clone(d) }) as DocData);
      for (const w of opts.where ?? []) docs = docs.filter((d) => matches(d, w));
      if (opts.orderBy) {
        const [field, dir] = opts.orderBy;
        docs.sort((a, b) => {
          const av = getPath(a, field) as number | string;
          const bv = getPath(b, field) as number | string;
          if (av === bv) return 0;
          return (av > bv ? 1 : -1) * (dir === 'asc' ? 1 : -1);
        });
      }
      if (opts.limit) docs = docs.slice(0, opts.limit);
      return docs as T[];
    },
    async set(path, id, data, merge = false) {
      await wait(80);
      const target = merge && col(path)[id] ? col(path)[id] : {};
      for (const [k, v] of Object.entries(data)) setPath(target, k, v);
      col(path)[id] = target;
      persist();
    },
    async update(path, id, data) {
      await wait(80);
      const target = col(path)[id];
      if (!target) throw new AppError('not-found');
      for (const [k, v] of Object.entries(data)) setPath(target, k, v);
      persist();
    },
    async batch(ops) {
      await wait(100);
      const snapshot = clone(store);
      try {
        for (const op of ops) {
          if (op.kind === 'set') {
            const target = op.merge && col(op.path)[op.id] ? col(op.path)[op.id] : {};
            for (const [k, v] of Object.entries(op.data)) setPath(target, k, v);
            col(op.path)[op.id] = target;
          } else {
            const target = col(op.path)[op.id];
            if (!target) throw new AppError('not-found');
            for (const [k, v] of Object.entries(op.data)) setPath(target, k, v);
          }
        }
        persist();
      } catch (e) {
        store = snapshot;
        throw e;
      }
    },
    newId() {
      return `${Date.now().toString(36)}${randomCode(6).toLowerCase()}`;
    },
    increment(by) {
      return { [INC]: by };
    },
  };

  const listeners = new Set<(u: SessionUser | null) => void>();
  const currentUser = (): SessionUser | null => {
    if (!store.session) return null;
    const entry = Object.entries(store.accounts).find(([, a]) => a.uid === store.session);
    return entry ? { uid: entry[1].uid, email: entry[0], phoneNumber: entry[1].phoneNumber } : null;
  };
  const emit = () => {
    const u = currentUser();
    listeners.forEach((cb) => cb(u));
  };

  const blobs = new Map<string, string>();

  return {
    mode: 'demo',
    db,
    auth: {
      onChange(cb) {
        listeners.add(cb);
        setTimeout(() => cb(currentUser()), 0);
        return () => listeners.delete(cb);
      },
      current: currentUser,
      async signIn(email, password) {
        await wait(250);
        const acc = store.accounts[email.trim().toLowerCase()];
        if (!acc || acc.password !== password) throw new AppError('auth/invalid-credential');
        store.session = acc.uid;
        persist();
        emit();
      },
      async signUp(email, password) {
        await wait(250);
        const key = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) throw new AppError('auth/invalid-email');
        if (store.accounts[key]) throw new AppError('auth/email-already-in-use');
        if (password.length < 8) throw new AppError('auth/weak-password');
        const uid = `u-${randomCode(10).toLowerCase()}`;
        store.accounts[key] = { uid, password, phoneNumber: null };
        store.session = uid;
        persist();
        emit();
        return { uid, email: key, phoneNumber: null };
      },
      async signOut() {
        store.session = null;
        persist();
        emit();
      },
      async resetPassword() {
        await wait(300);
      },
      async startPhoneVerification(phone) {
        await wait(500);
        const user = currentUser();
        if (!user) throw new AppError('auth/not-signed-in');
        return {
          async confirm(code: string) {
            await wait(300);
            if (code.trim() !== DEMO_OTP_CODE) throw new AppError('auth/invalid-verification-code');
            store.accounts[user.email].phoneNumber = phone;
            persist();
          },
        };
      },
      async createAccountForOther(email) {
        await wait(250);
        const key = email.trim().toLowerCase();
        if (store.accounts[key]) throw new AppError('auth/email-already-in-use');
        const uid = `u-${randomCode(10).toLowerCase()}`;
        store.accounts[key] = { uid, password: 'Demo@1234', phoneNumber: null };
        persist();
        return { uid, tempPassword: 'Demo@1234' };
      },
    },
    storage: {
      async upload(path, file, onProgress) {
        for (let p = 20; p <= 100; p += 20) {
          await wait(90);
          onProgress?.(p);
        }
        blobs.set(path, URL.createObjectURL(file));
      },
      async url(path) {
        const u = blobs.get(path);
        if (!u) throw new AppError('demo/file-unavailable');
        return u;
      },
    },
    resetDemo() {
      store = buildSeed();
      persist();
      emit();
    },
  };
}
