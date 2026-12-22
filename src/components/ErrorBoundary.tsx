import { Component, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Terjadi kesalahan aplikasi.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F4] p-6">
          <div className="max-w-md w-full rounded-lg border border-[#DDE2DA] bg-white p-6 space-y-3 text-center">
            <h1 className="font-display text-xl font-semibold text-[#17211C]">
              Terjadi Kendala Tampilan
            </h1>
            <p className="text-xs text-[#6C7A72] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37]"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
