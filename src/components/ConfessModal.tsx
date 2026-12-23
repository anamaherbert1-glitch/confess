import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Loader2, Mic, Play, Sparkles, Square, Trash2, UserRound, X } from 'lucide-react';
import {
  ALL_LANGUAGES,
  AVATAR_GRADIENTS,
  CATEGORY_MAP,
  LANGUAGE_META,
  LanguageCode,
  Story,
  StoryCategory,
} from '../types';
import { analyzeStoryWithAiOrFallback, transcribeAudioWithGemini } from '../utils/aiClient';
import { formatDuration, makeWaveform } from '../utils/audio';
import {
  ALL_CLASSIFIED_CATEGORIES,
  CATEGORY_TO_STORY_CATEGORY,
  ClassifiedCategory,
  classifyConfession,
  DictLang,
  EMOTION_BADGE_STYLES,
} from '../utils/classifier';
import { checkContentModeration, SupportResources } from '../utils/moderation';

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0?: { transcript?: string };
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const SPEECH_LANG_MAP: Record<LanguageCode, string> = {
  FR: 'fr-FR',
  EN: 'en-US',
  ES: 'es-ES',
  PT: 'pt-BR',
  AR: 'ar-SA',
  ZH: 'zh-CN',
};

interface ConfessModalProps {
  isOpen: boolean;
  defaultLang: LanguageCode;
  userPseudo: string;
  userAvatarGradient: string;
  maxAudioDurationSec?: number;
  maxAudioSizeMB?: number;
  maxTextLength?: number;
  forbiddenWords?: string[];
  maintenancePublish?: boolean;
  maintenanceMessage?: string;
  isBanned?: boolean;
  onClose: () => void;
  onPublish: (story: Story, audioBlob?: Blob | null) => Promise<void>;
}

export const ConfessModal: React.FC<ConfessModalProps> = ({
  isOpen,
  defaultLang,
  userPseudo,
  userAvatarGradient,
  maxAudioDurationSec = 180,
  maxAudioSizeMB = 10,
  maxTextLength = 5000,
  forbiddenWords,
  maintenancePublish = false,
  maintenanceMessage = 'Les publications sont temporairement en pause pour maintenance.',
  isBanned = false,
  onClose,
  onPublish,
}) => {
  const effectiveMaxRecordSec = Math.max(15, Math.min(600, maxAudioDurationSec));
  const effectiveMaxTextLen = Math.max(200, Math.min(10000, maxTextLength));
  const effectiveMaxAudioBytes = Math.max(1, Math.min(25, maxAudioSizeMB)) * 1024 * 1024;

  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [transcription, setTranscription] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);

  // Optional user overrides triggered only by clicking the live detected badge
  const [categoryOverride, setCategoryOverride] = useState<ClassifiedCategory | null>(null);
  const [langOverride, setLangOverride] = useState<LanguageCode | null>(null);
  const [editingBadge, setEditingBadge] = useState<'category' | 'lang' | null>(null);

  const [isAnonymous, setIsAnonymous] = useState(true);
  const [customPseudo, setCustomPseudo] = useState(userPseudo);
  const [error, setError] = useState<string | null>(null);
  const [supportResources, setSupportResources] = useState<SupportResources | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Real microphone recorder state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechRecRef = useRef<BrowserSpeechRecognition | null>(null);
  const browserTranscriptRef = useRef('');
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  const combinedDraftForAnalysis = useMemo(
    () => [text.trim(), transcription.trim()].filter(Boolean).join('\n'),
    [text, transcription]
  );

  // Live instant offline classification while typing (server Gemini runs on publish)
  const classification = useMemo(
    () => classifyConfession(title, combinedDraftForAnalysis, defaultLang),
    [title, combinedDraftForAnalysis, defaultLang]
  );

  const hasDraft = Boolean(title.trim() || combinedDraftForAnalysis);

  const displayCategory: ClassifiedCategory = categoryOverride || classification.categorie;
  const displayLangCode: LanguageCode = langOverride || classification.lang || defaultLang;
  const displayCatMeta = CATEGORY_MAP[CATEGORY_TO_STORY_CATEGORY[displayCategory]];
  const displayEmoStyle = EMOTION_BADGE_STYLES[classification.emotion];

  useEffect(() => {
    if (isOpen) {
      setCategoryOverride(null);
      setLangOverride(null);
      setEditingBadge(null);
      setError(null);
      setSupportResources(null);
    }
  }, [isOpen]);

  useEffect(() => {
    setCustomPseudo(userPseudo);
  }, [userPseudo]);

  const stopSpeechRecognition = () => {
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore already-stopped recognition errors
      }
      speechRecRef.current = null;
    }
  };

  const cleanupRecording = () => {
    stopSpeechRecognition();
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
  };

  useEffect(() => {
    return () => {
      cleanupRecording();
    };
  }, []);

  if (!isOpen) return null;

  const startRecording = async () => {
    setMicError(null);
    setTranscription('');
    browserTranscriptRef.current = '';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError("L'enregistrement micro n'est pas supporté par ce navigateur.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      // Best-effort real-time browser speech transcription (kept hidden on public card)
      const SpeechCtor = getSpeechRecognitionCtor();
      if (SpeechCtor) {
        try {
          const rec = new SpeechCtor();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = SPEECH_LANG_MAP[langOverride || defaultLang] || 'fr-FR';
          rec.onresult = (ev) => {
            let full = '';
            for (let i = 0; i < ev.results.length; i++) {
              const part = ev.results[i]?.[0]?.transcript;
              if (part) full += `${part} `;
            }
            const clean = full.trim();
            if (clean) {
              browserTranscriptRef.current = clean;
              setTranscription(clean);
            }
          };
          rec.onerror = () => {
            // Silently fall back to Gemini audio transcription on stop
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          speechRecRef.current = null;
        }
      }

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        cleanupRecording();

        // Fallback to server-side Gemini transcription when Web Speech API yielded nothing
        if (!browserTranscriptRef.current.trim() && blob.size > 0) {
          setIsTranscribing(true);
          void transcribeAudioWithGemini(blob)
            .then((txt) => {
              if (txt) setTranscription(txt);
            })
            .finally(() => setIsTranscribing(false));
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      setAudioUrl(null);
      setAudioBlob(null);

      timerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => {
          if (prev + 1 >= effectiveMaxRecordSec) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
            return effectiveMaxRecordSec;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setMicError(
        "Impossible d'accéder au microphone. Autorise le micro dans ton navigateur ou écris ta confession."
      );
      cleanupRecording();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecording();
    }
  };

  const discardAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    if (audioUrl && audioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioUrl);
    }
    setIsPreviewPlaying(false);
    setAudioUrl(null);
    setAudioBlob(null);
    setRecordSeconds(0);
    setTranscription('');
    browserTranscriptRef.current = '';
    setIsTranscribing(false);
  };

  const togglePreview = () => {
    if (!audioUrl || !previewAudioRef.current) return;
    if (isPreviewPlaying) {
      previewAudioRef.current.pause();
      setIsPreviewPlaying(false);
    } else {
      void previewAudioRef.current.play();
      setIsPreviewPlaying(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSupportResources(null);

    if (isBanned) {
      setError('Ton compte a été suspendu et ne peut plus publier.');
      return;
    }
    if (maintenancePublish) {
      setError(maintenanceMessage);
      return;
    }

    const cleanTitle = title.trim();
    const cleanText = text.trim();
    const cleanTranscript = transcription.trim();
    const textForAnalysis = [cleanText, cleanTranscript].filter(Boolean).join('\n');

    if (!cleanText && !audioBlob) {
      setError('Écris ton histoire ou enregistre un message vocal.');
      return;
    }
    if (audioBlob && audioBlob.size > effectiveMaxAudioBytes) {
      setError(`Ton vocal dépasse la taille maximale autorisée (${maxAudioSizeMB} Mo).`);
      return;
    }

    // Immediate client-side moderation check (including compassionate self-harm card & PII)
    const preliminaryLang: LanguageCode = langOverride || classification.lang || defaultLang;
    const mod = checkContentModeration(cleanTitle, textForAnalysis, {
      forbiddenWords,
      maxTextLength: effectiveMaxTextLen,
      lang: preliminaryLang,
    });
    if (!mod.ok) {
      if (mod.isSelfHarm && mod.supportResources) {
        setSupportResources(mod.supportResources);
      } else {
        setError(mod.reason || 'Retire les infos personnelles pour rester anonyme.');
      }
      return;
    }

    setIsSubmitting(true);
    try {
      // Automatic Gemini classification (with seamless offline keyword fallback)
      const analyzed = await analyzeStoryWithAiOrFallback(cleanTitle, textForAnalysis);

      if (analyzed.moderationBlocked) {
        setError(analyzed.moderationReason || 'Retire les infos personnelles pour rester anonyme.');
        return;
      }

      const finalLangCode: LanguageCode =
        langOverride || analyzed.lang || preliminaryLang;
      const finalLangue: DictLang = (
        langOverride ? langOverride.toLowerCase() : analyzed.langue
      ) as DictLang;
      const finalClassifiedCategory: ClassifiedCategory = categoryOverride || analyzed.categorie;
      const finalStoryCategory: StoryCategory = CATEGORY_TO_STORY_CATEGORY[finalClassifiedCategory];
      const finalSubCategory =
        categoryOverride && categoryOverride !== analyzed.categorie
          ? categoryOverride
          : analyzed.sousCategorie || finalClassifiedCategory;
      const finalTitle = cleanTitle || analyzed.titreSuggere || 'Confession anonyme';

      const id = `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const wordCount = (cleanText || cleanTranscript).split(/\s+/).filter(Boolean).length;
      const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 160));
      const displayAuthor = isAnonymous
        ? finalLangCode === 'EN'
          ? 'Anonymous'
          : finalLangCode === 'ES'
            ? 'Anónimo'
            : finalLangCode === 'PT'
              ? 'Anônimo'
              : 'Anonyme'
        : customPseudo.trim() || 'Anonyme';

      const newStory: Story = {
        id,
        title: finalTitle,
        text: cleanText || '(Confession vocale — appuie sur lecture pour écouter)',
        lang: finalLangCode,
        langue: finalLangue,
        category: finalStoryCategory,
        categorie: finalClassifiedCategory,
        detectedCategory: finalClassifiedCategory,
        subCategory: finalSubCategory,
        sousCategorie: finalSubCategory,
        emotion: analyzed.emotion,
        intensite: analyzed.intensite,
        confiance: analyzed.confiance,
        tags: analyzed.tags,
        transcription: cleanTranscript || undefined,
        author: displayAuthor,
        isAnonymous,
        avatarGradient: isAnonymous
          ? AVATAR_GRADIENTS[Math.floor(Math.random() * AVATAR_GRADIENTS.length)]
          : userAvatarGradient,
        createdAtMinutesAgo: 0,
        createdAtMs: Date.now(),
        createdAtLabel: "à l'instant",
        readTimeMinutes,
        views: 0,
        isAudio: Boolean(audioBlob),
        audioDurationSec: audioBlob ? Math.max(1, recordSeconds) : 0,
        audioUrl: audioUrl || '',
        waveform: audioBlob ? makeWaveform(id, 46) : undefined,
        reactions: { love: 0, laugh: 0, sad: 0, hug: 0 },
        meTooCount: 0,
        commentsCount: 0,
        reportsCount: 0,
        isHidden: false,
        comments: [],
        isUserCreated: true,
      };

      await onPublish(newStory, audioBlob);
      setTitle('');
      setText('');
      setCategoryOverride(null);
      setLangOverride(null);
      setEditingBadge(null);
      discardAudio();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de publier pour le moment. Vérifie ta connexion.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0A0A0A]/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confess-modal-title"
    >
      <div className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[26px] border border-[#F3E4EC] bg-white shadow-2xl sm:max-w-[600px] sm:rounded-[26px] dark:border-white/15 dark:bg-[#141018]">
        {/* Fixed Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#F4E6ED] px-5 pb-3.5 pt-5 sm:px-6 dark:border-white/10">
          <div>
            <h2
              id="confess-modal-title"
              className="font-display text-[22px] font-extrabold tracking-tight text-[#0A0A0A] dark:text-white"
            >
              Écrire <span className="text-pink-gradient">anonymement</span>
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#6B5F66] dark:text-zinc-400">
              Classement et langue détectés automatiquement. Infos personnelles bloquées.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              cleanupRecording();
              onClose();
            }}
            aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FAF2F6] text-[#5C5157] hover:bg-[#FFE6F0] hover:text-[#FF2E7A] dark:bg-white/10 dark:text-zinc-300"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4 sm:px-6">
            {/* Optional Title */}
            <div>
              <label className="block text-[12.5px] font-bold text-[#0A0A0A] dark:text-zinc-200">
                Titre <span className="font-normal text-[#6B5F66] dark:text-zinc-400">(optionnel)</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="Suggéré automatiquement si tu laisses vide"
                className="mt-1.5 w-full rounded-[14px] border border-[#EED8E3] bg-[#FFF9FB] px-4 py-2.5 text-[16px] text-[#0A0A0A] placeholder:text-[#7D6E76] focus:border-[#FF2E7A] focus:outline-none sm:text-[14px] dark:border-white/15 dark:bg-[#0B090D] dark:text-white dark:placeholder:text-zinc-500"
              />
            </div>

            {/* Story Textarea + Live Auto-Detection Badges */}
            <div>
              <label className="block text-[12.5px] font-bold text-[#0A0A0A] dark:text-zinc-200">
                Ton histoire
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                maxLength={Math.max(100, effectiveMaxTextLen - 1)}
                placeholder="Vide ton sac. Ici personne ne te juge..."
                className="mt-1.5 w-full resize-none rounded-[16px] border border-[#EED8E3] bg-[#FFF9FB] px-4 py-3 text-[16px] leading-relaxed text-[#0A0A0A] placeholder:text-[#7D6E76] focus:border-[#FF2E7A] focus:outline-none sm:text-[14.5px] dark:border-white/15 dark:bg-[#0B090D] dark:text-white dark:placeholder:text-zinc-500"
              />
              <div className="mt-1 flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {hasDraft && (
                    <div aria-live="polite" className="space-y-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#5C5157] dark:text-zinc-300">
                          <Sparkles className="h-3 w-3 shrink-0 text-[#FF2E7A]" />
                          Détecté :
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setEditingBadge((prev) => (prev === 'category' ? null : 'category'))
                          }
                          title="Cliquer pour corriger la catégorie"
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ring-black/5 transition-transform hover:scale-[1.03] ${displayCatMeta.badgeClasses} ${displayCatMeta.darkBadgeClasses}`}
                        >
                          <span>{displayCategory}</span>
                        </button>

                        {classification.sousCategorie &&
                          classification.sousCategorie !== displayCategory &&
                          !categoryOverride && (
                            <>
                              <span className="text-[#9A8A92]" aria-hidden="true">•</span>
                              <span className="inline-flex items-center rounded-full bg-[#FAF2F6] px-2 py-0.5 text-[11px] font-semibold text-[#4E4449] dark:bg-white/10 dark:text-zinc-200">
                                {classification.sousCategorie}
                              </span>
                            </>
                          )}

                        <span className="text-[#9A8A92]" aria-hidden="true">•</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${displayEmoStyle.classes}`}
                        >
                          <span>{displayEmoStyle.emoji}</span>
                          <span>{classification.emotionLabel}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setEditingBadge((prev) => (prev === 'lang' ? null : 'lang'))
                          }
                          title="Cliquer pour corriger la langue"
                          className="inline-flex items-center gap-1 rounded-full bg-[#FAF2F6] px-2 py-0.5 text-[10.5px] font-bold text-[#4E4449] hover:bg-[#FFE6F0] dark:bg-white/10 dark:text-zinc-200"
                        >
                          <span>{LANGUAGE_META[displayLangCode].flag}</span>
                          <span>{displayLangCode}</span>
                        </button>
                      </div>

                      {classification.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-medium text-[#6B5F66] dark:text-zinc-400">
                          {classification.tags.map((tag) => (
                            <span key={tag}>#{tag}</span>
                          ))}
                        </div>
                      )}

                      {editingBadge === 'category' && (
                        <div className="flex flex-wrap gap-1.5 rounded-[12px] border border-[#F2DCE7] bg-[#FFF8FB] p-2 dark:border-white/10 dark:bg-[#1C1622]">
                          {ALL_CLASSIFIED_CATEGORIES.map((cat) => {
                            const active = displayCategory === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                  setCategoryOverride(cat);
                                  setEditingBadge(null);
                                }}
                                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                  active
                                    ? 'bg-pink-gradient text-white'
                                    : 'bg-white text-[#4E4449] hover:bg-[#FFE6F0] dark:bg-white/10 dark:text-zinc-200'
                                }`}
                              >
                                {cat}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {editingBadge === 'lang' && (
                        <div className="flex flex-wrap gap-1.5 rounded-[12px] border border-[#F2DCE7] bg-[#FFF8FB] p-2 dark:border-white/10 dark:bg-[#1C1622]">
                          {ALL_LANGUAGES.map((code) => {
                            const active = displayLangCode === code;
                            return (
                              <button
                                key={code}
                                type="button"
                                onClick={() => {
                                  setLangOverride(code);
                                  setEditingBadge(null);
                                }}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                  active
                                    ? 'bg-[#0A0A0A] text-white dark:bg-[#FF2E7A]'
                                    : 'bg-white text-[#4E4449] hover:bg-[#FFE6F0] dark:bg-white/10 dark:text-zinc-200'
                                }`}
                              >
                                <span>{LANGUAGE_META[code].flag}</span>
                                <span>{code}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <span className="shrink-0 pt-0.5 text-[11px] tabular-nums text-[#6B5F66] dark:text-zinc-400">
                  {text.length} / {effectiveMaxTextLen - 1}
                </span>
              </div>
            </div>

            {/* Real Voice Recorder -> uploaded to Firebase Storage audios/ + auto-transcription */}
            <div className="rounded-[18px] border border-[#F2DCE7] bg-[#FFF6FA] p-3.5 dark:border-white/10 dark:bg-[#1C1622]">
              {!audioUrl ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full ${
                        isRecording
                          ? 'animate-pulse bg-[#FF2E7A] text-white'
                          : 'bg-[#0A0A0A] text-white dark:bg-[#FF2E7A]'
                      }`}
                    >
                      <Mic className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-[#0A0A0A] dark:text-white">
                        {isRecording
                          ? 'Enregistrement en cours...'
                          : `Enregistrer un vocal (max ${formatDuration(effectiveMaxRecordSec)})`}
                      </p>
                      <p className="text-[11.5px] tabular-nums text-[#6B5F66] dark:text-zinc-400">
                        {isRecording
                          ? `${formatDuration(recordSeconds)} / ${formatDuration(effectiveMaxRecordSec)}`
                          : 'Optionnel — transcrit en secret pour le classement'}
                      </p>
                    </div>
                  </div>

                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-2 text-[12.5px] font-bold text-white hover:bg-[#231E21] dark:bg-white dark:text-[#0A0A0A]"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Enregistrer</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="bg-pink-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold text-white shadow-pink-btn"
                    >
                      <Square className="h-3 w-3 fill-current" />
                      <span>Stop</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <audio
                      ref={previewAudioRef}
                      src={audioUrl}
                      onEnded={() => setIsPreviewPlaying(false)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={togglePreview}
                      className="bg-pink-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
                    >
                      {isPreviewPlaying ? (
                        <Square className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-[#0A0A0A] dark:text-white">
                        Vocal prêt à publier
                      </p>
                      <p className="text-[11.5px] tabular-nums text-[#6B5F66] dark:text-zinc-400">
                        Durée : {formatDuration(recordSeconds)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={discardAudio}
                      aria-label="Supprimer le vocal"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B5F66] hover:bg-white hover:text-[#FF2E7A]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {isTranscribing && (
                    <p className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#6B5F66] dark:text-zinc-300">
                      <Loader2 className="h-3 w-3 animate-spin text-[#FF2E7A]" />
                      <span>Transcription du vocal pour le classement...</span>
                    </p>
                  )}

                  {!isTranscribing && transcription.trim() && (
                    <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      <span>Vocal transcrit • utilisé pour le classement et la recherche (masqué sur la carte)</span>
                    </p>
                  )}
                </div>
              )}

              {micError && (
                <p className="mt-2 text-[12px] font-medium text-[#D8155E] dark:text-[#FF8BB4]">
                  {micError}
                </p>
              )}
            </div>

            {/* Identity Choice */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setIsAnonymous(true)}
                className={`flex items-center gap-2.5 rounded-[14px] border px-3.5 py-2.5 text-left transition-colors ${
                  isAnonymous
                    ? 'border-[#FF2E7A] bg-[#FFF0F6] dark:bg-[#3A1427]'
                    : 'border-[#EED8E3] bg-white dark:border-white/10 dark:bg-white/5'
                }`}
              >
                <UserRound className="h-4 w-4 shrink-0 text-[#FF2E7A]" />
                <div className="min-w-0">
                  <p className="text-[12.5px] font-bold text-[#0A0A0A] dark:text-white">
                    Publier en Anonyme
                  </p>
                  <p className="text-[11px] text-[#6B5F66] dark:text-zinc-400">100% confidentiel</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIsAnonymous(false)}
                className={`flex items-center gap-2.5 rounded-[14px] border px-3.5 py-2.5 text-left transition-colors ${
                  !isAnonymous
                    ? 'border-[#FF2E7A] bg-[#FFF0F6] dark:bg-[#3A1427]'
                    : 'border-[#EED8E3] bg-white dark:border-white/10 dark:bg-white/5'
                }`}
              >
                <span
                  style={{ background: userAvatarGradient }}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                >
                  {(customPseudo || 'P').slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-bold text-[#0A0A0A] dark:text-white">
                    Publier avec mon pseudo
                  </p>
                  <p className="truncate text-[11px] text-[#6B5F66] dark:text-zinc-400">
                    {customPseudo || 'Choisir un pseudo'}
                  </p>
                </div>
              </button>
            </div>

            {!isAnonymous && (
              <input
                type="text"
                value={customPseudo}
                onChange={(e) => setCustomPseudo(e.target.value)}
                maxLength={32}
                placeholder="Ton pseudo (ex. LuneCalme)"
                className="w-full rounded-[14px] border border-[#EED8E3] bg-[#FFF9FB] px-4 py-2.5 text-[16px] text-[#0A0A0A] focus:border-[#FF2E7A] focus:outline-none sm:py-2 sm:text-[13.5px] dark:border-white/15 dark:bg-[#0B090D] dark:text-white"
              />
            )}
          </div>

          {/* Fixed Footer: Alerts + Publish button */}
          <div className="shrink-0 space-y-2.5 border-t border-[#F4E6ED] bg-white px-5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3.5 sm:px-6 sm:py-3.5 dark:border-white/10 dark:bg-[#141018]">
            {isBanned && (
              <p className="rounded-[12px] bg-[#FFE6F0] px-3.5 py-2 text-[12.5px] font-semibold text-[#C81255] dark:bg-[#3F1629] dark:text-[#FF8BB4]">
                Ton compte est suspendu : la publication est désactivée.
              </p>
            )}

            {!isBanned && maintenancePublish && (
              <p className="rounded-[12px] bg-amber-50 px-3.5 py-2 text-[12.5px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                {maintenanceMessage}
              </p>
            )}

            {supportResources && (
              <div
                role="alert"
                className="space-y-2 rounded-[14px] border border-[#FBCFE0] bg-[#FFF4F8] p-3.5 text-left text-[12.5px] text-[#0A0A0A] dark:border-[#FF2E7A]/40 dark:bg-[#2C1321] dark:text-zinc-100"
              >
                <p className="font-display text-[13.5px] font-extrabold text-[#D01057] dark:text-[#FF8BB4]">
                  {supportResources.heading}
                </p>
                <p className="leading-relaxed text-[#4E4449] dark:text-zinc-300">
                  {supportResources.message}
                </p>
                <ul className="space-y-1">
                  {supportResources.lines.map((line) => (
                    <li
                      key={`${line.country}-${line.number}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-white px-2.5 py-1.5 text-[12px] dark:bg-white/5"
                    >
                      <span>
                        <strong>{line.country}</strong> · {line.label}
                        {line.note ? ` (${line.note})` : ''}
                      </span>
                      <a
                        href={`tel:${line.number.replace(/[^+\d]/g, '')}`}
                        className="font-extrabold text-[#D01057] underline dark:text-[#FF8BB4]"
                      >
                        {line.number}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="text-[11.5px] font-semibold text-[#5C5157] dark:text-zinc-300">
                  {supportResources.emergencyNote}
                </p>
                <a
                  href={supportResources.directoryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-[12px] font-bold text-[#D01057] underline dark:text-[#FF8BB4]"
                >
                  {supportResources.directoryLabel}
                </a>
              </div>
            )}

            {error && !supportResources && (
              <p className="rounded-[12px] bg-[#FFE6F0] px-3.5 py-2 text-[12.5px] font-semibold text-[#C81255] dark:bg-[#3F1629] dark:text-[#FF8BB4]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isBanned || maintenancePublish || isTranscribing}
              className="bg-pink-gradient shadow-pink-btn flex w-full items-center justify-center gap-2 rounded-full py-3 text-[15px] font-extrabold text-white transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  <span>
                    {audioBlob ? 'Analyse, envoi du vocal & publication...' : 'Analyse & publication...'}
                  </span>
                </>
              ) : (
                <>
                  <span>Publier</span>
                  <Heart className="h-4 w-4 fill-white" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
