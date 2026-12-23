import React from 'react';
import { ErrorPage } from './ErrorPage';

interface State {
  hasError: boolean;
  errorCode: string;
  errorType: string;
  message: string;
}

function classifyRuntimeError(error: Error): { code: string; type: string; message: string } {
  const rawName = (error?.name || '').trim();
  const rawMessage = (error?.message || '').trim();
  const lowerMsg = rawMessage.toLowerCase();

  if (
    rawName === 'ChunkLoadError' ||
    lowerMsg.includes('loading chunk') ||
    lowerMsg.includes('failed to fetch dynamically imported module') ||
    lowerMsg.includes('importing a module script failed')
  ) {
    return {
      code: '503',
      type: 'ChunkLoadError • Chargement de page',
      message: rawMessage || 'Le module de cette page n’a pas pu être téléchargé.',
    };
  }

  if (lowerMsg.includes('network') || lowerMsg.includes('failed to fetch')) {
    return {
      code: 'ERR',
      type: 'NetworkError • Connexion interrompue',
      message: rawMessage || 'Impossible de joindre le serveur.',
    };
  }

  const label = rawName ? `${rawName} • Erreur d'exécution` : 'RuntimeError • Erreur interne';
  return {
    code: '500',
    type: label,
    message: rawMessage || 'Une erreur inattendue est survenue pendant l’affichage.',
  };
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorCode: '500', errorType: '', message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    const info = classifyRuntimeError(error);
    return {
      hasError: true,
      errorCode: info.code,
      errorType: info.type,
      message: info.message,
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9FB] text-[#0A0A0A] dark:bg-[#0B090D] dark:text-[#F8F5F7]">
          <ErrorPage
            code={this.state.errorCode}
            errorType={this.state.errorType}
            title="Cette page a rencontré une erreur"
            description="L'affichage s'est interrompu de façon inattendue. Recharge la page ou retourne à l'accueil pour continuer."
            detail={this.state.message}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
