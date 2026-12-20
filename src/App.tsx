import {
  ArrowBigRight,
  ArrowUpDown,
  Delete,
  LayoutList,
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
        triggerSound('utility');
        setActiveField((prev) => (prev === 'price' ? 'qty' : 'price'));
        return;
      }

      triggerSound('digit');
      const appendDigits = (current: string) => {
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
        setActiveField((prev) => (prev === 'price' ? 'qty' : 'price'));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeField === 'price' && Number(price) > 0 && Number(qty) <= 0) {
          setActiveField('qty');
        } else {
          handleSaveItem();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeField, handleKeyPress, handleSaveItem, mobileSheetOpen, price, qty, resetConfirmOpen]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 4.5).toFixed(2)),
      ry: Number((x * 5.5).toFixed(2)),
    });
  };

  const resetPointerTilt = () => {
    setTilt({rx: 0, ry: 0});
  };

  const keypadButtons: Array<{
    label: React.ReactNode;
    value: string;
    variant: 'ivory' | 'amber' | 'orange' | 'yellow' | 'green';
    colSpan3?: boolean;
    ariaLabel: string;
  }> = [
    {label: '7', value: '7', variant: 'ivory', ariaLabel: 'เลข 7'},
    {label: '8', value: '8', variant: 'ivory', ariaLabel: 'เลข 8'},
    {label: '9', value: '9', variant: 'ivory', ariaLabel: 'เลข 9'},
    {label: 'C', value: 'clear', variant: 'amber', ariaLabel: 'ล้างช่องที่เลือก'},
    {label: '4', value: '4', variant: 'ivory', ariaLabel: 'เลข 4'},
    {label: '5', value: '5', variant: 'ivory', ariaLabel: 'เลข 5'},
    {label: '6', value: '6', variant: 'ivory', ariaLabel: 'เลข 6'},
    {label: <Delete className="w-[clamp(22px,min(7vw,4.2dvh),56px)] h-[clamp(22px,min(7vw,4.2dvh),56px)] lg:w-9 lg:h-9 stroke-[2.5]" />, value: 'back', variant: 'amber', ariaLabel: 'ลบตัวเลข'},
    {label: '1', value: '1', variant: 'ivory', ariaLabel: 'เลข 1'},
    {label: '2', value: '2', variant: 'ivory', ariaLabel: 'เลข 2'},
    {label: '3', value: '3', variant: 'ivory', ariaLabel: 'เลข 3'},
    {
      label: (
        <ArrowUpDown className="w-[clamp(22px,min(7vw,4.2dvh),56px)] h-[clamp(22px,min(7vw,4.2dvh),56px)] lg:w-9 lg:h-9 stroke-[2.5]" />
      ),
      value: '.',
      variant: 'yellow',
      ariaLabel: 'สลับช่องใส่ข้อมูล',
    },
    {label: '0', value: '0', variant: 'ivory', colSpan3: true, ariaLabel: 'เลข 0'},
    {
      label: (
        <span className="text-[clamp(16px,min(5vw,3dvh),70px)] lg:text-[26px] font-black leading-none tracking-[-0.03em] whitespace-nowrap">
          บันทึก
        </span>
      ),
      value: 'save',
      variant: 'green',
      ariaLabel: 'บันทึก',
    },
  ];

  return (
    <div className="spatial-canvas h-screen supports-[height:100dvh]:h-[100dvh] lg:min-h-screen lg:h-auto flex flex-col overflow-hidden lg:overflow-visible text-[#3d2112]">
      {/* Desktop Header Bar (Hidden on mobile where brand header sits cleanly inside calculator top section) */}
      <header className="hidden lg:flex w-full max-w-6xl mx-auto px-6 pt-5 pb-2 items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FF8733] to-[#EA5410] shadow-md shadow-[#EA5410]/25 flex items-center justify-center">
            <span className="font-display text-white font-black text-base">RT</span>
          </div>
          <div>
            <div className="font-display text-xl font-black tracking-wide text-[#C94F12] leading-none">
              RETRO TOTAL
            </div>
            <div className="text-[11px] font-bold tracking-[0.18em] text-[#9E6748] mt-1">
              PRICE · QUANTITY · TOTAL
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleSound}
            className="keycap-3d keycap-soft min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center cursor-pointer"
            aria-label={soundEnabled ? 'ปิดเสียงปุ่มกด' : 'เปิดเสียงปุ่มกด'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 opacity-55" />}
          </button>
          <PWAInstallButton />
        </div>
      </header>

      {/* Main Responsive Stage */}
      <main className="flex-1 min-h-0 w-full lg:max-w-6xl lg:mx-auto lg:px-6 lg:py-4 flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-stretch">
        {/* Calculator Column */}
        <section className="stage-3d flex-1 min-h-0 lg:col-span-7 flex flex-col">
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={resetPointerTilt}
            style={{
              transform:
                tilt.rx !== 0 || tilt.ry !== 0
                  ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                  : undefined,
            }}
            className="flex-1 min-h-0 flex flex-col lg:chassis-3d lg:rounded-[32px] lg:overflow-hidden"
          >
            {/* UPPER SECTION (40% mobile height): Mobile header + 4 Single-Row Stacked 3D Cards */}
            <div className="h-[40%] min-h-0 lg:h-auto shrink-0 flex flex-col px-2.5 sm:px-4 pt-[max(0.375rem,env(safe-area-inset-top))] pb-2 lg:p-5 gap-1.5 lg:gap-2 overflow-hidden">
              {/* Mobile Brand & Actions Header */}
              <div className="flex lg:hidden items-center justify-between gap-1.5 shrink-0">
                <div className="min-w-0">
                  <div className="font-display text-[clamp(15px,min(4.6vw,2.6dvh),24px)] font-black tracking-wide text-[#C94F12] leading-none drop-shadow-[1px_2px_0_#ffd2ab] whitespace-nowrap">
                    RETRO TOTAL
                  </div>
                  <div className="text-[clamp(8px,2.3vw,10px)] font-extrabold tracking-[0.1em] text-[#9E6748] mt-0.5 whitespace-nowrap">
                    PRICE · QUANTITY · TOTAL
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleSound}
                    className="keycap-3d keycap-soft min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-2xl flex items-center justify-center cursor-pointer"
                    aria-label={soundEnabled ? 'ปิดเสียงปุ่มกด' : 'เปิดเสียงปุ่มกด'}
                  >
                    {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 opacity-55" />}
                  </button>
                  <PWAInstallButton />
                </div>
              </div>

              {/* 4 Stacked Single-Row Cards auto-fitting top 40% */}
              <div
                className={`flex-1 min-h-0 grid grid-rows-4 gap-1.5 sm:gap-2 pb-[6px] lg:pb-0 lg:flex lg:flex-col lg:gap-2 ${
                  shakeDisplay ? 'animate-shake' : ''
                }`}
              >
                {/* 1. รายการที่บันทึก + เริ่มใหม่ */}
                <div className="h-full min-h-0 min-w-0 lg:h-[72px] flex items-stretch gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileSheetOpen(true)}
                    className="lg:hidden flex-1 min-w-0 h-full min-h-0 card-3d-cream rounded-[12px] sm:rounded-[18px] px-2.5 sm:px-4 flex items-center justify-between gap-1.5 overflow-hidden active:translate-y-1 transition-transform cursor-pointer"
                  >
                    <span className="text-[clamp(15px,min(4.4vw,2.4dvh),42px)] font-black text-[#8F3D13] leading-[1.08] tracking-[-0.02em] min-w-0 truncate">
                      รายการที่บันทึก
                    </span>
                    <div className="inline-flex items-baseline justify-end gap-1 shrink-0">
                      <span className="font-num text-[clamp(19px,min(5.8vw,3.3dvh),46px)] font-black text-[#D65111] leading-none">
                        {items.length}
                      </span>
                      <span className="text-[clamp(13px,min(3.8vw,2.1dvh),36px)] font-black text-[#D65111] leading-[1.08] tracking-[-0.02em]">
                        รายการ
                      </span>
                    </div>
                  </button>

                  <div className="hidden lg:flex flex-1 min-w-0 h-[72px] card-3d-cream rounded-[18px] px-5 items-center justify-between gap-2 overflow-hidden">
                    <div className="inline-flex items-center gap-2 text-[24px] font-black text-[#8F3D13] leading-[1.08] tracking-[-0.02em] min-w-0 truncate">
                      <LayoutList className="w-6 h-6 shrink-0" aria-hidden="true" />
                      <span className="truncate">รายการที่บันทึก</span>
                    </div>
                    <div className="inline-flex items-baseline justify-end gap-2 shrink-0">
                      <span className="font-num text-[34px] font-black text-[#D65111] leading-none">
                        {items.length}
                      </span>
                      <span className="text-[22px] font-black text-[#D65111] leading-[1.08]">
                        รายการ
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRequestReset}
                    aria-label="เริ่มใหม่"
                    className="keycap-3d keycap-amber shrink-0 h-full min-h-0 lg:h-[72px] px-2.5 sm:px-5 rounded-[12px] sm:rounded-[18px] font-display text-[clamp(15px,min(4.4vw,2.4dvh),42px)] lg:text-[24px] font-black leading-[1.08] tracking-[-0.02em] flex items-center justify-center whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3d2112]"
                  >
                    เริ่มใหม่
                  </button>
                </div>

                {/* 2. ราคาต่อหน่วย */}
                <button
                  type="button"
                  onClick={() => {
                    triggerSound('utility');
                    setActiveField('price');
                  }}
                  className={`h-full min-h-0 min-w-0 lg:h-[72px] rounded-[12px] sm:rounded-[18px] px-2.5 sm:px-5 flex items-center justify-between gap-1.5 overflow-hidden transition-all cursor-pointer ${
                    activeField === 'price' ? 'field-3d-active' : 'field-3d-idle'
                  }`}
                >
                  <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                    {activeField === 'price' && (
                      <ArrowBigRight
                        className="w-[clamp(22px,min(6.4vw,3.5dvh),44px)] h-[clamp(22px,min(6.4vw,3.5dvh),44px)] lg:w-9 lg:h-9 text-[#DC2626] fill-[#FF1A1A] shrink-0 drop-shadow-[0_2px_0_rgba(120,0,0,0.22)]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-[clamp(16px,min(4.7vw,2.6dvh),50px)] lg:text-[26px] font-black leading-[1.08] tracking-[-0.02em] truncate ${
                        activeField === 'price' ? 'text-white' : 'text-[#8B5C41]'
                      }`}
                    >
                      ราคาต่อหน่วย
                    </span>
                  </div>
                  <div
                    className={`font-num text-[clamp(22px,min(6.8vw,3.9dvh),50px)] lg:text-[38px] font-black leading-none tracking-[-0.03em] truncate text-right shrink-0 ${
                      activeField === 'price' ? 'text-white' : 'text-[#3D2112]'
                    }`}
                  >
                    {formatInputDisplay(price)}
                  </div>
                </button>

                {/* 3. จำนวน */}
                <button
                  type="button"
                  onClick={() => {
                    triggerSound('utility');
                    setActiveField('qty');
                  }}
                  className={`h-full min-h-0 min-w-0 lg:h-[72px] rounded-[12px] sm:rounded-[18px] px-2.5 sm:px-5 flex items-center justify-between gap-1.5 overflow-hidden transition-all cursor-pointer ${
                    activeField === 'qty' ? 'field-3d-active' : 'field-3d-idle'
                  }`}
                >
                  <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                    {activeField === 'qty' && (
                      <ArrowBigRight
                        className="w-[clamp(22px,min(6.4vw,3.5dvh),44px)] h-[clamp(22px,min(6.4vw,3.5dvh),44px)] lg:w-9 lg:h-9 text-[#DC2626] fill-[#FF1A1A] shrink-0 drop-shadow-[0_2px_0_rgba(120,0,0,0.22)]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-[clamp(16px,min(4.7vw,2.6dvh),50px)] lg:text-[26px] font-black leading-[1.08] tracking-[-0.02em] truncate ${
                        activeField === 'qty' ? 'text-white' : 'text-[#8B5C41]'
                      }`}
                    >
                      จำนวน
                    </span>
                  </div>
                  <div
                    className={`font-num text-[clamp(22px,min(6.8vw,3.9dvh),50px)] lg:text-[38px] font-black leading-none tracking-[-0.03em] truncate text-right shrink-0 ${
                      activeField === 'qty' ? 'text-white' : 'text-[#3D2112]'
                    }`}
                  >
                    {formatInputDisplay(qty)}
                  </div>
                </button>

                {/* 4. รวมราคา */}
                <div className="h-full min-h-0 min-w-0 lg:h-[72px] card-3d-orange rounded-[12px] sm:rounded-[18px] px-2.5 sm:px-5 flex items-center justify-between gap-1.5 overflow-hidden text-white">
                  <span className="text-[clamp(16px,min(4.7vw,2.6dvh),50px)] lg:text-[26px] font-black text-white/95 leading-[1.08] tracking-[-0.02em] shrink-0 whitespace-nowrap">
                    รวมราคา
                  </span>
                  <div className="font-num text-[clamp(22px,min(6.8vw,3.9dvh),50px)] lg:text-[38px] font-black leading-none tracking-[-0.03em] truncate text-right min-w-0 flex-1">
                    {formatMoney(lineTotal)}
                  </div>
                </div>
              </div>
            </div>

            {/* MIDDLE SECTION (remaining ~44% mobile height): Ergonomic Auto-Fitting 3D Keypad */}
            <div className="flex-1 lg:flex-initial min-h-0 keypad-deck-3d px-2.5 sm:px-4 pt-2 pb-2.5 lg:py-4 lg:px-5 flex flex-col gap-1.5 lg:gap-2 overflow-hidden">
              <div className="flex items-center justify-between text-white px-0.5 shrink-0">
                <span className="text-[clamp(10px,2.8vw,13px)] font-black tracking-wider uppercase leading-none">
                  ▣ NUMERIC KEYPAD
                </span>
                <span className="text-[clamp(11px,3vw,15px)] font-black leading-none truncate">
                  กำลังกรอก: {activeField === 'price' ? 'ราคาต่อหน่วย' : 'จำนวน'}
                </span>
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-4 grid-rows-4 gap-1.5 sm:gap-2 pb-[6px] lg:pb-0">
                {keypadButtons.map((btn) => (
                  <button
                    key={btn.value}
                    type="button"
                    data-pressed={pressedKey === btn.value ? 'true' : undefined}
                    onClick={() => {
                      if (btn.value === 'save') {
                        setPressedKey('save');
                        window.setTimeout(
                          () => setPressedKey((prev) => (prev === 'save' ? null : prev)),
                          110,
                        );
                        handleSaveItem();
                      } else {
                        handleKeyPress(btn.value);
                      }
                    }}
                    aria-label={btn.ariaLabel}
                    className={`keycap-3d ${
                      btn.variant === 'green'
                        ? 'keycap-green'
                        : btn.variant === 'yellow'
                          ? 'keycap-yellow'
                          : btn.variant === 'orange'
                            ? 'keycap-orange'
                            : btn.variant === 'amber'
                              ? 'keycap-amber'
                              : 'keycap-ivory'
                    } ${
                      btn.colSpan3 ? 'col-span-3' : ''
                    } h-full min-h-0 min-w-0 lg:h-[72px] rounded-[12px] sm:rounded-[15px] font-display text-[clamp(26px,min(9vw,5.4dvh),100px)] lg:text-[46px] font-black leading-none flex items-center justify-center px-1 overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {/* BOTTOM SECTION: Auto-Fitting Grand Total Card clearing every phone's bottom edge */}
            <div className="shrink-0 bg-[#FCE2CC] px-2.5 sm:px-4 pt-2 pb-[max(14px,calc(env(safe-area-inset-bottom)+10px))] lg:py-4 lg:px-5 flex items-stretch border-t border-[#F4C9A4]">
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 1024) setMobileSheetOpen(true);
                }}
                className="w-full h-[clamp(66px,11.5dvh,132px)] lg:h-[100px] rounded-[14px] sm:rounded-[18px] bg-white border-2 border-[#F0C29D] shadow-[0_5px_0_0_#dfae87] px-3 sm:px-5 py-1.5 flex flex-row items-center justify-between gap-2 overflow-hidden cursor-pointer lg:cursor-default"
              >
                <span className="text-[clamp(17px,min(4.8vw,2.8dvh),50px)] lg:text-[26px] font-black text-[#966C52] leading-[1.08] tracking-[-0.02em] shrink-0 whitespace-nowrap">
                  ยอดรวมทั้งหมด
                </span>
                <span className="font-num text-[clamp(28px,min(9.5vw,5.6dvh),100px)] lg:text-[54px] font-black leading-[0.95] tracking-[-0.03em] text-[#D65111] truncate text-right min-w-0 flex-1">
                  {formatMoney(grandTotal)}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Desktop Right Column: Live 3D Saved Items Panel */}
        <aside className="hidden lg:flex lg:col-span-5 flex-col min-h-0">
          <div className="receipt-3d rounded-[32px] p-6 h-full max-h-[820px] flex flex-col">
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
          className="fixed inset-0 z-40 lg:hidden bg-[#2b1508]/60 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="รายการที่บันทึกแล้ว"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSheetOpen(false);
          }}
        >
          <div className="w-full h-[90vh] supports-[height:100dvh]:h-[90dvh] rounded-t-3xl bg-[#FFF8F0] p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl border-t-2 border-[#F2B888] flex flex-col animate-pop-in">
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
          className="fixed inset-0 z-50 bg-[#2b1508]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetConfirmOpen(false);
          }}
        >
          <div className="w-[92vw] max-w-xl max-h-[88dvh] overflow-y-auto rounded-[28px] bg-[#FFF9F2] p-5 sm:p-7 shadow-2xl border-2 border-[#F2B888] animate-pop-in">
            <h3
              id="reset-dialog-title"
              className="text-[clamp(24px,6.8vw,50px)] font-black text-[#3d2112] leading-[1.15] tracking-[-0.02em] text-center"
            >
              ยืนยันเริ่มรอบใหม่?
            </h3>
            <p className="mt-3 text-[clamp(18px,5vw,40px)] font-bold text-[#7a543d] leading-[1.25] text-center">
              รายการที่บันทึกไว้ทั้งหมด ({items.length} รายการ) ในรอบนี้จะถูกลบออกจากอุปกรณ์
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="keycap-3d keycap-soft min-h-[clamp(54px,8dvh,82px)] px-4 py-2 rounded-2xl font-black text-[clamp(20px,5.6vw,44px)] leading-[1.1] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmReset}
                className="keycap-3d keycap-orange min-h-[clamp(54px,8dvh,82px)] px-4 py-2 rounded-2xl font-black text-[clamp(20px,5.6vw,44px)] leading-[1.1] cursor-pointer"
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
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-2xl bg-[#3d2112] text-white px-4 py-2.5 text-sm font-bold shadow-xl border border-[#7c4526] whitespace-nowrap animate-pop-in pointer-events-none"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
