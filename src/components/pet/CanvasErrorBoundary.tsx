import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { THEME_CONFIG } from '../../config/themeConfig';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/**
 * Isolates WebGL or malformed custom .glb errors so the cozy room UI never white-screens.
 */
export class CanvasErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || '3D scene failed to load.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('PetCanvas error boundary caught:', error, info);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    const hud = THEME_CONFIG.hud;

    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center p-6">
        <div
          className="flex max-w-xs flex-col items-center gap-3 rounded-3xl border p-5 text-center shadow-lg backdrop-blur-md"
          style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
        >
          <span className="text-3xl" aria-hidden="true">
            &#x1F43E;
          </span>
          <h2 className="text-base font-extrabold">Freya is taking a quick break</h2>
          <p className="text-xs font-semibold opacity-80">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-white shadow-sm active:scale-95"
            style={{ backgroundColor: hud.accentCoral }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </button>
        </div>
      </div>
    );
  }
}

