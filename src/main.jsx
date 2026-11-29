import { StrictMode, Component } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#EFECE2] text-stone-900 flex items-center justify-center p-6">
          <div className="max-w-sm w-full bg-white rounded-3xl p-6 shadow-lg border border-stone-200 text-center space-y-4">
            <h1 className="text-xl font-black text-[#234234]">
              Algo se detuvo en la pantalla
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Tus registros están guardados en el teléfono. Toca el botón para volver a abrir tu cuaderno.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] py-3 rounded-2xl bg-[#234234] text-white font-extrabold text-base"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);