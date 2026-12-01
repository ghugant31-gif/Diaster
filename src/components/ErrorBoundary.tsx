import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface SectionErrorBoundaryProps {
  sectionName: string;
  children: React.ReactNode;
  onReset?: () => void;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): SectionErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error(`[DisasterX ErrorBoundary:${this.props.sectionName}]`, error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="m-2 p-5 rounded-xl border border-red-300 bg-red-50 text-red-900 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-100 space-y-3 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-sm font-semibold">
                {this.props.sectionName} encountered a runtime error
              </h2>
              <p className="text-xs text-red-800 dark:text-red-200/90 break-words">
                {this.state.errorMessage}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry {this.props.sectionName}</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
