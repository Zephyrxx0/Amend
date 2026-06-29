import "server-only";

import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";

let _adminAuth: Auth | null = null;

function getAdminApp(): App {
  if (getApps().length) return getApps()[0];

  const encodedKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!encodedKey) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY is not set");
  }
  const serviceAccount = JSON.parse(
    Buffer.from(encodedKey, "base64").toString("utf-8")
  );
  return initializeApp({ credential: cert(serviceAccount) });
}

export function getAdminAuth(): Auth {
  if (!_adminAuth) {
    _adminAuth = getAuth(getAdminApp());
  }
  return _adminAuth;
}
