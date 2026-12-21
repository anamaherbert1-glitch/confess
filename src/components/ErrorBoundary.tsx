import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Erreur inattendue' };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFF9FB] px-6 text-center dark:bg-[#0B090D]">
          <h1 className="font-display text-[26px] font-extrabold text-[#0A0A0A] dark:text-white">
            Quelque chose s&apos;est interrompu
          </h1>
          <p className="mt-2 max-w-[420px] text-[14px] text-[#6B5F66] dark:text-zinc-400">
            Recharge la page pour retrouver le feed des confessions anonymes.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-pink-gradient shadow-pink-btn mt-5 rounded-full px-6 py-2.5 text-[14px] font-bold text-white"
          >
            Recharger la page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
