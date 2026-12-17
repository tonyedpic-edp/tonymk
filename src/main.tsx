import React from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#eef1f6] p-6 text-slate-900">
          <div className="max-w-sm w-full rounded-3xl bg-white p-6 shadow-xl border border-slate-200 text-center">
            <h1 className="text-lg font-extrabold">เกิดข้อผิดพลาดในการแสดงผล</h1>
            <p className="mt-2 text-sm text-slate-600">
              กรุณารีโหลดหน้าเว็บใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[46px] rounded-2xl bg-[#FF5A1F] text-white font-bold text-sm cursor-pointer"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>,
  );
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    try {
      registerSW({
        immediate: true,
        onRegisterError() {
          // Ignore service worker registration failures in restricted contexts
        },
      });
    } catch {
      // Safe fallback when service worker is unavailable
    }
  });
}
