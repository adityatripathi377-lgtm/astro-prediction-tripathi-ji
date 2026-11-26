import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error',
    };
  }

  override componentDidCatch(error: Error) {
    console.error('Apni Kundli UI ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080808] text-[#F8F5EC] flex items-center justify-center p-6">
          <div className="max-w-md w-full obsidian-card rounded-2xl p-6 text-center space-y-4">
            <div className="text-2xl font-display font-bold text-[#E8D19A]">
              ॐ Apni Kundli
            </div>
            <p className="text-sm text-[#B7B0A3] leading-relaxed">
              इस स्क्रीन को लोड करने में अस्थायी तकनीकी समस्या आई। नीचे क्लिक करके ऐप को सुरक्षित रूप से रीलोड करें।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-6 py-2.5 rounded-xl obsidian-btn-gold text-sm cursor-pointer"
            >
              ऐप पुनः लोड करें (Reload)
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
