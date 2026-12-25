export interface VercelReq {
  headers: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  url?: string;
}

export interface VercelRes {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export const CANONICAL_SITE_URL = 'https://www.confess.website';

export function getHeader(req: VercelReq, name: string): string {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

/**
 * Always returns the canonical production origin https://www.confess.website
 * (never apex without www, never preview *.vercel.app URLs).
 */
export function getBaseUrl(_req?: VercelReq): string {
  return CANONICAL_SITE_URL;
}

export const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID || 'oceanic-mariner-c4cnq';
export const FIRESTORE_DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  'ai-studio-confess-58126b87-4218-44b2-ae69-eac57b14a2f1';
export const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents`;

export type LangCode = 'FR' | 'EN' | 'ES' | 'PT' | 'AR' | 'ZH';
export type StoryCat =
  | 'amour'
  | 'drole'
  | 'triste'
  | 'famille'
  | 'secrets'
  | 'nuit'
  | 'argent'
  | 'travail';

export const LANG_SLUGS = ['fr', 'en', 'es', 'pt', 'ar', 'zh'] as const;
export const ALL_STORY_CATS: StoryCat[] = [
  'amour',
  'famille',
  'secrets',
  'argent',
  'travail',
  'drole',
  'triste',
  'nuit',
];

export const CATEGORY_SLUGS_BY_LANG: Record<LangCode, Record<StoryCat, string>> = {
  FR: {
    amour: 'amour',
    famille: 'famille',
    secrets: 'secrets',
    argent: 'argent',
    travail: 'travail',
    drole: 'drole',
    triste: 'triste',
    nuit: 'nuit',
  },
  EN: {
    amour: 'love',
    famille: 'family',
    secrets: 'secrets',
    argent: 'money',
    travail: 'work',
    drole: 'funny',
    triste: 'sad',
    nuit: 'night',
  },
  ES: {
    amour: 'amor',
    famille: 'familia',
    secrets: 'secretos',
    argent: 'dinero',
    travail: 'trabajo',
    drole: 'gracioso',
    triste: 'triste',
    nuit: 'noche',
  },
  PT: {
    amour: 'amor',
    famille: 'familia',
    secrets: 'segredos',
    argent: 'dinheiro',
    travail: 'trabalho',
    drole: 'engracado',
    triste: 'triste',
    nuit: 'noite',
  },
  AR: {
    amour: 'amour',
    famille: 'famille',
    secrets: 'secrets',
    argent: 'argent',
    travail: 'travail',
    drole: 'drole',
    triste: 'triste',
    nuit: 'nuit',
  },
  ZH: {
    amour: 'love',
    famille: 'family',
    secrets: 'secrets',
    argent: 'money',
    travail: 'work',
    drole: 'funny',
    triste: 'sad',
    nuit: 'night',
  },
};

export const CATEGORY_LABELS: Record<LangCode, Record<StoryCat, string>> = {
  FR: {
    amour: 'amour',
    drole: 'drôles',
    triste: 'tristes',
    famille: 'famille',
    secrets: 'secrets',
    nuit: 'nuit',
    argent: 'argent',
    travail: 'travail',
  },
  EN: {
    amour: 'love',
    drole: 'funny',
    triste: 'sad',
    famille: 'family',
    secrets: 'secret',
    nuit: 'late-night',
    argent: 'money',
    travail: 'work',
  },
  ES: {
    amour: 'amor',
    drole: 'divertidas',
    triste: 'tristes',
    famille: 'familia',
    secrets: 'secretos',
    nuit: 'noche',
    argent: 'dinero',
    travail: 'trabajo',
  },
  PT: {
    amour: 'amor',
    drole: 'engraçadas',
    triste: 'tristes',
    famille: 'família',
    secrets: 'segredos',
    nuit: 'noite',
    argent: 'dinheiro',
    travail: 'trabalho',
  },
  AR: {
    amour: 'الحب',
    drole: 'مضحكة',
    triste: 'حزينة',
    famille: 'العائلة',
    secrets: 'أسرار',
    nuit: 'الليل',
    argent: 'المال',
    travail: 'العمل',
  },
  ZH: {
    amour: '爱情',
    drole: '搞笑',
    triste: '伤感',
    famille: '家庭',
    secrets: '秘密',
    nuit: '深夜',
    argent: '金钱',
    travail: '工作',
  },
};

export const HOME_SEO_COPY: Record<
  LangCode,
  { title: string; description: string; heading: string; intro: string }
> = {
  FR: {
    title: 'confess. - Confessions anonymes et histoires de vie',
    description:
      'Lis et écoute des confessions anonymes et histoires vraies en texte et vocal. Amour, famille, secrets, humour — sans inscription et sans jugement.',
    heading: 'Confessions anonymes et histoires vraies en français',
    intro:
      'Sur confess., découvre chaque jour des confessions anonymes écrites et enregistrées en vocal par la communauté francophone. Amour, ruptures, famille, secrets, argent ou travail : partage librement ce que tu ressens, sans jugement.',
  },
  EN: {
    title: 'confess. - Anonymous confessions and real life stories',
    description:
      'Read and listen to anonymous confessions and true life stories in text and voice. Love, family, secrets, funny moments — no sign-up required.',
    heading: 'Anonymous confessions and true life stories in English',
    intro:
      'Explore authentic anonymous confessions written and spoken by the English-speaking community. Share love, family, secrets, money, or work stories safely and without judgment.',
  },
  ES: {
    title: 'confess. - Confesiones anónimas e historias reales',
    description:
      'Lee y escucha confesiones anónimas e historias de vida en texto y audio. Amor, familia, secretos y humor, sin registro ni juicios.',
    heading: 'Confesiones anónimas e historias de vida en español',
    intro:
      'Descubre confesiones reales compartidas de forma anónima en texto y voz por la comunidad hispanohablante. Habla de amor, familia, secretos, trabajo o dinero en un espacio respetuoso.',
  },
  PT: {
    title: 'confess. - Confissões anônimas e histórias reais',
    description:
      'Leia e ouça confissões anônimas e histórias de vida em texto e áudio. Amor, família, segredos e humor, sem cadastro e sem julgamentos.',
    heading: 'Confissões anônimas e histórias de vida em português',
    intro:
      'Encontre confissões verdadeiras compartilhadas anonimamente em texto e voz pela comunidade lusófona. Compartilhe sentimentos sobre amor, família, segredos, dinheiro ou trabalho com empatia.',
  },
  AR: {
    title: 'confess. - اعترافات مجهولة وقصص حياة حقيقية',
    description:
      'اقرأ واستمع إلى اعترافات مجهولة وقصص حياة حقيقية نصاً وصوتاً. حب، عائلة، أسرار ولحظات صادقة بدون تسجيل وبدون أحكام.',
    heading: 'اعترافات مجهولة وقصص حياة بالعربية',
    intro:
      'مساحة آمنة ومجهولة لقراءة ومشاركة القصص والاعترافات الحقيقية نصاً وصوتاً حول الحب والعائلة والأسرار والعمل والحياة اليومية دون أحكام مسبقة.',
  },
  ZH: {
    title: 'confess. - 匿名树洞与真实生活故事',
    description:
      '阅读和收听文字与语音匿名倾诉和真实人生故事。爱情、家庭、秘密与职场，无需注册，安心倾吐。',
    heading: '中文匿名倾诉与真实生活故事',
    intro:
      '在 confess. 匿名阅读与收听来自中文社区的真实故事与语音倾诉。无论关于爱情、家庭、秘密、金钱还是工作，这里都是安全、无评判的倾诉空间。',
  },
};

export function getCategorySeoCopy(
  lang: LangCode,
  cat: StoryCat
): { title: string; description: string; heading: string; intro: string } {
  const label = CATEGORY_LABELS[lang][cat];
  if (lang === 'EN') {
    return {
      title: `Anonymous ${label} confessions | confess.`,
      description: `Read and listen to anonymous ${label} confessions and true stories on confess. Safe, honest, judgment-free.`,
      heading: `Anonymous ${label} confessions`,
      intro: `Browse real anonymous ${label} confessions in text and voice. React with empathy or share your own anonymously.`,
    };
  }
  if (lang === 'ES') {
    return {
      title: `Confesiones de ${label} anónimas | confess.`,
      description: `Lee y escucha confesiones de ${label} anónimas e historias reales en texto y audio en confess.`,
      heading: `Confesiones de ${label} anónimas`,
      intro: `Explora historias reales y confesiones de ${label} escritas o grabadas en voz de forma anónima.`,
    };
  }
  if (lang === 'PT') {
    return {
      title: `Confissões de ${label} anônimas | confess.`,
      description: `Leia e ouça confissões de ${label} anônimas e histórias reais em texto e áudio no confess.`,
      heading: `Confissões de ${label} anônimas`,
      intro: `Descubra histórias verdadeiras e confissões de ${label} em texto e voz, sem cadastro e com respeito.`,
    };
  }
  if (lang === 'AR') {
    return {
      title: `اعترافات ${label} مجهولة | confess.`,
      description: `اقرأ واستمع إلى اعترافات وقصص ${label} مجهولة وحقيقية نصاً وصوتاً على confess.`,
      heading: `اعترافات ${label} مجهولة`,
      intro: `مجموعة من القصص والاعترافات الحقيقية حول ${label} مكتوبة ومسجلة بصوت مجهول في بيئة آمنة.`,
    };
  }
  if (lang === 'ZH') {
    return {
      title: `匿名${label}倾诉 | confess.`,
      description: `在 confess. 阅读和收听匿名${label}故事与真实语音倾诉，无需注册。`,
      heading: `匿名${label}倾诉`,
      intro: `浏览由社区成员匿名分享的真实${label}故事与语音倾诉。`,
    };
  }
  return {
    title: `Confessions ${label} anonymes | confess.`,
    description: `Lis et écoute des confessions ${label} anonymes et des histoires vraies en texte et vocal sur confess.`,
    heading: `Confessions ${label} anonymes`,
    intro: `Découvre des confessions ${label} anonymes et sincères partagées en texte et en audio sur confess. Sans inscription et sans jugement.`,
  };
}

export const STATIC_ROUTE_SEO: Record<
  string,
  { title: string; description: string; heading: string; intro: string; paragraphs: string[] }
> = {
  '/tendances': {
    title: 'Tendances — confessions les plus lues | confess.',
    description:
      'Découvre les confessions et histoires anonymes les plus lues, écoutées et partagées par la communauté confess.',
    heading: 'Confessions tendances du moment',
    intro:
      'Explore les histoires anonymes qui suscitent le plus d’émotions, de réactions et de « Moi aussi » sur confess.',
    paragraphs: [
      'Le classement des tendances met en avant les témoignages les plus consultés et soutenus dans les catégories amour, famille, secrets, humour, argent, travail, triste et nuit.',
      'Toutes les publications restent anonymes et peuvent être lues ou écoutées librement sans inscription.',
    ],
  },
  '/vocal': {
    title: 'Vocal — confessions audio anonymes | confess.',
    description:
      'Écoute des histoires vraies et confessions anonymes enregistrées en audio en continu sur confess.',
    heading: 'Confessions vocales anonymes',
    intro:
      'Écoute des témoignages audio authentiques partagés anonymement par la communauté, dans une ambiance bienveillante.',
    paragraphs: [
      'Les confessions vocales permettent de déposer un secret ou une émotion par la voix, sans révéler son identité.',
      'Lance l’écoute en continu et réagis avec empathie aux histoires qui te parlent.',
    ],
  },
  '/communaute': {
    title: 'Communauté en direct — confess.',
    description:
      'Rejoins des lecteurs et auditeurs anonymes bienveillants sur confess. et découvre l’activité de la communauté.',
    heading: 'La communauté confess.',
    intro:
      'Un espace multilingue et bienveillant où chacun peut lire, écouter et soutenir des histoires vraies en toute discrétion.',
    paragraphs: [
      'confess. rassemble des lecteurs et auditeurs francophones, anglophones, hispanophones, lusophones, arabophones et sinophones.',
      'Chaque échange repose sur le respect, l’écoute active et la protection de la vie privée.',
    ],
  },
  '/confidentialite': {
    title: 'Politique de confidentialité — confess.',
    description:
      'Transparence sur les données, Firebase, cookies, Google Analytics, Google AdSense et droits de suppression sur confess.',
    heading: 'Politique de confidentialité',
    intro:
      'confess. applique le principe de minimisation des données : aucune inscription nominative n’est exigée pour lire, écouter ou publier.',
    paragraphs: [
      'Les données techniques temporaires servent uniquement au bon fonctionnement, à la sécurité anti-abus et à la modération.',
      'Les cookies de mesure d’audience et de publicité (Google Analytics et Google AdSense) sont soumis au consentement préalable via Google Consent Mode v2.',
      'Tu peux demander la suppression d’une histoire ou exercer tes droits à tout moment depuis la page Contact.',
    ],
  },
  '/conditions': {
    title: "Conditions d'utilisation — confess.",
    description:
      "Âge minimum requis, contenus interdits, propriété des histoires, modération et suspension sur confess.",
    heading: "Conditions d'utilisation",
    intro:
      "En accédant à confess., tu acceptes les règles encadrant la publication anonyme, la modération et le respect des autres membres.",
    paragraphs: [
      'L’utilisation de la plateforme est réservée aux personnes âgées d’au moins 13 ans.',
      'Les propos haineux, le harcèlement, la divulgation de données personnelles de tiers (doxxing), le spam et les contenus illégaux sont strictement interdits et peuvent entraîner le retrait immédiat.',
      'Tu restes propriétaire des histoires et enregistrements que tu publies et peux demander leur retrait à tout moment.',
    ],
  },
  '/regles': {
    title: 'Règles de la communauté — confess.',
    description:
      'Règles de bienveillance, anonymat, signalement et masquage automatique des contenus sensibles sur confess.',
    heading: 'Règles de la communauté',
    intro:
      'Pour garder confess. sûr et respectueux, chaque publication doit protéger l’anonymat et la dignité de tous.',
    paragraphs: [
      'Ne partage jamais de nom complet, numéro de téléphone, adresse e-mail, adresse postale ni lien externe.',
      'Les contenus signalés par la communauté sont automatiquement masqués au-delà du seuil de modération puis examinés.',
    ],
  },
  '/a-propos': {
    title: 'À propos — confess.',
    description:
      'Présentation de confess., plateforme multilingue de confessions et d’histoires de vie anonymes en texte et vocal.',
    heading: 'À propos de confess.',
    intro:
      'confess. est une plateforme communautaire dédiée au partage anonyme d’histoires vraies, de secrets et d’émotions en texte et en audio.',
    paragraphs: [
      'Disponible en 6 langues (français, anglais, espagnol, portugais, arabe et chinois), le site permet de s’exprimer sans jugement autour de 8 rubriques thématiques.',
      'Notre priorité : préserver la bienveillance, la confidentialité des visiteurs et une expérience de lecture fluide sur mobile comme sur ordinateur.',
    ],
  },
  '/contact': {
    title: 'Contact — confess.',
    description:
      "Contacte l'équipe confess. pour une question, un signalement urgent ou une demande de retrait de contenu.",
    heading: 'Contacter l’équipe confess.',
    intro:
      'Écris-nous pour toute demande de retrait d’histoire, question sur tes données ou signalement prioritaire.',
    paragraphs: [
      'Indique l’identifiant (ID) ou l’URL de la publication concernée afin que l’équipe de modération puisse intervenir rapidement.',
    ],
  },
};

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function slugifyText(input: string, maxLen = 48): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, maxLen)
    .replace(/^-|-$/g, '');
}

export function parseStoryIdFromSegment(segment: string): string {
  const clean = decodeURIComponent(segment).trim();
  const firestoreMatch = clean.match(/^(s_\d+_[a-z0-9]+)(?:-|$)/i);
  if (firestoreMatch) return firestoreMatch[1];
  const sampleMatch = clean.match(/^([a-z]{2}-\d+)(?:-|$)/i);
  if (sampleMatch) return sampleMatch[1];
  return clean;
}

/** Canonical story URL: https://www.confess.website/histoire/{id} */
export function buildStoryPath(storyId: string): string {
  return `/histoire/${encodeURIComponent(storyId)}`;
}

export function slugToLang(slug: string): LangCode | null {
  const up = slug.toUpperCase();
  if (up === 'FR' || up === 'EN' || up === 'ES' || up === 'PT' || up === 'AR' || up === 'ZH') {
    return up;
  }
  return null;
}

export function slugToCategory(lang: LangCode, slug: string): StoryCat | null {
  const clean = slug.toLowerCase();
  const entries = Object.entries(CATEGORY_SLUGS_BY_LANG[lang]) as Array<[StoryCat, string]>;
  for (const [cat, catSlug] of entries) {
    if (catSlug === clean) return cat;
  }
  return null;
}

export interface FirestoreFields {
  [key: string]:
    | {
        stringValue?: string;
        booleanValue?: boolean;
        integerValue?: string;
        doubleValue?: number;
        timestampValue?: string;
      }
    | undefined;
}

export interface DynamicStorySeo {
  id: string;
  title: string;
  snippet: string;
  fullText: string;
  lang: string;
  category: string;
  detectedCategory: string;
  emotion: string;
  author: string;
  isAnonymous: boolean;
  createdAtIso: string;
  updatedAtIso: string;
  lastmodIso: string;
}

function readStringField(fields: FirestoreFields | undefined, key: string): string {
  return fields?.[key]?.stringValue || '';
}

function toIsoTimestamp(raw: string | undefined): string {
  if (!raw) return '';
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function mapDocToStorySeo(id: string, fields: FirestoreFields): DynamicStorySeo {
  const createdMsRaw = fields.createdAtMs?.integerValue;
  let createdAtIso = '';
  if (fields.createdAt?.timestampValue) {
    createdAtIso = toIsoTimestamp(fields.createdAt.timestampValue);
  } else if (createdMsRaw && Number.isFinite(Number(createdMsRaw))) {
    createdAtIso = new Date(Number(createdMsRaw)).toISOString();
  }
  const updatedAtIso = toIsoTimestamp(fields.updatedAt?.timestampValue);
  const lastmodIso = updatedAtIso || createdAtIso;
  const rawText = readStringField(fields, 'text').replace(/\s+/g, ' ').trim();
  const fullText = readStringField(fields, 'text').trim().slice(0, 6000);
  return {
    id,
    title: readStringField(fields, 'title') || 'Confession anonyme',
    snippet: rawText.slice(0, 160),
    fullText,
    lang: (readStringField(fields, 'lang') || 'FR').toLowerCase(),
    category: (readStringField(fields, 'category') || 'secrets').toLowerCase(),
    detectedCategory:
      readStringField(fields, 'detectedCategory') ||
      readStringField(fields, 'category') ||
      'Confession',
    emotion: readStringField(fields, 'emotion') || '',
    author: readStringField(fields, 'author') || 'Anonyme',
    isAnonymous: fields.isAnonymous?.booleanValue !== false,
    createdAtIso,
    updatedAtIso,
    lastmodIso,
  };
}

export interface FetchStoriesResult {
  ok: boolean;
  items: DynamicStorySeo[];
}

/**
 * Fetches ALL public, non-hidden stories from Firestore via REST :runQuery
 * (isHidden == false satisfies Firestore Security Rules without exposing admin credentials).
 * Paginates with offset up to 5000 docs and uses field projection for speed.
 */
export async function fetchPublicStoriesForSeoWithStatus(): Promise<FetchStoriesResult> {
  const pageSize = 500;
  const maxDocs = 5000;
  const byId = new Map<string, DynamicStorySeo>();

  try {
    for (let offset = 0; offset < maxDocs; offset += pageSize) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'stories' }],
            select: {
              fields: [
                { fieldPath: 'title' },
                { fieldPath: 'text' },
                { fieldPath: 'lang' },
                { fieldPath: 'category' },
                { fieldPath: 'detectedCategory' },
                { fieldPath: 'emotion' },
                { fieldPath: 'author' },
                { fieldPath: 'isAnonymous' },
                { fieldPath: 'isHidden' },
                { fieldPath: 'createdAt' },
                { fieldPath: 'createdAtMs' },
                { fieldPath: 'updatedAt' },
              ],
            },
            where: {
              fieldFilter: {
                field: { fieldPath: 'isHidden' },
                op: 'EQUAL',
                value: { booleanValue: false },
              },
            },
            orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
            offset,
            limit: pageSize,
          },
        }),
      }).finally(() => clearTimeout(timer));

      if (!res.ok) {
        return { ok: offset > 0, items: Array.from(byId.values()) };
      }

      const rows = (await res.json()) as Array<{
        document?: { name: string; fields?: FirestoreFields };
      }>;

      let fetchedCount = 0;
      for (const row of rows) {
        if (!row.document?.name || !row.document.fields) continue;
        fetchedCount += 1;
        if (row.document.fields.isHidden?.booleanValue === true) continue;
        const parts = row.document.name.split('/');
        const id = parts[parts.length - 1];
        if (!id || byId.has(id)) continue;
        byId.set(id, mapDocToStorySeo(id, row.document.fields));
      }

      if (fetchedCount < pageSize) break;
    }

    return { ok: true, items: Array.from(byId.values()) };
  } catch {
    return { ok: byId.size > 0, items: Array.from(byId.values()) };
  }
}

export async function fetchPublicStoriesForSeo(): Promise<DynamicStorySeo[]> {
  const result = await fetchPublicStoriesForSeoWithStatus();
  return result.items;
}

export interface SitemapStoryItem {
  id: string;
  lang: string;
  category: string;
  lastmodIso: string;
}

export interface FetchSitemapStoriesResult {
  ok: boolean;
  items: SitemapStoryItem[];
}

/**
 * Lightweight query for /sitemap.xml only: projects 6 tiny fields (omits full text/title/author)
 * and avoids orderBy filtering out any document missing createdAt.
 */
export async function fetchStoriesForSitemapWithStatus(): Promise<FetchSitemapStoriesResult> {
  const pageSize = 500;
  const maxDocs = 5000;
  const byId = new Map<string, SitemapStoryItem>();

  try {
    for (let offset = 0; offset < maxDocs; offset += pageSize) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'stories' }],
            select: {
              fields: [
                { fieldPath: 'isHidden' },
                { fieldPath: 'lang' },
                { fieldPath: 'category' },
                { fieldPath: 'createdAt' },
                { fieldPath: 'createdAtMs' },
                { fieldPath: 'updatedAt' },
              ],
            },
            where: {
              fieldFilter: {
                field: { fieldPath: 'isHidden' },
                op: 'EQUAL',
                value: { booleanValue: false },
              },
            },
            offset,
            limit: pageSize,
          },
        }),
      }).finally(() => clearTimeout(timer));

      if (!res.ok) {
        return { ok: offset > 0, items: Array.from(byId.values()) };
      }

      const rows = (await res.json()) as Array<{
        document?: { name: string; fields?: FirestoreFields };
      }>;

      let fetchedCount = 0;
      for (const row of rows) {
        if (!row.document?.name || !row.document.fields) continue;
        fetchedCount += 1;
        const fields = row.document.fields;
        if (fields.isHidden?.booleanValue === true) continue;
        const parts = row.document.name.split('/');
        const id = parts[parts.length - 1];
        if (!id || byId.has(id)) continue;

        const createdMsRaw = fields.createdAtMs?.integerValue;
        let createdAtIso = '';
        if (fields.createdAt?.timestampValue) {
          createdAtIso = toIsoTimestamp(fields.createdAt.timestampValue);
        } else if (createdMsRaw && Number.isFinite(Number(createdMsRaw))) {
          createdAtIso = new Date(Number(createdMsRaw)).toISOString();
        }
        const updatedAtIso = toIsoTimestamp(fields.updatedAt?.timestampValue);
        const lastmodIso = updatedAtIso || createdAtIso;

        byId.set(id, {
          id,
          lang: (readStringField(fields, 'lang') || 'FR').toLowerCase(),
          category: (readStringField(fields, 'category') || 'secrets').toLowerCase(),
          lastmodIso,
        });
      }

      if (fetchedCount < pageSize) break;
    }

    const items = Array.from(byId.values()).sort((a, b) =>
      b.lastmodIso.localeCompare(a.lastmodIso)
    );
    return { ok: true, items };
  } catch {
    const items = Array.from(byId.values()).sort((a, b) =>
      b.lastmodIso.localeCompare(a.lastmodIso)
    );
    return { ok: byId.size > 0, items };
  }
}

export async function fetchSingleStoryForSeo(storyId: string): Promise<DynamicStorySeo | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(storyId)) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${FIRESTORE_BASE}/stories/${encodeURIComponent(storyId)}`, {
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!res.ok) return null;
    const doc = (await res.json()) as { fields?: FirestoreFields };
    if (!doc.fields || doc.fields.isHidden?.booleanValue === true) return null;
    return mapDocToStorySeo(storyId, doc.fields);
  } catch {
    return null;
  }
}

export interface PublicSiteConfigResult {
  reachable: boolean;
  exists: boolean;
  config: Record<string, string | number | boolean>;
  adsTxt: string;
}

export async function fetchPublicSiteConfigFromFirestore(): Promise<PublicSiteConfigResult> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${FIRESTORE_BASE}/siteConfig/global`, {
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (res.status === 404) {
      return { reachable: true, exists: false, config: {}, adsTxt: '' };
    }
    if (!res.ok) {
      return { reachable: false, exists: false, config: {}, adsTxt: '' };
    }
    const doc = (await res.json()) as { fields?: FirestoreFields };
    const f = doc.fields || {};
    const num = (key: string, fallback: number): number => {
      const raw = f[key];
      const val =
        raw?.doubleValue ??
        (raw?.integerValue !== undefined ? Number(raw.integerValue) : NaN);
      return Number.isFinite(val) ? val : fallback;
    };
    const bool = (key: string, fallback: boolean): boolean => {
      const val = f[key]?.booleanValue;
      return typeof val === 'boolean' ? val : fallback;
    };
    return {
      reachable: true,
      exists: true,
      adsTxt: readStringField(f, 'adsTxt').trim(),
      config: {
        heroMode: readStringField(f, 'heroMode') === 'pinned' ? 'pinned' : 'auto',
        heroStoryId: readStringField(f, 'heroStoryId'),
        heroAudioUrl: readStringField(f, 'heroAudioUrl'),
        heroAudioTitle: readStringField(f, 'heroAudioTitle'),
        heroAudioDurationSec: num('heroAudioDurationSec', 0),
        announcementEnabled: bool('announcementEnabled', false),
        announcementText: readStringField(f, 'announcementText'),
        announcementLink: readStringField(f, 'announcementLink'),
        maintenancePublish: bool('maintenancePublish', false),
        maintenanceMessage: readStringField(f, 'maintenanceMessage'),
        autoHideThreshold: num('autoHideThreshold', 5),
        maxAudioDurationSec: num('maxAudioDurationSec', 180),
        maxTextLength: num('maxTextLength', 5000),
        adFeedFrequency: num('adFeedFrequency', 5),
        adsEnabled: bool('adsEnabled', false),
        adsensePubId: readStringField(f, 'adsensePubId'),
        adsenseSlotFeed: readStringField(f, 'adsenseSlotFeed'),
        adsenseSlotSidebar: readStringField(f, 'adsenseSlotSidebar'),
        ga4MeasurementId: readStringField(f, 'ga4MeasurementId'),
        publishCooldownSec: num('publishCooldownSec', 30),
        maxAudioSizeMB: num('maxAudioSizeMB', 10),
      },
    };
  } catch {
    return { reachable: false, exists: false, config: {}, adsTxt: '' };
  }
}

export async function fetchAdsTxtFromConfig(): Promise<string> {
  const result = await fetchPublicSiteConfigFromFirestore();
  return result.adsTxt;
}

/** Canonical editorial article URL path: /actus/{slug} */
export function buildActuPath(slug: string): string {
  return `/actus/${encodeURIComponent(slug)}`;
}

export function resolveAbsoluteMediaUrl(url: string | undefined, fallback?: string): string {
  const clean = (url || '').trim();
  if (/^https:\/\//i.test(clean)) return clean;
  if (clean.startsWith('/')) return `${CANONICAL_SITE_URL}${clean}`;
  return fallback || `${CANONICAL_SITE_URL}/og-default.jpg`;
}

export interface DynamicActuSeo {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  author: string;
  storyId: string;
  storyTitle: string;
  storyCategory: string;
  lang: string;
  isPublished: boolean;
  publishedAtIso: string;
  updatedAtIso: string;
  lastmodIso: string;
}

function mapDocToActuSeo(docId: string, fields: FirestoreFields): DynamicActuSeo {
  const slug = readStringField(fields, 'slug') || docId;
  const content = readStringField(fields, 'content').trim();
  const rawExcerpt = readStringField(fields, 'excerpt').replace(/\s+/g, ' ').trim();
  const excerpt = rawExcerpt || content.replace(/\s+/g, ' ').trim().slice(0, 160);
  const publishedAtIso =
    toIsoTimestamp(fields.publishedAt?.timestampValue) ||
    toIsoTimestamp(fields.createdAt?.timestampValue);
  const updatedAtIso = toIsoTimestamp(fields.updatedAt?.timestampValue);
  const lastmodIso = updatedAtIso || publishedAtIso;
  return {
    slug,
    title: readStringField(fields, 'title') || 'Article confess.',
    excerpt: excerpt.slice(0, 400),
    content,
    coverImageUrl: readStringField(fields, 'coverImageUrl').trim(),
    author: readStringField(fields, 'author').trim() || 'La rédaction confess.',
    storyId: readStringField(fields, 'storyId').trim(),
    storyTitle: readStringField(fields, 'storyTitle').trim(),
    storyCategory: readStringField(fields, 'storyCategory').trim(),
    lang: (readStringField(fields, 'lang') || 'FR').toLowerCase(),
    isPublished: fields.isPublished?.booleanValue === true,
    publishedAtIso,
    updatedAtIso,
    lastmodIso,
  };
}

export interface FetchActusResult {
  ok: boolean;
  items: DynamicActuSeo[];
}

/**
 * Fetches published editorial Actus articles from Firestore (isPublished == true).
 * Returns newest first by publishedAt/lastmodIso.
 */
export async function fetchPublishedActusWithStatus(maxDocs = 500): Promise<FetchActusResult> {
  const pageSize = 200;
  const bySlug = new Map<string, DynamicActuSeo>();

  try {
    for (let offset = 0; offset < maxDocs; offset += pageSize) {
      const limitVal = Math.min(pageSize, maxDocs - offset);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'actus' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'isPublished' },
                op: 'EQUAL',
                value: { booleanValue: true },
              },
            },
            offset,
            limit: limitVal,
          },
        }),
      }).finally(() => clearTimeout(timer));

      if (!res.ok) {
        return { ok: offset > 0, items: Array.from(bySlug.values()) };
      }

      const rows = (await res.json()) as Array<{
        document?: { name: string; fields?: FirestoreFields };
      }>;

      let fetchedCount = 0;
      for (const row of rows) {
        if (!row.document?.name || !row.document.fields) continue;
        fetchedCount += 1;
        if (row.document.fields.isPublished?.booleanValue !== true) continue;
        const parts = row.document.name.split('/');
        const id = parts[parts.length - 1];
        if (!id || bySlug.has(id)) continue;
        bySlug.set(id, mapDocToActuSeo(id, row.document.fields));
      }

      if (fetchedCount < limitVal) break;
    }

    const items = Array.from(bySlug.values()).sort((a, b) =>
      (b.publishedAtIso || b.lastmodIso).localeCompare(a.publishedAtIso || a.lastmodIso)
    );
    return { ok: true, items };
  } catch {
    const items = Array.from(bySlug.values()).sort((a, b) =>
      (b.publishedAtIso || b.lastmodIso).localeCompare(a.publishedAtIso || a.lastmodIso)
    );
    return { ok: bySlug.size > 0, items };
  }
}

export async function fetchSingleActuForSeo(slug: string): Promise<DynamicActuSeo | null> {
  const clean = slug.trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clean) || clean.length > 100) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${FIRESTORE_BASE}/actus/${encodeURIComponent(clean)}`, {
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!res.ok) return null;
    const doc = (await res.json()) as { fields?: FirestoreFields };
    if (!doc.fields || doc.fields.isPublished?.booleanValue !== true) return null;
    return mapDocToActuSeo(clean, doc.fields);
  } catch {
    return null;
  }
}

