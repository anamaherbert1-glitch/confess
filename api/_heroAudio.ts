import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const ADMIN_EMAIL = 'joih852@gmail.com';
export const MAX_RAW_AUDIO_BYTES = 3 * 1024 * 1024; // 3 Mo raw -> ~4.19 Mo JSON/base64, safely under Vercel 4.5 Mo limit
export const HERO_AUDIO_DIR_REL = 'public/audio';
export const HERO_FILE_REGEX = /^hero-[a-zA-Z0-9_-]+\.(mp3|m4a|ogg|wav|aac|flac|webm)$/i;

const AUDIO_EXT_TO_MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  flac: 'audio/flac',
  webm: 'audio/webm',
};

export interface HeroAudioResult {
  status: number;
  body: Record<string, unknown>;
}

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
      // Try next candidate path
    }
  }
  cachedWebApiKey = '';
  return cachedWebApiKey;
}

async function verifyAdminIdToken(
  authHeader: string | undefined
): Promise<{ ok: true; email: string } | { ok: false; status: number; error: string }> {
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
    const email = (user.email || '').trim().toLowerCase();
    if (!user.emailVerified || email !== ADMIN_EMAIL.toLowerCase()) {
      return { ok: false, status: 403, error: 'Accès réservé à l’administrateur.' };
    }
    return { ok: true, email };
  } catch {
    return { ok: false, status: 502, error: 'Impossible de vérifier la session admin.' };
  }
}

function resolveAudioExt(mimeType?: string, fileName?: string): string | null {
  const cleanMime = (mimeType || '').trim().toLowerCase();
  const cleanName = (fileName || '').trim().toLowerCase();
  const nameExtMatch = cleanName.match(/\.([a-z0-9]{2,5})$/);
  const nameExt = nameExtMatch ? nameExtMatch[1] : '';

  if (cleanMime.startsWith('audio/')) {
    if (cleanMime.includes('mpeg') || cleanMime.includes('mp3')) return 'mp3';
    if (cleanMime.includes('mp4') || cleanMime.includes('m4a')) return 'm4a';
    if (cleanMime.includes('ogg') || cleanMime.includes('opus')) return 'ogg';
    if (cleanMime.includes('wav')) return 'wav';
    if (cleanMime.includes('aac')) return 'aac';
    if (cleanMime.includes('flac')) return 'flac';
    if (cleanMime.includes('webm')) return 'webm';
    if (nameExt && AUDIO_EXT_TO_MIME[nameExt]) return nameExt === 'mp4' ? 'm4a' : nameExt;
  }

  if (nameExt && AUDIO_EXT_TO_MIME[nameExt]) {
    return nameExt === 'mp4' ? 'm4a' : nameExt;
  }
  return null;
}

function getGithubConfig(): { token: string; repo: string; branch: string } | null {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  const repo = (process.env.GITHUB_REPO || '').trim().replace(/^https:\/\/github\.com\//i, '').replace(/\.git$/i, '');
  const branch = (process.env.GITHUB_BRANCH || 'main').trim() || 'main';
  if (!token || !repo) return null;
  if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repo)) return null;
  if (!/^[a-zA-Z0-9._/-]+$/.test(branch) || branch.includes('..')) return null;
  return { token, repo, branch };
}

async function listGithubHeroFiles(cfg: {
  token: string;
  repo: string;
  branch: string;
}): Promise<Array<{ name: string; sha: string; path: string }>> {
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${HERO_AUDIO_DIR_REL}?ref=${encodeURIComponent(cfg.branch)}`;
  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'confess-hero-audio',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (resp.status === 404) return [];
  if (!resp.ok) {
    throw new Error(`Impossible de lire ${HERO_AUDIO_DIR_REL} sur GitHub (${resp.status}).`);
  }
  const data = (await resp.json()) as unknown;
  if (!Array.isArray(data)) return [];
  return data
    .filter(
      (item): item is { name: string; sha: string; path: string; type?: string } =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as { name?: unknown }).name === 'string' &&
            typeof (item as { sha?: unknown }).sha === 'string' &&
            typeof (item as { path?: unknown }).path === 'string' &&
            HERO_FILE_REGEX.test((item as { name: string }).name)
        )
    )
    .map(({ name, sha, path: filePath }) => ({ name, sha, path: filePath }));
}

async function deleteGithubHeroFile(
  cfg: { token: string; repo: string; branch: string },
  file: { name: string; sha: string; path: string }
): Promise<boolean> {
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${file.path}`;
  const resp = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'confess-hero-audio',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      message: `chore(audio): remove old pinned hero audio ${file.name}`,
      sha: file.sha,
      branch: cfg.branch,
    }),
  });
  return resp.ok;
}

function getSafeLocalAudioDir(): string {
  const projectRoot = path.resolve(process.cwd());
  const audioDir = path.resolve(projectRoot, HERO_AUDIO_DIR_REL);
  if (!audioDir.startsWith(projectRoot + path.sep)) {
    throw new Error('Dossier audio invalide.');
  }
  return audioDir;
}

export async function handleHeroAudioUpload(params: {
  authHeader: string | undefined;
  audioBase64: unknown;
  mimeType: unknown;
  fileName: unknown;
}): Promise<HeroAudioResult> {
  const authCheck = await verifyAdminIdToken(params.authHeader);
  if (!authCheck.ok) {
    return { status: authCheck.status, body: { error: authCheck.error } };
  }

  const rawBase64 = typeof params.audioBase64 === 'string' ? params.audioBase64.trim() : '';
  const cleanedBase64 = rawBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!cleanedBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
    return { status: 400, body: { error: 'Fichier audio invalide ou vide.' } };
  }

  const ext = resolveAudioExt(
    typeof params.mimeType === 'string' ? params.mimeType : '',
    typeof params.fileName === 'string' ? params.fileName : ''
  );
  if (!ext) {
    return {
      status: 400,
      body: { error: 'Format non supporté. Utilise MP3, M4A, OGG, WAV, AAC, FLAC ou WebM.' },
    };
  }

  const buffer = Buffer.from(cleanedBase64, 'base64');
  if (buffer.length === 0) {
    return { status: 400, body: { error: 'Fichier audio vide.' } };
  }
  if (buffer.length > MAX_RAW_AUDIO_BYTES) {
    return {
      status: 413,
      body: {
        error:
          'Audio trop lourd (max 3 Mo pour l’ajout gratuit direct dans le projet). Compresse-le légèrement en MP3 puis réessaie.',
      },
    };
  }

  const newFileName = `hero-${Date.now()}.${ext}`;
  const publicUrl = `/audio/${newFileName}`;
  const gh = getGithubConfig();

  if (gh) {
    try {
      const existing = await listGithubHeroFiles(gh);
      const putUrl = `https://api.github.com/repos/${gh.repo}/contents/${HERO_AUDIO_DIR_REL}/${newFileName}`;
      const putResp = await fetch(putUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${gh.token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'confess-hero-audio',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({
          message: `feat(audio): replace pinned hero audio with ${newFileName}`,
          content: buffer.toString('base64'),
          branch: gh.branch,
        }),
      });
      if (!putResp.ok) {
        return {
          status: 502,
          body: {
            error: `Échec de l’envoi sur GitHub (${putResp.status}). Vérifie que GITHUB_TOKEN a bien le droit Contents: Read & Write sur ${gh.repo}.`,
          },
        };
      }

      const deletedFiles: string[] = [];
      const failedDeletes: string[] = [];
      for (const oldFile of existing) {
        if (oldFile.name === newFileName) continue;
        const ok = await deleteGithubHeroFile(gh, oldFile);
        if (ok) deletedFiles.push(oldFile.name);
        else failedDeletes.push(oldFile.name);
      }

      return {
        status: 200,
        body: {
          url: publicUrl,
          fileName: newFileName,
          mode: 'github',
          deletedFiles,
          failedDeletes,
          sizeBytes: buffer.length,
        },
      };
    } catch (err) {
      return {
        status: 502,
        body: {
          error:
            err instanceof Error
              ? err.message
              : 'Impossible d’enregistrer l’audio dans le dépôt GitHub.',
        },
      };
    }
  }

  // On Vercel without GITHUB_TOKEN/GITHUB_REPO, the filesystem is read-only at runtime.
  if (process.env.VERCEL) {
    return {
      status: 503,
      body: {
        error:
          'Pour remplacer automatiquement public/audio/ depuis Vercel sans payer Firebase Storage, ajoute les variables serveur GITHUB_TOKEN (droit Contents: Read & Write) et GITHUB_REPO (ex: tonpseudo/ton-repo) dans Vercel → Settings → Environment Variables.',
      },
    };
  }

  // Local / Node server mode: write directly to public/audio/ and remove previous hero-* files
  try {
    const audioDir = getSafeLocalAudioDir();
    fs.mkdirSync(audioDir, { recursive: true });

    const targetPath = path.resolve(audioDir, newFileName);
    if (!targetPath.startsWith(audioDir + path.sep)) {
      return { status: 400, body: { error: 'Nom de fichier invalide.' } };
    }

    fs.writeFileSync(targetPath, buffer);

    const deletedFiles: string[] = [];
    for (const entry of fs.readdirSync(audioDir)) {
      if (entry === newFileName || !HERO_FILE_REGEX.test(entry)) continue;
      const oldPath = path.resolve(audioDir, entry);
      if (oldPath.startsWith(audioDir + path.sep) && fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
        deletedFiles.push(entry);
      }
    }

    return {
      status: 200,
      body: {
        url: publicUrl,
        fileName: newFileName,
        mode: 'local',
        deletedFiles,
        sizeBytes: buffer.length,
      },
    };
  } catch {
    return {
      status: 500,
      body: { error: 'Impossible d’écrire le fichier audio dans public/audio/.' },
    };
  }
}

export async function handleHeroAudioDelete(params: {
  authHeader: string | undefined;
}): Promise<HeroAudioResult> {
  const authCheck = await verifyAdminIdToken(params.authHeader);
  if (!authCheck.ok) {
    return { status: authCheck.status, body: { error: authCheck.error } };
  }

  const gh = getGithubConfig();
  if (gh) {
    try {
      const existing = await listGithubHeroFiles(gh);
      const deletedFiles: string[] = [];
      const failedDeletes: string[] = [];
      for (const oldFile of existing) {
        const ok = await deleteGithubHeroFile(gh, oldFile);
        if (ok) deletedFiles.push(oldFile.name);
        else failedDeletes.push(oldFile.name);
      }
      return { status: 200, body: { ok: true, mode: 'github', deletedFiles, failedDeletes } };
    } catch (err) {
      return {
        status: 502,
        body: {
          error:
            err instanceof Error
              ? err.message
              : 'Impossible de supprimer l’ancien audio sur GitHub.',
        },
      };
    }
  }

  if (process.env.VERCEL) {
    return {
      status: 503,
      body: {
        error:
          'Variables GITHUB_TOKEN et GITHUB_REPO non configurées sur Vercel pour supprimer l’ancien fichier audio.',
      },
    };
  }

  try {
    const audioDir = getSafeLocalAudioDir();
    const deletedFiles: string[] = [];
    if (fs.existsSync(audioDir)) {
      for (const entry of fs.readdirSync(audioDir)) {
        if (!HERO_FILE_REGEX.test(entry)) continue;
        const oldPath = path.resolve(audioDir, entry);
        if (oldPath.startsWith(audioDir + path.sep) && fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
          deletedFiles.push(entry);
        }
      }
    }
    return { status: 200, body: { ok: true, mode: 'local', deletedFiles } };
  } catch {
    return {
      status: 500,
      body: { error: 'Impossible de supprimer les anciens fichiers audio locaux.' },
    };
  }
}
