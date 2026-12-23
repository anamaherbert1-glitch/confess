import { GoogleGenAI } from '@google/genai';

const USER_AGENT_HEADER = { 'User-Agent': 'aistudio-build' };

let sharedAi: GoogleGenAI | null = null;
let sharedAudioAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  if (!sharedAi) {
    sharedAi = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: USER_AGENT_HEADER },
    });
  }
  return sharedAi;
}

function getAudioAiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  if (!sharedAudioAi) {
    sharedAudioAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: { headers: USER_AGENT_HEADER },
    });
  }
  return sharedAudioAi;
}

export interface GeminiClassificationOutput {
  langue: 'fr' | 'en' | 'es' | 'pt' | 'ar' | 'zh';
  categorie:
    | 'Amour'
    | 'Famille'
    | 'Drôle'
    | 'Triste'
    | 'Argent'
    | 'Travail'
    | 'École'
    | 'Secret'
    | 'Amitié'
    | 'Nuit'
    | 'Autre';
  sousCategorie: string;
  emotion: 'joie' | 'tristesse' | 'colère' | 'honte' | 'peur' | 'amour' | 'neutre';
  intensite: number;
  tags: string[];
  confiance: number;
  titreSuggere: string;
  moderationBlocked?: boolean;
  moderationReason?: string;
}

const SYSTEM_INSTRUCTION = `Tu es l'algorithme de classification automatique et de modération douce de confess. (plateforme de confessions anonymes multilingue).
Analyse le texte fourni (titre optionnel + histoire/transcription) et retourne UNIQUEMENT un objet JSON conforme au schéma.

Règles de classification :
- Détecte automatiquement la langue : "fr", "en", "es", "pt", "ar", ou "zh".
- Mère, père, parents, famille, enfant, frère, sœur -> "Famille".
- Copain, copine, ex, amour, rupture, mariage, crush -> "Amour".
- Rire, honte drôle, gaffe, malaise amusant -> "Drôle".
- Pleurs, mort, solitude, tristesse, dépression -> "Triste".
- Argent, dette, galère, loyer, facture, salaire -> "Argent".
- Si confiance < 60, mets "categorie": "Autre" tout en gardant les tags pertinents.
- "sousCategorie" : précis et court (ex: Parents, Ex, Rupture, Patron, Dette...).
- "emotion" : joie | tristesse | colère | honte | peur | amour | neutre.
- "intensite" : entier de 1 (calme) à 10 (très intense).
- "tags" : 3 mots-clés courts sans #.
- "titreSuggere" : titre court et accrocheur dans la langue détectée si l'utilisateur n'a pas mis de titre.

Modération douce :
- Mets "moderationBlocked": true uniquement si le texte contient : numéro de téléphone, adresse email, lien/URL, insulte grave/haineuse, OU nom complet d'une vraie personne (Prénom + Nom).
- Ne bloque JAMAIS les montants d'argent (ex: "150 000 fcfa", "2 000 000"), les dates (ex: "12-05-2001"), ni les mots innocents (ex: "retard de loyer" en français, "ma whatsapp ne marche plus").
- Si "moderationBlocked": true, mets "moderationReason": "Retire les infos personnelles pour rester anonyme.".`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    langue: {
      type: 'string',
      enum: ['fr', 'en', 'es', 'pt', 'ar', 'zh'],
    },
    categorie: {
      type: 'string',
      enum: [
        'Amour',
        'Famille',
        'Drôle',
        'Triste',
        'Argent',
        'Travail',
        'École',
        'Secret',
        'Amitié',
        'Nuit',
        'Autre',
      ],
    },
    sousCategorie: { type: 'string' },
    emotion: {
      type: 'string',
      enum: ['joie', 'tristesse', 'colère', 'honte', 'peur', 'amour', 'neutre'],
    },
    intensite: { type: 'integer' },
    tags: {
      type: 'array',
      items: { type: 'string' },
    },
    confiance: { type: 'integer' },
    titreSuggere: { type: 'string' },
    moderationBlocked: { type: 'boolean' },
    moderationReason: { type: 'string' },
  },
  required: [
    'langue',
    'categorie',
    'sousCategorie',
    'emotion',
    'intensite',
    'tags',
    'confiance',
    'titreSuggere',
    'moderationBlocked',
  ],
};

export async function classifyStoryWithGemini(
  title: string,
  text: string
): Promise<{ status: number; body: Record<string, unknown> }> {
  const ai = getAiClient();
  if (!ai) {
    return {
      status: 503,
      body: { available: false, error: 'GEMINI_API_KEY not configured' },
    };
  }

  const prompt = `Titre: ${title.trim() || '(aucun)'}\nTexte:\n${text.trim().slice(0, 4999)}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      return {
        status: 502,
        body: { available: false, error: 'Empty response from Gemini' },
      };
    }

    const parsed = JSON.parse(jsonStr) as GeminiClassificationOutput;
    if (typeof parsed.confiance === 'number' && parsed.confiance < 60) {
      parsed.categorie = 'Autre';
    }
    return {
      status: 200,
      body: { ...parsed, available: true },
    };
  } catch (err) {
    console.error('Gemini classify error:', err);
    return {
      status: 502,
      body: {
        available: false,
        error: err instanceof Error ? err.message : 'Gemini classification failed',
      },
    };
  }
}

export async function transcribeAudioWithGeminiServer(
  audioBase64: string,
  mimeType: string
): Promise<{ status: number; body: Record<string, unknown> }> {
  const audioAi = getAudioAiClient();
  if (!audioAi) {
    return {
      status: 503,
      body: { available: false, error: 'GEMINI_API_KEY not configured' },
    };
  }

  const cleanMime = (mimeType || 'audio/webm').split(';')[0].trim();
  const allowedMimes = new Set([
    'audio/webm',
    'audio/mp4',
    'audio/m4a',
    'audio/mp3',
    'audio/mpeg',
    'audio/wav',
    'audio/ogg',
  ]);
  const safeMime = allowedMimes.has(cleanMime) ? cleanMime : 'audio/webm';

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: safeMime,
        },
        {
          type: 'text',
          text: 'Transcris fidèlement cet audio dans sa langue originale. Retourne uniquement le texte transcrit, sans commentaire.',
        },
      ],
      store: false,
    });

    return {
      status: 200,
      body: {
        available: true,
        text: (interaction.output_text || '').trim(),
      },
    };
  } catch (err) {
    console.error('Gemini transcribe error:', err);
    return {
      status: 502,
      body: {
        available: false,
        error: err instanceof Error ? err.message : 'Gemini transcription failed',
      },
    };
  }
}
