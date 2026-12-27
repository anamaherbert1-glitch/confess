import React from 'react';
import { LanguageCode } from '../types';

const FOOTER_LABELS: Record<
  LanguageCode,
  {
    tagline: string;
    privacy: string;
    terms: string;
    rules: string;
    about: string;
    contact: string;
    cookies: string;
  }
> = {
  FR: {
    tagline: 'Des histoires vraies. 100% anonymes.',
    privacy: 'Confidentialité',
    terms: 'Conditions',
    rules: 'Règles',
    about: 'À propos',
    contact: 'Contact',
    cookies: 'Cookies',
  },
  EN: {
    tagline: 'True stories. 100% anonymous.',
    privacy: 'Privacy',
    terms: 'Terms',
    rules: 'Rules',
    about: 'About',
    contact: 'Contact',
    cookies: 'Cookies',
  },
  ES: {
    tagline: 'Historias reales. 100% anónimas.',
    privacy: 'Privacidad',
    terms: 'Condiciones',
    rules: 'Reglas',
    about: 'Acerca de',
    contact: 'Contacto',
    cookies: 'Cookies',
  },
  PT: {
    tagline: 'Histórias reais. 100% anônimas.',
    privacy: 'Privacidade',
    terms: 'Condições',
    rules: 'Regras',
    about: 'Sobre',
    contact: 'Contato',
    cookies: 'Cookies',
  },
  AR: {
    tagline: 'قصص حقيقية. مجهولة 100%.',
    privacy: 'الخصوصية',
    terms: 'الشروط',
    rules: 'القواعد',
    about: 'حول',
    contact: 'اتصل بنا',
    cookies: 'ملفات الارتباط',
  },
  ZH: {
    tagline: '真实故事，100% 匿名。',
    privacy: '隐私政策',
    terms: '使用条款',
    rules: '社区规则',
    about: '关于我们',
    contact: '联系我们',
    cookies: 'Cookies',
  },
};

export const Footer: React.FC<{
  lang: LanguageCode;
  onNavigate: (path: string) => void;
  onOpenCookies: () => void;
}> = ({ lang, onNavigate, onOpenCookies }) => {
  const f = FOOTER_LABELS[lang] || FOOTER_LABELS.FR;
  return (
    <footer className="mt-10 border-t border-[#F2E3EB] bg-white/70 pb-24 pt-7 md:pb-10 dark:border-white/10 dark:bg-[#0E0B12]">
      <div className="mx-auto flex max-w-[1260px] flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:text-left md:px-6">
        <div>
          <span className="font-display text-[17px] font-extrabold text-[#0A0A0A] dark:text-white">
            confess<span className="text-[#D01057]">.</span>
          </span>
          <span className="ml-2 text-[12.5px] text-[#6B5F66] dark:text-zinc-400">
            {f.tagline}
          </span>
        </div>
        <nav
          aria-label="Liens légaux"
          className="flex flex-wrap items-center justify-center gap-4 text-[12.5px] font-semibold text-[#5C5157] sm:gap-5 dark:text-zinc-400"
        >
          <a
            href="/confidentialite"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/confidentialite');
            }}
            className="hover:text-[#D01057]"
          >
            {f.privacy}
          </a>
          <a
            href="/conditions"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/conditions');
            }}
            className="hover:text-[#D01057]"
          >
            {f.terms}
          </a>
          <a
            href="/regles"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/regles');
            }}
            className="hover:text-[#D01057]"
          >
            {f.rules}
          </a>
          <a
            href="/a-propos"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/a-propos');
            }}
            className="hover:text-[#D01057]"
          >
            {f.about}
          </a>
          <a
            href="/actus"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/actus');
            }}
            className="hover:text-[#D01057]"
          >
            Actus
          </a>
          <a
            href="/rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#D01057]"
          >
            RSS
          </a>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#D01057]"
          >
            Sitemap
          </a>
          <a
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/contact');
            }}
            className="hover:text-[#D01057]"
          >
            {f.contact}
          </a>
          <button type="button" onClick={onOpenCookies} className="hover:text-[#D01057]">
            {f.cookies}
          </button>
        </nav>
      </div>
    </footer>
  );
};
