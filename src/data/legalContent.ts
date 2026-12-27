import { LanguageCode } from '../types';

export type LegalPageType = 'confidentialite' | 'conditions' | 'regles' | 'a-propos' | 'contact';

export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalLocalePack {
  back: string;
  footer: {
    tagline: string;
    privacy: string;
    terms: string;
    rules: string;
    about: string;
    contact: string;
    cookies: string;
  };
  cookieBanner: {
    title: string;
    body: string;
    accept: string;
    refuse: string;
    learnMore: string;
  };
  pages: Record<
    Exclude<LegalPageType, 'contact'>,
    { badge: string; title: string; updated: string; sections: LegalSection[] }
  >;
  contact: {
    badge: string;
    title: string;
    subtitle: string;
    emailPlaceholder: string;
    messagePlaceholder: string;
    submit: string;
    submitting: string;
    sent: string;
    error: string;
  };
}

export const LEGAL_CONTENT: Record<LanguageCode, LegalLocalePack> = {
  FR: {
    back: "Retour à l'accueil",
    footer: {
      tagline: 'Des histoires vraies. 100% anonymes.',
      privacy: 'Confidentialité',
      terms: 'Conditions',
      rules: 'Règles',
      about: 'À propos',
      contact: 'Contact',
      cookies: 'Cookies',
    },
    cookieBanner: {
      title: 'Ton choix concernant les cookies',
      body: "Nous utilisons des cookies pour mesurer l'audience (Google Analytics) et afficher des publicités non intrusives (Google AdSense) uniquement avec ton accord.",
      accept: 'Accepter',
      refuse: 'Refuser',
      learnMore: 'En savoir plus',
    },
    pages: {
      confidentialite: {
        badge: 'Confidentialité & RGPD',
        title: 'Politique de confidentialité',
        updated: 'Dernière mise à jour : décembre 2026',
        sections: [
          {
            heading: '1. Responsable de traitement & engagement anonymat',
            body: "confess. (accessible depuis https://www.confess.website) est édité en tant que plateforme communautaire d'histoires et de confessions anonymes. Nous appliquons le principe de minimisation des données (art. 5 du RGPD) : aucune inscription nominative n'est exigée pour lire, écouter, réagir ou publier.",
          },
          {
            heading: '2. Données traitées et bases légales',
            body: "Nous traitons uniquement : (a) un identifiant technique anonyme attribué par Firebase Authentication (intérêt légitime : sécuriser les publications et éviter les abus) ; (b) le pseudo facultatif et l'avatar choisis par l'utilisateur (consentement) ; (c) le contenu des confessions texte, enregistrements vocaux, commentaires et réactions volontairement publiés (exécution du service) ; (d) des métadonnées techniques temporaires de sécurité et de présence (langue, page courante, type d'appareil/navigateur, ville/pays approximatifs déduits des en-têtes réseau sans stockage d'adresse IP brute ni coordonnées GPS, horodatage de dernière activité) ; (e) les messages envoyés volontairement via le formulaire Contact.",
          },
          {
            heading: '3. Durées de conservation',
            body: "Les confessions et commentaires restent visibles tant qu'ils ne sont pas supprimés par leur auteur ou modérés par l'équipe. Les indicateurs de présence en ligne expirent automatiquement après 60 secondes d'inactivité et sont exclus de tout affichage au-delà de 24 heures. Les messages de contact sont conservés le temps du traitement de la demande (maximum 24 mois). Les journaux techniques d'audit admin sont conservés à des fins de sécurité.",
          },
          {
            heading: '4. Hébergement & sous-traitants (Firebase)',
            body: "L'infrastructure repose sur Google Firebase : Firebase Authentication (sessions anonymes sécurisées et connexion Google réservée à l'administration), Cloud Firestore (base de données chiffrée en transit via TLS avec règles d'accès strictes par rôle et par propriétaire) et Firebase Storage (stockage des fichiers audio vocaux). Aucune donnée personnelle n'est vendue à des tiers.",
          },
          {
            heading: '5. Cookies, Consent Mode v2, Analytics & AdSense',
            body: "Conformément au RGPD et aux recommandations de la CNIL, Google Consent Mode v2 est configuré par défaut sur « denied ». Aucun cookie publicitaire ni mesure d'audience Google Analytics n'est activé sans votre acceptation explicite. Si vous acceptez, les statistiques sont agrégées et ne contiennent jamais le texte intégral ni le titre de vos confessions. Des fournisseurs tiers, dont Google (Google AdSense), utilisent des cookies pour diffuser des annonces en fonction des visites antérieures des utilisateurs sur ce site ou sur d'autres sites web. L'utilisation des cookies publicitaires permet à Google et à ses partenaires de proposer des annonces adaptées à votre navigation (plus d'informations : https://policies.google.com/technologies/ads). Vous pouvez désactiver la publicité personnalisée à tout moment via les Paramètres des annonces Google (https://adssettings.google.com) ou via https://www.aboutads.info/choices/, et modifier votre consentement via le lien « Cookies » en bas de page.",
          },
          {
            heading: '6. Vos droits (RGPD)',
            body: "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité sur les données associées à votre session. Pour demander la suppression d'une histoire, d'un audio ou d'un message de contact, utilisez la page Contact en indiquant l'identifiant (ID) ou le lien de la publication. Vous pouvez également introduire une réclamation auprès de l'autorité de protection des données de votre pays (en France : CNIL).",
          },
          {
            heading: '7. Sécurité et prévention des abus',
            body: "Les échanges sont chiffrés (HTTPS/TLS). Un filtrage automatique bloque les adresses e-mail, numéros de téléphone, liens externes et contenus dangereux avant publication. Les règles Firestore empêchent toute modification des publications d'autrui et isolent strictement les données privées (profils, messages de contact, signalements).",
          },
        ],
      },
      conditions: {
        badge: 'Conditions générales',
        title: "Conditions d'utilisation",
        updated: 'Dernière mise à jour : décembre 2026',
        sections: [
          {
            heading: '1. Objet et acceptation',
            body: "Les présentes Conditions d'utilisation encadrent l'accès et l'utilisation de la plateforme confess., espace multilingue d'expression anonyme en texte et en audio. En accédant au site ou en publiant un contenu, vous acceptez pleinement ces conditions ainsi que la Politique de confidentialité et les Règles de la communauté.",
          },
          {
            heading: '2. Âge minimum requis',
            body: "L'utilisation de confess. est strictement réservée aux personnes âgées d'au moins 13 ans (ou l'âge de majorité numérique requis par la législation locale). Les mineurs de moins de 13 ans ne sont pas autorisés à publier ni à commenter.",
          },
          {
            heading: '3. Contenus strictement interdits',
            body: "Sont formellement prohibés : tout propos illégal, diffamatoire, haineux, discriminatoire, violent, harcelant ou menaçant ; le doxxing et la publication de données personnelles de tiers (noms complets, adresses, numéros de téléphone, comptes privés) ; le spam, la publicité et les arnaques ; tout contenu à caractère sexuel impliquant des mineurs (tolérance zéro, retrait immédiat et signalement aux autorités compétentes) ; toute incitation à l'automutilation ou au suicide.",
          },
          {
            heading: '4. Propriété intellectuelle et licence',
            body: "Vous demeurez propriétaire des textes et enregistrements vocaux que vous créez. En les publiant sur confess., vous accordez une licence mondiale, non exclusive, gratuite et révocable (par demande de suppression) permettant d'héberger, d'afficher, de lire en audio, de classer automatiquement et de générer des cartes image de partage dans le cadre strict du service.",
          },
          {
            heading: '5. Modération transparente et signalement',
            body: "Conformément aux principes de responsabilité des plateformes (DSA), chaque publication dispose d'un mécanisme de signalement accessible en un clic. Un contenu atteignant le seuil de signalements configuré est automatiquement masqué en attente de revue humaine. L'équipe se réserve le droit de reclasser, masquer ou supprimer définitivement tout contenu enfreignant ces conditions, et de suspendre l'identifiant auteur en cas d'abus répétés.",
          },
          {
            heading: '6. Disponibilité et limitation de responsabilité',
            body: "confess. est fourni « en l'état », sans garantie de disponibilité ininterrompue. Les témoignages publiés reflètent exclusivement l'expression de leurs auteurs anonymes ; confess. n'est pas un service d'urgence médicale ou psychologique. En cas de détresse aiguë, contactez immédiatement les numéros d'urgence de votre pays (en France : 3114 prévention du suicide, 15 SAMU, 112 Europe).",
          },
          {
            heading: '7. Évolution des conditions',
            body: "Nous pouvons mettre à jour ces conditions pour refléter l'évolution légale, technique ou fonctionnelle du service. La date de dernière mise à jour en haut de page fait foi.",
          },
        ],
      },
      regles: {
        badge: 'Charte communautaire',
        title: 'Règles de la communauté',
        updated: 'Dernière mise à jour : décembre 2026',
        sections: [
          {
            heading: '1. Protège ton anonymat et celui des autres',
            body: "Ne publie jamais de noms complets, adresses postales, numéros de téléphone, e-mails, plaques d'immatriculation, noms d'établissement permettant d'identifier quelqu'un, ni identifiants de réseaux sociaux.",
          },
          {
            heading: '2. Bienveillance et zéro harcèlement',
            body: "Ici, personne ne juge. Les attaques personnelles, moqueries cruelles, discriminations, menaces, chantages ou appels à la haine entraînent la suppression immédiate du contenu et le bannissement.",
          },
          {
            heading: '3. Tolérance zéro sur la protection des mineurs',
            body: "Tout contenu sexuel, suggestif ou d'exploitation impliquant un mineur est supprimé instantanément et l'identifiant concerné est définitivement banni.",
          },
          {
            heading: '4. Authenticité, pas de spam ni d’arnaque',
            body: "confess. est fait pour les vraies histoires. Les publicités déguisées, liens commerciaux, chaînes de messages, fausses cagnottes et tentatives de phishing sont systématiquement retirés.",
          },
          {
            heading: '5. Contenus sensibles et prévention',
            body: "Si un texte évoque une détresse grave ou des idées suicidaires, des ressources d'aide gratuites et confidentielles adaptées sont affichées immédiatement. Utilise le bouton « Signaler » pour alerter notre équipe de modération.",
          },
          {
            heading: '6. Signalement & recours',
            body: "Chaque histoire peut être signalée en précisant un motif. Une fois le seuil de signalements atteint, la publication est masquée automatiquement le temps de la vérification. Pour contester un retrait, écris-nous via la page Contact.",
          },
        ],
      },
      'a-propos': {
        badge: 'À propos',
        title: 'À propos de confess.',
        updated: 'Plateforme indépendante de confessions anonymes, texte & audio',
        sections: [
          {
            heading: 'Notre mission',
            body: "confess. est né d'une idée simple : chacun porte parfois un secret, un doute, un regret ou un fou rire qu'il ne peut pas partager sous son vrai nom. Notre mission est d'offrir un espace sûr, respectueux et 100 % anonyme où l'on peut se confier et se sentir compris sans jugement.",
          },
          {
            heading: 'Texte, vocal et classification automatique',
            body: "Certaines histoires se lisent en silence, d'autres se vivent à travers une voix. confess. permet de publier en texte ou en audio. Un système de classification automatique détecte la langue, la catégorie principale et l'émotion pour proposer à chaque lecteur un fil personnalisé et respectueux.",
          },
          {
            heading: 'Une communauté bilingue ouverte',
            body: 'confess. rassemble des témoignages en français (FR) et en anglais (EN), classés autour de grandes thématiques de vie : Amour, Famille, Drôle, Triste, Secrets, Nuit, Argent et Travail.',
          },
          {
            heading: 'Transparence, modération et respect de la vie privée',
            body: "La plateforme fonctionne sans inscription obligatoire, n'impose aucun cookie publicitaire avant consentement et s'appuie sur un filtrage automatique complété par la modération humaine. Les signalements communautaires permettent de garder le fil sain et bienveillant en continu.",
          },
          {
            heading: 'Nous contacter',
            body: "Pour toute question éditoriale, demande de suppression RGPD, signalement urgent ou proposition de partenariat, utilise directement la page Contact : notre équipe traite chaque message de manière confidentielle.",
          },
        ],
      },
    },
    contact: {
      badge: 'Support & Droits RGPD',
      title: 'Contacter confess.',
      subtitle: 'Une question, une demande de suppression (RGPD), un signalement prioritaire ou une suggestion ? Les messages sont privés et lus uniquement par l’équipe.',
      emailPlaceholder: 'Ton adresse e-mail (non publiée)',
      messagePlaceholder: "Décris ta demande (ajoute l'ID de l'histoire si cela concerne une suppression)...",
      submit: 'Envoyer le message',
      submitting: 'Envoi en cours...',
      sent: "Merci ! Ton message a bien été transmis de façon privée à l'équipe confess.",
      error: "Impossible d'envoyer le message pour le moment. Réessaie dans un instant.",
    },
  },
  EN: {
    back: 'Back to home',
    footer: {
      tagline: 'True stories. 100% anonymous.',
      privacy: 'Privacy',
      terms: 'Terms',
      rules: 'Rules',
      about: 'About',
      contact: 'Contact',
      cookies: 'Cookies',
    },
    cookieBanner: {
      title: 'Your cookie choice',
      body: 'We use cookies for aggregated analytics (Google Analytics) and non-intrusive ads (Google AdSense) only with your consent.',
      accept: 'Accept',
      refuse: 'Refuse',
      learnMore: 'Learn more',
    },
    pages: {
      confidentialite: {
        badge: 'Privacy',
        title: 'Privacy Policy',
        updated: 'Last updated: December 2026',
        sections: [
          {
            heading: '1. Data we collect',
            body: 'confess. is built for anonymity. You may read and post without creating a traditional account. We only process your optional nickname, language/theme preferences, submitted text stories, optional voice recordings, and interactions (reactions, "Me too", comments, reports).',
          },
          {
            heading: '2. Google sign-in & authentication',
            body: 'An anonymous Firebase session secures publishing and reactions. Google sign-in is strictly optional (profile sync or admin access). Your email address is never shown publicly.',
          },
          {
            heading: '3. Firebase storage (Auth, Firestore, Storage)',
            body: 'Authentication runs on Firebase Auth, confessions and comments on Cloud Firestore, and voice recordings on Firebase Storage. Messages submitted via Contact are private and readable only by moderators.',
          },
          {
            heading: '4. Cookies, Google Analytics & AdSense',
            body: 'Neither Google Analytics nor Google AdSense loads without your explicit consent in the cookie banner. If accepted, Analytics receives only aggregated metadata (never your confession text or title) and AdSense helps fund the site. Change your choice anytime using the "Cookies" link in the footer.',
          },
          {
            heading: '5. Deletion rights & contact',
            body: 'You may request removal of any story, voice recording, or session data at any time via the Contact page by providing the story link or ID.',
          },
        ],
      },
      conditions: {
        badge: 'Terms',
        title: 'Terms of Use',
        updated: 'Last updated: December 2026',
        sections: [
          {
            heading: '1. Minimum age',
            body: 'You must be at least 13 years old to use, post, or interact on confess.',
          },
          {
            heading: '2. Prohibited content',
            body: 'Illegal, hateful, harassing, threatening, spam, or personally identifiable content (real full names, phone numbers, addresses, social links) is strictly prohibited. Any sexual content involving minors is zero-tolerance and reported.',
          },
          {
            heading: '3. Content ownership & license',
            body: 'You keep ownership of your stories and audio recordings. By posting, you grant confess. a free, non-exclusive license to display, stream, and generate shareable preview cards for your confession.',
          },
          {
            heading: '4. Moderation & removal',
            body: 'We reserve the right to recategorize, automatically hide (when report thresholds are reached), or remove content that violates these terms or community rules.',
          },
          {
            heading: '5. Account suspension',
            body: 'Repeated abuse or severe violations may lead to suspension, blocking publishing and commenting.',
          },
        ],
      },
      regles: {
        badge: 'Community',
        title: 'Community Guidelines',
        updated: 'Last updated: December 2026',
        sections: [
          {
            heading: '1. No real personal info',
            body: 'Never share real full names, phone numbers, street addresses, emails, or social media handles.',
          },
          {
            heading: '2. Zero hate, harassment, or threats',
            body: 'No one judges here. Insults, bullying, discrimination, and threats are removed immediately.',
          },
          {
            heading: '3. Absolute minor safety',
            body: 'Any sexual content involving minors is strictly forbidden and results in immediate removal and permanent ban.',
          },
          {
            heading: '4. No spam or disguised ads',
            body: 'No duplicates, promotional links, scams, or disguised advertising.',
          },
          {
            heading: '5. Reporting & auto-hiding',
            body: 'Use the "Report" button under any story. Stories reaching the community report threshold are automatically hidden pending review.',
          },
        ],
      },
      'a-propos': {
        badge: 'About',
        title: 'About confess.',
        updated: 'A safe, multilingual, judgment-free space',
        sections: [
          {
            heading: 'Our mission',
            body: 'confess. is a 100% anonymous platform to read, listen to, and share authentic life stories without judgment or pressure.',
          },
          {
            heading: 'Text & voice',
            body: 'Post written confessions or record anonymous voice notes directly in the feed.',
          },
          {
            heading: '2 languages & 8 categories',
            body: 'Active in French (FR) and English (EN) across Love, Funny, Sad, Family, Secrets, Night, Money, and Work.',
          },
          {
            heading: 'Privacy & safety',
            body: 'Built-in filters block emails, phone numbers, and URLs at submission, backed by community reporting and moderation.',
          },
        ],
      },
    },
    contact: {
      badge: 'Support',
      title: 'Contact confess.',
      subtitle: 'Have a question, removal request, report, or idea? Write to our team.',
      emailPlaceholder: 'Your email address',
      messagePlaceholder: 'Tell us how we can help...',
      submit: 'Send message',
      submitting: 'Sending...',
      sent: 'Thank you! Your message has been sent to the confess. team.',
      error: 'Unable to send your message right now. Please try again shortly.',
    },
  },
};
