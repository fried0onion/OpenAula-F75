import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : String(error),
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('[OpenAula] UI error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="error-screen">
        <div className="card error-card">
          <div className="stack tight">
            <div className="eyebrow text-danger">OpenAula</div>
            <h1 className="section-title">Something went wrong</h1>
            <p className="muted body-sm">
              The UI hit an unexpected error. Your keyboard settings were not reset by this screen.
              Reload to continue.
            </p>
          </div>
          <pre className="error-pre">{this.state.message || 'Unknown error'}</pre>
          <div className="row">
            <button
              type="button"
              className="btn primary"
              onClick={() => window.location.reload()}
            >
              Reload app
            </button>
          </div>
        </div>
      </div>
    );
  }
}
