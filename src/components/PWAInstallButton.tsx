import {Download, Share, Smartphone, X} from 'lucide-react';
import React, {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="keycap-3d keycap-orange mf-install-btn inline-flex items-center gap-1 rounded-2xl py-1.5 font-extrabold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]"
        aria-label="ติดตั้งแอปลงบนมือถือ"
      >
        <Download className="mf-install-icon shrink-0" aria-hidden="true" />
        <span className="sm:hidden">ติดตั้ง</span>
        <span className="hidden sm:inline">ติดตั้งแอป</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full sm:max-w-xl max-h-[calc(var(--app-h)*0.9)] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl border border-slate-200/80 animate-pop-in">
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="mf-modal-icon-btn rounded-2xl bg-[#FF5A1F] text-white flex items-center justify-center shadow-md shadow-[#FF5A1F]/30 shrink-0">
                  <Smartphone className="mf-modal-icon" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 id="pwa-guide-title" className="mf-modal-title leading-[1.15] font-black text-slate-900">
                    ติดตั้ง Retro Total ลงมือถือ
                  </h2>
                  <p className="mf-modal-subtitle text-slate-500 mt-0.5 leading-[1.2]">
                    ใช้งานเต็มหน้าจอได้ทันทีแม้ไม่มีอินเทอร์เน็ต
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mf-modal-icon-btn flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
                aria-label="ปิดหน้าต่างแนะนำการติดตั้ง"
              >
                <X className="mf-modal-icon" />
              </button>
            </div>

            <div className="mt-5 space-y-3 mf-modal-body leading-[1.3] text-slate-700">
              {isIOS ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
                  <p className="font-bold text-slate-900">สำหรับ iPhone / iPad (Safari)</p>
                  <ol className="space-y-2 text-slate-600 list-decimal list-inside">
                    <li>
                      แตะปุ่ม <strong className="text-slate-900 inline-flex items-center gap-1"><Share className="w-[0.9em] h-[0.9em] inline" /> แชร์ (Share)</strong> ที่แถบด้านล่างของ Safari
                    </li>
                    <li>
                      เลื่อนลงแล้วเลือก <strong className="text-slate-900">เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
                    </li>
                    <li>แตะ <strong className="text-slate-900">เพิ่ม (Add)</strong> เพื่อเปิดใช้งานแบบแอปเต็มจอ</li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                    <p className="font-bold text-slate-900">สำหรับ Android (Chrome)</p>
                    <p className="text-slate-600">
                      แตะเมนูจุดสามจุด (<strong className="text-slate-900">⋮</strong>) มุมขวาบนของเบราว์เซอร์ แล้วเลือก{' '}
                      <strong className="text-slate-900">ติดตั้งแอป</strong> หรือ{' '}
                      <strong className="text-slate-900">เพิ่มลงในหน้าจอหลัก</strong>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                    <p className="font-bold text-slate-900">สำหรับ iPhone / iPad (Safari)</p>
                    <p className="text-slate-600">
                      เปิดด้วย Safari แตะปุ่ม <strong className="text-slate-900">แชร์</strong> แล้วเลือก{' '}
                      <strong className="text-slate-900">เพิ่มไปยังหน้าจอโฮม</strong>
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full mf-modal-btn rounded-2xl bg-slate-900 text-white font-black hover:bg-slate-800 transition-colors cursor-pointer"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}
    </>
  );
};
