import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Newspaper,
  Rss,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildActuSlug,
  deleteActuArticle,
  isValidActuCoverUrl,
  isValidActuSlugClient,
  saveActuArticle,
  toggleActuPublished,
  uploadActuCoverDirect,
} from '../services/actusService';
import { logAdminAction } from '../services/adminService';
import { ActuArticle, ALL_LANGUAGES, LanguageCode, Story } from '../types';
import { buildActuPath } from '../utils/seo';

interface AdminActusTabProps {
  actus: ActuArticle[];
  stories: Story[];
  onNotify: (msg: string, sub?: string, tone?: 'pink' | 'dark' | 'success') => void;
}

export const AdminActusTab: React.FC<AdminActusTabProps> = ({ actus, stories, onNotify }) => {
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [storySearch, setStorySearch] = useState('');
  const [selectedStoryId, setSelectedStoryId] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [author, setAuthor] = useState('La rédaction confess.');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [lang, setLang] = useState<LanguageCode>('FR');
  const [storyCategory, setStoryCategory] = useState('');
  const [storyTitle, setStoryTitle] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const publicStories = useMemo(() => {
    const q = storySearch.trim().toLowerCase();
    return stories
      .filter((s) => !s.isHidden && s.id && !s.id.startsWith('local-'))
      .filter((s) => {
        if (!q) return true;
        return (
          s.title.toLowerCase().includes(q) ||
          s.text.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [stories, storySearch]);

  const resetForm = () => {
    setEditingSlug(null);
    setSelectedStoryId('');
    setTitle('');
    setSlug('');
    setSlugManuallyEdited(false);
    setAuthor('La rédaction confess.');
    setExcerpt('');
    setContent('');
    setCoverImageUrl('');
    setLang('FR');
    setStoryCategory('');
    setStoryTitle('');
    setFormError(null);
  };

  const handleSelectStory = (storyId: string) => {
    setSelectedStoryId(storyId);
    const found = stories.find((s) => s.id === storyId);
    if (!found) return;
    setStoryTitle(found.title);
    setStoryCategory(found.detectedCategory || found.category);
    setLang(found.lang);
    if (!editingSlug) {
      if (!title.trim()) {
        setTitle(found.title);
        if (!slugManuallyEdited) setSlug(buildActuSlug(found.title));
      }
      if (!excerpt.trim()) {
        setExcerpt(found.text.replace(/\s+/g, ' ').trim().slice(0, 175));
      }
    }
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingSlug && !slugManuallyEdited) {
      setSlug(buildActuSlug(val));
    }
  };

  const handleStartEdit = (article: ActuArticle) => {
    setEditingSlug(article.slug);
    setSelectedStoryId(article.storyId);
    setStoryTitle(article.storyTitle || '');
    setStoryCategory(article.storyCategory || '');
    setTitle(article.title);
    setSlug(article.slug);
    setSlugManuallyEdited(true);
    setAuthor(article.author);
    setExcerpt(article.excerpt);
    setContent(article.content);
    setCoverImageUrl(article.coverImageUrl);
    setLang(article.lang);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);
    setUploadingCover(true);
    try {
      const targetSlug = slug || buildActuSlug(title || 'cover');
      const result = await uploadActuCoverDirect(file, targetSlug);
      setCoverImageUrl(result.url);
      onNotify(
        'Image de couverture enregistrée',
        result.storage === 'github' ? 'Ajoutée au dépôt GitHub' : `Enregistrée dans ${result.url}`,
        'success'
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Échec de l'envoi de l'image.");
    } finally {
      setUploadingCover(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (isPublished: boolean) => {
    setFormError(null);
    const effectiveSlug = (editingSlug || slug).trim().toLowerCase();
    if (!selectedStoryId) {
      setFormError("Choisis d'abord une histoire d'origine existante.");
      return;
    }
    if (title.trim().length < 3) {
      setFormError('Le titre accrocheur doit contenir au moins 3 caractères.');
      return;
    }
    if (!isValidActuSlugClient(effectiveSlug)) {
      setFormError('Le slug doit contenir uniquement lettres minuscules, chiffres et tirets.');
      return;
    }
    if (content.trim().length < 10) {
      setFormError('Rédige le texte complet de l’article (au moins 10 caractères).');
      return;
    }
    if (!isValidActuCoverUrl(coverImageUrl)) {
      setFormError("URL d'image invalide (utilisez https:// ou téléversez une image JPG/PNG/WEBP).");
      return;
    }

    setSaving(true);
    try {
      await saveActuArticle({
        slug: effectiveSlug,
        title,
        excerpt,
        content,
        coverImageUrl,
        author,
        storyId: selectedStoryId,
        storyTitle,
        storyCategory,
        lang,
        isPublished,
        isEdit: Boolean(editingSlug),
      });
      await logAdminAction(
        editingSlug ? 'actu_updated' : isPublished ? 'actu_published' : 'actu_draft_saved',
        effectiveSlug,
        `Histoire source : ${selectedStoryId}`
      );
      onNotify(
        isPublished ? 'Article publié !' : 'Brouillon enregistré',
        `/actus/${effectiveSlug} · Sitemap & RSS mis à jour`,
        'success'
      );
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (article: ActuArticle) => {
    try {
      await toggleActuPublished(article.slug, !article.isPublished);
      await logAdminAction(
        !article.isPublished ? 'actu_published' : 'actu_unpublished',
        article.slug,
        article.title
      );
      onNotify(
        !article.isPublished ? 'Article publié' : 'Article repassé en brouillon',
        `/actus/${article.slug}`,
        'success'
      );
    } catch (err) {
      onNotify('Erreur', err instanceof Error ? err.message : 'Action impossible', 'dark');
    }
  };

  const handleDelete = async (article: ActuArticle) => {
    try {
      await deleteActuArticle(article.slug);
      await logAdminAction('actu_deleted', article.slug, article.title);
      if (editingSlug === article.slug) resetForm();
      setConfirmDeleteSlug(null);
      onNotify('Article supprimé', `/actus/${article.slug}`, 'dark');
    } catch (err) {
      onNotify('Erreur', err instanceof Error ? err.message : 'Suppression impossible', 'dark');
    }
  };

  const handleCopyUrl = async (s: string) => {
    try {
      await navigator.clipboard.writeText(`https://www.confess.website${buildActuPath(s)}`);
      setCopiedSlug(s);
      window.setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      // ignore
    }
  };

  const publishedCount = actus.filter((a) => a.isPublished).length;
  const effectiveSlug = (editingSlug || slug).trim().toLowerCase();

  return (
    <div className="space-y-6">
      {/* Top Info Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#F3E4EC] bg-white px-5 py-4 shadow-pink-soft">
        <div>
          <p className="font-display text-[15.5px] font-extrabold text-[#0A0A0A]">
            Rubrique éditoriale Actus & Flux RSS
          </p>
          <p className="text-[12.5px] text-[#7A6B73]">
            {publishedCount} article{publishedCount > 1 ? 's' : ''} publié{publishedCount > 1 ? 's' : ''} · {actus.length - publishedCount} brouillon{actus.length - publishedCount > 1 ? 's' : ''} · Seuls les articles publiés apparaissent dans le flux RSS et le sitemap.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/actus"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2 text-[12px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A]"
          >
            <Newspaper className="h-3.5 w-3.5 text-[#FF2E7A]" />
            <span>Voir /actus</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="/rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2 text-[12px] font-bold text-[#0A0A0A] hover:border-[#FF2E7A]"
          >
            <Rss className="h-3.5 w-3.5 text-[#FF2E7A]" />
            <span>Flux /rss.xml</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Article Editor Form */}
      <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[18px] font-extrabold text-[#0A0A0A]">
            {editingSlug ? `Modifier l’article : /actus/${editingSlug}` : 'Créer un article Actus à partir d’une histoire'}
          </h2>
          {editingSlug && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-full border border-[#EFE0E8] px-3.5 py-1.5 text-[12px] font-bold text-[#6B5F66] hover:bg-[#FFF5F9]"
            >
              Annuler la modification
            </button>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.3fr_0.9fr]">
          <div className="space-y-4">
            {/* Step 1: Pick original story */}
            <div className="rounded-[16px] border border-[#F3E4EC] bg-[#FFF9FB] p-4">
              <label className="block text-[12.5px] font-bold text-[#0A0A0A]">
                1. Histoire d’origine (obligatoire)
              </label>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A8991]" />
                <input
                  type="text"
                  value={storySearch}
                  onChange={(e) => setStorySearch(e.target.value)}
                  placeholder="Filtrer les histoires par titre ou mot-clé..."
                  className="w-full rounded-[12px] border border-[#EFE0E8] bg-white py-2 pl-9 pr-3 text-[13px] focus:border-[#FF2E7A] focus:outline-none"
                />
              </div>
              <select
                value={selectedStoryId}
                onChange={(e) => handleSelectStory(e.target.value)}
                className="mt-2 w-full rounded-[12px] border border-[#EFE0E8] bg-white px-3 py-2.5 text-[13px] font-medium focus:border-[#FF2E7A] focus:outline-none"
              >
                <option value="">— Sélectionner une histoire existante —</option>
                {publicStories.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.lang}] {s.title.slice(0, 72)} ({s.id})
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Title & Slug */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-[12.5px] font-bold sm:col-span-2">
                2. Titre accrocheur
                <input
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  maxLength={160}
                  placeholder="Ex : Il découvre le secret de son frère le soir de son mariage"
                  className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2.5 text-[14px] font-normal focus:border-[#FF2E7A] focus:outline-none"
                />
              </label>

              <label className="block text-[12.5px] font-bold">
                Slug URL {editingSlug ? '(fixé)' : '(auto-généré)'}
                <input
                  type="text"
                  value={slug}
                  disabled={Boolean(editingSlug)}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                  }}
                  maxLength={100}
                  placeholder="mon-titre-accrocheur"
                  className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2 text-[13px] font-normal disabled:opacity-60 focus:border-[#FF2E7A] focus:outline-none"
                />
                {effectiveSlug && (
                  <span className="mt-1 block truncate text-[11px] font-normal text-[#7A6B73]">
                    https://www.confess.website/actus/{effectiveSlug}
                  </span>
                )}
              </label>

              <label className="block text-[12.5px] font-bold">
                Auteur affiché
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  maxLength={80}
                  placeholder="La rédaction confess."
                  className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2 text-[13px] font-normal focus:border-[#FF2E7A] focus:outline-none"
                />
              </label>
            </div>

            {/* Step 3: Language & Excerpt */}
            <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
              <label className="block text-[12.5px] font-bold">
                Langue
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LanguageCode)}
                  className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3 py-2 text-[13px] font-semibold focus:border-[#FF2E7A] focus:outline-none"
                >
                  {ALL_LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[12.5px] font-bold">
                Chapô / Description SEO (optionnel)
                <input
                  type="text"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  maxLength={400}
                  placeholder="Résumé accrocheur pour Google, le partage social et le flux RSS..."
                  className="mt-1.5 w-full rounded-[14px] border border-[#EFE0E8] bg-[#FFF9FB] px-3.5 py-2 text-[13px] font-normal focus:border-[#FF2E7A] focus:outline-none"
                />
              </label>
            </div>

            {/* Step 4: Full Article Content */}
            <label className="block text-[12.5px] font-bold">
              3. Texte complet de l’article
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={10}
                maxLength={30000}
                placeholder="Écris l'article complet ici. Sépare tes paragraphes par une ligne vide."
                className="mt-1.5 w-full rounded-[16px] border border-[#EFE0E8] bg-[#FFF9FB] px-4 py-3 text-[13.5px] font-normal leading-relaxed focus:border-[#FF2E7A] focus:outline-none"
              />
            </label>
          </div>

          {/* Right column: Cover Image + Preview */}
          <div className="space-y-4">
            <div className="rounded-[18px] border border-[#F3E4EC] bg-[#FFF9FB] p-4">
              <p className="text-[12.5px] font-bold text-[#0A0A0A]">
                4. Image de couverture (haute qualité)
              </p>
              <p className="mt-1 text-[11.5px] text-[#7A6B73]">
                Format conseillé : 1200×630 px (JPG, PNG, WEBP ou AVIF). Utilisée pour la page, le partage social et <code>media:thumbnail</code> du flux RSS.
              </p>

              <div className="mt-3 overflow-hidden rounded-[14px] border border-[#EFE0E8] bg-white">
                {coverImageUrl ? (
                  <img
                    src={coverImageUrl}
                    alt="Aperçu couverture"
                    className="aspect-[16/9] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[16/9] flex-col items-center justify-center gap-1.5 text-[#9A8991]">
                    <ImageIcon className="h-7 w-7" />
                    <span className="text-[12px]">Aperçu 16:9</span>
                  </div>
                )}
              </div>

              <label className="mt-3 block text-[11.5px] font-bold text-[#4E4449]">
                URL HTTPS de l’image
                <input
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="mt-1 w-full rounded-[12px] border border-[#EFE0E8] bg-white px-3 py-2 text-[12.5px] font-normal focus:border-[#FF2E7A] focus:outline-none"
                />
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => void handleCoverUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => fileInputRef.current?.click()}
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-[12px] border border-dashed border-[#D8B6C6] bg-white px-3 py-2.5 text-[12.5px] font-bold text-[#D8155E] transition-colors hover:bg-[#FFEAF2] disabled:opacity-60"
              >
                <Upload className="h-4 w-4" />
                <span>
                  {uploadingCover ? 'Envoi en cours...' : 'Ou téléverser une image (max 2,5 Mo)'}
                </span>
              </button>
            </div>

            {formError && (
              <div className="rounded-[14px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-700">
                {formError}
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={saving || uploadingCover}
                onClick={() => void handleSave(true)}
                className="bg-pink-gradient shadow-pink-btn w-full rounded-full px-5 py-3 text-[14px] font-bold text-white transition-transform hover:scale-[1.01] disabled:opacity-60"
              >
                {saving
                  ? 'Enregistrement...'
                  : editingSlug
                  ? 'Enregistrer et publier'
                  : 'Publier l’article'}
              </button>
              <button
                type="button"
                disabled={saving || uploadingCover}
                onClick={() => void handleSave(false)}
                className="w-full rounded-full border border-[#EFE0E8] bg-white px-5 py-2.5 text-[13px] font-bold text-[#0A0A0A] hover:bg-[#FFF5F9] disabled:opacity-60"
              >
                Enregistrer en brouillon
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Existing Articles List */}
      <div className="rounded-[22px] border border-[#F3E4EC] bg-white p-5 shadow-pink-soft">
        <h2 className="mb-4 font-display text-[17px] font-extrabold text-[#0A0A0A]">
          Articles existants ({actus.length})
        </h2>

        {actus.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-[#7A6B73]">
            Aucun article créé pour le moment. Choisis une histoire ci-dessus pour rédiger ton premier article Actus.
          </p>
        ) : (
          <div className="divide-y divide-[#F6ECF1]">
            {actus.map((article) => (
              <div
                key={article.slug}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <img
                    src={article.coverImageUrl || '/og-default.jpg'}
                    alt={article.title}
                    className="h-14 w-24 shrink-0 rounded-[12px] border border-[#F3E4EC] object-cover"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                          article.isPublished
                            ? 'bg-[#E8FAF2] text-[#0C7A4D]'
                            : 'bg-[#FFF4E8] text-[#B45309]'
                        }`}
                      >
                        {article.isPublished ? 'Publié' : 'Brouillon'}
                      </span>
                      <span className="rounded-full bg-[#FFEAF2] px-2 py-0.5 text-[10.5px] font-bold text-[#D8155E]">
                        {article.lang}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[14px] font-bold text-[#0A0A0A]">
                      {article.title}
                    </p>
                    <p className="truncate text-[11.5px] text-[#7A6B73]">
                      /actus/{article.slug} · Par {article.author}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(article)}
                    title="Modifier"
                    className="inline-flex items-center gap-1 rounded-full border border-[#EFE0E8] px-3 py-1.5 text-[12px] font-bold text-[#0A0A0A] hover:bg-[#FFF5F9]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Modifier</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleTogglePublish(article)}
                    title={article.isPublished ? 'Dépublier' : 'Publier'}
                    className="inline-flex items-center gap-1 rounded-full border border-[#EFE0E8] px-3 py-1.5 text-[12px] font-bold text-[#0A0A0A] hover:bg-[#FFF5F9]"
                  >
                    {article.isPublished ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Masquer</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5 text-[#0C7A4D]" />
                        <span>Publier</span>
                      </>
                    )}
                  </button>
                  {article.isPublished && (
                    <>
                      <a
                        href={buildActuPath(article.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Ouvrir l’article"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EFE0E8] text-[#6B5F66] hover:text-[#FF2E7A]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(article.slug)}
                        title="Copier le lien"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EFE0E8] text-[#6B5F66] hover:text-[#FF2E7A]"
                      >
                        {copiedSlug === article.slug ? (
                          <Check className="h-3.5 w-3.5 text-[#16a34a]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </>
                  )}
                  {confirmDeleteSlug === article.slug ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleDelete(article)}
                        className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Confirmer
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSlug(null)}
                        className="rounded-full border border-[#EFE0E8] px-2.5 py-1 text-[11px] font-bold text-[#6B5F66]"
                      >
                        Non
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSlug(article.slug)}
                      title="Supprimer"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EFE0E8] text-[#6B5F66] hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
