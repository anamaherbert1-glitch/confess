import { LanguageCode } from '../types';

export const FIRST_CONFESSION_STORAGE_KEY = 'confess_first_post_prompt_v1';
export const FIRST_CONFESSION_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000; // 3 jours
export const FIRST_CONFESSION_DELAY_MS = 12 * 1000; // 12 secondes

export type FirstConfessionState =
  | { status: 'published'; publishedAt: number }
  | { status: 'dismissed'; dismissedAt: number };

function getBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readFirstConfessionState(
  storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()
): FirstConfessionState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(FIRST_CONFESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirstConfessionState>;
    if (parsed.status === 'published') {
      return {
        status: 'published',
        publishedAt:
          typeof parsed.publishedAt === 'number' && Number.isFinite(parsed.publishedAt)
            ? parsed.publishedAt
            : 0,
      };
    }
    if (
      parsed.status === 'dismissed' &&
      typeof parsed.dismissedAt === 'number' &&
      Number.isFinite(parsed.dismissedAt)
    ) {
      return { status: 'dismissed', dismissedAt: parsed.dismissedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function hasPublishedFirstConfession(
  myStoryCount: number,
  storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()
): boolean {
  if (myStoryCount > 0) return true;
  return readFirstConfessionState(storage)?.status === 'published';
}

export function canShowFirstConfessionPopup(
  myStoryCount: number,
  now: number = Date.now(),
  storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()
): boolean {
  if (myStoryCount > 0) return false;
  const state = readFirstConfessionState(storage);
  if (!state) return true;
  if (state.status === 'published') return false;
  return now - state.dismissedAt >= FIRST_CONFESSION_COOLDOWN_MS;
}

export function markFirstConfessionDismissed(
  now: number = Date.now(),
  storage: Pick<Storage, 'setItem'> | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    const payload: FirstConfessionState = { status: 'dismissed', dismissedAt: now };
    storage.setItem(FIRST_CONFESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function markFirstConfessionPublished(
  now: number = Date.now(),
  storage: Pick<Storage, 'setItem'> | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    const payload: FirstConfessionState = { status: 'published', publishedAt: now };
    storage.setItem(FIRST_CONFESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export interface FirstConfessionCopy {
  barPlaceholder: string;
  barCta: string;
  cardEyebrow: string;
  cardTitle: string;
  cardSubtitle: string;
  cardCta: string;
  cardFootnote: string;
  popupTitle: string;
  popupBody: string;
  popupCta: string;
  popupLater: string;
  modalSubtitle: string;
  ideasLabel: string;
  starters: Array<{ label: string; draft: string }>;
  firstToastTitle: string;
  firstToastSubtext: string;
  onboardingWriteCta: string;
}

export const FIRST_CONFESSION_COPY: Record<LanguageCode, FirstConfessionCopy> = {
  FR: {
    barPlaceholder: 'Un secret sur le cœur ? Écris-le sans dire qui tu es…',
    barCta: 'Confesser',
    cardEyebrow: 'À ton tour',
    cardTitle: 'Et toi, qu’est-ce que tu n’as jamais osé dire ?',
    cardSubtitle:
      'Pas besoin d’écrire un roman. Deux phrases sincères suffisent pour te sentir plus léger·e — 100 % anonyme, aucun compte requis.',
    cardCta: 'Poster ma première confession',
    cardFootnote: 'Anonyme · Modéré · Sans inscription',
    popupTitle: 'Dépose ta première confession',
    popupBody:
      'Ici personne ne connaît ton nom. Choisis une idée pour commencer en 10 secondes ou écris librement.',
    popupCta: 'Écrire anonymement',
    popupLater: 'Plus tard',
    modalSubtitle: 'Ta première confession · 100 % anonyme, aucun compte requis.',
    ideasLabel: 'Besoin d’une idée pour commencer ?',
    starters: [
      {
        label: 'Un secret gardé longtemps',
        draft: 'Je n’ai jamais osé le dire à personne autour de moi, mais ',
      },
      {
        label: 'Une vérité que je cache',
        draft: 'Tout le monde pense que je vais bien, pourtant ',
      },
      {
        label: 'Un moment qui m’a marqué',
        draft: 'Il y a un moment que je n’arrive pas à oublier : ',
      },
    ],
    firstToastTitle: 'Première confession publiée !',
    firstToastSubtext: 'Merci d’avoir osé partager. Elle est en ligne.',
    onboardingWriteCta: 'Écrire ma première confession',
  },
  EN: {
    barPlaceholder: 'Something on your mind? Share it anonymously…',
    barCta: 'Confess',
    cardEyebrow: 'Your turn',
    cardTitle: 'What have you never dared to say out loud?',
    cardSubtitle:
      'You don’t need a long story. Two honest lines are enough to lighten your mind — 100% anonymous, no account needed.',
    cardCta: 'Post my first confession',
    cardFootnote: 'Anonymous · Moderated · No sign-up',
    popupTitle: 'Share your first confession',
    popupBody:
      'Nobody here knows who you are. Pick a quick prompt to start in seconds or write freely.',
    popupCta: 'Write anonymously',
    popupLater: 'Later',
    modalSubtitle: 'Your first confession · 100% anonymous, no account required.',
    ideasLabel: 'Need a starter idea?',
    starters: [
      {
        label: 'A secret I kept',
        draft: 'I have never told anyone around me this, but ',
      },
      {
        label: 'Something I hide',
        draft: 'Everyone thinks I am totally fine, yet ',
      },
      {
        label: 'A moment I replay',
        draft: 'There is one moment I still cannot forget: ',
      },
    ],
    firstToastTitle: 'First confession published!',
    firstToastSubtext: 'Thanks for opening up. It is live now.',
    onboardingWriteCta: 'Write my first confession',
  },
  ES: {
    barPlaceholder: '¿Tienes algo guardado? Escríbelo en anonimato…',
    barCta: 'Confesar',
    cardEyebrow: 'Tu turno',
    cardTitle: '¿Qué es lo que nunca te atreviste a decir?',
    cardSubtitle:
      'No necesitas escribir mucho. Dos frases sinceras bastan para desahogarte — 100 % anónimo, sin registro.',
    cardCta: 'Publicar mi primera confesión',
    cardFootnote: 'Anónimo · Moderado · Sin cuenta',
    popupTitle: 'Publica tu primera confesión',
    popupBody:
      'Aquí nadie sabe quién eres. Elige una idea rápida para empezar o escribe con total libertad.',
    popupCta: 'Escribir en anonimato',
    popupLater: 'Más tarde',
    modalSubtitle: 'Tu primera confesión · 100 % anónima, sin registro.',
    ideasLabel: '¿Necesitas una idea para empezar?',
    starters: [
      {
        label: 'Un secreto guardado',
        draft: 'Nunca me he atrevido a decírselo a nadie, pero ',
      },
      {
        label: 'Algo que oculto',
        draft: 'Todos piensan que estoy bien, aunque en realidad ',
      },
      {
        label: 'Un recuerdo marcado',
        draft: 'Hay un momento que todavía no logro olvidar: ',
      },
    ],
    firstToastTitle: '¡Primera confesión publicada!',
    firstToastSubtext: 'Gracias por compartirla. Ya está en línea.',
    onboardingWriteCta: 'Escribir mi primera confesión',
  },
  PT: {
    barPlaceholder: 'Algo guardado no peito? Escreva sem se identificar…',
    barCta: 'Confessar',
    cardEyebrow: 'Sua vez',
    cardTitle: 'O que você nunca teve coragem de dizer?',
    cardSubtitle:
      'Não precisa escrever muito. Duas frases sinceras já trazem alívio — 100% anônimo, sem cadastro.',
    cardCta: 'Postar minha primeira confissão',
    cardFootnote: 'Anônimo · Moderado · Sem conta',
    popupTitle: 'Poste sua primeira confissão',
    popupBody:
      'Aqui ninguém conhece seu nome. Escolha uma frase para começar em segundos ou escreva livremente.',
    popupCta: 'Escrever anonimamente',
    popupLater: 'Mais tarde',
    modalSubtitle: 'Sua primeira confissão · 100% anônima, sem cadastro.',
    ideasLabel: 'Precisa de uma ideia para começar?',
    starters: [
      {
        label: 'Um segredo antigo',
        draft: 'Eu nunca tive coragem de contar isso para ninguém, mas ',
      },
      {
        label: 'O que eu escondo',
        draft: 'Todo mundo acha que está tudo bem, mas na verdade ',
      },
      {
        label: 'Um momento marcante',
        draft: 'Tem um momento que eu ainda não consigo esquecer: ',
      },
    ],
    firstToastTitle: 'Primeira confissão publicada!',
    firstToastSubtext: 'Obrigado por compartilhar. Já está no ar.',
    onboardingWriteCta: 'Escrever minha primeira confissão',
  },
  AR: {
    barPlaceholder: 'هل في قلبك سر؟ اكتبه دون الكشف عن هويتك…',
    barCta: 'اعتراف',
    cardEyebrow: 'دورك الآن',
    cardTitle: 'ما الذي لم تجرؤ على قوله لأحد من قبل؟',
    cardSubtitle:
      'لا حاجة لقصة طويلة. جملتان صادقتان تكفيان لتشعر بالراحة — مجهول 100% وبدون تسجيل.',
    cardCta: 'انشر اعترافي الأول',
    cardFootnote: 'مجهول · آمن · بدون حساب',
    popupTitle: 'شارك اعترافك الأول',
    popupBody:
      'لا أحد هنا يعرف هويتك. اختر فكرة سريعة للبدء أو اكتب بحرية تامة.',
    popupCta: 'اكتب بشكل مجهول',
    popupLater: 'لاحقاً',
    modalSubtitle: 'اعترافك الأول · مجهول 100% وبدون حساب.',
    ideasLabel: 'تحتاج فكرة للبداية؟',
    starters: [
      {
        label: 'سر أخفيه منذ زمن',
        draft: 'لم أجرؤ يوماً على إخبار أحد بهذا، لكن ',
      },
      {
        label: 'شعور أخفيه عن الجميع',
        draft: 'الجميع يظن أنني بخير، لكن في الحقيقة ',
      },
      {
        label: 'لحظة لا أنساها',
        draft: 'هناك لحظة لا أستطيع نسيانها أبداً: ',
      },
    ],
    firstToastTitle: 'تم نشر اعترافك الأول!',
    firstToastSubtext: 'شكراً لمشاركتك الصادقة. أصبح ظاهراً الآن.',
    onboardingWriteCta: 'اكتب اعترافي الأول',
  },
  ZH: {
    barPlaceholder: '心里藏着什么？匿名写下来吧…',
    barCta: '倾诉',
    cardEyebrow: '轮到你了',
    cardTitle: '有什么话，你一直没敢说出口？',
    cardSubtitle:
      '不需要写很长。两句真诚的话就能让你轻松很多 —— 100% 匿名，无需注册。',
    cardCta: '发布我的第一条倾诉',
    cardFootnote: '匿名 · 安全 · 无需账号',
    popupTitle: '写下你的第一条倾诉',
    popupBody:
      '这里没人知道你是谁。选个开头几秒就能写下来，或者自由表达。',
    popupCta: '匿名写下',
    popupLater: '以后再说',
    modalSubtitle: '你的第一条倾诉 · 100% 匿名，无需注册。',
    ideasLabel: '不知道从哪句开始？',
    starters: [
      {
        label: '藏了很久的秘密',
        draft: '我从来没敢告诉身边的人，其实 ',
      },
      {
        label: '不想让人知道的感受',
        draft: '大家都以为我过得很好，但其实 ',
      },
      {
        label: '一直忘不掉的瞬间',
        draft: '有一个瞬间我一直没法忘记：',
      },
    ],
    firstToastTitle: '第一条倾诉已发布！',
    firstToastSubtext: '谢谢你的真诚分享，它已经上线了。',
    onboardingWriteCta: '写下我的第一条倾诉',
  },
};

export function getFirstConfessionCopy(lang: LanguageCode): FirstConfessionCopy {
  return FIRST_CONFESSION_COPY[lang] || FIRST_CONFESSION_COPY.FR;
}
