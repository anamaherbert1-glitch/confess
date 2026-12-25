import { ActuArticle, AppRoute, LanguageCode, Story, StoryCategory } from '../types';

export const LANG_CODES_LOWER = ['fr', 'en', 'es', 'pt', 'ar', 'zh'] as const;
export type LangSlug = (typeof LANG_CODES_LOWER)[number];

export const CATEGORY_SLUGS_BY_LANG: Record<LanguageCode, Record<StoryCategory, string>> = {
  FR: {
    amour: 'amour',
    drole: 'drole',
    triste: 'triste',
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
    secrets: 'secrets',
    nuit: 'night',
    argent: 'money',
    travail: 'work',
  },
  ES: {
    amour: 'amor',
    drole: 'gracioso',
    triste: 'triste',
    famille: 'familia',
    secrets: 'secretos',
    nuit: 'noche',
    argent: 'dinero',
    travail: 'trabajo',
  },
  PT: {
    amour: 'amor',
    drole: 'engracado',
    triste: 'triste',
    famille: 'familia',
    secrets: 'segredos',
    nuit: 'noite',
    argent: 'dinheiro',
    travail: 'trabalho',
  },
  AR: {
    amour: 'amour',
    drole: 'drole',
    triste: 'triste',
    famille: 'famille',
    secrets: 'secrets',
    nuit: 'nuit',
    argent: 'argent',
    travail: 'travail',
  },
  ZH: {
    amour: 'love',
    drole: 'funny',
    triste: 'sad',
    famille: 'family',
    secrets: 'secrets',
    nuit: 'night',
    argent: 'money',
    travail: 'work',
  },
};

export function langCodeToSlug(lang: LanguageCode): LangSlug {
  return lang.toLowerCase() as LangSlug;
}

export function slugToLangCode(slug: string): LanguageCode | null {
  const up = slug.toUpperCase();
  if (up === 'FR' || up === 'EN' || up === 'ES' || up === 'PT' || up === 'AR' || up === 'ZH') {
    return up;
  }
  return null;
}

export function slugToCategory(lang: LanguageCode, slug: string): StoryCategory | null {
  const clean = slug.toLowerCase();
  const map = CATEGORY_SLUGS_BY_LANG[lang];
  for (const [cat, catSlug] of Object.entries(map) as Array<[StoryCategory, string]>) {
    if (catSlug === clean) return cat;
  }
  // Cross-language fallback for robustness
  for (const l of Object.keys(CATEGORY_SLUGS_BY_LANG) as LanguageCode[]) {
    for (const [cat, catSlug] of Object.entries(CATEGORY_SLUGS_BY_LANG[l]) as Array<
      [StoryCategory, string]
    >) {
      if (catSlug === clean) return cat;
    }
  }
  return null;
}

export function slugifyText(input: string, maxLen = 52): string {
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

/**
 * Extracts the exact story ID from a slugged URL segment like:
 * - "s_1734900000_ab12c-mon-ex-ma-quitte" -> "s_1734900000_ab12c"
 * - "fr-01-mon-premier-amour" -> "fr-01"
 * - "fr-01" -> "fr-01"
 */
export function parseStoryIdFromSegment(segment: string): string {
  const clean = decodeURIComponent(segment).trim();
  const firestoreMatch = clean.match(/^(s_\d+_[a-z0-9]+)(?:-|$)/i);
  if (firestoreMatch) return firestoreMatch[1];
  const sampleMatch = clean.match(/^([a-z]{2}-\d+)(?:-|$)/i);
  if (sampleMatch) return sampleMatch[1];
  return clean;
}

export function buildStoryPath(storyId: string, _titleOrText?: string): string {
  return `/histoire/${encodeURIComponent(storyId)}`;
}

export function buildActuPath(slug: string): string {
  return `/actus/${encodeURIComponent(slug)}`;
}

export function buildLangPath(lang: LanguageCode): string {
  return `/${langCodeToSlug(lang)}`;
}

export function buildCategoryPath(lang: LanguageCode, category: StoryCategory): string {
  return `/${langCodeToSlug(lang)}/${CATEGORY_SLUGS_BY_LANG[lang][category]}`;
}

export const CATEGORY_LABELS_LOCALIZED: Record<LanguageCode, Record<StoryCategory, string>> = {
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
    noche: 'noche',
    nuit: 'noche',
    argent: 'dinero',
    travail: 'trabajo',
  } as Record<StoryCategory, string>,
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
  LanguageCode,
  { title: string; description: string; heading: string; intro: string }
> = {
  FR: {
    title: 'confess. - Confessions anonymes et histoires de vie',
    description:
      'Lis et écoute des confessions anonymes et histoires vraies en texte et vocal. Amour, famille, secrets, humour — sans inscription et sans jugement.',
    heading: 'Confessions anonymes et histoires vraies en français',
    intro:
      'Sur confess., découvre chaque jour des confessions anonymes écrites et enregistrées en vocal par la communauté francophone. Amour, ruptures, famille, secrets, argent ou travail : partage librement ce que tu ressens, lis les témoignages des autres et échange avec bienveillance.',
  },
  EN: {
    title: 'confess. - Anonymous confessions and real life stories',
    description:
      'Read and listen to anonymous confessions and true life stories in text and voice. Love, family, secrets, funny moments — no sign-up required.',
    heading: 'Anonymous confessions and true life stories in English',
    intro:
      'Explore authentic anonymous confessions written and spoken by the English-speaking community. Whether it is love, family, secrets, late-night thoughts, money, or work, confess. gives you a safe, judgment-free space to share and feel understood.',
  },
  ES: {
    title: 'confess. - Confesiones anónimas e historias reales',
    description:
      'Lee y escucha confesiones anónimas e historias de vida en texto y audio. Amor, familia, secretos y humor, sin registro ni juicios.',
    heading: 'Confesiones anónimas e historias de vida en español',
    intro:
      'Descubre confesiones reales compartidas de forma anónima en texto y voz por la comunidad hispanohablante. Habla de amor, familia, secretos, trabajo o dinero en un espacio respetuoso y seguro.',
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
  lang: LanguageCode,
  category: StoryCategory
): { title: string; description: string; heading: string; intro: string } {
  const catLabel = CATEGORY_LABELS_LOCALIZED[lang][category];
  if (lang === 'EN') {
    return {
      title: `Anonymous ${catLabel} confessions | confess.`,
      description: `Read and listen to anonymous ${catLabel} confessions and true stories shared by our community on confess. Safe, honest, judgment-free.`,
      heading: `Anonymous ${catLabel} confessions`,
      intro: `Browse real, anonymous ${catLabel} confessions in text and voice. People share honest moments they have never told anyone else — react, relate with "Me too", or leave a supportive reply.`,
    };
  }
  if (lang === 'ES') {
    return {
      title: `Confesiones de ${catLabel} anónimas | confess.`,
      description: `Lee y escucha confesiones de ${catLabel} anónimas e historias reales en texto y audio. Comparte sin registro en confess.`,
      heading: `Confesiones de ${catLabel} anónimas`,
      intro: `Explora historias reales y confesiones de ${catLabel} escritas o grabadas en voz de forma anónima. Reacciona con empatía y descubre que no estás solo.`,
    };
  }
  if (lang === 'PT') {
    return {
      title: `Confissões de ${catLabel} anônimas | confess.`,
      description: `Leia e ouça confissões de ${catLabel} anônimas e histórias reais em texto e áudio no confess.`,
      heading: `Confissões de ${catLabel} anônimas`,
      intro: `Descubra histórias verdadeiras e confissões de ${catLabel} em texto e voz, compartilhadas sem cadastro e com respeito.`,
    };
  }
  if (lang === 'AR') {
    return {
      title: `اعترافات ${catLabel} مجهولة | confess.`,
      description: `اقرأ واستمع إلى اعترافات وقصص ${catLabel} مجهولة وحقيقية نصاً وصوتاً على confess.`,
      heading: `اعترافات ${catLabel} مجهولة`,
      intro: `مجموعة من القصص والاعترافات الحقيقية حول ${catLabel} مكتوبة ومسجلة بصوت مجهول في بيئة آمنة ومحترمة.`,
    };
  }
  if (lang === 'ZH') {
    return {
      title: `匿名${catLabel}倾诉 | confess.`,
      description: `在 confess. 阅读和收听匿名${catLabel}故事与真实语音倾诉，无需注册，安心分享。`,
      heading: `匿名${catLabel}倾诉`,
      intro: `浏览由社区成员匿名分享的真实${catLabel}故事与语音倾诉。你可以点赞共鸣、点击“我也是”，或留下温暖回复。`,
    };
  }
  return {
    title: `Confessions ${catLabel} anonymes | confess.`,
    description: `Lis et écoute des confessions ${catLabel} anonymes et des histoires vraies en texte et vocal sur confess. Sans inscription et sans jugement.`,
    heading: `Confessions ${catLabel} anonymes`,
    intro: `Découvre des confessions ${catLabel} anonymes et sincères partagées en texte et en audio sur confess. Réagis avec bienveillance, clique sur « Moi aussi » ou laisse un mot de soutien en restant anonyme.`,
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyClientSeo(params: {
  route: AppRoute;
  activeLang: LanguageCode;
  activeCategory: StoryCategory | 'tout';
  story?: Story | null;
  storyNotFound?: boolean;
  actu?: ActuArticle | null;
  actuNotFound?: boolean;
}): void {
  if (typeof document === 'undefined') return;
  const origin = window.location.origin;
  const { route, activeLang, activeCategory, story, storyNotFound, actu, actuNotFound } = params;

  let title = HOME_SEO_COPY.FR.title;
  let description = HOME_SEO_COPY.FR.description;
  let canonicalPath = '/';
  let robots = 'index,follow';
  let ogType = 'website';
  let ogImage = `${origin}/og-default.jpg`;
  let hreflangCategory: StoryCategory | null = null;
  let includeHreflangs = false;
  let jsonLd: Record<string, unknown> | Array<Record<string, unknown>> = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'confess.',
      url: origin,
      inLanguage: ['fr', 'en', 'es', 'pt', 'ar', 'zh'],
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'confess.',
      url: origin,
      logo: `${origin}/pwa-512x512.png`,
    },
  ];

  // Clear old hreflang links before adding fresh ones
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((n) => n.remove());

  if (route.page === 'not-found') {
    title = '404 — Page introuvable | confess.';
    description = 'Cette page est introuvable ou ne fonctionne plus sur confess.';
    canonicalPath = '/';
    robots = 'noindex,nofollow';
  } else if (route.page === 'admin' || route.page === 'profil') {
    title = route.page === 'admin' ? 'Administration — confess.' : 'Mon profil — confess.';
    description =
      route.page === 'admin'
        ? 'Espace de modération confess.'
        : 'Tes lectures et confessions locales sur confess.';
    canonicalPath = route.page === 'admin' ? '/herbert' : '/profil';
    robots = 'noindex,nofollow';
  } else if (route.page === 'histoire') {
    if (story && !story.isHidden && !storyNotFound) {
      const summary = story.text.replace(/\s+/g, ' ').trim().slice(0, 155);
      const catLabel = CATEGORY_LABELS_LOCALIZED[story.lang][story.category];
      title = `${story.title} — ${catLabel} | confess.`;
      description = `${summary}${story.text.length > 155 ? '…' : ''}`;
      canonicalPath = buildStoryPath(story.id, story.title);
      ogType = 'article';
      ogImage = `${origin}/og/story/${encodeURIComponent(story.id)}.svg`;
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: story.title,
        description: summary,
        inLanguage: story.lang.toLowerCase(),
        articleSection: story.detectedCategory || catLabel,
        datePublished: story.createdAtMs ? new Date(story.createdAtMs).toISOString() : undefined,
        author: { '@type': 'Person', name: story.isAnonymous ? 'Anonyme' : story.author },
        publisher: {
          '@type': 'Organization',
          name: 'confess.',
          logo: { '@type': 'ImageObject', url: `${origin}/pwa-512x512.png` },
        },
        mainEntityOfPage: `${origin}${canonicalPath}`,
        image: ogImage,
      };
    } else {
      title = 'Histoire introuvable — confess.';
      description = "Cette confession n'est plus disponible.";
      canonicalPath = `/histoire/${route.id}`;
      robots = 'noindex,nofollow';
    }
  } else if (route.page === 'actus') {
    title = 'Actus — Récits éditoriaux et sélections | confess.';
    description =
      'Découvre les articles éditoriaux signés de confess., inspirés des confessions les plus marquantes de la communauté.';
    canonicalPath = '/actus';
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'confess. — Actus',
      url: `${origin}/actus`,
      description,
      publisher: {
        '@type': 'Organization',
        name: 'confess.',
        logo: { '@type': 'ImageObject', url: `${origin}/pwa-512x512.png` },
      },
    };
  } else if (route.page === 'actu') {
    if (actu && actu.isPublished && !actuNotFound) {
      const summary = (actu.excerpt || actu.content.replace(/\s+/g, ' ').trim()).slice(0, 160);
      title = `${actu.title} | Actus confess.`;
      description = summary;
      canonicalPath = buildActuPath(actu.slug);
      ogType = 'article';
      ogImage = actu.coverImageUrl
        ? /^https:\/\//i.test(actu.coverImageUrl)
          ? actu.coverImageUrl
          : `${origin}${actu.coverImageUrl}`
        : `${origin}/og-default.jpg`;
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: actu.title,
        description: summary,
        image: [ogImage],
        inLanguage: actu.lang.toLowerCase(),
        ...(actu.storyCategory ? { articleSection: actu.storyCategory } : {}),
        datePublished: actu.publishedAtMs ? new Date(actu.publishedAtMs).toISOString() : undefined,
        dateModified: actu.updatedAtMs ? new Date(actu.updatedAtMs).toISOString() : undefined,
        author: { '@type': 'Person', name: actu.author || 'La rédaction confess.' },
        publisher: {
          '@type': 'Organization',
          name: 'confess.',
          logo: { '@type': 'ImageObject', url: `${origin}/pwa-512x512.png` },
        },
        mainEntityOfPage: `${origin}${canonicalPath}`,
        ...(actu.storyId ? { isBasedOn: `${origin}${buildStoryPath(actu.storyId)}` } : {}),
      };
    } else {
      title = 'Article introuvable — confess.';
      description = "Cet article éditorial n'est plus disponible.";
      canonicalPath = `/actus/${encodeURIComponent(route.slug)}`;
      robots = 'noindex,nofollow';
    }
  } else if (route.page === 'tendances') {
    title = 'Tendances — confessions les plus lues | confess.';
    description = 'Les confessions et histoires anonymes les plus lues et partagées sur confess.';
    canonicalPath = '/tendances';
  } else if (route.page === 'vocal') {
    title = 'Vocal — confessions audio anonymes | confess.';
    description = 'Écoute des histoires vraies et confessions anonymes en audio continu sur confess.';
    canonicalPath = '/vocal';
  } else if (route.page === 'communaute') {
    title = 'Communauté en direct — confess.';
    description = 'Rejoins une communauté bienveillante de lecteurs et auditeurs anonymes.';
    canonicalPath = '/communaute';
  } else if (route.page === 'confidentialite') {
    title = 'Politique de confidentialité — confess.';
    description =
      'Données collectées, Firebase, cookies, Google Analytics, AdSense et droits de suppression sur confess.';
    canonicalPath = '/confidentialite';
  } else if (route.page === 'conditions') {
    title = "Conditions d'utilisation — confess.";
    description =
      "Âge minimum, contenus interdits, propriété des histoires, modération et suspension sur confess.";
    canonicalPath = '/conditions';
  } else if (route.page === 'regles') {
    title = 'Règles de la communauté — confess.';
    description =
      'Règles simples de bienveillance, anonymat, signalement et masquage automatique sur confess.';
    canonicalPath = '/regles';
  } else if (route.page === 'a-propos') {
    title = 'À propos — confess.';
    description =
      'Découvre confess., la plateforme de confessions et histoires de vie anonymes en texte et vocal.';
    canonicalPath = '/a-propos';
  } else if (route.page === 'contact') {
    title = 'Contact — confess.';
    description = "Contacte l'équipe confess. pour toute question, retrait ou signalement.";
    canonicalPath = '/contact';
  } else {
    // Home / language / category
    includeHreflangs = true;
    if (activeCategory !== 'tout') {
      const catSeo = getCategorySeoCopy(activeLang, activeCategory);
      title = catSeo.title;
      description = catSeo.description;
      canonicalPath = buildCategoryPath(activeLang, activeCategory);
      hreflangCategory = activeCategory;
    } else {
      const homeSeo = HOME_SEO_COPY[activeLang];
      title = homeSeo.title;
      description = homeSeo.description;
      canonicalPath =
        route.page === 'home' && window.location.pathname === '/'
          ? '/'
          : buildLangPath(activeLang);
    }
  }

  const canonicalUrl = `${origin}${canonicalPath}`;
  document.title = title;
  document.documentElement.lang = activeLang.toLowerCase();
  document.documentElement.dir = activeLang === 'AR' ? 'rtl' : 'ltr';

  upsertMeta('name', 'description', description);
  upsertMeta('name', 'robots', robots);
  upsertLink('canonical', canonicalUrl);

  upsertMeta('property', 'og:site_name', 'confess.');
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);

  if (includeHreflangs) {
    const langs: LanguageCode[] = ['FR', 'EN', 'ES', 'PT', 'AR', 'ZH'];
    for (const l of langs) {
      const href = hreflangCategory
        ? `${origin}${buildCategoryPath(l, hreflangCategory)}`
        : `${origin}${buildLangPath(l)}`;
      upsertLink('alternate', href, l.toLowerCase());
    }
    const defaultHref = hreflangCategory
      ? `${origin}${buildCategoryPath('FR', hreflangCategory)}`
      : `${origin}/`;
    upsertLink('alternate', defaultHref, 'x-default');
  }

  let ldScript = document.getElementById('confess-jsonld') as HTMLScriptElement | null;
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'confess-jsonld';
    ldScript.type = 'application/ld+json';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = JSON.stringify(jsonLd);
}
