import { LanguageCode, StoryCategory } from '../types';

export interface DailyChallenge {
  id: string;
  dayKey: string;
  category: StoryCategory;
  title: string;
  prompt: string;
  starterDraft: string;
  ctaLabel: string;
  badgeLabel: string;
}

interface ChallengeTemplate {
  id: string;
  category: StoryCategory;
  fr: {
    title: string;
    prompt: string;
    starterDraft: string;
  };
  en: {
    title: string;
    prompt: string;
    starterDraft: string;
  };
}

export const DAILY_CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    id: 'secret-de-famille',
    category: 'famille',
    fr: {
      title: 'Secret de famille',
      prompt: 'Quel secret caches-tu à ta famille — ou as-tu découvert par hasard ?',
      starterDraft: 'Chez moi personne ne le sait encore, mais ',
    },
    en: {
      title: 'Family secret',
      prompt: 'What secret are you keeping from your family — or accidentally uncovered?',
      starterDraft: 'Nobody in my family knows this yet, but ',
    },
  },
  {
    id: 'histoire-de-nuit',
    category: 'nuit',
    fr: {
      title: 'Histoire de nuit',
      prompt: 'Ce qui t’est arrivé après minuit et que tu n’as raconté à personne.',
      starterDraft: 'Il était presque 2 h du matin quand ',
    },
    en: {
      title: 'Late-night story',
      prompt: 'Something that happened after midnight that you never told anyone.',
      starterDraft: 'It was almost 2 a.m. when ',
    },
  },
  {
    id: 'trahison',
    category: 'amour',
    fr: {
      title: 'Trahison',
      prompt: 'Le moment exact où quelqu’un en qui tu avais confiance t’a déçu… ou l’inverse.',
      starterDraft: 'Je ne l’ai jamais avoué à voix haute : ',
    },
    en: {
      title: 'Betrayal',
      prompt: 'The exact moment someone you trusted broke it — or when you did.',
      starterDraft: 'I have never said this out loud: ',
    },
  },
  {
    id: 'premier-amour',
    category: 'amour',
    fr: {
      title: 'Premier amour',
      prompt: 'La personne que tu n’as jamais vraiment oubliée, même des années après.',
      starterDraft: 'Des années plus tard, je repense encore à ',
    },
    en: {
      title: 'First love',
      prompt: 'The one person you never truly forgot, even years later.',
      starterDraft: 'Years later, I still think about ',
    },
  },
  {
    id: 'dilemme-argent',
    category: 'argent',
    fr: {
      title: 'Secret d’argent',
      prompt: 'Une somme prêtée, cachée ou dépensée en silence qui te pèse encore.',
      starterDraft: 'Personne ne connaît la vraie histoire derrière cet argent : ',
    },
    en: {
      title: 'Money secret',
      prompt: 'Money you lent, hid, or spent in silence that still weighs on you.',
      starterDraft: 'Nobody knows the truth about that money: ',
    },
  },
  {
    id: 'honte-inoubliable',
    category: 'drole',
    fr: {
      title: 'Gêne absolue',
      prompt: 'Le moment le plus gênant de ta vie que tu revis parfois avant de dormir.',
      starterDraft: 'Encore aujourd’hui j’en rougis quand j’y repense : ',
    },
    en: {
      title: 'Peak embarrassment',
      prompt: 'The most embarrassing moment you still replay right before falling asleep.',
      starterDraft: 'I still blush every time I remember when ',
    },
  },
  {
    id: 'verite-cachee',
    category: 'secrets',
    fr: {
      title: 'Vérité inavouée',
      prompt: 'Une phrase que tu as gardée pour toi pendant des mois ou des années.',
      starterDraft: 'J’ai besoin de le poser quelque part sans qu’on sache qui je suis : ',
    },
    en: {
      title: 'Unspoken truth',
      prompt: 'One thing you have kept to yourself for months or years.',
      starterDraft: 'I just need to leave this somewhere without anyone knowing it is me: ',
    },
  },
  {
    id: 'folie-travail',
    category: 'travail',
    fr: {
      title: 'Secret de bureau',
      prompt: 'Ce qui s’est passé au travail et que tes collègues ignorent encore.',
      starterDraft: 'À mon travail, personne n’a jamais découvert que ',
    },
    en: {
      title: 'Workplace secret',
      prompt: 'What happened at work that your coworkers still have no idea about.',
      starterDraft: 'At my job, nobody ever found out that ',
    },
  },
];

export function getDayKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallenge(
  lang: LanguageCode,
  date: Date = new Date()
): DailyChallenge {
  const dayNumber = Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
      (24 * 60 * 60 * 1000)
  );
  const idx =
    ((dayNumber % DAILY_CHALLENGE_TEMPLATES.length) +
      DAILY_CHALLENGE_TEMPLATES.length) %
    DAILY_CHALLENGE_TEMPLATES.length;
  const tpl = DAILY_CHALLENGE_TEMPLATES[idx];
  const copy = lang === 'EN' ? tpl.en : tpl.fr;

  return {
    id: tpl.id,
    dayKey: getDayKey(date),
    category: tpl.category,
    title: copy.title,
    prompt: copy.prompt,
    starterDraft: copy.starterDraft,
    ctaLabel: lang === 'EN' ? 'Share anonymously' : 'Participer en anonyme',
    badgeLabel: lang === 'EN' ? 'Daily challenge' : 'Défi du jour',
  };
}
