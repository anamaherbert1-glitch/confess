import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Link2,
  Newspaper,
  Rss,
  User,
} from 'lucide-react';
import { ActuArticle } from '../types';
import { buildActuPath, buildStoryPath } from '../utils/seo';
import { AdPlaceholder, PageAdConfig } from './AdPlaceholder';

function formatArticleDate(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return '';
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function resolveCover(url: string): string {
  const clean = (url || '').trim();
  if (clean) return clean;
  return '/og-default.jpg';
}

export const ActusListPage: React.FC<{
  articles: ActuArticle[];
  loading: boolean;
  onNavigate: (path: string) => void;
  adConfig?: PageAdConfig;
}> = ({ articles, loading, onNavigate, adConfig }) => {
  const featured = articles[0] || null;
  const rest = useMemo(() => articles.slice(1), [articles]);

  return (
    <div className="mx-auto w-full max-w-[1060px] px-4 py-6 md:px-6 md:py-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-[#F2E3EB] pb-5 dark:border-white/10">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-[#FF2E7A]">
            <Newspaper className="h-3.5 w-3.5" />
            <span>La rédaction confess.</span>
          </div>
          <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-[-0.03em] text-[#0A0A0A] md:text-[38px] dark:text-white">
            Actus<span className="text-[#FF2E7A]">.</span>
          </h1>
          <p className="mt-1.5 max-w-[600px] text-[14.5px] leading-relaxed text-[#5C5157] md:text-[15.5px] dark:text-zinc-400">
            Récits éditoriaux signés, décryptages et sélections inspirés des histoires vraies partagées par la communauté.
          </p>
        </div>

        <a
          href="/rss.xml"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#F0DCE6] bg-white px-3.5 py-2 text-[12.5px] font-bold text-[#0A0A0A] shadow-sm transition-colors hover:border-[#FF2E7A] hover:text-[#FF2E7A] dark:border-white/15 dark:bg-[#17121C] dark:text-zinc-100"
        >
          <Rss className="h-3.5 w-3.5 text-[#FF2E7A]" />
          <span>Flux RSS</span>
        </a>
      </div>

      {loading && articles.length === 0 ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-[22px] border border-[#F2E3EB] bg-white dark:border-white/10 dark:bg-[#16121B]"
            >
              <div className="aspect-[16/9] animate-pulse bg-[#FCEEF4] dark:bg-white/5" />
              <div className="space-y-2.5 p-5">
                <div className="h-4 w-24 animate-pulse rounded bg-[#FCEEF4] dark:bg-white/5" />
                <div className="h-6 w-4/5 animate-pulse rounded bg-[#FCEEF4] dark:bg-white/5" />
                <div className="h-4 w-full animate-pulse rounded bg-[#FCEEF4] dark:bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      ) : !featured ? (
        <div className="rounded-[24px] border border-[#F2E3EB] bg-white px-6 py-16 text-center shadow-pink-soft dark:border-white/10 dark:bg-[#16121B]">
          <Newspaper className="mx-auto mb-3 h-9 w-9 text-[#FF2E7A]" />
          <h2 className="font-display text-[20px] font-extrabold text-[#0A0A0A] dark:text-white">
            Aucun article publié pour le moment
          </h2>
          <p className="mx-auto mt-1.5 max-w-[440px] text-[14px] text-[#6B5F66] dark:text-zinc-400">
            Les premiers récits éditoriaux signés arrivent très bientôt. En attendant, explore les confessions de la communauté.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-2.5 text-[13.5px] font-bold text-white transition-transform hover:scale-[1.02] dark:bg-white dark:text-[#0A0A0A]"
          >
            <span>Lire les confessions</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Featured Latest Article */}
          <article
            onClick={() => onNavigate(buildActuPath(featured.slug))}
            className="group grid cursor-pointer overflow-hidden rounded-[24px] border border-[#F2E3EB] bg-white shadow-pink-soft transition-all hover:border-[#FF2E7A]/40 md:grid-cols-[1.15fr_1fr] dark:border-white/10 dark:bg-[#16121B]"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-[#FCEEF4] md:aspect-auto md:min-h-[300px] dark:bg-white/5">
              <img
                src={resolveCover(featured.coverImageUrl)}
                alt={featured.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-col justify-between p-5 sm:p-7">
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.04em] text-[#FF2E7A]">
                  <span>À la une</span>
                  {featured.storyCategory && (
                    <>
                      <span className="text-[#D9C4CE] dark:text-zinc-600">•</span>
                      <span className="text-[#6B5F66] dark:text-zinc-400">
                        {featured.storyCategory}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-[22px] font-extrabold leading-snug tracking-[-0.02em] text-[#0A0A0A] transition-colors group-hover:text-[#D8155E] sm:text-[26px] dark:text-white dark:group-hover:text-[#FF5E96]">
                  <a
                    href={buildActuPath(featured.slug)}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onNavigate(buildActuPath(featured.slug));
                    }}
                  >
                    {featured.title}
                  </a>
                </h2>
                <p className="mt-3 line-clamp-3 text-[14.5px] leading-relaxed text-[#5C5157] dark:text-zinc-300">
                  {featured.excerpt}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F6EBF0] pt-4 text-[12.5px] text-[#6B5F66] dark:border-white/10 dark:text-zinc-400">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0A0A0A] dark:text-zinc-200">
                    <User className="h-3.5 w-3.5 text-[#FF2E7A]" />
                    {featured.author}
                  </span>
                  {featured.publishedAtMs > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatArticleDate(featured.publishedAtMs)}
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 font-bold text-[#FF2E7A]">
                  <span>Lire</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </article>

          {/* Ad between featured article and remaining grid */}
          {adConfig && (
            <AdPlaceholder
              variant="feed"
              enabled={adConfig.enabled}
              consentAccepted={adConfig.consentAccepted}
              pubId={adConfig.pubId}
              slot={adConfig.slotFeed}
            />
          )}

          {/* Remaining Articles Grid */}
          {rest.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((article) => (
                <article
                  key={article.slug}
                  onClick={() => onNavigate(buildActuPath(article.slug))}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-[20px] border border-[#F2E3EB] bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#FF2E7A]/40 hover:shadow-pink-soft dark:border-white/10 dark:bg-[#16121B]"
                >
                  <div className="aspect-[16/9] overflow-hidden bg-[#FCEEF4] dark:bg-white/5">
                    <img
                      src={resolveCover(article.coverImageUrl)}
                      alt={article.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    {article.storyCategory && (
                      <span className="mb-2 text-[11px] font-bold uppercase tracking-[0.05em] text-[#FF2E7A]">
                        {article.storyCategory}
                      </span>
                    )}
                    <h3 className="font-display text-[17.5px] font-extrabold leading-snug text-[#0A0A0A] transition-colors group-hover:text-[#D8155E] dark:text-white dark:group-hover:text-[#FF5E96]">
                      <a
                        href={buildActuPath(article.slug)}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onNavigate(buildActuPath(article.slug));
                        }}
                      >
                        {article.title}
                      </a>
                    </h3>
                    <p className="mt-2 line-clamp-2 flex-1 text-[13.5px] leading-relaxed text-[#5C5157] dark:text-zinc-400">
                      {article.excerpt}
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F6EBF0] pt-3 text-[11.5px] text-[#6B5F66] dark:border-white/10 dark:text-zinc-400">
                      <span className="truncate font-semibold text-[#0A0A0A] dark:text-zinc-200">
                        {article.author}
                      </span>
                      <span className="shrink-0">
                        {article.publishedAtMs > 0
                          ? formatArticleDate(article.publishedAtMs)
                          : `${estimateReadMinutes(article.content)} min`}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          {adConfig && rest.length > 0 && (
            <AdPlaceholder
              variant="feed"
              enabled={adConfig.enabled}
              consentAccepted={adConfig.consentAccepted}
              pubId={adConfig.pubId}
              slot={adConfig.slotFeed}
            />
          )}
        </div>
      )}
    </div>
  );
};

export const ActuDetailPage: React.FC<{
  article: ActuArticle | null;
  loading: boolean;
  related: ActuArticle[];
  onNavigate: (path: string) => void;
  adConfig?: PageAdConfig;
}> = ({ article, loading, related, onNavigate, adConfig }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    if (!article) return;
    const url = `https://www.confess.website${buildActuPath(article.slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  if (loading && !article) {
    return (
      <div className="mx-auto w-full max-w-[780px] px-4 py-10">
        <div className="mb-4 h-4 w-28 animate-pulse rounded bg-[#FCEEF4] dark:bg-white/5" />
        <div className="mb-4 h-10 w-4/5 animate-pulse rounded bg-[#FCEEF4] dark:bg-white/5" />
        <div className="aspect-[16/9] animate-pulse rounded-[22px] bg-[#FCEEF4] dark:bg-white/5" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-16 text-center">
        <Newspaper className="mx-auto mb-3 h-10 w-10 text-[#FF2E7A]" />
        <h1 className="font-display text-[26px] font-extrabold text-[#0A0A0A] dark:text-white">
          Article introuvable
        </h1>
        <p className="mt-2 text-[14.5px] text-[#6B5F66] dark:text-zinc-400">
          Cet article éditorial n’est plus disponible ou n’a pas encore été publié.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/actus')}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-2.5 text-[13.5px] font-bold text-white dark:bg-white dark:text-[#0A0A0A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour aux Actus</span>
        </button>
      </div>
    );
  }

  const paragraphs = article.content
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const readMin = estimateReadMinutes(article.content);
  const storyHref = article.storyId ? buildStoryPath(article.storyId) : '';
  const isRtl = article.lang === 'AR';

  return (
    <article
      dir={isRtl ? 'rtl' : 'ltr'}
      className="mx-auto w-full max-w-[820px] px-4 py-6 md:px-6 md:py-10"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/actus')}
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#6B5F66] transition-colors hover:text-[#FF2E7A] dark:text-zinc-400 dark:hover:text-[#FF5E96]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Toutes les actus</span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#F0DCE6] bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#0A0A0A] shadow-sm transition-colors hover:border-[#FF2E7A] dark:border-white/15 dark:bg-[#17121C] dark:text-zinc-100"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#16a34a]" />
              <span>Lien copié</span>
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5 text-[#FF2E7A]" />
              <span>Copier le lien</span>
            </>
          )}
        </button>
      </div>

      <header className="mb-6">
        {article.storyCategory && (
          <p className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.06em] text-[#FF2E7A]">
            {article.storyCategory}
          </p>
        )}
        <h1 className="font-display text-[28px] font-extrabold leading-[1.18] tracking-[-0.03em] text-[#0A0A0A] sm:text-[36px] md:text-[40px] dark:text-white">
          {article.title}
        </h1>
        {article.excerpt && (
          <p className="mt-3 text-[16px] leading-relaxed text-[#5C5157] sm:text-[17.5px] dark:text-zinc-300">
            {article.excerpt}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-4 border-y border-[#F2E3EB] py-3 text-[13px] text-[#6B5F66] dark:border-white/10 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#0A0A0A] dark:text-zinc-100">
            <User className="h-4 w-4 text-[#FF2E7A]" />
            <span>Par {article.author}</span>
          </span>
          {article.publishedAtMs > 0 && (
            <time
              dateTime={new Date(article.publishedAtMs).toISOString()}
              className="inline-flex items-center gap-1.5"
            >
              <Calendar className="h-4 w-4" />
              <span>{formatArticleDate(article.publishedAtMs)}</span>
            </time>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            <span>{readMin} min de lecture</span>
          </span>
        </div>
      </header>

      <figure className="mb-8 overflow-hidden rounded-[22px] border border-[#F2E3EB] bg-[#FCEEF4] shadow-pink-soft dark:border-white/10 dark:bg-white/5">
        <img
          src={resolveCover(article.coverImageUrl)}
          alt={article.title}
          className="aspect-[16/9] w-full object-cover"
        />
      </figure>

      <div className="space-y-5 text-[16px] leading-[1.8] text-[#1D171B] sm:text-[17px] dark:text-zinc-200">
        {paragraphs.map((para, idx) => (
          <p key={idx} className="whitespace-pre-line">
            {para}
          </p>
        ))}
      </div>

      {adConfig && (
        <AdPlaceholder
          variant="feed"
          enabled={adConfig.enabled}
          consentAccepted={adConfig.consentAccepted}
          pubId={adConfig.pubId}
          slot={adConfig.slotFeed}
          className="mt-8"
        />
      )}

      {/* Prominent link to the original confession on confess. */}
      {storyHref && (
        <aside className="mt-10 rounded-[22px] border border-[#F5D3E1] bg-[#FFF5F9] p-5 sm:p-6 dark:border-[#FF2E7A]/25 dark:bg-[#1E141C]">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#D8155E] dark:text-[#FF5E96]">
            Histoire d’origine
          </p>
          <p className="mt-1.5 font-display text-[19px] font-extrabold text-[#0A0A0A] dark:text-white">
            {article.storyTitle || 'Découvrir la confession complète sur confess.'}
          </p>
          <p className="mt-1 text-[13.5px] text-[#5C5157] dark:text-zinc-300">
            Lis le témoignage original, les réactions et les réponses de la communauté en toute confidentialité.
          </p>
          <a
            href={storyHref}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(storyHref);
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-2.5 text-[13.5px] font-bold text-white transition-transform hover:scale-[1.02] dark:bg-white dark:text-[#0A0A0A]"
          >
            <span>Lire l’histoire d’origine</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </aside>
      )}

      {related.length > 0 && (
        <section className="mt-12 border-t border-[#F2E3EB] pt-8 dark:border-white/10">
          <h2 className="mb-4 font-display text-[20px] font-extrabold text-[#0A0A0A] dark:text-white">
            À lire aussi
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {related.slice(0, 2).map((item) => (
              <a
                key={item.slug}
                href={buildActuPath(item.slug)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(buildActuPath(item.slug));
                }}
                className="group flex items-center gap-3.5 rounded-[18px] border border-[#F2E3EB] bg-white p-3 transition-colors hover:border-[#FF2E7A]/40 dark:border-white/10 dark:bg-[#16121B]"
              >
                <img
                  src={resolveCover(item.coverImageUrl)}
                  alt={item.title}
                  loading="lazy"
                  className="h-16 w-24 shrink-0 rounded-[12px] object-cover"
                />
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[14px] font-bold leading-snug text-[#0A0A0A] transition-colors group-hover:text-[#D8155E] dark:text-white dark:group-hover:text-[#FF5E96]">
                    {item.title}
                  </p>
                  <p className="mt-1 truncate text-[11.5px] text-[#6B5F66] dark:text-zinc-400">
                    {item.author}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {adConfig && related.length > 0 && (
        <AdPlaceholder
          variant="feed"
          enabled={adConfig.enabled}
          consentAccepted={adConfig.consentAccepted}
          pubId={adConfig.pubId}
          slot={adConfig.slotFeed}
          className="mt-8"
        />
      )}
    </article>
  );
};
