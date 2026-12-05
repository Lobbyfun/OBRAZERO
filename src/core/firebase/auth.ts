import { onAuthStateChanged, signInAnonymously, type User } from 'firebase/auth';
import { getFirebaseAuth, isFirebaseConfigured } from './config';
import { createId } from '@/utils/format';

const LOCAL_UID_KEY = 'ruminexo_local_demo_uid_v1';

export interface DemoAuthSession {
  uid: string;
  mode: 'firebase-anonymous' | 'local-demo';
  warning?: string;
}

function getOrCreateLocalUid(): string {
  try {
    const existing = localStorage.getItem(LOCAL_UID_KEY);
    if (existing) return existing;
    const fresh = createId('demo-uid');
    localStorage.setItem(LOCAL_UID_KEY, fresh);
    return fresh;
  } catch {
    return createId('demo-uid');
  }
}

export async function ensureDemoAuth(): Promise<DemoAuthSession> {
  if (!isFirebaseConfigured()) {
    return {
      uid: getOrCreateLocalUid(),
      mode: 'local-demo',
    };
  }

  const auth = getFirebaseAuth();
  if (!auth) {
    return {
      uid: getOrCreateLocalUid(),
      mode: 'local-demo',
    };
  }

  // Wait briefly for existing Firebase session
  const existingUser = await new Promise<User | null>((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      resolve(user);
    });
  });

  if (existingUser) {
    return {
      uid: existingUser.uid,
      mode: 'firebase-anonymous',
    };
  }

  try {
    const cred = await signInAnonymously(auth);
    return {
      uid: cred.user.uid,
      mode: 'firebase-anonymous',
    };
  } catch {
    return {
      uid: getOrCreateLocalUid(),
      mode: 'local-demo',
    };
  }
}
