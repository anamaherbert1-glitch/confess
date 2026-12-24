import {
  fetchPublicSiteConfigFromFirestore,
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
} from './_shared.js';
import type { VercelReq, VercelRes } from './_shared.js';

export default async function handler(_req: VercelReq, res: VercelRes): Promise<void> {
  const siteConfigStatus = await fetchPublicSiteConfigFromFirestore();
  const payload = {
    ok: siteConfigStatus.reachable,
    service: 'confess-vercel-firebase-bridge',
    projectId: FIREBASE_PROJECT_ID,
    databaseId: FIRESTORE_DATABASE_ID,
    firestoreReachable: siteConfigStatus.reachable,
    siteConfigExists: siteConfigStatus.exists,
    aiMode: process.env.GEMINI_API_KEY?.trim() ? 'gemini' : 'local-keywords',
    appUrlConfigured: Boolean(process.env.APP_URL && process.env.APP_URL.trim()),
    checkedAt: new Date().toISOString(),
  };

  res.statusCode = siteConfigStatus.reachable ? 200 : 502;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}
