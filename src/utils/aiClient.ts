import {
  ClassificationResult,
  classifyConfession,
  normalizeAiClassification,
  StoryAnalysisJson,
} from './classifier';

const ANALYZE_TIMEOUT_MS = 6500;
const TRANSCRIBE_TIMEOUT_MS = 25000;

// Gemini API calls are strictly opt-in so apps without a GEMINI_API_KEY run
// instantaneously via the local keyword classifier with zero errors or delays.
const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
const GEMINI_ENABLED = env.VITE_ENABLE_GEMINI === 'true';

export async function analyzeStoryWithAiOrFallback(
  title: string,
  text: string
): Promise<ClassificationResult> {
  const cleanTitle = title.trim();
  const cleanText = text.trim();
  if (!cleanTitle && !cleanText) {
    return classifyConfession('', '');
  }

  if (!GEMINI_ENABLED) {
    return classifyConfession(cleanTitle, cleanText);
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), ANALYZE_TIMEOUT_MS);
    const res = await fetch('/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: cleanTitle, text: cleanText }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as Partial<StoryAnalysisJson> & {
        available?: boolean;
        moderationBlocked?: boolean;
        moderationReason?: string;
      };
      if (data && data.available !== false && data.categorie) {
        return normalizeAiClassification(data, cleanTitle, cleanText);
      }
    }
  } catch {
    // Graceful fallback to offline keyword classifier when Gemini endpoint is unavailable
  }

  return classifyConfession(cleanTitle, cleanText);
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Audio encoding failed'));
    reader.readAsDataURL(blob);
  });
}

export async function transcribeAudioWithGemini(blob: Blob): Promise<string> {
  if (!GEMINI_ENABLED || !blob || blob.size === 0 || blob.size > 12 * 1024 * 1024) {
    return '';
  }
  try {
    const base64 = await blobToBase64(blob);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TRANSCRIBE_TIMEOUT_MS);
    const res = await fetch('/api/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64: base64,
        mimeType: blob.type || 'audio/webm',
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!res.ok) return '';
    const data = (await res.json()) as { text?: string };
    return typeof data.text === 'string' ? data.text.trim() : '';
  } catch {
    return '';
  }
}
