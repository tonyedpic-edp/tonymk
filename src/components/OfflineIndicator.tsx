import {WifiOff} from 'lucide-react';
import React from 'react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[max(3.75rem,calc(env(safe-area-inset-top)+2.75rem))] lg:top-auto lg:bottom-4 left-1/2 -translate-x-1/2 lg:left-4 lg:translate-x-0 z-40 flex items-center gap-2 rounded-xl bg-slate-900 text-white px-3.5 py-2 mf-toast font-semibold shadow-lg border border-slate-700 text-center pointer-events-none"
    >
      <WifiOff className="w-[1.1em] h-[1.1em] text-[#FF7438] shrink-0" aria-hidden="true" />
      <span>โหมดออฟไลน์ · ข้อมูลบันทึกในเครื่องอัตโนมัติ</span>
    </div>
  );
};
