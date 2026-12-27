import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ADMIN_EMAIL = 'joih852@gmail.com';
export const MAX_RAW_IMAGE_BYTES = 2.5 * 1024 * 1024; // 2.5 Mo raw -> safely under Vercel 4.5 Mo limit
const ACTUS_IMAGE_DIR_REL = 'public/actus';

const ALLOWED_IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

let cachedWebApiKey: string | null = null;
function getFirebaseWebApiKey(): string {
  const fromEnv = (process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim();
  if (fromEnv) return fromEnv;
  if (cachedWebApiKey !== null) return cachedWebApiKey;
  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'firebase-applet-config.json'),
  ];
  for (const cfgPath of candidatePaths) {
    try {
      const raw = fs.readFileSync(cfgPath, 'utf-8');
      const parsed = JSON.parse(raw) as { apiKey?: string };
      if (typeof parsed.apiKey === 'string' && parsed.apiKey.trim()) {
        cachedWebApiKey = parsed.apiKey.trim();
        return cachedWebApiKey;
      }
    } catch {
      // Try next candidate
    }
  }
  cachedWebApiKey = '';
  return cachedWebApiKey;
}

export async function verifyAdminIdToken(
  authHeader: string | undefined
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const raw = (authHeader || '').trim();
  const match = raw.match(/^Bearer\s+(.+)$/i);
  const idToken = match ? match[1].trim() : '';
  if (!idToken || idToken.length < 20) {
    return { ok: false, status: 401, error: 'Authentification admin requise.' };
  }
  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) {
    return { ok: false, status: 500, error: 'Configuration Firebase serveur manquante.' };
  }
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) {
      return { ok: false, status: 401, error: 'Session expirée. Reconnecte-toi avec Google.' };
    }
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean; disabled?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user || user.disabled) {
      return { ok: false, status: 401, error: 'Compte invalide.' };
    }
    if (!user.emailVerified || (user.email || '').trim().toLowerCase() !== ADMIN_EMAIL) {
      return { ok: false, status: 403, error: 'Accès réservé à l’administrateur.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, status: 502, error: 'Impossible de vérifier la session admin.' };
  }
}

function getGithubConfig(): { token: string; repo: string; branch: string } | null {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  const repo = (process.env.GITHUB_REPO || '')
    .trim()
    .replace(/^https:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '');
  const branch = (process.env.GITHUB_BRANCH || 'main').trim() || 'main';
  if (!token || !repo) return null;
  if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repo)) return null;
  if (!/^[a-zA-Z0-9._/-]+$/.test(branch) || branch.includes('..')) return null;
  return { token, repo, branch };
}

function resolveSafeExt(mimeType: string, buf: Buffer): string | null {
  // Check real magic bytes first for security
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return 'png';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(4, 8).toString('ascii') === 'ftyp' &&
    /avif|avis/.test(buf.subarray(8, 12).toString('ascii'))
  ) {
    return 'avif';
  }
  const cleanMime = mimeType.toLowerCase().trim();
  return ALLOWED_IMAGE_EXT[cleanMime] || null;
}

export async function handleActuImageUpload(params: {
  authHeader: string | undefined;
  imageBase64: unknown;
  mimeType: unknown;
  slug?: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const auth = await verifyAdminIdToken(params.authHeader);
  if (!auth.ok) return { status: auth.status, body: { error: auth.error } };

  const rawBase64 = typeof params.imageBase64 === 'string' ? params.imageBase64.trim() : '';
  const mimeType = typeof params.mimeType === 'string' ? params.mimeType.trim() : '';
  if (!rawBase64) {
    return { status: 400, body: { error: 'Fichier image manquant.' } };
  }

  const stripped = rawBase64.replace(/^data:[^;]+;base64,/, '');
  const buf = Buffer.from(stripped, 'base64');
  if (buf.length < 16 || buf.length > MAX_RAW_IMAGE_BYTES) {
    return {
      status: 400,
      body: { error: 'Image invalide ou trop lourde (max 2,5 Mo).' },
    };
  }

  const ext = resolveSafeExt(mimeType, buf);
  if (!ext) {
    return {
      status: 400,
      body: { error: 'Format non pris en charge. Utilise JPG, PNG, WEBP ou AVIF.' },
    };
  }

  const rawSlug = typeof params.slug === 'string' ? params.slug : 'cover';
  const safeSlug = rawSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'cover';
  const fileName = `actu-${safeSlug}-${Date.now()}.${ext}`;
  const publicUrl = `/actus/${fileName}`;

  const gh = getGithubConfig();
  if (gh) {
    const filePath = `${ACTUS_IMAGE_DIR_REL}/${fileName}`;
    const ghResp = await fetch(`https://api.github.com/repos/${gh.repo}/contents/${filePath}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${gh.token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'confess-actus-image',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({
        message: `chore(actus): add cover image ${fileName}`,
        content: buf.toString('base64'),
        branch: gh.branch,
      }),
    });
    if (!ghResp.ok) {
      return {
        status: 502,
        body: { error: `Impossible d'enregistrer l'image sur GitHub (${ghResp.status}).` },
      };
    }
    return {
      status: 200,
      body: { ok: true, url: publicUrl, storage: 'github' },
    };
  }

  try {
    const projectRoot = path.resolve(process.cwd());
    const targetDir = path.resolve(projectRoot, ACTUS_IMAGE_DIR_REL);
    if (!targetDir.startsWith(projectRoot + path.sep)) {
      return { status: 400, body: { error: 'Dossier image invalide.' } };
    }
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, fileName), buf);
    return {
      status: 200,
      body: { ok: true, url: publicUrl, storage: 'local' },
    };
  } catch {
    return {
      status: 500,
      body: {
        error:
          "Enregistrement local impossible sur cet hébergement. Colle directement une URL HTTPS d'image ou configure GITHUB_TOKEN.",
      },
    };
  }
}
