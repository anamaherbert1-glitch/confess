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

export type LangCode = 'FR' | 'EN';
export type StoryCat =
  | 'amour'
  | 'drole'
  | 'triste'
  | 'famille'
  | 'secrets'
  | 'nuit'
  | 'argent'
  | 'travail';

export const LANG_SLUGS = ['fr', 'en'] as const;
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
};

export interface SeoFaqItem {
  q: string;
  a: string;
}

export interface RichSeoCopy {
  title: string;
  description: string;
  heading: string;
  intro: string;
  paragraphs: string[];
  faqs: SeoFaqItem[];
  schemaType?: 'CollectionPage' | 'AboutPage' | 'ContactPage' | 'WebPage';
}

export const HOME_SEO_COPY: Record<LangCode, RichSeoCopy> = {
  FR: {
    title: 'confess. — Confessions anonymes et histoires vraies',
    description:
      'Lis et partage des confessions anonymes et histoires vraies en français et anglais. Amour, famille, secrets, argent, humour — 100 % anonyme et sans inscription.',
    heading: 'Confessions anonymes et histoires vraies en français',
    intro:
      'Bienvenue sur confess., la plateforme francophone et anglophone où tu peux lire des histoires vraies et confier ce que tu gardes pour toi, 100 % anonymement, sans inscription et sans jugement.',
    paragraphs: [
      'Chaque jour, des milliers de lecteurs viennent sur confess. pour découvrir des récits sincères sur l’amour, les ruptures, les secrets de famille, l’argent, la vie professionnelle, les fous rires ou les pensées de la nuit. Chaque confession peut être lue librement, soutenue d’un « Moi aussi » ou commentée avec bienveillance.',
      'Grâce à l’expérience interactive « Tu aurais fait quoi ? », tu peux réagir aux dilemmes réels racontés par la communauté, voter entre deux choix et comparer ton avis avec celui des autres lecteurs. Suis aussi les histoires à épisodes pour recevoir une alerte dès que la suite est publiée.',
      'La protection de la vie privée est au cœur de confess. : aucun nom réel, aucun e-mail et aucun mot de passe ne sont requis pour publier. Une modération automatique et communautaire filtre les données personnelles et les contenus abusifs afin de préserver un espace respectueux et sûr.',
    ],
    faqs: [
      {
        q: 'Faut-il créer un compte pour lire ou publier une confession ?',
        a: 'Non. La lecture et la publication sur confess. sont entièrement accessibles sans inscription et sans renseigner de nom réel.',
      },
      {
        q: 'Comment sont modérées les histoires anonymes ?',
        a: 'Chaque publication est filtrée pour éviter les numéros de téléphone, e-mails, liens et propos haineux. Les lecteurs peuvent également signaler un contenu, qui est masqué automatiquement au-delà du seuil défini.',
      },
    ],
    schemaType: 'CollectionPage',
  },
  EN: {
    title: 'confess. — Anonymous confessions and true life stories',
    description:
      'Read and share anonymous confessions and true life stories in English and French. Love, family, secrets, money, and humor — 100% anonymous, no sign-up.',
    heading: 'Anonymous confessions and true life stories in English',
    intro:
      'Welcome to confess., a safe, bilingual community where you can read honest life stories and share what is on your mind — completely anonymous, judgment-free, and with no sign-up required.',
    paragraphs: [
      'Every day, readers explore real anonymous confessions across love, family, secrets, money, work, funny moments, sad experiences, and late-night thoughts. React with empathy, tap “Me too” when a story hits close to home, or leave a thoughtful comment.',
      'With our interactive “What would you do?” experience, you can read dramatic real-life dilemmas, vote between two choices, see how the community compares, and follow ongoing story series so you get notified when the sequel drops.',
      'Privacy comes first on confess.: no real name, email, or account is needed to speak freely. Automated and community moderation filters out personal details, spam, and harmful content to keep every conversation respectful.',
    ],
    faqs: [
      {
        q: 'Do I need an account to read or post anonymously?',
        a: 'No. Reading and sharing confessions on confess. require zero registration, real names, or email addresses.',
      },
      {
        q: 'How does confess. keep the community safe?',
        a: 'Submissions are checked against personal info, phone numbers, links, and abusive language, and community reports automatically hide flagged stories for review.',
      },
    ],
    schemaType: 'CollectionPage',
  },
};

const CATEGORY_SEO_DATA: Record<LangCode, Record<StoryCat, Omit<RichSeoCopy, 'schemaType'>>> = {
  FR: {
    amour: {
      title: 'Confessions amour anonymes & histoires de couple | confess.',
      description:
        'Lis des confessions amour anonymes, coups de foudre, ruptures, doutes et histoires de couple vraies sur confess. Partage ton récit sans jugement.',
      heading: 'Confessions amour anonymes et histoires de couple',
      intro:
        'Rencontres inoubliables, amours impossibles, ruptures douloureuses, doutes avant un mariage ou sentiments cachés depuis des années : découvre des confessions amour 100 % anonymes écrites par des personnes vraies.',
      paragraphs: [
        'Les histoires d’amour sont les plus lues et les plus commentées sur confess. Qu’il s’agisse d’un premier amour jamais oublié, d’une relation à distance mise à l’épreuve ou d’une seconde chance inattendue, chaque témoignage rappelle à quel point nos émotions se ressemblent.',
        'En bas de chaque récit, les lecteurs peuvent voter « Tu pardonnes » ou « Tu pars », cliquer sur « Moi aussi » pour montrer qu’ils ont vécu une situation proche, ou partager un conseil sincère et bienveillant en toute discrétion.',
        'Si tu portes une histoire d’amour ou de cœur brisé que tu n’oses raconter à tes proches, tu peux l’écrire ici sans compte ni nom réel pour te sentir enfin écouté.',
      ],
      faqs: [
        {
          q: 'Puis-je raconter une rupture ou une relation secrète anonymement ?',
          a: 'Oui, tant que tu ne cites aucun nom complet, numéro de téléphone ni coordonnée permettant d’identifier une personne réelle.',
        },
        {
          q: 'Les histoires d’amour sont-elles réellement écrites par des visiteurs ?',
          a: 'Oui, la rubrique Amour regroupe des témoignages soumis librement par la communauté francophone de confess.',
        },
      ],
    },
    famille: {
      title: 'Confessions famille anonymes & secrets de proches | confess.',
      description:
        'Découvre des confessions famille anonymes : relations parents-enfants, héritages, non-dits et réconciliations racontés librement sur confess.',
      heading: 'Confessions famille anonymes et témoignages sincères',
      intro:
        'Les liens familiaux sont parfois notre plus grande force, et parfois notre blessure la plus secrète. Retrouve sur confess. des confessions famille anonymes sur les non-dits, la pression parentale, les fratries et les réconciliations.',
      paragraphs: [
        'Beaucoup de personnes n’osent pas parler des tensions avec leurs parents, d’un secret découvert des années plus tard ou du poids d’être toujours le « pilier » de la famille. Ici, chacun peut poser ses mots sans craindre le regard de son entourage.',
        'Lis des récits touchants, donne ton avis sur des dilemmes délicats (« Tu dis la vérité » ou « Tu protèges ta famille ») et apporte un peu de réconfort à celles et ceux qui traversent la même épreuve.',
        'Tous les témoignages sont anonymisés et modérés pour protéger la vie privée de chaque membre de la famille.',
      ],
      faqs: [
        {
          q: 'Comment protéger l’identité de ma famille dans ma confession ?',
          a: 'Utilise des rôles génériques comme « mon frère », « ma tante » ou « mes parents », et évite les prénoms rares, villes précises ou dates trop identifiantes.',
        },
      ],
    },
    secrets: {
      title: 'Secrets anonymes & confessions jamais avouées | confess.',
      description:
        'Explore des secrets anonymes et aveux que personne n’ose dire à voix haute. Lis des histoires vraies sur confess. sans inscription ni jugement.',
      heading: 'Secrets anonymes et aveux jamais révélés',
      intro:
        'Nous avons tous un secret que nous n’avons jamais confié à personne : un mensonge ancien, une vérité découverte par hasard, un choix radical ou un regret silencieux. Cette rubrique rassemble les confessions secrètes les plus captivantes de confess.',
      paragraphs: [
        'Écrire un secret anonymement permet souvent de lâcher une charge mentale portée depuis des mois ou des années. Sur confess., les lecteurs découvrent des histoires surprenantes et profondément humaines, loin des apparences parfaites des réseaux sociaux classiques.',
        'Chaque secret peut donner lieu à une suite : si une histoire te tient en haleine, abonne-toi pour être prévenu dès que l’auteur publie le chapitre suivant.',
        'La confidentialité est garantie : aucun profil public ni historique nominatif n’est associé à ce que tu écris.',
      ],
      faqs: [
        {
          q: 'Mon secret peut-il être retrouvé à partir de mon nom ?',
          a: 'Non. confess. ne demande aucune inscription ni identité civile. Vérifie simplement que ton texte ne contient aucun indice personnel.',
        },
      ],
    },
    argent: {
      title: 'Confessions argent anonymes, dettes & dilemmes | confess.',
      description:
        'Lis des confessions argent anonymes : dettes cachées, prêts en famille, réussites discrètes et erreurs financières racontées sans tabou sur confess.',
      heading: 'Confessions argent anonymes et histoires sans tabou',
      intro:
        'L’argent reste l’un des plus grands tabous du quotidien. Sur confess., des lecteurs racontent sans filtre leurs erreurs financières, leurs dettes secrètes, les prêts compliqués entre proches, leurs salaires ou leurs victoires discrètes.',
      paragraphs: [
        'Entre la honte de demander de l’aide, la culpabilité d’avoir trop dépensé et la pression de prêter à sa famille ou à ses amis, ces confessions argent permettent enfin d’en parler avec honnêteté et sans morale déplacée.',
        'Participe aux votes de la communauté (« Tu prêtes encore » ou « Plus jamais ») et découvre les conseils concrets partagés en commentaire par d’autres personnes ayant vécu les mêmes difficultés.',
        'Les récits de rebond financier inspirent chaque semaine des lecteurs qui pensaient ne jamais s’en sortir.',
      ],
      faqs: [
        {
          q: 'Est-il autorisé de partager des liens ou demandes d’argent ?',
          a: 'Non. Les cagnottes, liens externes, numéros de compte, cryptos et sollicitations financières sont automatiquement refusés par la modération.',
        },
      ],
    },
    travail: {
      title: 'Confessions travail anonymes & vie de bureau | confess.',
      description:
        'Découvre des confessions travail anonymes : burn-out, managers toxiques, démissions secrètes, erreurs au bureau et réussites sur confess.',
      heading: 'Confessions travail anonymes et coulisses du bureau',
      intro:
        'Collègues mémorables, erreurs cachées devant un client, démissions préparées en silence, salaire injuste ou reconversion rêvée : lis les confessions travail les plus honnêtes partagées sur confess.',
      paragraphs: [
        'Il est souvent impossible de dire tout haut ce qu’on vit vraiment au travail. Cette rubrique offre un espace sûr pour décompresser, raconter une anecdote absurde ou demander un regard extérieur face à une situation professionnelle difficile.',
        'Des dilemmes concrets animent les commentaires : faut-il rester pour la sécurité ou partir pour sa santé mentale ? Dénoncer un abus ou changer d’entreprise discrètement ? Vote et lis les retours d’expérience de la communauté.',
        'Par prudence, ne cite jamais le nom complet de ton employeur ni celui de tes collègues dans ton témoignage.',
      ],
      faqs: [
        {
          q: 'Puis-je mentionner le nom de mon entreprise ?',
          a: 'Il est préférable de rester général (« une grande banque », « une startup », « un hôpital ») afin de préserver totalement ton anonymat.',
        },
      ],
    },
    drole: {
      title: 'Confessions drôles anonymes & anecdotes hilarantes | confess.',
      description:
        'Ris avec des confessions drôles anonymes : gaffes improbables, quiproquos, moments gênants et histoires vraies hilarantes partagées sur confess.',
      heading: 'Confessions drôles anonymes et anecdotes vraies',
      intro:
        'Besoin de souffler et de rire un bon coup ? Parcours les confessions drôles les plus improbables : malentendus monumentaux, messages envoyés au mauvais destinataire, rendez-vous catastrophiques et gaffes inoubliables.',
      paragraphs: [
        'La vraie vie dépasse souvent la fiction. Ici, les lecteurs assument leurs pires moments gênants avec autodérision, prouvant qu’une catastrophe du moment devient presque toujours une excellente histoire à raconter.',
        'Réagis en un clic, partage tes anecdotes préférées à tes amis et dépose ta propre mésaventure pour décrocher un sourire à des centaines d’inconnus.',
        'Toutes les histoires drôles restent anonymes et bienveillantes, sans moquerie ni acharnement envers des personnes identifiables.',
      ],
      faqs: [
        {
          q: 'Comment soumettre une anecdote drôle qui m’est arrivée ?',
          a: 'Clique sur « Confesser » depuis l’accueil, choisis la catégorie Drôle (ou laisse le classement automatique faire) et publie sans créer de compte.',
        },
      ],
    },
    triste: {
      title: 'Confessions tristes anonymes & récits de soutien | confess.',
      description:
        'Un espace bienveillant pour lire et confier des confessions tristes anonymes : deuil, solitude, déception et reconstruction sur confess.',
      heading: 'Confessions tristes anonymes et écoute bienveillante',
      intro:
        'Parfois, tout ce dont on a besoin, c’est de poser sa peine quelque part sans être jugé ni interrompu. Lis des confessions tristes empreintes d’humanité, où chaque lecteur apporte respect, empathie et réconfort.',
      paragraphs: [
        'Deuil, rupture, solitude, sentiment d’échec ou fatigue émotionnelle : partager ce qu’on traverse permet de ne plus porter le poids seul. Les commentaires de la communauté confess. rappellent qu’on n’est jamais vraiment seul dans la tempête.',
        'Si un témoignage révèle une détresse aiguë, confess. affiche automatiquement des ressources d’écoute et d’aide gratuites et confidentielles accessibles immédiatement.',
        'Merci de toujours répondre avec douceur, patience et respect dans cette rubrique.',
      ],
      faqs: [
        {
          q: 'Que faire si je traverse une détresse urgente ?',
          a: 'Si tu es en danger ou en grande détresse, contacte immédiatement un service d’écoute gratuit ou les secours locaux (en France : 3114 ou 112).',
        },
      ],
    },
    nuit: {
      title: 'Confessions de nuit anonymes & pensées nocturnes | confess.',
      description:
        'Lis des confessions de nuit anonymes écrites à 3 h du matin : insomnies, remises en question, souvenirs et aveux intimes sur confess.',
      heading: 'Confessions de nuit anonymes et pensées à 3 h du matin',
      intro:
        'Quand tout dort et que le silence revient, les pensées les plus vraies remontent à la surface. Bienvenue dans les confessions de nuit : insomnies, souvenirs enfouis, envies de tout changer et réflexions sincères.',
      paragraphs: [
        'La nuit libère la parole différemment du jour. Sur confess., les témoignages nocturnes sont souvent les plus poétiques, les plus honnêtes et les plus profonds.',
        'Parcours le fil en mode sombre pensé pour les yeux fatigués, réagis discrètement ou écris à ton tour ce qui t’empêche de dormir ce soir.',
        'Tu peux lire et publier à toute heure, sur téléphone comme sur ordinateur, sans laisser de trace personnelle.',
      ],
      faqs: [
        {
          q: 'Le site dispose-t-il d’un mode sombre pour la lecture nocturne ?',
          a: 'Oui, confess. s’ouvre par défaut en thème sombre confortable pour les yeux, avec possibilité de basculer en mode clair à tout moment.',
        },
      ],
    },
  },
  EN: {
    amour: {
      title: 'Anonymous love confessions & relationship stories | confess.',
      description:
        'Read anonymous love confessions, crushes, breakups, doubts, and honest relationship stories on confess. Share your story safely with no sign-up.',
      heading: 'Anonymous love confessions and true relationship stories',
      intro:
        'Unforgettable crushes, secret feelings, painful breakups, second chances, and honest doubts — explore real anonymous love confessions written by people who needed a safe place to be heard.',
      paragraphs: [
        'Love stories spark the deepest conversations on confess. Whether someone is confessing feelings they hid for years or reflecting on a breakup that changed them, every post reminds readers they are not alone.',
        'After reading, vote in the community poll (“Forgive” vs “Walk away”), tap “Me too” if it resonates, or leave kind advice anonymously.',
        'No account, real name, or email is needed to share your own love story without judgment.',
      ],
      faqs: [
        {
          q: 'Can I post about a breakup or secret crush anonymously?',
          a: 'Yes, as long as you omit full names, phone numbers, and identifying details about real individuals.',
        },
      ],
    },
    famille: {
      title: 'Anonymous family confessions & unspoken truths | confess.',
      description:
        'Read anonymous family confessions about parents, siblings, hidden truths, pressure, and healing on confess. Private, respectful, and judgment-free.',
      heading: 'Anonymous family confessions and unspoken stories',
      intro:
        'Family ties shape who we are — and sometimes hide the hardest truths to say out loud. Read anonymous family confessions about parental expectations, sibling rivalries, forgiveness, and starting over.',
      paragraphs: [
        'Many people struggle to discuss family stress with friends who know everyone involved. confess. gives you distance, anonymity, and honest community empathy.',
        'Vote on real-life dilemmas, share supportive feedback, and keep every member’s privacy protected by avoiding full names or addresses.',
      ],
      faqs: [
        {
          q: 'How do I keep my family anonymous in a confession?',
          a: 'Use general labels like “my sister”, “my dad”, or “my cousin” and avoid rare names or exact locations.',
        },
      ],
    },
    secrets: {
      title: 'Anonymous secrets & untold confessions | confess.',
      description:
        'Discover anonymous secrets and confessions people never dared say out loud. Read gripping true stories on confess. — safe and judgment-free.',
      heading: 'Anonymous secrets and untold confessions',
      intro:
        'Everyone carries at least one secret they have never told a soul. Dive into candid, surprising, and deeply human anonymous secrets shared freely on confess.',
      paragraphs: [
        'Writing a secret down anonymously can lift a weight carried for years. Readers relate without gossip, screenshot pressure, or social media perfection.',
        'Follow ongoing stories when an author plans to post part two so you get notified right away.',
      ],
      faqs: [
        {
          q: 'Can my secret be traced back to my identity?',
          a: 'No. confess. requires no account or real name — just avoid including personal details inside your text.',
        },
      ],
    },
    argent: {
      title: 'Anonymous money confessions, debt & dilemmas | confess.',
      description:
        'Read anonymous money confessions covering hidden debt, family loans, career income, and financial regrets without shame on confess.',
      heading: 'Anonymous money confessions and honest financial stories',
      intro:
        'Money is one of life’s biggest taboos. On confess., readers share candid stories about debt, lending to relatives, unexpected windfalls, spending mistakes, and financial fresh starts.',
      paragraphs: [
        'Talking honestly about financial stress helps break shame and isolation. Vote in polls like “Lend again” vs “Never again” and read practical, non-judgmental comments from the community.',
        'External links, payment requests, and financial solicitations are automatically filtered out for safety.',
      ],
      faqs: [
        {
          q: 'Are fundraising links or crypto promos allowed?',
          a: 'No. External links, payment requests, and promotional posts are blocked by moderation.',
        },
      ],
    },
    travail: {
      title: 'Anonymous work confessions & office stories | confess.',
      description:
        'Explore anonymous work confessions: burnout, toxic bosses, quiet quits, hilarious office mistakes, and career pivots shared on confess.',
      heading: 'Anonymous work confessions and behind-the-scenes stories',
      intro:
        'From workplace mistakes nobody noticed to burnout, unfair bosses, and secret career changes — read candid work confessions shared safely by the community.',
      paragraphs: [
        'Most professionals cannot vent openly on public social networks. confess. offers a private outlet to compare experiences, weigh hard choices, and ask for honest perspectives.',
        'For your safety, never include your employer’s full name or identifiable coworkers.',
      ],
      faqs: [
        {
          q: 'Should I name my company in a work confession?',
          a: 'It is best to stay general (for example “a retail chain” or “a tech startup”) to protect your anonymity.',
        },
      ],
    },
    drole: {
      title: 'Funny anonymous confessions & hilarious true stories | confess.',
      description:
        'Laugh out loud with funny anonymous confessions: awkward moments, wrong-chat texts, epic fails, and unbelievable real-life stories on confess.',
      heading: 'Funny anonymous confessions and real-life fails',
      intro:
        'Need a quick laugh? Browse hilarious anonymous confessions packed with awkward encounters, accidental texts, misunderstandings, and everyday comedy.',
      paragraphs: [
        'Real life is often funnier than fiction. Community members own their most embarrassing moments with humor, turning bad days into unforgettable stories.',
        'Tap “Me too”, share your favorites, or drop your own funny confession without creating an account.',
      ],
      faqs: [
        {
          q: 'Can I post a funny story without signing up?',
          a: 'Yes, tap Confess from the homepage, pick Funny, and publish anonymously in seconds.',
        },
      ],
    },
    triste: {
      title: 'Sad anonymous confessions & supportive stories | confess.',
      description:
        'A compassionate space for sad anonymous confessions: grief, loneliness, heartbreak, and healing shared with empathy on confess.',
      heading: 'Sad anonymous confessions and kind listening',
      intro:
        'Sometimes you simply need to put pain into words without being judged or rushed. Read heartfelt sad confessions supported by a gentle, empathetic community.',
      paragraphs: [
        'Whether navigating loss, loneliness, or exhaustion, expressing difficult feelings anonymously can ease the burden. When a post signals severe distress, confess. displays free, confidential helpline resources automatically.',
        'Please keep every reply kind, patient, and respectful.',
      ],
      faqs: [
        {
          q: 'What if someone is in immediate crisis?',
          a: 'Contact your local emergency service or a free confidential crisis line immediately (for example 988 in the US/Canada, 112 in Europe).',
        },
      ],
    },
    nuit: {
      title: 'Late-night anonymous confessions & 3am thoughts | confess.',
      description:
        'Read late-night anonymous confessions written at 3am: insomnia, deep reflections, old memories, and unfiltered honesty on confess.',
      heading: 'Late-night anonymous confessions and 3am thoughts',
      intro:
        'When the world goes quiet, the truest thoughts rise to the surface. Explore late-night confessions covering insomnia, nostalgia, sudden clarity, and unfiltered honesty.',
      paragraphs: [
        'Reading at night hits differently. Our dark-first reading experience is designed for calm, distraction-free late-night browsing on mobile and desktop.',
        'Share whatever is keeping you awake anonymously, anytime.',
      ],
      faqs: [
        {
          q: 'Does confess. have dark mode for night reading?',
          a: 'Yes, confess. opens in a comfortable dark theme by default, and you can switch to light mode anytime.',
        },
      ],
    },
  },
};

export function getCategorySeoCopy(lang: LangCode, cat: StoryCat): RichSeoCopy {
  return {
    ...CATEGORY_SEO_DATA[lang][cat],
    schemaType: 'CollectionPage',
  };
}

export const STATIC_ROUTE_SEO: Record<string, RichSeoCopy> = {
  '/tendances': {
    title: 'Tendances — Confessions les plus lues et votées | confess.',
    description:
      'Découvre les confessions anonymes et histoires vraies les plus lues, votées et commentées sur confess. Amour, famille, secrets et humour.',
    heading: 'Confessions tendances et histoires les plus lues',
    intro:
      'Retrouve ici le classement vivant des confessions anonymes qui suscitent le plus d’émotions, de votes « Tu aurais fait quoi ? », de réactions « Moi aussi » et de commentaires sur confess.',
    paragraphs: [
      'Le fil Tendances met automatiquement en avant les récits les plus captivants de la communauté dans les huit rubriques thématiques : amour, famille, secrets, argent, travail, drôle, triste et nuit. Plus une histoire touche les lecteurs et ouvre la discussion, plus elle remonte dans le classement.',
      'Tu manques de temps ? Parcours cette page pour lire directement les témoignages incontournables du moment, voter entre deux choix de société et suivre les histoires en plusieurs parties pour ne rien rater de la suite.',
      'Toutes les publications restent 100 % anonymes, sans inscription obligatoire et modérées afin de préserver un espace respectueux et sûr pour chaque lecteur.',
    ],
    faqs: [
      {
        q: 'Comment une confession arrive-t-elle en Tendances ?',
        a: 'Le classement combine les réactions, les clics « Moi aussi », les votes aux sondages, les commentaires et la fraîcheur du récit.',
      },
      {
        q: 'Puis-je lire les tendances sans créer de compte ?',
        a: 'Oui, toutes les histoires publiques en Tendances sont accessibles gratuitement et sans inscription.',
      },
    ],
    schemaType: 'CollectionPage',
  },
  '/communaute': {
    title: 'Communauté confess. — Échanges anonymes et bienveillants',
    description:
      'Rejoins la communauté confess. pour lire, réagir, voter et soutenir des histoires vraies anonymement en français et en anglais.',
    heading: 'La communauté confess. — Écoute, anonymat et bienveillance',
    intro:
      'confess. réunit des lecteurs francophones et anglophones autour d’une idée simple : offrir un lieu apaisant où chacun peut partager une histoire vraie, lire celle des autres et échanger sans masque social ni jugement.',
    paragraphs: [
      'Contrairement aux réseaux classiques centrés sur l’image et les abonnés, ici seule la sincérité du récit compte. Tu peux soutenir un auteur d’un simple « Moi aussi », voter dans un dilemme quotidien ou déposer un commentaire constructif qui fait la différence.',
      'La communauté veille aussi sur la sécurité collective : lorsqu’une histoire ne respecte pas la charte (données personnelles, harcèlement, spam), les signalements des lecteurs déclenchent un masquage automatique avant examen.',
      'Abonne-toi aux auteurs anonymes et aux histoires à suite pour recevoir une notification directe sur téléphone ou ordinateur dès qu’un nouvel épisode est publié.',
    ],
    faqs: [
      {
        q: 'La communauté est-elle active en français et en anglais ?',
        a: 'Oui, confess. est entièrement bilingue (FR et EN) avec des rubriques et fils dédiés pour chaque langue.',
      },
      {
        q: 'Comment suivre la suite d’une histoire ?',
        a: 'Clique sur le bouton d’abonnement sur la carte d’une histoire ou d’un auteur anonyme pour recevoir une notification lors de la publication suivante.',
      },
    ],
    schemaType: 'CollectionPage',
  },
  '/a-propos': {
    title: 'À propos de confess. — Plateforme de confessions anonymes',
    description:
      'Découvre la mission de confess., plateforme bilingue de confessions anonymes et histoires vraies conçue pour l’écoute et la confidentialité.',
    heading: 'À propos de confess.',
    intro:
      'confess. est une plateforme communautaire indépendante dédiée au partage anonyme d’histoires vraies, de secrets, de dilemmes et d’émotions du quotidien, disponible en français et en anglais.',
    paragraphs: [
      'Notre mission est de redonner une place sincère à la parole humaine sur le web. Nous avons tous des pensées que nous n’osons confier ni sur nos réseaux publics ni toujours à nos proches. confess. offre un espace fluide, mobile-first et bienveillant pour écrire librement et réaliser que d’autres vivent les mêmes choses.',
      'La plateforme s’articule autour de huit rubriques thématiques (amour, famille, secrets, argent, travail, drôle, triste et nuit), d’un espace éditorial « Actus » qui met en lumière les récits marquants, et d’une expérience interactive « Tu aurais fait quoi ? » qui permet de débattre avec respect.',
      'La confidentialité et la sécurité guident chaque choix technique : pas de profil nominatif imposé, filtrage automatique des numéros, e-mails et liens externes, modération communautaire et affichage de ressources d’écoute en cas de détresse détectée.',
      'confess. évolue en continu grâce aux retours de ses lecteurs. Pour toute suggestion, question presse ou demande de retrait, notre équipe reste joignable à tout moment depuis la page Contact.',
    ],
    faqs: [
      {
        q: 'Qui peut utiliser confess. ?',
        a: 'Toute personne âgée d’au moins 13 ans souhaitant lire ou partager des histoires vraies dans le respect des règles de la communauté.',
      },
      {
        q: 'confess. est-il gratuit ?',
        a: 'Oui, la lecture, la publication anonyme, les votes et les commentaires sont entièrement gratuits.',
      },
    ],
    schemaType: 'AboutPage',
  },
  '/contact': {
    title: 'Contact & modération — Contacter l’équipe confess.',
    description:
      'Contacte l’équipe confess. pour un retrait d’histoire, une question sur tes données, un signalement urgent ou un partenariat.',
    heading: 'Contacter l’équipe confess.',
    intro:
      'Une question sur le fonctionnement de confess., une demande de suppression d’histoire, un exercice de tes droits vie privée ou un signalement prioritaire ? Notre équipe répond dans les plus brefs délais.',
    paragraphs: [
      'Pour accélérer le traitement d’une demande de retrait ou de modération, merci de préciser l’URL exacte ou l’identifiant (ID) de la publication concernée ainsi que le motif du signalement (donnée personnelle exposée, erreur de publication, contenu inapproprié).',
      'Si tu souhaites exercer un droit d’accès, de rectification ou de suppression lié à tes données techniques ou à ton consentement cookies, indique simplement l’objet « Données personnelles » dans ton message.',
      'Attention : en cas d’urgence vitale, de menace immédiate ou de détresse psychologique, ne passe pas par le formulaire et contacte sans attendre les secours ou un numéro d’écoute gratuit de ton pays (en France : 112 ou 3114).',
    ],
    faqs: [
      {
        q: 'Comment demander la suppression d’une confession déjà publiée ?',
        a: 'Envoie l’URL de la page /histoire/… ou l’identifiant de la confession via le formulaire de contact en précisant qu’il s’agit d’une demande de retrait.',
      },
    ],
    schemaType: 'ContactPage',
  },
  '/regles': {
    title: 'Règles de la communauté — Charte de bienveillance | confess.',
    description:
      'Consulte les règles de confess. : anonymat strict, pas de harcèlement ni de données personnelles, signalement et modération automatique.',
    heading: 'Règles de la communauté confess.',
    intro:
      'Pour que confess. reste un espace libre, apaisant et digne de confiance, chaque participant s’engage à respecter quelques principes essentiels de bienveillance, d’anonymat et de responsabilité.',
    paragraphs: [
      '1. Protège l’anonymat de tous : ne publie jamais de nom complet, prénom rare associé à un lieu précis, numéro de téléphone, adresse postale, adresse e-mail, compte de réseau social ou photo permettant d’identifier un tiers.',
      '2. Respect absolu dans les récits et commentaires : les insultes, le harcèlement, les menaces, l’incitation à la haine, les discriminations et la diffamation sont strictement interdits et entraînent la suppression immédiate du contenu.',
      '3. Aucun spam ni sollicitation : les publicités, liens externes, codes promo, cagnottes et arnaques financières sont automatiquement bloqués afin de préserver la qualité de lecture.',
      '4. Contenus illégaux et protection des mineurs : tout contenu illégal, violent ou mettant en danger des mineurs est formellement prohibé.',
      '5. Signalement et modération collective : si une histoire ou un commentaire enfreint cette charte, utilise le bouton de signalement. Au-delà du seuil défini, la publication est masquée automatiquement en attendant la vérification de la modération.',
    ],
    faqs: [
      {
        q: 'Que se passe-t-il après un signalement ?',
        a: 'Le contenu signalé est comptabilisé automatiquement et masqué dès que le seuil de sécurité est atteint, puis examiné par l’équipe de modération.',
      },
    ],
    schemaType: 'WebPage',
  },
  '/confidentialite': {
    title: 'Politique de confidentialité et cookies | confess.',
    description:
      'Transparence complète sur les données, Firebase, cookies, Google Analytics, Google AdSense, Consent Mode v2 et droits de suppression sur confess.',
    heading: 'Politique de confidentialité et protection des données',
    intro:
      'confess. applique un principe strict de minimisation des données : tu peux lire et partager des histoires sans créer de compte, sans fournir de nom réel et sans transmettre d’adresse e-mail obligatoire.',
    paragraphs: [
      'Données techniques et fonctionnement : certaines données strictement nécessaires (préférence de langue FR/EN, thème sombre/clair, jeton anti-abus local, abonnements de lecture enregistrés dans votre navigateur ou via notifications push autorisées) permettent d’assurer la fluidité et la sécurité du service.',
      'Hébergement et base de données : les confessions publiées, réactions, votes et articles éditoriaux sont stockés de manière sécurisée sur l’infrastructure cloud Firebase (Firestore). Aucune donnée sensible nominative n’est exigée pour publier.',
      'Cookies, mesure d’audience et publicité : lorsque vous donnez votre accord via le bandeau de gestion du consentement (Google Consent Mode v2), confess. utilise Google Analytics pour comprendre la fréquentation globale et Google AdSense pour financer gratuitement le service. Vous pouvez accepter, refuser ou modifier votre choix à tout moment.',
      'Notifications push : l’activation des notifications push (pour recevoir les suites d’histoires suivies ou les actualités choisies) est entièrement optionnelle et peut être désactivée depuis les réglages de votre navigateur.',
      'Vos droits : conformément au RGPD et aux réglementations applicables, vous pouvez demander l’accès, la rectification ou le retrait d’un contenu publié via la page Contact.',
    ],
    faqs: [
      {
        q: 'confess. vend-il mes données personnelles ?',
        a: 'Non. confess. ne revend aucune donnée personnelle et n’impose aucune inscription nominative.',
      },
      {
        q: 'Puis-je refuser les cookies publicitaires ?',
        a: 'Oui, via le contrôle de consentement conforme à Google Consent Mode v2, sans perdre l’accès à la lecture des confessions.',
      },
    ],
    schemaType: 'WebPage',
  },
  '/conditions': {
    title: "Conditions d'utilisation — Règles et droits | confess.",
    description:
      "Consulte les conditions d'utilisation de confess. : âge minimum de 13 ans, contenus interdits, propriété des récits, modération et responsabilité.",
    heading: "Conditions générales d'utilisation",
    intro:
      "L'accès et l'utilisation de la plateforme confess. (accessible à l'adresse www.confess.website) impliquent l'acceptation pleine et entière des présentes conditions générales d'utilisation.",
    paragraphs: [
      'Âge minimum requis : confess. est accessible aux utilisateurs âgés d’au moins 13 ans. Les utilisateurs mineurs s’engagent à respecter les règles de sécurité et à ne partager aucune donnée personnelle permettant de les identifier ou de les contacter.',
      'Contenus interdits : tout utilisateur s’interdit de publier des propos haineux, menaces, harcèlement, contenus diffamatoires, divulgations de données privées de tiers (doxxing), spam commercial, liens frauduleux ou tout contenu contraire à la loi.',
      'Propriété et licence de diffusion : vous conservez l’entière propriété intellectuelle des textes que vous publiez. En publiant une confession publique sur confess., vous accordez une licence non exclusive permettant son affichage, sa mise en page éditoriale éventuelle (sans donnée personnelle) et son indexation sur la plateforme jusqu’à sa suppression.',
      'Modération et suspension : confess. se réserve le droit de masquer, modifier pour retrait de données personnelles ou supprimer sans préavis tout contenu contrevenant aux règles de la communauté ou à la législation en vigueur.',
      'Disponibilité et évolution : le service est fourni en l’état et peut évoluer à tout moment afin d’améliorer la sécurité, la rapidité de lecture et les fonctionnalités communautaires.',
    ],
    faqs: [
      {
        q: 'Puis-je demander le retrait d’un texte que j’ai écrit ?',
        a: 'Oui, il suffit de nous transmettre l’URL ou l’identifiant de la publication depuis la page Contact.',
      },
    ],
    schemaType: 'WebPage',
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
  if (up === 'FR' || up === 'EN') {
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
    lang: (readStringField(fields, 'lang') || 'FR').toUpperCase() === 'EN' ? 'en' : 'fr',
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
      let res: Response | null = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        try {
          res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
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
          });
          if (res.ok) break;
        } catch {
          res = null;
        } finally {
          clearTimeout(timer);
        }
      }
      if (!res) {
        return { ok: offset > 0, items: Array.from(byId.values()) };
      }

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
        adsensePubId: (() => {
          const rawPub = readStringField(f, 'adsensePubId').trim();
          return !rawPub || rawPub === 'ca-pub-4287025061262732' ? 'ca-pub-9797090889551041' : rawPub;
        })(),
        adsenseSlotFeed: readStringField(f, 'adsenseSlotFeed').trim() || '5575873534',
        adsenseSlotSidebar: readStringField(f, 'adsenseSlotSidebar').trim() || '7495817683',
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
      let res: Response | null = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        try {
          res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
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
          });
          if (res.ok) break;
        } catch {
          res = null;
        } finally {
          clearTimeout(timer);
        }
      }

      if (!res || !res.ok) {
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

