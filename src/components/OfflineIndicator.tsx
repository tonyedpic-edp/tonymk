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
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40 flex items-center gap-2 rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs font-semibold shadow-lg border border-slate-700"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FF7438] shrink-0" aria-hidden="true" />
      <span>โหมดออฟไลน์ · ข้อมูลบันทึกในเครื่องอัตโนมัติ</span>
    </div>
  );
};
