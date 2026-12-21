import { LanguageCode, StoryCategory } from '../types';

export type ClassifiedCategory =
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

export type DetectedEmotion = 'tristesse' | 'joie' | 'colère' | 'honte' | 'neutre';

export interface ClassificationResult {
  category: ClassifiedCategory;
  storyCategory: StoryCategory;
  subCategory: string;
  emotion: DetectedEmotion;
  emotionLabel: string;
  lang: LanguageCode | null;
  tags: string[];
  score: number;
}

export const KEYWORDS: Record<
  Exclude<ClassifiedCategory, 'Autre'>,
  Record<'fr' | 'en' | 'es' | 'pt', string[]>
> = {
  Amour: {
    fr: ['amour', 'copain', 'copine', 'petit ami', 'petite amie', 'ex', 'rupture', 'coeur brise', 'mariage', 'marie', 'femme', 'mari', 'crush', 'embrasser', 'baiser', 'trompe', 'infidele', 'jaloux', 'jalouse', 'romantique', 'fiance', 'divorce', 'separe', 'quitte', 'reviens', "je t'aime"],
    en: ['love', 'boyfriend', 'girlfriend', 'ex', 'breakup', 'broken heart', 'marriage', 'husband', 'wife', 'crush', 'kiss', 'cheated', 'cheating', 'jealous', 'romantic', 'fiance', 'divorce', 'left me', 'i love you'],
    es: ['amor', 'novio', 'novia', 'ex', 'ruptura', 'corazon roto', 'matrimonio', 'esposo', 'esposa', 'beso', 'engano', 'celos', 'romantico', 'divorcio', 'te amo', 'me dejo'],
    pt: ['amor', 'namorado', 'namorada', 'ex', 'termino', 'coracao partido', 'casamento', 'marido', 'esposa', 'beijo', 'traiu', 'ciumes', 'romantico', 'divorcio', 'te amo', 'me deixou'],
  },
  Famille: {
    fr: ['maman', 'mere', 'papa', 'pere', 'parents', 'famille', 'frere', 'soeur', 'enfant', 'fils', 'fille', 'bebe', 'grand-mere', 'grand-pere', 'tante', 'oncle', 'cousin', 'maison familiale'],
    en: ['mom', 'mother', 'dad', 'father', 'parents', 'family', 'brother', 'sister', 'child', 'son', 'daughter', 'baby', 'grandmother', 'grandfather', 'aunt', 'uncle', 'cousin'],
    es: ['mama', 'madre', 'papa', 'padre', 'padres', 'familia', 'hermano', 'hermana', 'hijo', 'hija', 'bebe', 'abuela', 'abuelo', 'tia', 'tio', 'primo'],
    pt: ['mae', 'pai', 'pais', 'familia', 'irmao', 'irma', 'filho', 'filha', 'bebe', 'avo', 'tia', 'tio', 'primo', 'crianca'],
  },
  Drôle: {
    fr: ['drole', 'rire', 'honte', 'gaffe', 'ridicule', 'embarrassant', 'tombé', 'glisse', 'pet', 'toilettes', 'malaise', 'oups', 'mdr', 'lol', 'hilarant'],
    en: ['funny', 'laugh', 'embarrassing', 'awkward', 'fell', 'slipped', 'fart', 'toilet', 'oops', 'lol', 'hilarious', 'cringe'],
    es: ['gracioso', 'risa', 'verguenza', 'ridiculo', 'me cai', 'bano', 'oops', 'jaja', 'divertido'],
    pt: ['engracado', 'rir', 'vergonha', 'ridiculo', 'cai', 'banheiro', 'oops', 'kkk', 'divertido'],
  },
  Triste: {
    fr: ['triste', 'pleure', 'pleurer', 'larmes', 'mort', 'deuil', 'seul', 'solitude', 'deprime', 'depression', 'douleur', 'souffre', 'perdu', 'vide', 'malheureux', 'suicide', 'anxiete', 'angoisse'],
    en: ['sad', 'cry', 'crying', 'tears', 'death', 'died', 'alone', 'lonely', 'depressed', 'depression', 'pain', 'suffering', 'lost', 'empty', 'anxiety'],
    es: ['triste', 'llorar', 'lagrimas', 'muerte', 'murio', 'solo', 'soledad', 'deprimido', 'dolor', 'sufro', 'perdido', 'ansiedad'],
    pt: ['triste', 'chorar', 'lagrimas', 'morte', 'morreu', 'sozinho', 'solidao', 'deprimido', 'dor', 'sofrendo', 'perdido', 'ansiedade'],
  },
  Argent: {
    fr: ['argent', 'dette', 'loyer', 'payer', 'banque', 'salaire', 'pauvre', 'riche', 'galere', 'facture', 'credit', 'prett', 'emprunt', 'fauché', 'euros', 'fcfa'],
    en: ['money', 'debt', 'rent', 'pay', 'bank', 'salary', 'poor', 'rich', 'broke', 'bill', 'credit', 'loan', 'dollars'],
    es: ['dinero', 'deuda', 'alquiler', 'pagar', 'banco', 'salario', 'pobre', 'rico', 'factura', 'credito', 'prestamo'],
    pt: ['dinheiro', 'divida', 'aluguel', 'pagar', 'banco', 'salario', 'pobre', 'rico', 'conta', 'credito', 'emprestimo'],
  },
  Travail: {
    fr: ['travail', 'patron', 'boss', 'collegue', 'bureau', 'licencie', 'demission', 'entretien', 'emploi', 'job', 'chef', 'reunion'],
    en: ['work', 'boss', 'colleague', 'office', 'fired', 'quit', 'interview', 'job', 'manager', 'meeting'],
    es: ['trabajo', 'jefe', 'companero', 'oficina', 'despedido', 'renuncie', 'entrevista', 'empleo', 'reunion'],
    pt: ['trabalho', 'chefe', 'colega', 'escritorio', 'demitido', 'pedi demissao', 'entrevista', 'emprego', 'reuniao'],
  },
  École: {
    fr: ['ecole', 'prof', 'professeur', 'examen', 'classe', 'eleve', 'etudiant', 'universite', 'note', 'diplome', 'cours', 'devoir'],
    en: ['school', 'teacher', 'exam', 'class', 'student', 'university', 'grade', 'diploma', 'homework', 'college'],
    es: ['escuela', 'profesor', 'examen', 'clase', 'estudiante', 'universidad', 'nota', 'diploma', 'tarea'],
    pt: ['escola', 'professor', 'exame', 'aula', 'aluno', 'universidade', 'nota', 'diploma', 'licao'],
  },
  Secret: {
    fr: ['secret', 'jamais dit', 'personne ne sait', 'mensonge', 'menti', 'cache', 'honteux', 'confession', 'avoue', 'culpabilite'],
    en: ['secret', 'never told', 'nobody knows', 'lie', 'lied', 'hidden', 'ashamed', 'confession', 'guilty'],
    es: ['secreto', 'nunca dije', 'nadie sabe', 'mentira', 'menti', 'oculto', 'verguenza', 'confesion', 'culpa'],
    pt: ['segredo', 'nunca contei', 'ninguem sabe', 'mentira', 'menti', 'escondido', 'vergonha', 'confissao', 'culpa'],
  },
  Amitié: {
    fr: ['ami', 'amie', 'meilleur ami', 'meilleure amie', 'trahison', 'trahi', 'pote', 'copains'],
    en: ['friend', 'best friend', 'betrayal', 'betrayed', 'buddy', 'friends'],
    es: ['amigo', 'amiga', 'mejor amigo', 'traicion', 'traicionado'],
    pt: ['amigo', 'amiga', 'melhor amigo', 'traicao', 'traido'],
  },
  Nuit: {
    fr: ['nuit', 'insomnie', 'dormir', 'reve', 'cauchemar', '3h du matin', 'pensees', 'reveille'],
    en: ['night', 'insomnia', 'sleep', 'dream', 'nightmare', '3am', 'thoughts', 'awake'],
    es: ['noche', 'insomnio', 'dormir', 'sueno', 'pesadilla', 'pensamientos', 'despierto'],
    pt: ['noite', 'insonia', 'dormir', 'sonho', 'pesadelo', 'pensamentos', 'acordado'],
  },
};

const LANGUAGE_WORDS: Record<'fr' | 'en' | 'es' | 'pt', string[]> = {
  fr: ['je', 'tu', 'il', 'elle', 'nous', 'vous', 'les', 'des', 'une', 'est', 'dans', 'pour', 'avec', 'mais', 'hier', "aujourd'hui"],
  en: ['i', 'you', 'he', 'she', 'we', 'they', 'the', 'and', 'was', 'with', 'but', 'yesterday', 'today', 'my'],
  es: ['yo', 'tu', 'el', 'ella', 'nosotros', 'los', 'las', 'una', 'esta', 'con', 'pero', 'ayer', 'hoy', 'mi'],
  pt: ['eu', 'voce', 'ele', 'ela', 'nos', 'os', 'as', 'uma', 'esta', 'com', 'mas', 'ontem', 'hoje', 'meu', 'minha'],
};

const PRIORITY_ORDER: Array<Exclude<ClassifiedCategory, 'Autre'>> = [
  'Famille',
  'Amour',
  'Triste',
  'Secret',
  'Argent',
  'Drôle',
  'Travail',
  'École',
  'Amitié',
  'Nuit',
];

const EMOTION_KEYWORDS: Record<Exclude<DetectedEmotion, 'neutre'>, string[]> = {
  tristesse: Array.from(
    new Set([
      ...KEYWORDS.Triste.fr,
      ...KEYWORDS.Triste.en,
      ...KEYWORDS.Triste.es,
      ...KEYWORDS.Triste.pt,
    ])
  ),
  joie: ['heureux', 'content', 'sourire', 'happy', 'feliz'],
  colère: ['colere', 'enerve', 'furieux', 'angry', 'enojado', 'raiva'],
  honte: ['honte', 'ashamed', 'verguenza', 'vergonha'],
};

const EMOTION_LABELS: Record<DetectedEmotion, string> = {
  tristesse: 'Tristesse',
  joie: 'Joie',
  colère: 'Colère',
  honte: 'Honte',
  neutre: 'Neutre',
};

const CATEGORY_TO_STORY_CATEGORY: Record<ClassifiedCategory, StoryCategory> = {
  Amour: 'amour',
  Famille: 'famille',
  Drôle: 'drole',
  Triste: 'triste',
  Argent: 'argent',
  Travail: 'travail',
  École: 'travail',
  Secret: 'secrets',
  Amitié: 'secrets',
  Nuit: 'nuit',
  Autre: 'secrets',
};

const PARENTS_TRIGGERS = ['maman', 'mere', 'mom', 'mama', 'mae'];
const RUPTURE_TRIGGERS = ['ex', 'rupture', 'breakup'];
const DETTE_TRIGGERS = ['dette', 'debt'];

export function normalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’]/g, "'");
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const regexCache = new Map<string, RegExp>();

function hasKeyword(normalizedText: string, rawKeyword: string): boolean {
  if (!normalizedText) return false;
  const kw = normalizeForMatch(rawKeyword.trim());
  if (!kw) return false;
  let rx = regexCache.get(kw);
  if (!rx) {
    rx = new RegExp(`(^|[^a-z0-9'])${escapeRegExp(kw)}([^a-z0-9']|$)`);
    regexCache.set(kw, rx);
  }
  return rx.test(normalizedText);
}

function scoreKeywordList(
  normTitle: string,
  normText: string,
  words: string[]
): { score: number; matched: Array<{ word: string; points: number }> } {
  const seen = new Set<string>();
  let score = 0;
  const matched: Array<{ word: string; points: number }> = [];

  for (const raw of words) {
    const norm = normalizeForMatch(raw);
    if (seen.has(norm)) continue;
    seen.add(norm);

    let pts = 0;
    if (hasKeyword(normTitle, norm)) pts += 3;
    if (hasKeyword(normText, norm)) pts += 1;
    if (pts > 0) {
      score += pts;
      matched.push({ word: raw, points: pts });
    }
  }

  return { score, matched };
}

export function classifyConfession(title: string, text: string): ClassificationResult {
  const normTitle = normalizeForMatch(title);
  const normText = normalizeForMatch(text);

  // 1. Score every category (title = 3 pts, text = 1 pt)
  let bestCategory: ClassifiedCategory = 'Autre';
  let bestScore = 0;
  const matchedMap = new Map<string, number>();

  for (const cat of PRIORITY_ORDER) {
    const dict = KEYWORDS[cat];
    const allWords = [...dict.fr, ...dict.en, ...dict.es, ...dict.pt];
    const { score, matched } = scoreKeywordList(normTitle, normText, allWords);

    for (const m of matched) {
      const key = normalizeForMatch(m.word);
      const prev = matchedMap.get(key) || 0;
      if (m.points > prev) {
        matchedMap.set(key, m.points);
      }
    }

    // Strict '>' keeps PRIORITY_ORDER on ties: Famille > Amour > Triste > Secret > Argent > Drôle
    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
    }
  }

  // 2. Top 3 matched keywords as tags
  const tags = Array.from(matchedMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([word]) => word);

  // 3. Language detection (title = 3 pts, text = 1 pt)
  let bestLang: LanguageCode | null = null;
  let bestLangScore = 0;
  const langOrder: Array<'fr' | 'en' | 'es' | 'pt'> = ['fr', 'en', 'es', 'pt'];
  for (const l of langOrder) {
    const { score } = scoreKeywordList(normTitle, normText, LANGUAGE_WORDS[l]);
    if (score > bestLangScore) {
      bestLangScore = score;
      bestLang = l.toUpperCase() as LanguageCode;
    }
  }

  // 4. Emotion detection (title = 3 pts, text = 1 pt)
  let bestEmotion: DetectedEmotion = 'neutre';
  let bestEmotionScore = 0;
  const emotionOrder: Array<Exclude<DetectedEmotion, 'neutre'>> = [
    'tristesse',
    'colère',
    'honte',
    'joie',
  ];
  for (const emo of emotionOrder) {
    const { score } = scoreKeywordList(normTitle, normText, EMOTION_KEYWORDS[emo]);
    if (score > bestEmotionScore) {
      bestEmotionScore = score;
      bestEmotion = emo;
    }
  }

  // 5. Sub-category rule
  let subCategory: string = bestCategory;
  if (bestCategory === 'Famille' && PARENTS_TRIGGERS.some((w) => hasKeyword(normTitle, w) || hasKeyword(normText, w))) {
    subCategory = 'Parents';
  } else if (bestCategory === 'Amour' && RUPTURE_TRIGGERS.some((w) => hasKeyword(normTitle, w) || hasKeyword(normText, w))) {
    subCategory = 'Rupture';
  } else if (bestCategory === 'Argent' && DETTE_TRIGGERS.some((w) => hasKeyword(normTitle, w) || hasKeyword(normText, w))) {
    subCategory = 'Dette';
  }

  return {
    category: bestCategory,
    storyCategory: CATEGORY_TO_STORY_CATEGORY[bestCategory],
    subCategory,
    emotion: bestEmotion,
    emotionLabel: EMOTION_LABELS[bestEmotion],
    lang: bestLang,
    tags,
    score: bestScore,
  };
}
