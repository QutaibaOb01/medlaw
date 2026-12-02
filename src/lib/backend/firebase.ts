import { deleteApp, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  linkWithPhoneNumber,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytesResumable } from 'firebase/storage';
import { firebaseConfig } from '../../config';
import type { Backend, DataDriver, SessionUser } from './types';

function toSession(u: User | null): SessionUser | null {
  return u ? { uid: u.uid, email: u.email ?? '', phoneNumber: u.phoneNumber } : null;
}

export function createFirebaseBackend(): Backend {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  auth.languageCode = 'ar';
  const fs = getFirestore(app);

  const db: DataDriver = {
    async get<T>(path: string, id: string) {
      const snap = await getDoc(doc(fs, path, id));
      return snap.exists() ? ({ id: snap.id, ...snap.data() } as T) : null;
    },
    async list<T>(path: string, opts: Parameters<DataDriver['list']>[1] = {}) {
      const constraints: QueryConstraint[] = [];
      for (const [field, op, value] of opts.where ?? []) constraints.push(where(field, op, value));
      if (opts.orderBy) constraints.push(orderBy(opts.orderBy[0], opts.orderBy[1]));
      if (opts.limit) constraints.push(limit(opts.limit));
      const snap = await getDocs(query(collection(fs, path), ...constraints));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
    },
    async set(path, id, data, merge = false) {
      await setDoc(doc(fs, path, id), data, { merge });
    },
    async update(path, id, data) {
      await updateDoc(doc(fs, path, id), data);
    },
    async batch(ops) {
      const b = writeBatch(fs);
      for (const op of ops) {
        const r = doc(fs, op.path, op.id);
        if (op.kind === 'set') b.set(r, op.data, { merge: Boolean(op.merge) });
        else b.update(r, op.data);
      }
      await b.commit();
    },
    newId(path) {
      return doc(collection(fs, path)).id;
    },
    increment(by) {
      return increment(by);
    },
  };

  let storage: ReturnType<typeof getStorage> | null = null;
  const bucket = () => (storage ??= getStorage(app));

  return {
    mode: 'firebase',
    db,
    auth: {
      onChange(cb) {
        return onAuthStateChanged(auth, (u) => cb(toSession(u)));
      },
      current() {
        return toSession(auth.currentUser);
      },
      async signIn(email, password) {
        await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      },
      async signUp(email, password) {
        const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
        return toSession(cred.user)!;
      },
      async signOut() {
        await signOut(auth);
      },
      async resetPassword(email) {
        await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      },
      async startPhoneVerification(phone, containerId) {
        const user = auth.currentUser;
        if (!user) throw Object.assign(new Error('not signed in'), { code: 'auth/not-signed-in' });
        const verifier = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
        try {
          const result = await linkWithPhoneNumber(user, phone, verifier);
          return {
            async confirm(code: string) {
              await result.confirm(code);
              // Refresh the ID token so Security Rules see the verified phone_number claim.
              await user.getIdToken(true);
            },
          };
        } finally {
          verifier.clear();
        }
      },
      async createAccountForOther(email) {
        // A secondary app instance creates the user without replacing the admin's session.
        const secondary = initializeApp(firebaseConfig, `create-${Date.now()}`);
        const secondaryAuth = getAuth(secondary);
        secondaryAuth.languageCode = 'ar';
        try {
          const bytes = new Uint8Array(18);
          crypto.getRandomValues(bytes);
          const temp = btoa(String.fromCharCode(...bytes));
          const cred = await createUserWithEmailAndPassword(secondaryAuth, email.trim().toLowerCase(), temp);
          await sendPasswordResetEmail(secondaryAuth, email.trim().toLowerCase());
          await signOut(secondaryAuth);
          return { uid: cred.user.uid };
        } finally {
          await deleteApp(secondary);
        }
      },
    },
    storage: {
      upload(path, file, onProgress) {
        return new Promise((resolve, reject) => {
          const task = uploadBytesResumable(ref(bucket(), path), file, { contentType: file.type });
          task.on(
            'state_changed',
            (s) => onProgress?.(Math.round((s.bytesTransferred / Math.max(s.totalBytes, 1)) * 100)),
            reject,
            () => resolve(),
          );
        });
      },
      url(path) {
        return getDownloadURL(ref(bucket(), path));
      },
    },
  };
}
