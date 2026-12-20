import { Component, type ErrorInfo, type ReactNode } from 'react'

interface State {
  error: Error | null
}

/**
 * Filet de sécurité : si un écran plante, on affiche une page cosy au lieu d'un écran
 * blanc. Les données (IndexedDB, réglages) ne sont jamais touchées.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[My Little Space] écran en erreur', error, info.componentStack)
  }

  private backToMap = () => {
    window.location.hash = '#/'
    this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grid h-dvh place-items-center bg-parchment px-8 text-center">
        <div className="max-w-sm space-y-4">
          <p className="font-serif text-3xl font-semibold text-ink">Oups…</p>
          <p className="font-hand text-2xl text-ink-soft">Un petit courant d’air a fait claquer cette porte. Tes carnets et ta Maison sont bien à l’abri.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={this.backToMap} className="min-h-12 rounded-full bg-accent px-6 font-serif text-lg text-paper shadow-cozy">
              Revenir à la carte
            </button>
            <button type="button" onClick={() => window.location.reload()} className="min-h-12 rounded-full bg-paper px-6 font-serif text-lg text-ink ring-1 ring-ink/15">
              Relancer
            </button>
          </div>
          <details className="pt-2 text-left">
            <summary className="cursor-pointer font-hand text-lg text-ink-soft">détail technique</summary>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-lg bg-paper p-2 font-mono text-xs text-ink-soft">{this.state.error.message}</pre>
          </details>
        </div>
      </div>
    )
  }
}
