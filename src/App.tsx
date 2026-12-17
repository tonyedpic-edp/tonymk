import {
  ArrowLeftRight,
  Box,
  Delete,
  ListChecks,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SavedItem, SavedItemsPanel} from './components/SavedItemsPanel';
import {playKeyClick} from './utils/sound';

const STORAGE_KEY = 'retro-total-items-v1';
const SOUND_STORAGE_KEY = 'retro-total-sound-v1';
const TILT_STORAGE_KEY = 'retro-total-tilt-v1';

type ActiveField = 'price' | 'qty';

function formatMoney(n: number): string {
  return Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatInputDisplay(raw: string): string {
  if (!raw || raw === '0') return '0';
  const [intPart, decPart] = raw.split('.');
  const formattedInt = Number(intPart || '0').toLocaleString('en-US');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

function loadSavedItems(): SavedItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => Number.isFinite(Number(x?.price)) && Number.isFinite(Number(x?.qty)))
      .map((x, idx) => ({
        id: typeof x.id === 'string' ? x.id : `${x.createdAt || Date.now()}-${idx}`,
        price: Number(x.price),
        qty: Number(x.qty),
        createdAt: Number(x.createdAt) || Date.now(),
      }));
  } catch {
    return [];
  }
}

export default function App() {
  const [activeField, setActiveField] = useState<ActiveField>('price');
  const [price, setPrice] = useState<string>('0');
  const [qty, setQty] = useState<string>('0');
  const [items, setItems] = useState<SavedItem[]>(loadSavedItems);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const [tiltEnabled, setTiltEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TILT_STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  });

  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [shakeDisplay, setShakeDisplay] = useState(false);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [tilt, setTilt] = useState<{rx: number; ry: number}>({rx: 0, ry: 0});

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  const persistItems = useCallback(
    (nextItems: SavedItem[]) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
      } catch {
        showToast('ไม่สามารถบันทึกข้อมูลในอุปกรณ์นี้ได้');
      }
    },
    [showToast],
  );

  const triggerSound = useCallback(
    (type: 'digit' | 'utility' | 'save' | 'clear') => {
      if (soundEnabled) {
        playKeyClick(type);
      }
    },
    [soundEnabled],
  );

  const lineTotal = useMemo(() => {
    const p = Number(price) || 0;
    const q = Number(qty) || 0;
    return p * q;
  }, [price, qty]);

  const grandTotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items],
  );

  const handleKeyPress = useCallback(
    (key: string) => {
      setPressedKey(key);
      window.setTimeout(() => setPressedKey((prev) => (prev === key ? null : prev)), 110);

      if (key === 'switch') {
        triggerSound('utility');
        setActiveField((prev) => (prev === 'price' ? 'qty' : 'price'));
        return;
      }

      if (key === 'clear') {
        triggerSound('clear');
        if (activeField === 'price') setPrice('0');
        else setQty('0');
        return;
      }

      if (key === 'back') {
        triggerSound('utility');
        const updater = (v: string) => (v.length > 1 ? v.slice(0, -1) : '0');
        if (activeField === 'price') setPrice(updater);
        else setQty(updater);
        return;
      }

      if (key === '.') {
        if (activeField === 'qty') {
          triggerSound('utility');
          showToast('ช่องจำนวนรองรับเฉพาะจำนวนเต็ม');
          return;
        }
        triggerSound('digit');
        setPrice((v) => (v.includes('.') ? v : `${v}.`));
        return;
      }

      triggerSound('digit');
      const appendDigits = (current: string) => {
        if (key === '00') {
          if (current === '0') return '0';
          if (current.length + 2 > 12) return current;
          return `${current}00`;
        }
        const next = current === '0' ? key : `${current}${key}`;
        return next.length > 12 ? current : next;
      };

      if (activeField === 'price') {
        setPrice(appendDigits);
      } else {
        setQty(appendDigits);
      }
    },
    [activeField, showToast, triggerSound],
  );

  const handleSaveItem = useCallback(() => {
    const p = Number(price);
    const q = Number(qty);
    if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(q) || q <= 0) {
      triggerSound('clear');
      setShakeDisplay(true);
      window.setTimeout(() => setShakeDisplay(false), 340);
      showToast('กรุณากรอกราคาต่อหน่วยและจำนวนให้มากกว่า 0');
      if (p > 0 && q <= 0) {
        setActiveField('qty');
      } else if (p <= 0) {
        setActiveField('price');
      }
      return;
    }

    triggerSound('save');
    const newItem: SavedItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      price: p,
      qty: q,
      createdAt: Date.now(),
    };
    const nextItems = [...items, newItem];
    setItems(nextItems);
    persistItems(nextItems);
    setPrice('0');
    setQty('0');
    setActiveField('price');
    showToast(`บันทึกรายการที่ ${nextItems.length} แล้ว`);
  }, [items, persistItems, price, qty, showToast, triggerSound]);

  const handleRemoveItem = useCallback(
    (id: string) => {
      triggerSound('clear');
      const nextItems = items.filter((item) => item.id !== id);
      setItems(nextItems);
      persistItems(nextItems);
    },
    [items, persistItems, triggerSound],
  );

  const handleRequestReset = useCallback(() => {
    if (items.length === 0 && price === '0' && qty === '0') return;
    if (items.length === 0) {
      triggerSound('clear');
      setPrice('0');
      setQty('0');
      setActiveField('price');
      return;
    }
    setResetConfirmOpen(true);
  }, [items.length, price, qty, triggerSound]);

  const confirmReset = useCallback(() => {
    triggerSound('clear');
    setItems([]);
    setPrice('0');
    setQty('0');
    setActiveField('price');
    persistItems([]);
    setResetConfirmOpen(false);
    setMobileSheetOpen(false);
    showToast('ล้างรายการทั้งหมดและเริ่มรอบใหม่แล้ว');
  }, [persistItems, showToast, triggerSound]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // ignore
    }
    if (next) playKeyClick('digit');
  };

  const toggleTilt = () => {
    const next = !tiltEnabled;
    setTiltEnabled(next);
    if (!next) setTilt({rx: 0, ry: 0});
    try {
      localStorage.setItem(TILT_STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // ignore
    }
  };

  // Physical Keyboard Support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (resetConfirmOpen || mobileSheetOpen) {
        if (e.key === 'Escape') {
          setResetConfirmOpen(false);
          setMobileSheetOpen(false);
        }
        return;
      }

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleKeyPress('.');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeyPress('back');
      } else if (e.key === 'Escape' || e.key === 'Delete') {
        e.preventDefault();
        handleKeyPress('clear');
      } else if (e.key === 'Tab') {
        e.preventDefault();
        handleKeyPress('switch');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeField === 'price' && Number(price) > 0 && Number(qty) <= 0) {
          handleKeyPress('switch');
        } else {
          handleSaveItem();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeField, handleKeyPress, handleSaveItem, mobileSheetOpen, price, qty, resetConfirmOpen]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 5.5).toFixed(2)),
      ry: Number((x * 6.5).toFixed(2)),
    });
  };

  const resetPointerTilt = () => {
    setTilt({rx: 0, ry: 0});
  };

  const keypadRows: Array<
    Array<{
      label: React.ReactNode;
      value: string;
      variant: 'light' | 'slate' | 'orange';
      ariaLabel: string;
    }>
  > = [
    [
      {label: '7', value: '7', variant: 'light', ariaLabel: 'เลข 7'},
      {label: '8', value: '8', variant: 'light', ariaLabel: 'เลข 8'},
      {label: '9', value: '9', variant: 'light', ariaLabel: 'เลข 9'},
      {label: 'C', value: 'clear', variant: 'slate', ariaLabel: 'ล้างช่องที่เลือก'},
    ],
    [
      {label: '4', value: '4', variant: 'light', ariaLabel: 'เลข 4'},
      {label: '5', value: '5', variant: 'light', ariaLabel: 'เลข 5'},
      {label: '6', value: '6', variant: 'light', ariaLabel: 'เลข 6'},
      {label: <Delete className="w-5 h-5 mx-auto" />, value: 'back', variant: 'slate', ariaLabel: 'ลบตัวเลข'},
    ],
    [
      {label: '1', value: '1', variant: 'light', ariaLabel: 'เลข 1'},
      {label: '2', value: '2', variant: 'light', ariaLabel: 'เลข 2'},
      {label: '3', value: '3', variant: 'light', ariaLabel: 'เลข 3'},
      {label: '.', value: '.', variant: 'light', ariaLabel: 'จุดทศนิยม'},
    ],
    [
      {label: '0', value: '0', variant: 'light', ariaLabel: 'เลข 0'},
      {label: '00', value: '00', variant: 'light', ariaLabel: 'เลข 00'},
      {
        label: (
          <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold">
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            <span>สลับช่อง</span>
          </span>
        ),
        value: 'switch',
        variant: 'slate',
        ariaLabel: 'สลับช่องราคาและจำนวน',
      },
    ],
  ];

  return (
    <div className="spatial-canvas min-h-[100dvh] lg:min-h-screen flex flex-col text-slate-900">
      {/* Compact Header */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF7438] to-[#FF4A0D] shadow-md shadow-[#FF5A1F]/25 flex items-center justify-center shrink-0">
            <span className="font-display text-white font-black text-base tracking-tight">RT</span>
          </div>
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap truncate">
            Retro Total
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTilt}
            className={`hidden lg:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              tiltEnabled
                ? 'bg-white text-slate-900 border-slate-300 shadow-xs'
                : 'bg-slate-200/70 text-slate-600 border-transparent'
            }`}
            aria-label={tiltEnabled ? 'ปิดเอียง 3D' : 'เปิดเอียง 3D'}
            title="เอียงมุมมอง 3D"
          >
            <Box className="w-4 h-4" aria-hidden="true" />
            <span>3D {tiltEnabled ? 'เปิด' : 'ปิด'}</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/90 border border-slate-200/90 text-slate-700 hover:bg-white transition-colors cursor-pointer shadow-xs"
            aria-label={soundEnabled ? 'ปิดเสียงปุ่มกด' : 'เปิดเสียงปุ่มกด'}
            title={soundEnabled ? 'ปิดเสียงปุ่มกด' : 'เปิดเสียงปุ่มกด'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={handleRequestReset}
            className="min-h-[44px] px-3 rounded-xl bg-white/90 border border-slate-200/90 text-slate-700 hover:bg-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            aria-label="เริ่มใหม่"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">เริ่มใหม่</span>
          </button>

          <PWAInstallButton />
        </div>
      </header>

      {/* Main Content Area: Full 100dvh ergonomic layout on mobile, 2-column 3D studio on desktop */}
      <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-3 sm:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:py-6 flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-stretch">
        {/* Left Column: 3D Tactile Calculator Chassis */}
        <section className="stage-3d flex-1 min-h-0 lg:col-span-7 flex flex-col justify-center">
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={resetPointerTilt}
            style={{
              transform:
                tiltEnabled && (tilt.rx !== 0 || tilt.ry !== 0)
                  ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                  : undefined,
            }}
            className="chassis-3d rounded-[26px] sm:rounded-[32px] p-3.5 sm:p-6 flex flex-col flex-1 lg:flex-initial justify-between gap-3 sm:gap-4 max-h-full"
          >
            {/* Recessed 3D OLED Display */}
            <div
              className={`oled-3d rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col gap-3 shrink-0 ${
                shakeDisplay ? 'animate-shake' : ''
              }`}
            >
              {/* Dual Tactile Input Slots */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    triggerSound('utility');
                    setActiveField('price');
                  }}
                  className={`min-h-[72px] sm:min-h-[84px] text-left rounded-2xl px-3.5 py-2.5 transition-all cursor-pointer border ${
                    activeField === 'price'
                      ? 'bg-[#202636] border-[#FF5A1F] shadow-[0_0_0_2px_rgba(255,90,31,0.28)]'
                      : 'bg-[#151924] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-300">
                      ราคาต่อหน่วย
                    </span>
                    <span
                      className={`text-[10px] font-bold ${
                        activeField === 'price' ? 'text-[#FF7438]' : 'text-slate-500'
                      }`}
                    >
                      {activeField === 'price' ? 'กำลังกรอก' : 'แตะแก้ไข'}
                    </span>
                  </div>
                  <div
                    className={`font-num text-2xl sm:text-3xl font-extrabold mt-1 truncate ${
                      activeField === 'price' ? 'text-white' : 'text-slate-300'
                    }`}
                  >
                    {formatInputDisplay(price)}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerSound('utility');
                    setActiveField('qty');
                  }}
                  className={`min-h-[72px] sm:min-h-[84px] text-left rounded-2xl px-3.5 py-2.5 transition-all cursor-pointer border ${
                    activeField === 'qty'
                      ? 'bg-[#202636] border-[#FF5A1F] shadow-[0_0_0_2px_rgba(255,90,31,0.28)]'
                      : 'bg-[#151924] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-300">
                      จำนวน
                    </span>
                    <span
                      className={`text-[10px] font-bold ${
                        activeField === 'qty' ? 'text-[#FF7438]' : 'text-slate-500'
                      }`}
                    >
                      {activeField === 'qty' ? 'กำลังกรอก' : 'แตะแก้ไข'}
                    </span>
                  </div>
                  <div
                    className={`font-num text-2xl sm:text-3xl font-extrabold mt-1 truncate ${
                      activeField === 'qty' ? 'text-white' : 'text-slate-300'
                    }`}
                  >
                    {formatInputDisplay(qty)}
                  </div>
                </button>
              </div>

              {/* Line Total Readout */}
              <div className="flex items-baseline justify-between gap-3 pt-2 border-t border-slate-800/90">
                <span className="text-xs sm:text-sm font-medium text-slate-400 whitespace-nowrap">
                  รวมราคาสินค้ารายการนี้
                </span>
                <span className="font-num text-2xl sm:text-4xl font-extrabold tracking-tight text-[#B6F500] truncate">
                  {formatMoney(lineTotal)}
                </span>
              </div>
            </div>

            {/* Mobile Saved Items + Grand Total Bar */}
            <div className="grid grid-cols-2 gap-2.5 lg:hidden shrink-0">
              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="min-h-[52px] rounded-2xl bg-white border border-slate-200/90 px-3 py-2 flex items-center justify-between gap-2 text-left shadow-xs active:scale-[0.98] transition-transform cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    รายการที่บันทึกแล้ว
                  </div>
                  <div className="text-[11px] text-slate-500 font-num truncate">
                    {items.length} รายการ · แตะเพื่อดู
                  </div>
                </div>
                <ListChecks className="w-4 h-4 text-[#FF5A1F] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="min-h-[52px] rounded-2xl bg-slate-900 text-white px-3 py-2 flex flex-col justify-center text-right shadow-xs active:scale-[0.98] transition-transform cursor-pointer"
              >
                <span className="text-[10px] font-medium text-slate-400">ยอดรวมทั้งหมด</span>
                <span className="font-num text-base sm:text-lg font-extrabold text-[#B6F500] truncate">
                  {formatMoney(grandTotal)}
                </span>
              </button>
            </div>

            {/* 3D Tactile Numeric Keypad */}
            <div className="flex-1 min-h-[210px] lg:flex-initial grid grid-cols-4 grid-rows-4 gap-2 sm:gap-3">
              {keypadRows.map((row, rIdx) =>
                row.map((btn) => {
                  const isWideSwitch = rIdx === 3 && btn.value === 'switch';
                  const variantClass =
                    btn.variant === 'slate' ? 'keycap-slate' : 'keycap-light';
                  return (
                    <button
                      key={btn.value}
                      type="button"
                      data-pressed={pressedKey === btn.value ? 'true' : undefined}
                      onClick={() => handleKeyPress(btn.value)}
                      aria-label={btn.ariaLabel}
                      className={`keycap-3d ${variantClass} ${
                        isWideSwitch ? 'col-span-2' : ''
                      } min-h-[48px] sm:min-h-[60px] rounded-2xl font-display text-xl sm:text-2xl font-extrabold flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]`}
                    >
                      {btn.label}
                    </button>
                  );
                }),
              )}
            </div>

            {/* Primary Save CTA */}
            <button
              type="button"
              onClick={handleSaveItem}
              className="keycap-3d keycap-orange min-h-[54px] sm:min-h-[60px] w-full rounded-2xl font-display text-base sm:text-lg font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <Plus className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
              <span>บันทึกรายการนี้</span>
            </button>
          </div>
        </section>

        {/* Right Column (Desktop >= lg): Live 3D Receipt & Saved Items */}
        <aside className="hidden lg:flex lg:col-span-5 flex-col min-h-0">
          <div className="receipt-3d rounded-[32px] p-6 h-full max-h-[660px] flex flex-col">
            <SavedItemsPanel
              items={items}
              grandTotal={grandTotal}
              onRemoveItem={handleRemoveItem}
              onRequestReset={handleRequestReset}
            />
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Sheet for Saved Items */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/55 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="รายการที่บันทึกแล้ว"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSheetOpen(false);
          }}
        >
          <div className="w-full h-[78dvh] rounded-t-3xl bg-[#F8FAFC] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl flex flex-col animate-pop-in">
            <SavedItemsPanel
              items={items}
              grandTotal={grandTotal}
              onRemoveItem={handleRemoveItem}
              onRequestReset={handleRequestReset}
              onClose={() => setMobileSheetOpen(false)}
              isModal
            />
          </div>
        </div>
      )}

      {/* Custom In-App Reset Confirmation Dialog */}
      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 animate-pop-in">
            <h3 id="reset-dialog-title" className="text-lg font-extrabold text-slate-900">
              ยืนยันเริ่มรอบใหม่?
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              รายการที่บันทึกไว้ทั้งหมด ({items.length} รายการ) ในรอบนี้จะถูกลบออกจากอุปกรณ์
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="min-h-[46px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmReset}
                className="keycap-3d keycap-orange min-h-[46px] rounded-xl font-bold text-sm cursor-pointer"
              >
                ล้างทั้งหมด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Floating Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-xl border border-slate-700 whitespace-nowrap animate-pop-in pointer-events-none"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
