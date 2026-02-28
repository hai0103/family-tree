import {
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import { AppUser, TitleRuleSet } from './types';
import { getDefaultTitleRules } from './relationship';

const googleProvider = new GoogleAuthProvider();

/**
 * Convert phone number to a pseudo-email for Firebase Auth
 * (No SMS verification needed - phone is just a username)
 */
function phoneToEmail(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  return `${cleaned}@phone.giapha.app`;
}

/**
 * Sign in with Google
 */
export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserDocument(result.user);
  return result.user;
}

/**
 * Register with phone number + password
 */
export async function registerWithPhone(phone: string, password: string, displayName: string): Promise<User> {
  const email = phoneToEmail(phone);
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, { displayName });
  await ensureUserDocument(result.user, phone, displayName);
  return result.user;
}

/**
 * Sign in with phone number + password
 */
export async function signInWithPhone(phone: string, password: string): Promise<User> {
  const email = phoneToEmail(phone);
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
}

/**
 * Sign out
 */
export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

/**
 * Ensure user document exists in Firestore
 */
async function ensureUserDocument(user: User, phone?: string, name?: string): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    const defaultRules = getDefaultTitleRules();
    const userData: Record<string, any> = {
      uid: user.uid,
      displayName: name || user.displayName || 'Người dùng',
      familyTreeIds: [],
      titleRules: defaultRules,
      createdAt: serverTimestamp(),
    };
    // Only add optional fields if they have values (Firestore rejects undefined)
    if (user.email) userData.email = user.email;
    if (phone || user.phoneNumber) userData.phoneNumber = phone || user.phoneNumber;
    if (user.photoURL) userData.photoURL = user.photoURL;

    await setDoc(userRef, userData);
  }
}

/**
 * Get current user data from Firestore
 */
export async function getUserData(uid: string): Promise<AppUser | null> {
  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  if (userSnap.exists()) {
    return userSnap.data() as AppUser;
  }
  return null;
}

/**
 * Listen to auth state changes
 */
export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
