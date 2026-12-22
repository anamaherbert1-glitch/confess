import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Headphones, BookOpen, Sparkles } from 'lucide-react';
import {
  TasteCategory,
  TasteIntention,
  TasteLanguage,
  TasteMood,
  UserTaste,
} from '../utils/userTaste';

interface OnboardingModalProps {
  mode: 'onboarding' | 'return';
  initialTaste: UserTaste;
  onCompleteOnboarding: (data: {
    langue: TasteLanguage;
    intention: TasteIntention;
    humeur: TasteMood;
    categories: TasteCategory[];
    prefereVocal: boolean;
  }) => void;
  onCompleteReturn: (update: {
    humeur?: TasteMood;
    intention?: TasteIntention;
    categoryBoost?: TasteCategory;
    prefereVocal?: boolean;
  }) => void;
  onSkipReturn: () => void;
}

const LANG_OPTIONS: Array<{ code: TasteLanguage; emoji: string; label: string; sub: string }> = [
  { code: 'fr', emoji: '🇫🇷', label: 'Français', sub: 'Histoires en français' },
  { code: 'en', emoji: '🇬🇧', label: 'English', sub: 'Stories in English' },
  { code: 'es', emoji: '🇪🇸', label: 'Español', sub: 'Historias en español' },
  { code: 'pt', emoji: '🇧🇷', label: 'Português', sub: 'Histórias em português' },
];

const INTENTION_OPTIONS: Array<{
  id: TasteIntention;
  emoji: string;
  label: string;
  sub: string;
}> = [
  { id: 'pleurer', emoji: '😢', label: 'Pleurer un coup', sub: 'Histoires touchantes et vraies' },
  { id: 'rire', emoji: '😂', label: 'Rire fort', sub: 'Gaffes, fails et anecdotes' },
  { id: 'vider', emoji: '🤫', label: 'Vider mon sac', sub: 'Secrets jamais dits' },
  { id: 'lire', emoji: '📖', label: 'Lire tranquille', sub: 'Un bon fil sans jugement' },
  { id: 'ecouter', emoji: '🎧', label: 'Écouter des vocaux', sub: 'Des vraies voix anonymes' },
];

const MOOD_OPTIONS: Array<{ id: TasteMood; emoji: string; label: string; sub: string }> = [
  { id: 'triste', emoji: '💔', label: 'Un peu triste', sub: 'Besoin de me sentir compris·e' },
  { id: 'detendu', emoji: '😌', label: 'Détendu·e', sub: 'Prêt·e pour du léger' },
  { id: 'pensif', emoji: '🌙', label: 'Pensif·ve', sub: 'La tête dans les pensées' },
  { id: 'secret', emoji: '😳', label: 'D’humeur secrète', sub: 'Des confidences profondes' },
  { id: 'curieux', emoji: '👀', label: 'Curieux·se', sub: 'Un peu de tout ce soir' },
];

const CATEGORY_OPTIONS: Array<{ id: TasteCategory; emoji: string; label: string }> = [
  { id: 'Amour', emoji: '❤️', label: 'Amour' },
  { id: 'Famille', emoji: '👨‍👩‍👧', label: 'Famille' },
  { id: 'Drôle', emoji: '😂', label: 'Drôle' },
  { id: 'Triste', emoji: '💔', label: 'Triste' },
  { id: 'Secret', emoji: '🤫', label: 'Secret' },
  { id: 'Argent', emoji: '💸', label: 'Argent' },
  { id: 'Travail', emoji: '💼', label: 'Travail' },
  { id: 'École', emoji: '🎓', label: 'École' },
  { id: 'Amitié', emoji: '🫂', label: 'Amitié' },
  { id: 'Nuit', emoji: '🌙', label: 'Nuit' },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  mode,
  initialTaste,
  onCompleteOnboarding,
  onCompleteReturn,
  onSkipReturn,
}) => {
  const [step, setStep] = useState(0);
  const [langue, setLangue] = useState<TasteLanguage>(initialTaste.langue || 'fr');
  const [intention, setIntention] = useState<TasteIntention>(initialTaste.intention || 'lire');
  const [humeur, setHumeur] = useState<TasteMood>(initialTaste.humeur || 'curieux');
  const [selectedCats, setSelectedCats] = useState<TasteCategory[]>(['Amour', 'Famille']);
  const [prefereVocal, setPrefereVocal] = useState<boolean>(initialTaste.prefereVocal);

  const toggleCategory = (cat: TasteCategory) => {
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  // Rotating 1-question check-in for returning visitors (> 24h)
  const returnPrompt = useMemo(() => {
    const idx = (initialTaste.returnPromptCount || 0) % 3;
    if (idx === 0) {
      return {
        eyebrow: 'Content de te revoir',
        title: 'Comment tu te sens',
        accent: 'ce soir ?',
        subtitle: 'On adapte ton fil Accueil en un clic.',
        type: 'mood' as const,
      };
    }
    if (idx === 1) {
      return {
        eyebrow: 'Ton envie du moment',
        title: 'Tu veux plutôt',
        accent: 'quoi là ?',
        subtitle: 'Une seule question pour affiner tes histoires.',
        type: 'intention' as const,
      };
    }
    return {
      eyebrow: 'Petite pause',
      title: 'Quel sujet',
      accent: 't’attire aujourd’hui ?',
      subtitle: 'Ton fil se met à jour instantanément.',
      type: 'category' as const,
    };
  }, [initialTaste.returnPromptCount]);

  // ── Mode 2: Returning visitor single question (> 24h) ─────────────────────
  if (mode === 'return') {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col bg-white text-[#0A0A0A]">
        <div className="h-1.5 w-full bg-[#FFE6F0]">
          <div className="bg-pink-gradient h-full w-full transition-all duration-300" />
        </div>

        <header className="mx-auto flex w-full max-w-[760px] items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A0A0A] text-white">
              <span className="text-[14px] font-black leading-none">“</span>
            </span>
            <span className="font-display text-[20px] font-black tracking-tight text-[#0A0A0A]">
              confess<span className="text-[#FF2E7A]">.</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onSkipReturn}
            className="rounded-full px-4 py-2 text-[13.5px] font-bold text-[#6B5F66] transition-colors hover:bg-[#FFF0F6] hover:text-[#0A0A0A]"
          >
            Passer
          </button>
        </header>

        <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center overflow-y-auto px-5 pb-10 sm:px-8">
          <div className="animate-fade-up">
            <p className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-[#FF2E7A]">
              {returnPrompt.eyebrow}
            </p>
            <h1 className="mt-2 font-display text-[32px] font-black leading-[1.08] tracking-tight text-[#0A0A0A] sm:text-[42px]">
              {returnPrompt.title}{' '}
              <span className="text-[#FF2E7A]">{returnPrompt.accent}</span>
            </h1>
            <p className="mt-2.5 text-[15px] text-[#5D5158]">{returnPrompt.subtitle}</p>

            {returnPrompt.type === 'mood' && (
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {MOOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onCompleteReturn({ humeur: opt.id })}
                    className="group flex items-center gap-4 rounded-[20px] border-2 border-[#F3E4EC] bg-white px-5 py-4 text-left shadow-pink-soft transition-all hover:-translate-y-0.5 hover:border-[#FF2E7A] hover:bg-[#FFF5F9] active:scale-[0.98]"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F6] text-[26px] transition-transform group-hover:scale-110">
                      {opt.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-[16px] font-extrabold text-[#0A0A0A]">
                        {opt.label}
                      </p>
                      <p className="text-[12.5px] text-[#6B5F66]">{opt.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {returnPrompt.type === 'intention' && (
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {INTENTION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onCompleteReturn({
                        intention: opt.id,
                        prefereVocal: opt.id === 'ecouter' ? true : undefined,
                      })
                    }
                    className="group flex items-center gap-4 rounded-[20px] border-2 border-[#F3E4EC] bg-white px-5 py-4 text-left shadow-pink-soft transition-all hover:-translate-y-0.5 hover:border-[#FF2E7A] hover:bg-[#FFF5F9] active:scale-[0.98]"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F6] text-[26px] transition-transform group-hover:scale-110">
                      {opt.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-[16px] font-extrabold text-[#0A0A0A]">
                        {opt.label}
                      </p>
                      <p className="text-[12.5px] text-[#6B5F66]">{opt.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {returnPrompt.type === 'category' && (
              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onCompleteReturn({ categoryBoost: opt.id })}
                    className="group flex flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-[#F3E4EC] bg-white px-3 py-5 text-center shadow-pink-soft transition-all hover:-translate-y-0.5 hover:border-[#FF2E7A] hover:bg-[#FFF5F9] active:scale-[0.98]"
                  >
                    <span className="text-[30px] transition-transform group-hover:scale-110">
                      {opt.emoji}
                    </span>
                    <span className="font-display text-[14px] font-extrabold text-[#0A0A0A]">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={onSkipReturn}
                className="text-[13.5px] font-semibold text-[#8A7B83] underline-offset-4 hover:text-[#0A0A0A] hover:underline"
              >
                Passer pour l’instant
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ── Mode 1: Full-screen 5-screen onboarding (white / black / pink) ────────
  const progressPercent = ((step + 1) / 5) * 100;

  const handleFinish = () => {
    onCompleteOnboarding({
      langue,
      intention,
      humeur,
      categories: selectedCats.length > 0 ? selectedCats : ['Amour', 'Secret'],
      prefereVocal: prefereVocal || intention === 'ecouter',
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-white text-[#0A0A0A]">
      {/* Pink Progress Bar */}
      <div className="h-1.5 w-full bg-[#FFE6F0]">
        <div
          style={{ width: `${progressPercent}%` }}
          className="bg-pink-gradient h-full transition-all duration-300 ease-out"
        />
      </div>

      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-[760px] items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A0A0A] text-white">
            <span className="text-[14px] font-black leading-none">“</span>
          </span>
          <span className="font-display text-[20px] font-black tracking-tight text-[#0A0A0A]">
            confess<span className="text-[#FF2E7A]">.</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[12.5px] font-extrabold tabular-nums text-[#8A7B83]">
            {step + 1} / 5
          </span>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F0DFE8] text-[#0A0A0A] transition-colors hover:bg-[#FFF0F6]"
              aria-label="Étape précédente"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center overflow-y-auto px-5 pb-6 sm:px-8">
        {/* Screen 1: Welcome & Language */}
        {step === 0 && (
          <div className="animate-fade-up">
            <p className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-[#FF2E7A]">
              100% anonyme • sans jugement
            </p>
            <h1 className="mt-2 font-display text-[34px] font-black leading-[1.06] tracking-tight text-[#0A0A0A] sm:text-[46px]">
              Des histoires vraies.{' '}
              <span className="text-[#FF2E7A]">Ta langue.</span>
            </h1>
            <p className="mt-3 max-w-[540px] text-[15.5px] leading-relaxed text-[#5D5158]">
              Choisis la langue que tu préfères pour personnaliser ton fil dès la première seconde.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {LANG_OPTIONS.map((opt) => {
                const active = langue === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLangue(opt.code)}
                    className={`flex items-center justify-between gap-3 rounded-[20px] border-2 px-5 py-4 text-left transition-all active:scale-[0.98] ${
                      active
                        ? 'border-[#FF2E7A] bg-[#FFF2F7] shadow-pink-soft'
                        : 'border-[#F3E4EC] bg-white hover:border-[#FF8BB4]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FAF2F6] text-[28px]">
                        {opt.emoji}
                      </span>
                      <div>
                        <p className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                          {opt.label}
                        </p>
                        <p className="text-[12.5px] text-[#6B5F66]">{opt.sub}</p>
                      </div>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        active ? 'bg-[#FF2E7A] text-white' : 'border border-[#E2CED8]'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Screen 2: Intention */}
        {step === 1 && (
          <div className="animate-fade-up">
            <p className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-[#FF2E7A]">
              Ton envie
            </p>
            <h1 className="mt-2 font-display text-[32px] font-black leading-[1.08] tracking-tight text-[#0A0A0A] sm:text-[42px]">
              Pourquoi tu es là{' '}
              <span className="text-[#FF2E7A]">ce soir ?</span>
            </h1>
            <p className="mt-2.5 text-[15px] text-[#5D5158]">
              Dis-nous ce que tu cherches, on prépare un fil fait pour toi.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {INTENTION_OPTIONS.map((opt) => {
                const active = intention === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setIntention(opt.id);
                      if (opt.id === 'ecouter') setPrefereVocal(true);
                    }}
                    className={`flex items-center gap-4 rounded-[20px] border-2 px-5 py-4 text-left transition-all active:scale-[0.98] ${
                      active
                        ? 'border-[#FF2E7A] bg-[#FFF2F7] shadow-pink-soft'
                        : 'border-[#F3E4EC] bg-white hover:border-[#FF8BB4]'
                    }`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F6] text-[26px]">
                      {opt.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-[16px] font-extrabold text-[#0A0A0A]">
                        {opt.label}
                      </p>
                      <p className="text-[12.5px] text-[#6B5F66]">{opt.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Screen 3: Current Mood */}
        {step === 2 && (
          <div className="animate-fade-up">
            <p className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-[#FF2E7A]">
              Ton humeur
            </p>
            <h1 className="mt-2 font-display text-[32px] font-black leading-[1.08] tracking-tight text-[#0A0A0A] sm:text-[42px]">
              Comment tu te sens{' '}
              <span className="text-[#FF2E7A]">en ce moment ?</span>
            </h1>
            <p className="mt-2.5 text-[15px] text-[#5D5158]">
              Ici, personne ne te juge. Ton fil respecte ton mood.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {MOOD_OPTIONS.map((opt) => {
                const active = humeur === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHumeur(opt.id)}
                    className={`flex items-center gap-4 rounded-[20px] border-2 px-5 py-4 text-left transition-all active:scale-[0.98] ${
                      active
                        ? 'border-[#FF2E7A] bg-[#FFF2F7] shadow-pink-soft'
                        : 'border-[#F3E4EC] bg-white hover:border-[#FF8BB4]'
                    }`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F6] text-[26px]">
                      {opt.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-[16px] font-extrabold text-[#0A0A0A]">
                        {opt.label}
                      </p>
                      <p className="text-[12.5px] text-[#6B5F66]">{opt.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Screen 4: Favorite Categories */}
        {step === 3 && (
          <div className="animate-fade-up">
            <p className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-[#FF2E7A]">
              Tes sujets
            </p>
            <h1 className="mt-2 font-display text-[32px] font-black leading-[1.08] tracking-tight text-[#0A0A0A] sm:text-[42px]">
              Quelles histoires{' '}
              <span className="text-[#FF2E7A]">te parlent le plus ?</span>
            </h1>
            <p className="mt-2.5 text-[15px] text-[#5D5158]">
              Choisis-en une ou plusieurs. Tu pourras explorer toutes les autres librement.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {CATEGORY_OPTIONS.map((opt) => {
                const active = selectedCats.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleCategory(opt.id)}
                    className={`relative flex flex-col items-center justify-center gap-2 rounded-[20px] border-2 px-3 py-4 text-center transition-all active:scale-[0.97] ${
                      active
                        ? 'border-[#FF2E7A] bg-[#FFF2F7] shadow-pink-soft'
                        : 'border-[#F3E4EC] bg-white hover:border-[#FF8BB4]'
                    }`}
                  >
                    {active && (
                      <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF2E7A] text-white">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                    <span className="text-[30px] leading-none">{opt.emoji}</span>
                    <span className="font-display text-[14px] font-extrabold text-[#0A0A0A]">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Screen 5: Format & Ready */}
        {step === 4 && (
          <div className="animate-fade-up">
            <p className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-[#FF2E7A]">
              Ton fil est prêt
            </p>
            <h1 className="mt-2 font-display text-[32px] font-black leading-[1.08] tracking-tight text-[#0A0A0A] sm:text-[44px]">
              Comment tu préfères{' '}
              <span className="text-[#FF2E7A]">les découvrir ?</span>
            </h1>
            <p className="mt-2.5 text-[15px] text-[#5D5158]">
              Tu auras toujours un mélange intelligent de texte et d’audio.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPrefereVocal(false)}
                className={`flex items-start gap-4 rounded-[22px] border-2 p-5 text-left transition-all active:scale-[0.98] ${
                  !prefereVocal
                    ? 'border-[#FF2E7A] bg-[#FFF2F7] shadow-pink-soft'
                    : 'border-[#F3E4EC] bg-white hover:border-[#FF8BB4]'
                }`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0A0A0A] text-white">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                    Plutôt lire 📖
                  </p>
                  <p className="mt-1 text-[13px] text-[#6B5F66]">
                    Des histoires fluides à lire vite ou longtemps.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPrefereVocal(true)}
                className={`flex items-start gap-4 rounded-[22px] border-2 p-5 text-left transition-all active:scale-[0.98] ${
                  prefereVocal
                    ? 'border-[#FF2E7A] bg-[#FFF2F7] shadow-pink-soft'
                    : 'border-[#F3E4EC] bg-white hover:border-[#FF8BB4]'
                }`}
              >
                <span className="bg-pink-gradient flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-pink-btn">
                  <Headphones className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-[17px] font-extrabold text-[#0A0A0A]">
                    Plutôt écouter 🎧
                  </p>
                  <p className="mt-1 text-[13px] text-[#6B5F66]">
                    Plus de confessions vocales en priorité.
                  </p>
                </div>
              </button>
            </div>

            <div className="mt-6 flex items-center gap-3 rounded-[18px] border border-[#F3E4EC] bg-[#FFF9FB] px-4 py-3.5 text-[13px] text-[#4E4449]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#FF2E7A]" />
              <span>
                Sélection :{' '}
                <strong className="text-[#0A0A0A]">
                  {langue.toUpperCase()} •{' '}
                  {(selectedCats.length > 0 ? selectedCats : ['Amour', 'Secret'])
                    .slice(0, 3)
                    .join(', ')}
                </strong>
                . Ton fil apprendra à chaque like, écoute ou « Pas intéressé ».
              </span>
            </div>
          </div>
        )}
      </main>

      {/* Fixed Bottom Action Bar */}
      <footer className="border-t border-[#F4E6ED] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[760px] items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <button
            type="button"
            onClick={handleFinish}
            className="text-[13.5px] font-bold text-[#7A6B73] hover:text-[#0A0A0A]"
          >
            Passer
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="bg-pink-gradient shadow-pink-btn inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-extrabold text-white transition-transform hover:scale-[1.02] active:scale-95"
            >
              <span>Continuer</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="bg-pink-gradient shadow-pink-btn inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-[15px] font-extrabold text-white transition-transform hover:scale-[1.02] active:scale-95"
            >
              <span>Commencer</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
