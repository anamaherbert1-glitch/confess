import { ActuArticle, AppRoute, LanguageCode, Story, StoryCategory } from '../types';

export const LANG_CODES_LOWER = ['fr', 'en'] as const;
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
};

export function langCodeToSlug(lang: LanguageCode): LangSlug {
  return lang.toLowerCase() as LangSlug;
}

export function slugToLangCode(slug: string): LanguageCode | null {
  const up = slug.toUpperCase();
  if (up === 'FR' || up === 'EN') {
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
};

export const HOME_SEO_COPY: Record<
  LanguageCode,
  { title: string; description: string; heading: string; intro: string }
> = {
  FR: {
    title: 'confess. — Confessions anonymes et histoires vraies',
    description:
      'Lis et partage des confessions anonymes et histoires vraies en français et anglais. Amour, famille, secrets, argent, humour — 100 % anonyme et sans inscription.',
    heading: 'Confessions anonymes et histoires vraies en français',
    intro:
      'Bienvenue sur confess., la plateforme francophone et anglophone où tu peux lire des histoires vraies et confier ce que tu gardes pour toi, 100 % anonymement, sans inscription et sans jugement.',
  },
  EN: {
    title: 'confess. — Anonymous confessions and true life stories',
    description:
      'Read and share anonymous confessions and true life stories in English and French. Love, family, secrets, money, and humor — 100% anonymous, no sign-up.',
    heading: 'Anonymous confessions and true life stories in English',
    intro:
      'Welcome to confess., a safe, bilingual community where you can read honest life stories and share what is on your mind — completely anonymous, judgment-free, and with no sign-up required.',
  },
};

const CATEGORY_SEO_MAP: Record<
  LanguageCode,
  Record<StoryCategory, { title: string; description: string; heading: string; intro: string }>
> = {
  FR: {
    amour: {
      title: 'Confessions amour anonymes & histoires de couple | confess.',
      description:
        'Lis des confessions amour anonymes, coups de foudre, ruptures, doutes et histoires de couple vraies sur confess. Partage ton récit sans jugement.',
      heading: 'Confessions amour anonymes et histoires de couple',
      intro:
        'Rencontres inoubliables, amours impossibles, ruptures douloureuses ou sentiments cachés : découvre des confessions amour 100 % anonymes.',
    },
    famille: {
      title: 'Confessions famille anonymes & secrets de proches | confess.',
      description:
        'Découvre des confessions famille anonymes : relations parents-enfants, héritages, non-dits et réconciliations racontés librement sur confess.',
      heading: 'Confessions famille anonymes et témoignages sincères',
      intro:
        'Retrouve sur confess. des confessions famille anonymes sur les non-dits, la pression parentale, les fratries et les réconciliations.',
    },
    secrets: {
      title: 'Secrets anonymes & confessions jamais avouées | confess.',
      description:
        'Explore des secrets anonymes et aveux que personne n’ose dire à voix haute. Lis des histoires vraies sur confess. sans inscription ni jugement.',
      heading: 'Secrets anonymes et aveux jamais révélés',
      intro:
        'Mensonge ancien, vérité découverte par hasard ou regret silencieux : les confessions secrètes les plus captivantes de confess.',
    },
    argent: {
      title: 'Confessions argent anonymes, dettes & dilemmes | confess.',
      description:
        'Lis des confessions argent anonymes : dettes cachées, prêts en famille, réussites discrètes et erreurs financières racontées sans tabou sur confess.',
      heading: 'Confessions argent anonymes et histoires sans tabou',
      intro:
        'Erreurs financières, dettes secrètes, prêts entre proches ou victoires discrètes : parle d’argent sans tabou sur confess.',
    },
    travail: {
      title: 'Confessions travail anonymes & vie de bureau | confess.',
      description:
        'Découvre des confessions travail anonymes : burn-out, managers toxiques, démissions secrètes, erreurs au bureau et réussites sur confess.',
      heading: 'Confessions travail anonymes et coulisses du bureau',
      intro:
        'Collègues mémorables, démissions préparées en silence, salaire injuste ou reconversion rêvée : lis les confessions travail les plus honnêtes.',
    },
    drole: {
      title: 'Confessions drôles anonymes & anecdotes hilarantes | confess.',
      description:
        'Ris avec des confessions drôles anonymes : gaffes improbables, quiproquos, moments gênants et histoires vraies hilarantes partagées sur confess.',
      heading: 'Confessions drôles anonymes et anecdotes vraies',
      intro:
        'Malentendus monumentaux, messages envoyés au mauvais destinataire et gaffes inoubliables partagées sans filtre.',
    },
    triste: {
      title: 'Confessions tristes anonymes & récits de soutien | confess.',
      description:
        'Un espace bienveillant pour lire et confier des confessions tristes anonymes : deuil, solitude, déception et reconstruction sur confess.',
      heading: 'Confessions tristes anonymes et écoute bienveillante',
      intro:
        'Pose ta peine sans être jugé et lis des confessions tristes entourées d’empathie et de respect.',
    },
    nuit: {
      title: 'Confessions de nuit anonymes & pensées nocturnes | confess.',
      description:
        'Lis des confessions de nuit anonymes écrites à 3 h du matin : insomnies, remises en question, souvenirs et aveux intimes sur confess.',
      heading: 'Confessions de nuit anonymes et pensées à 3 h du matin',
      intro:
        'Insomnies, souvenirs enfouis et réflexions sincères écrits quand tout dort.',
    },
  },
  EN: {
    amour: {
      title: 'Anonymous love confessions & relationship stories | confess.',
      description:
        'Read anonymous love confessions, crushes, breakups, doubts, and honest relationship stories on confess. Share your story safely with no sign-up.',
      heading: 'Anonymous love confessions and true relationship stories',
      intro:
        'Explore real anonymous love confessions about crushes, breakups, second chances, and honest doubts.',
    },
    famille: {
      title: 'Anonymous family confessions & unspoken truths | confess.',
      description:
        'Read anonymous family confessions about parents, siblings, hidden truths, pressure, and healing on confess. Private, respectful, and judgment-free.',
      heading: 'Anonymous family confessions and unspoken stories',
      intro:
        'Read anonymous family confessions about parental expectations, sibling rivalries, and healing.',
    },
    secrets: {
      title: 'Anonymous secrets & untold confessions | confess.',
      description:
        'Discover anonymous secrets and confessions people never dared say out loud. Read gripping true stories on confess. — safe and judgment-free.',
      heading: 'Anonymous secrets and untold confessions',
      intro:
        'Candid, surprising, and deeply human anonymous secrets shared freely on confess.',
    },
    argent: {
      title: 'Anonymous money confessions, debt & dilemmas | confess.',
      description:
        'Read anonymous money confessions covering hidden debt, family loans, career income, and financial regrets without shame on confess.',
      heading: 'Anonymous money confessions and honest financial stories',
      intro:
        'Honest stories about debt, family loans, income, spending mistakes, and financial fresh starts.',
    },
    travail: {
      title: 'Anonymous work confessions & office stories | confess.',
      description:
        'Explore anonymous work confessions: burnout, toxic bosses, quiet quits, hilarious office mistakes, and career pivots shared on confess.',
      heading: 'Anonymous work confessions and behind-the-scenes stories',
      intro:
        'Workplace mistakes, burnout, unfair bosses, and secret career changes shared safely.',
    },
    drole: {
      title: 'Funny anonymous confessions & hilarious true stories | confess.',
      description:
        'Laugh out loud with funny anonymous confessions: awkward moments, wrong-chat texts, epic fails, and unbelievable real-life stories on confess.',
      heading: 'Funny anonymous confessions and real-life fails',
      intro:
        'Awkward encounters, accidental texts, misunderstandings, and everyday comedy.',
    },
    triste: {
      title: 'Sad anonymous confessions & supportive stories | confess.',
      description:
        'A compassionate space for sad anonymous confessions: grief, loneliness, heartbreak, and healing shared with empathy on confess.',
      heading: 'Sad anonymous confessions and kind listening',
      intro:
        'Heartfelt sad confessions supported by a gentle, empathetic community.',
    },
    nuit: {
      title: 'Late-night anonymous confessions & 3am thoughts | confess.',
      description:
        'Read late-night anonymous confessions written at 3am: insomnia, deep reflections, old memories, and unfiltered honesty on confess.',
      heading: 'Late-night anonymous confessions and 3am thoughts',
      intro:
        'Insomnia, nostalgia, sudden clarity, and unfiltered late-night honesty.',
    },
  },
};

export function getCategorySeoCopy(
  lang: LanguageCode,
  category: StoryCategory
): { title: string; description: string; heading: string; intro: string } {
  return CATEGORY_SEO_MAP[lang][category];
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
      inLanguage: ['fr', 'en'],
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
    title = 'Tendances — Confessions les plus lues et votées | confess.';
    description =
      'Découvre les confessions anonymes et histoires vraies les plus lues, votées et commentées sur confess. Amour, famille, secrets et humour.';
    canonicalPath = '/tendances';
  } else if (route.page === 'communaute') {
    title = 'Communauté confess. — Échanges anonymes et bienveillants';
    description =
      'Rejoins la communauté confess. pour lire, réagir, voter et soutenir des histoires vraies anonymement en français et en anglais.';
    canonicalPath = '/communaute';
  } else if (route.page === 'confidentialite') {
    title = 'Politique de confidentialité et cookies | confess.';
    description =
      'Transparence complète sur les données, Firebase, cookies, Google Analytics, Google AdSense, Consent Mode v2 et droits de suppression sur confess.';
    canonicalPath = '/confidentialite';
  } else if (route.page === 'conditions') {
    title = "Conditions d'utilisation — Règles et droits | confess.";
    description =
      "Consulte les conditions d'utilisation de confess. : âge minimum de 13 ans, contenus interdits, propriété des récits, modération et responsabilité.";
    canonicalPath = '/conditions';
  } else if (route.page === 'regles') {
    title = 'Règles de la communauté — Charte de bienveillance | confess.';
    description =
      'Consulte les règles de confess. : anonymat strict, pas de harcèlement ni de données personnelles, signalement et modération automatique.';
    canonicalPath = '/regles';
  } else if (route.page === 'a-propos') {
    title = 'À propos de confess. — Plateforme de confessions anonymes';
    description =
      'Découvre la mission de confess., plateforme bilingue de confessions anonymes et histoires vraies conçue pour l’écoute et la confidentialité.';
    canonicalPath = '/a-propos';
  } else if (route.page === 'contact') {
    title = 'Contact & modération — Contacter l’équipe confess.';
    description =
      'Contacte l’équipe confess. pour un retrait d’histoire, une question sur tes données, un signalement urgent ou un partenariat.';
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
  document.documentElement.dir = 'ltr';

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
    const langs: LanguageCode[] = ['FR', 'EN'];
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
