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

export type DetectedEmotion =
  | 'joie'
  | 'tristesse'
  | 'colère'
  | 'honte'
  | 'peur'
  | 'amour'
  | 'neutre';

export type DictLang = 'fr' | 'en' | 'es' | 'pt' | 'ar' | 'zh';

export interface StoryAnalysisJson {
  langue: DictLang;
  categorie: ClassifiedCategory;
  sousCategorie: string;
  emotion: DetectedEmotion;
  intensite: number;
  tags: string[];
  confiance: number;
  titreSuggere: string;
}

export interface ClassificationResult extends StoryAnalysisJson {
  category: ClassifiedCategory;
  storyCategory: StoryCategory;
  subCategory: string;
  emotionLabel: string;
  lang: LanguageCode | null;
  score: number;
  source: 'gemini' | 'keywords';
  moderationBlocked?: boolean;
  moderationReason?: string;
}

export const ALL_CLASSIFIED_CATEGORIES: ClassifiedCategory[] = [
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
];

export const ALL_DETECTED_EMOTIONS: DetectedEmotion[] = [
  'joie',
  'tristesse',
  'colère',
  'honte',
  'peur',
  'amour',
  'neutre',
];

export const KEYWORDS: Record<
  Exclude<ClassifiedCategory, 'Autre'>,
  Record<DictLang, string[]>
> = {
  Amour: {
    fr: [
      'amour',
      'amoureux',
      'amoureuse',
      'amoureuses',
      'copain',
      'copine',
      'petit ami',
      'petite amie',
      'ex',
      'rupture',
      'coeur brise',
      'mariage',
      'marie',
      'femme',
      'mari',
      'crush',
      'embrasser',
      'baiser',
      'trompe',
      'infidele',
      'jaloux',
      'jalouse',
      'romantique',
      'fiance',
      'divorce',
      'separe',
      'quitte',
      'reviens',
      "je t'aime",
    ],
    en: ['love', 'boyfriend', 'girlfriend', 'ex', 'breakup', 'broken heart', 'marriage', 'husband', 'wife', 'crush', 'kiss', 'cheated', 'cheating', 'jealous', 'romantic', 'fiance', 'divorce', 'left me', 'i love you'],
    es: ['amor', 'novio', 'novia', 'ex', 'ruptura', 'corazon roto', 'matrimonio', 'esposo', 'esposa', 'beso', 'engano', 'celos', 'romantico', 'divorcio', 'te amo', 'me dejo'],
    pt: ['amor', 'namorado', 'namorada', 'ex', 'termino', 'coracao partido', 'casamento', 'marido', 'esposa', 'beijo', 'traiu', 'ciumes', 'romantico', 'divorcio', 'te amo', 'me deixou'],
    ar: ['حب', 'أحب', 'احب', 'حبيب', 'حبيبة', 'زوج', 'زوجة', 'زواج', 'انفصال', 'طلاق', 'خيانة', 'غيرة'],
    zh: ['爱', '爱情', '男朋友', '女朋友', '分手', '结婚', '老公', '老婆', '暗恋', '喜欢', '离婚', '前任'],
  },
  Famille: {
    fr: ['maman', 'mere', 'papa', 'pere', 'parents', 'famille', 'frere', 'soeur', 'enfant', 'fils', 'fille', 'bebe', 'grand-mere', 'grand-pere', 'tante', 'oncle', 'cousin', 'maison familiale'],
    en: ['mom', 'mother', 'dad', 'father', 'parents', 'family', 'brother', 'sister', 'child', 'son', 'daughter', 'baby', 'grandmother', 'grandfather', 'aunt', 'uncle', 'cousin'],
    es: ['mama', 'madre', 'papa', 'padre', 'padres', 'familia', 'hermano', 'hermana', 'hijo', 'hija', 'bebe', 'abuela', 'abuelo', 'tia', 'tio', 'primo'],
    pt: ['mae', 'pai', 'pais', 'familia', 'irmao', 'irma', 'filho', 'filha', 'bebe', 'avo', 'tia', 'tio', 'primo', 'crianca'],
    ar: ['عائلة', 'عائلتي', 'أمي', 'امي', 'أبي', 'ابي', 'أخي', 'اخي', 'أختي', 'اختي', 'والدي', 'ابني', 'ابنتي'],
    zh: ['家庭', '家人', '妈妈', '爸爸', '父母', '哥哥', '弟弟', '姐姐', '妹妹', '孩子', '儿子', '女儿'],
  },
  Drôle: {
    fr: ['drole', 'rire', 'honte drole', 'gaffe', 'ridicule', 'embarrassant', 'tombé', 'glisse', 'pet', 'toilettes', 'malaise', 'oups', 'mdr', 'lol', 'hilarant', 'blague', 'mort de rire'],
    en: ['funny', 'laugh', 'embarrassing', 'awkward', 'fell', 'slipped', 'fart', 'toilet', 'oops', 'lol', 'hilarious', 'cringe', 'joke'],
    es: ['gracioso', 'risa', 'verguenza', 'ridiculo', 'me cai', 'bano', 'oops', 'jaja', 'divertido', 'broma'],
    pt: ['engracado', 'rir', 'vergonha', 'ridiculo', 'cai', 'banheiro', 'oops', 'kkk', 'divertido', 'piada'],
    ar: ['مضحك', 'ضحك', 'موقف محرج', 'غبي', 'هاها'],
    zh: ['搞笑', '好笑', '笑死', '尴尬', '社死', '糗事', '哈哈'],
  },
  Triste: {
    fr: ['triste', 'tristesse', 'pleure', 'pleurer', 'pleurs', 'larmes', 'mort', 'deuil', 'seul', 'solitude', 'deprime', 'depression', 'douleur', 'souffre', 'perdu', 'vide', 'malheureux', 'anxiete', 'angoisse'],
    en: ['sad', 'sadness', 'cry', 'crying', 'tears', 'death', 'died', 'alone', 'lonely', 'depressed', 'depression', 'pain', 'suffering', 'lost', 'empty', 'anxiety'],
    es: ['triste', 'tristeza', 'llorar', 'lagrimas', 'muerte', 'murio', 'solo', 'soledad', 'deprimido', 'dolor', 'sufro', 'perdido', 'ansiedad'],
    pt: ['triste', 'tristeza', 'chorar', 'lagrimas', 'morte', 'morreu', 'sozinho', 'solidao', 'deprimido', 'dor', 'sofrendo', 'perdido', 'ansiedade'],
    ar: ['حزين', 'حزن', 'أبكي', 'ابكي', 'دموع', 'وحيد', 'وحدة', 'اكتئاب', 'ألم', 'قلق'],
    zh: ['伤感', '难过', '哭', '眼泪', '孤独', '抑郁', '痛苦', '失落', '焦虑'],
  },
  Argent: {
    fr: ['argent', 'dette', 'loyer', 'payer', 'banque', 'salaire', 'pauvre', 'riche', 'galere', 'facture', 'credit', 'pret', 'emprunt', 'fauché', 'euros', 'fcfa'],
    en: ['money', 'debt', 'rent', 'pay', 'bank', 'salary', 'poor', 'rich', 'broke', 'bill', 'credit', 'loan', 'dollars'],
    es: ['dinero', 'deuda', 'alquiler', 'pagar', 'banco', 'salario', 'pobre', 'rico', 'factura', 'credito', 'prestamo'],
    pt: ['dinheiro', 'divida', 'aluguel', 'pagar', 'banco', 'salario', 'pobre', 'rico', 'conta', 'credito', 'emprestimo'],
    ar: ['مال', 'فلوس', 'ديون', 'دين', 'إيجار', 'بنك', 'راتب', 'فقير'],
    zh: ['钱', '负债', '借钱', '房租', '银行', '工资', '穷', '账单', '贷款'],
  },
  Travail: {
    fr: ['travail', 'patron', 'boss', 'collegue', 'bureau', 'licencie', 'demission', 'entretien', 'emploi', 'job', 'chef', 'reunion'],
    en: ['work', 'boss', 'colleague', 'office', 'fired', 'quit', 'interview', 'job', 'manager', 'meeting'],
    es: ['trabajo', 'jefe', 'companero', 'oficina', 'despedido', 'renuncie', 'entrevista', 'empleo', 'reunion'],
    pt: ['trabalho', 'chefe', 'colega', 'escritorio', 'demitido', 'pedi demissao', 'entrevista', 'emprego', 'reuniao'],
    ar: ['عمل', 'وظيفة', 'مدير', 'زميل', 'مكتب', 'راتب', 'شغل'],
    zh: ['工作', '老板', '同事', '办公室', '辞职', '面试', '职场', '加班'],
  },
  École: {
    fr: ['ecole', 'prof', 'professeur', 'examen', 'classe', 'eleve', 'etudiant', 'universite', 'note', 'diplome', 'cours', 'devoir'],
    en: ['school', 'teacher', 'exam', 'class', 'student', 'university', 'grade', 'diploma', 'homework', 'college'],
    es: ['escuela', 'profesor', 'examen', 'clase', 'estudiante', 'universidad', 'nota', 'diploma', 'tarea'],
    pt: ['escola', 'professor', 'exame', 'aula', 'aluno', 'universidade', 'nota', 'diploma', 'licao'],
    ar: ['مدرسة', 'جامعة', 'أستاذ', 'امتحان', 'طالب', 'دراسة'],
    zh: ['学校', '老师', '考试', '同学', '学生', '大学', '成绩', '作业'],
  },
  Secret: {
    fr: ['secret', 'jamais dit', 'personne ne sait', 'mensonge', 'menti', 'cache', 'honteux', 'confession', 'avoue', 'culpabilite'],
    en: ['secret', 'never told', 'nobody knows', 'lie', 'lied', 'hidden', 'ashamed', 'confession', 'guilty'],
    es: ['secreto', 'nunca dije', 'nadie sabe', 'mentira', 'menti', 'oculto', 'verguenza', 'confesion', 'culpa'],
    pt: ['segredo', 'nunca contei', 'ninguem sabe', 'mentira', 'menti', 'escondido', 'vergonha', 'confissao', 'culpa'],
    ar: ['سر', 'أسرار', 'كذب', 'كذبت', 'أخفي', 'لا أحد يعرف', 'اعتراف'],
    zh: ['秘密', '瞒着', '谎言', '撒谎', '没人知道', '坦白', '内疚'],
  },
  Amitié: {
    fr: ['ami', 'amie', 'meilleur ami', 'meilleure amie', 'trahison', 'trahi', 'pote', 'copains'],
    en: ['friend', 'best friend', 'betrayal', 'betrayed', 'buddy', 'friends'],
    es: ['amigo', 'amiga', 'mejor amigo', 'traicion', 'traicionado'],
    pt: ['amigo', 'amiga', 'melhor amigo', 'traicao', 'traido'],
    ar: ['صديق', 'صديقة', 'صديقي', 'خيانة', 'أصدقاء'],
    zh: ['朋友', '闺蜜', '好友', '背叛', '友谊'],
  },
  Nuit: {
    fr: ['nuit', 'insomnie', 'dormir', 'reve', 'cauchemar', '3h du matin', 'pensees', 'reveille'],
    en: ['night', 'insomnia', 'sleep', 'dream', 'nightmare', '3am', 'thoughts', 'awake'],
    es: ['noche', 'insomnio', 'dormir', 'sueno', 'pesadilla', 'pensamientos', 'despierto'],
    pt: ['noite', 'insonia', 'dormir', 'sonho', 'pesadelo', 'pensamentos', 'acordado'],
    ar: ['ليل', 'أرق', 'نوم', 'حلم', 'كابوس', 'سهر'],
    zh: ['深夜', '失眠', '睡觉', '梦', '噩梦', '熬夜'],
  },
};

const LANGUAGE_WORDS: Record<'fr' | 'en' | 'es' | 'pt', string[]> = {
  fr: ['je', 'tu', 'il', 'elle', 'nous', 'vous', 'les', 'des', 'une', 'est', 'dans', 'pour', 'avec', 'mais', 'hier', "aujourd'hui", 'mes', 'mon', 'ma', 'suis', 'pas'],
  en: ['i', 'you', 'he', 'she', 'we', 'they', 'the', 'and', 'was', 'with', 'but', 'yesterday', 'today', 'my', 'am', 'did', 'it'],
  es: ['yo', 'tu', 'el', 'ella', 'nosotros', 'los', 'las', 'una', 'esta', 'con', 'pero', 'ayer', 'hoy', 'mi', 'estoy'],
  pt: ['eu', 'voce', 'ele', 'ela', 'nos', 'os', 'as', 'uma', 'esta', 'com', 'mas', 'ontem', 'hoje', 'meu', 'minha', 'estou'],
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

const EMOTION_KEYWORDS_BY_LANG: Record<
  DictLang,
  Record<Exclude<DetectedEmotion, 'neutre'>, string[]>
> = {
  fr: {
    tristesse: KEYWORDS.Triste.fr,
    joie: ['heureux', 'heureuse', 'content', 'contente', 'sourire', 'fier', 'fiere', 'rire', 'mdr', 'drole'],
    colère: ['colere', 'enerve', 'furieux', 'furieuse', 'rage', 'trahison', 'trahi', 'deteste'],
    honte: ['honte', 'honteux', 'honteuse', 'gene', 'ridicule', 'gaffe', 'malaise'],
    peur: ['peur', 'angoisse', 'anxiete', 'terrifie', 'panique', 'cauchemar', 'stresse', 'effraye'],
    amour: ['amour', 'amoureux', 'amoureuse', 'crush', 'tendresse', "je t'aime", 'coeur'],
  },
  en: {
    tristesse: KEYWORDS.Triste.en,
    joie: ['happy', 'smile', 'proud', 'joy', 'glad', 'funny', 'laugh'],
    colère: ['angry', 'furious', 'mad', 'rage', 'betrayed', 'hate'],
    honte: ['ashamed', 'shame', 'embarrassed', 'awkward', 'cringe'],
    peur: ['afraid', 'scared', 'fear', 'panic', 'anxiety', 'nightmare', 'terrified'],
    amour: ['love', 'crush', 'affection', 'i love you', 'heart'],
  },
  es: {
    tristesse: KEYWORDS.Triste.es,
    joie: ['feliz', 'alegre', 'sonrisa', 'orgulloso', 'risa', 'gracioso'],
    colère: ['enojado', 'furioso', 'rabia', 'odio', 'traicion'],
    honte: ['verguenza', 'pena', 'ridiculo'],
    peur: ['miedo', 'panico', 'ansiedad', 'pesadilla', 'asustado'],
    amour: ['amor', 'te amo', 'carino', 'corazon'],
  },
  pt: {
    tristesse: KEYWORDS.Triste.pt,
    joie: ['feliz', 'alegre', 'sorriso', 'orgulhoso', 'rir', 'engracado'],
    colère: ['raiva', 'bravo', 'furioso', 'odio', 'traicao'],
    honte: ['vergonha', 'ridiculo'],
    peur: ['medo', 'panico', 'ansiedade', 'pesadelo', 'assustado'],
    amour: ['amor', 'te amo', 'carinho', 'coracao'],
  },
  ar: {
    tristesse: KEYWORDS.Triste.ar,
    joie: ['سعيد', 'فرح', 'ابتسامة', 'ضحك', 'مضحك'],
    colère: ['غضب', 'غاضب', 'خيانة'],
    honte: ['خجل', 'محرج'],
    peur: ['خوف', 'خائف', 'قلق', 'كابوس'],
    amour: ['حب', 'أحب', 'احب', 'حبيب', 'حبيبة'],
  },
  zh: {
    tristesse: KEYWORDS.Triste.zh,
    joie: ['开心', '快乐', '骄傲', '幸福', '好笑', '搞笑'],
    colère: ['生气', '愤怒', '背叛'],
    honte: ['羞耻', '尴尬', '丢脸', '社死'],
    peur: ['害怕', '恐惧', '焦虑', '噩梦'],
    amour: ['爱', '爱情', '喜欢', '暗恋'],
  },
};

export const EMOTION_LABELS: Record<DetectedEmotion, string> = {
  tristesse: 'Tristesse',
  joie: 'Joie',
  colère: 'Colère',
  honte: 'Honte',
  peur: 'Peur',
  amour: 'Amour',
  neutre: 'Neutre',
};

export const EMOTION_BADGE_STYLES: Record<
  DetectedEmotion,
  { emoji: string; classes: string }
> = {
  tristesse: {
    emoji: '💔',
    classes: 'bg-[#F3EEFF] text-[#6D28D9] dark:bg-[#2E1A4D] dark:text-[#C4B5FD]',
  },
  joie: {
    emoji: '😄',
    classes: 'bg-[#FFF3E6] text-[#C2410C] dark:bg-[#3A2112] dark:text-[#FDBA74]',
  },
  colère: {
    emoji: '😡',
    classes: 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#3B1517] dark:text-[#FCA5A5]',
  },
  honte: {
    emoji: '😳',
    classes: 'bg-[#E6FAF7] text-[#0F766E] dark:bg-[#113330] dark:text-[#5EEAD4]',
  },
  peur: {
    emoji: '😨',
    classes: 'bg-[#EEF2FF] text-[#4338CA] dark:bg-[#1E2146] dark:text-[#A5B4FC]',
  },
  amour: {
    emoji: '❤️',
    classes: 'bg-[#FFE6F0] text-[#D01057] dark:bg-[#3F1629] dark:text-[#FF8BB4]',
  },
  neutre: {
    emoji: '•',
    classes: 'bg-[#F4EEF1] text-[#5C5157] dark:bg-white/10 dark:text-zinc-300',
  },
};

export const CATEGORY_TO_STORY_CATEGORY: Record<ClassifiedCategory, StoryCategory> = {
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

export const STORY_CATEGORY_TO_CLASSIFIED: Record<StoryCategory, ClassifiedCategory> = {
  amour: 'Amour',
  famille: 'Famille',
  drole: 'Drôle',
  triste: 'Triste',
  argent: 'Argent',
  travail: 'Travail',
  secrets: 'Secret',
  nuit: 'Nuit',
};

const PARENTS_TRIGGERS = ['maman', 'mere', 'papa', 'pere', 'parents', 'mom', 'mama', 'mae', 'أمي', 'امي', '妈妈'];
const RUPTURE_TRIGGERS = ['ex', 'rupture', 'breakup', 'divorce', 'انفصال', '分手'];
const DETTE_TRIGGERS = ['dette', 'debt', 'loyer', 'pret', 'credit', 'ديون', 'دين', '负债'];
const BOSS_TRIGGERS = ['patron', 'boss', 'chef', 'manager', 'jefe', 'chefe', 'مدير', '老板'];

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

function hasNonLatinChars(str: string): boolean {
  return /[\u0600-\u06FF\u4E00-\u9FFF]/.test(str);
}

function hasKeyword(normalizedText: string, rawKeyword: string, allowPlural = true): boolean {
  if (!normalizedText) return false;
  const kw = normalizeForMatch(rawKeyword.trim());
  if (!kw) return false;

  if (hasNonLatinChars(kw)) {
    return normalizedText.includes(kw);
  }

  const pluralSuffix =
    allowPlural && !kw.includes(' ') && kw.length >= 3 && !kw.endsWith('s') && !kw.endsWith('x')
      ? '(?:s|x)?'
      : '';
  const cacheKey = `${kw}|${pluralSuffix}`;
  let rx = regexCache.get(cacheKey);
  if (!rx) {
    rx = new RegExp(`(^|[^a-z0-9'])${escapeRegExp(kw)}${pluralSuffix}([^a-z0-9']|$)`);
    regexCache.set(cacheKey, rx);
  }
  return rx.test(normalizedText);
}

function scoreKeywordList(
  normTitle: string,
  normText: string,
  words: string[],
  allowPlural = true
): { score: number; matched: Array<{ word: string; points: number }> } {
  const seen = new Set<string>();
  let score = 0;
  const matched: Array<{ word: string; points: number }> = [];

  for (const raw of words) {
    const norm = normalizeForMatch(raw);
    if (seen.has(norm)) continue;
    seen.add(norm);

    let pts = 0;
    if (hasKeyword(normTitle, norm, allowPlural)) pts += 3;
    if (hasKeyword(normText, norm, allowPlural)) pts += 1;
    if (pts > 0) {
      score += pts;
      matched.push({ word: raw, points: pts });
    }
  }

  return { score, matched };
}

function detectLanguageFirst(
  rawCombined: string,
  normTitle: string,
  normText: string
): LanguageCode | null {
  if (/[\u0600-\u06FF]/.test(rawCombined)) return 'AR';
  if (/[\u4E00-\u9FFF]/.test(rawCombined)) return 'ZH';

  let bestLang: LanguageCode | null = null;
  let bestLangScore = 0;
  const langOrder: Array<'fr' | 'en' | 'es' | 'pt'> = ['fr', 'en', 'es', 'pt'];
  for (const l of langOrder) {
    const { score } = scoreKeywordList(normTitle, normText, LANGUAGE_WORDS[l], false);
    if (score > bestLangScore) {
      bestLangScore = score;
      bestLang = l.toUpperCase() as LanguageCode;
    }
  }
  return bestLang;
}

export function suggestShortTitle(text: string, category: ClassifiedCategory, lang: DictLang): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) {
    if (lang === 'en') return 'Anonymous confession';
    if (lang === 'es') return 'Confesión anónima';
    if (lang === 'pt') return 'Confissão anônima';
    return 'Confession anonyme';
  }
  const firstSentence = clean.split(/[.!?。\n]+/)[0]?.trim() || clean;
  if (firstSentence.length <= 54) {
    return firstSentence;
  }
  const words = firstSentence.split(/\s+/);
  let out = '';
  for (const w of words) {
    const candidate = out ? `${out} ${w}` : w;
    if (candidate.length > 52) break;
    out = candidate;
  }
  if (out) return `${out.replace(/[,;:\s]+$/, '')}...`;
  return `${category} — ${clean.slice(0, 42)}...`;
}

export function estimateIntensity(
  rawCombined: string,
  emotion: DetectedEmotion,
  emotionScore: number
): number {
  let intensity = emotion === 'neutre' ? 3 : 5;
  if (emotionScore >= 2) intensity += 1;
  if (emotionScore >= 4) intensity += 1;
  const bangs = (rawCombined.match(/!+/g) || []).length;
  if (bangs >= 1) intensity += 1;
  if (bangs >= 3) intensity += 1;
  const letters = rawCombined.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 16) {
    const upperRatio = (rawCombined.match(/[A-Z]/g) || []).length / letters.length;
    if (upperRatio > 0.35) intensity += 1;
  }
  if (rawCombined.length > 350) intensity += 1;
  return Math.max(1, Math.min(10, intensity));
}

export function classifyConfession(
  title: string,
  text: string,
  preferredLang?: LanguageCode
): ClassificationResult {
  const rawCombined = `${title} ${text}`.trim();
  const normTitle = normalizeForMatch(title);
  const normText = normalizeForMatch(text);

  // 1. Detect language FIRST (AR/ZH script, then FR/EN/ES/PT stop-words)
  const detectedLang =
    detectLanguageFirst(rawCombined, normTitle, normText) || preferredLang || null;
  const dictLang: DictLang = (detectedLang ? detectedLang.toLowerCase() : 'fr') as DictLang;

  // 2. Score categories strictly using detected language dictionary (or all latin if truly unknown)
  let bestCategory: ClassifiedCategory = 'Autre';
  let bestScore = 0;
  let runnerUpScore = 0;
  const matchedMap = new Map<string, number>();

  for (const cat of PRIORITY_ORDER) {
    const dict = KEYWORDS[cat];
    const words = detectedLang
      ? dict[dictLang]
      : [...dict.fr, ...dict.en, ...dict.es, ...dict.pt];
    const { score, matched } = scoreKeywordList(normTitle, normText, words, true);

    for (const m of matched) {
      const key = normalizeForMatch(m.word);
      const prev = matchedMap.get(key) || 0;
      if (m.points > prev) {
        matchedMap.set(key, m.points);
      }
    }

    if (score > bestScore) {
      runnerUpScore = bestScore;
      bestScore = score;
      bestCategory = cat;
    } else if (score > runnerUpScore) {
      runnerUpScore = score;
    }
  }

  // 3. Top 3 matched keywords as tags (always preserved even when confiance < 60)
  const tags = Array.from(matchedMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([word]) => word);

  // 4. Confidence calculation (0-100). If < 60, category becomes 'Autre' while keeping tags.
  let confiance = 0;
  if (bestScore >= 1) {
    const margin = bestScore - runnerUpScore;
    if (bestScore === 1) {
      confiance = margin >= 1 ? 68 : 60;
    } else if (bestScore === 2) {
      confiance = Math.min(84, 72 + margin * 4);
    } else if (bestScore === 3) {
      confiance = Math.min(90, 80 + margin * 3);
    } else {
      confiance = Math.min(98, 86 + bestScore * 2);
    }
  } else {
    confiance = rawCombined.length > 0 ? 35 : 0;
  }

  if (confiance < 60) {
    bestCategory = 'Autre';
  }

  // 5. Emotion detection scoped to detected language
  let bestEmotion: DetectedEmotion = 'neutre';
  let bestEmotionScore = 0;
  const emotionOrder: Array<Exclude<DetectedEmotion, 'neutre'>> = [
    'tristesse',
    'colère',
    'peur',
    'honte',
    'amour',
    'joie',
  ];
  for (const emo of emotionOrder) {
    const emoWords = detectedLang
      ? EMOTION_KEYWORDS_BY_LANG[dictLang][emo]
      : [
          ...EMOTION_KEYWORDS_BY_LANG.fr[emo],
          ...EMOTION_KEYWORDS_BY_LANG.en[emo],
          ...EMOTION_KEYWORDS_BY_LANG.es[emo],
          ...EMOTION_KEYWORDS_BY_LANG.pt[emo],
        ];
    const { score } = scoreKeywordList(normTitle, normText, emoWords, true);
    if (score > bestEmotionScore) {
      bestEmotionScore = score;
      bestEmotion = emo;
    }
  }

  // 6. Sub-category rule
  let subCategory: string = bestCategory;
  if (
    bestCategory === 'Famille' &&
    PARENTS_TRIGGERS.some((w) => hasKeyword(normTitle, w) || hasKeyword(normText, w))
  ) {
    subCategory = 'Parents';
  } else if (
    bestCategory === 'Amour' &&
    RUPTURE_TRIGGERS.some((w) => hasKeyword(normTitle, w) || hasKeyword(normText, w))
  ) {
    subCategory = 'Rupture';
  } else if (
    bestCategory === 'Argent' &&
    DETTE_TRIGGERS.some((w) => hasKeyword(normTitle, w) || hasKeyword(normText, w))
  ) {
    subCategory = 'Dette';
  } else if (
    bestCategory === 'Travail' &&
    BOSS_TRIGGERS.some((w) => hasKeyword(normTitle, w) || hasKeyword(normText, w))
  ) {
    subCategory = 'Patron';
  }

  const intensite = estimateIntensity(rawCombined, bestEmotion, bestEmotionScore);
  const titreSuggere = title.trim() || suggestShortTitle(text, bestCategory, dictLang);

  return {
    langue: dictLang,
    categorie: bestCategory,
    category: bestCategory,
    storyCategory: CATEGORY_TO_STORY_CATEGORY[bestCategory],
    sousCategorie: subCategory,
    subCategory,
    emotion: bestEmotion,
    emotionLabel: EMOTION_LABELS[bestEmotion],
    intensite,
    tags,
    confiance,
    titreSuggere,
    lang: detectedLang,
    score: bestScore,
    source: 'keywords',
  };
}

/** Normalize raw Gemini JSON into a strictly validated ClassificationResult. */
export function normalizeAiClassification(
  raw: Partial<StoryAnalysisJson> & {
    moderationBlocked?: boolean;
    moderationReason?: string;
  },
  title: string,
  text: string
): ClassificationResult {
  const validLangs: DictLang[] = ['fr', 'en', 'es', 'pt', 'ar', 'zh'];
  const langue: DictLang =
    raw.langue && validLangs.includes(raw.langue.toLowerCase() as DictLang)
      ? (raw.langue.toLowerCase() as DictLang)
      : 'fr';

  const rawConf = Number(raw.confiance);
  const confiance = Number.isFinite(rawConf) ? Math.max(0, Math.min(100, Math.round(rawConf))) : 0;

  let categorie: ClassifiedCategory = ALL_CLASSIFIED_CATEGORIES.includes(
    raw.categorie as ClassifiedCategory
  )
    ? (raw.categorie as ClassifiedCategory)
    : 'Autre';

  // Rule: if confiance < 60, category must be 'Autre' while preserving tags
  if (confiance < 60) {
    categorie = 'Autre';
  }

  const emotion: DetectedEmotion = ALL_DETECTED_EMOTIONS.includes(raw.emotion as DetectedEmotion)
    ? (raw.emotion as DetectedEmotion)
    : 'neutre';

  const rawInt = Number(raw.intensite);
  const intensite = Number.isFinite(rawInt) ? Math.max(1, Math.min(10, Math.round(rawInt))) : 5;

  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .map((t) => String(t).trim().replace(/^#/, '').slice(0, 40))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const sousCategorie =
    typeof raw.sousCategorie === 'string' && raw.sousCategorie.trim()
      ? raw.sousCategorie.trim().slice(0, 40)
      : categorie;

  const titreSuggere =
    title.trim() ||
    (typeof raw.titreSuggere === 'string' && raw.titreSuggere.trim()
      ? raw.titreSuggere.trim().slice(0, 120)
      : suggestShortTitle(text, categorie, langue));

  return {
    langue,
    categorie,
    category: categorie,
    storyCategory: CATEGORY_TO_STORY_CATEGORY[categorie],
    sousCategorie,
    subCategory: sousCategorie,
    emotion,
    emotionLabel: EMOTION_LABELS[emotion],
    intensite,
    tags,
    confiance,
    titreSuggere,
    lang: langue.toUpperCase() as LanguageCode,
    score: confiance >= 60 ? 5 : 0,
    source: 'gemini',
    moderationBlocked: Boolean(raw.moderationBlocked),
    moderationReason:
      typeof raw.moderationReason === 'string' && raw.moderationReason.trim()
        ? raw.moderationReason.trim()
        : undefined,
  };
}
