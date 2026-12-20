import {Check, Copy, RotateCcw, Trash2, X} from 'lucide-react';
import React, {useState} from 'react';

export interface SavedItem {
  id: string;
  price: number;
  qty: number;
  createdAt: number;
}

interface SavedItemsPanelProps {
  items: SavedItem[];
  grandTotal: number;
  onRemoveItem: (id: string) => void;
  onRequestReset: () => void;
  onClose?: () => void;
  isModal?: boolean;
}

function formatMoney(n: number): string {
  return Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const SavedItemsPanel: React.FC<SavedItemsPanelProps> = ({
  items,
  grandTotal,
  onRemoveItem,
  onRequestReset,
  onClose,
  isModal = false,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopySummary = async () => {
    if (!items.length) return;
    const lines = items.map(
      (item, idx) =>
        `${idx + 1}. ${formatMoney(item.price)} x ${item.qty} = ${formatMoney(item.price * item.qty)}`,
    );
    lines.push(`ยอดรวมทั้งหมด: ${formatMoney(grandTotal)}`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 text-[#3d2112]">
      {isModal && (
        <div className="w-12 h-1.5 bg-[#E2B996] rounded-full mx-auto mb-3 sm:hidden shrink-0" />
      )}

      {isModal ? (
        <div className="pb-3 sm:pb-4 border-b border-[#F2D8C2] shrink-0 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-[clamp(24px,6.6vw,50px)] font-black tracking-[-0.02em] leading-[1.1] text-[#3d2112]">
                รายการที่บันทึกแล้ว
              </h2>
              <p className="text-[clamp(16px,4.4vw,38px)] text-[#8F654B] mt-1 font-num font-bold leading-[1.2]">
                {items.length} รายการ · บันทึกในเครื่องอัตโนมัติ
              </p>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="keycap-3d keycap-soft min-h-[clamp(50px,9vw,72px)] min-w-[clamp(50px,9vw,72px)] flex items-center justify-center rounded-2xl cursor-pointer shrink-0"
                aria-label="ปิดรายการที่บันทึก"
              >
                <X className="w-[clamp(26px,5.6vw,42px)] h-[clamp(26px,5.6vw,42px)]" strokeWidth={2.5} />
              </button>
            )}
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleCopySummary}
              className="keycap-3d keycap-soft w-full min-h-[clamp(48px,8.5vw,74px)] px-4 rounded-2xl text-[clamp(18px,4.8vw,40px)] font-black leading-[1.1] inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check
                    className="w-[clamp(22px,5vw,38px)] h-[clamp(22px,5vw,38px)] text-emerald-600 shrink-0"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span>คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy
                    className="w-[clamp(22px,5vw,38px)] h-[clamp(22px,5vw,38px)] shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>คัดลอกสรุป</span>
                </>
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#F2D8C2] shrink-0">
          <div>
            <h2 className="font-display text-xl font-black tracking-tight text-[#3d2112]">
              รายการที่บันทึกแล้ว
            </h2>
            <p className="text-xs sm:text-sm text-[#8F654B] mt-0.5 font-num font-semibold">
              {items.length} รายการ · บันทึกในเครื่องอัตโนมัติ
            </p>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={handleCopySummary}
                className="keycap-3d keycap-soft min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    <span>คัดลอกแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>คัดลอกสรุป</span>
                  </>
                )}
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="keycap-3d keycap-soft min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer"
                aria-label="ปิดรายการที่บันทึก"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Grand Total Banner */}
      {isModal ? (
        <div className="mt-3 sm:mt-4 card-3d-orange rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-white shrink-0">
          <div className="min-w-0">
            <span className="text-[clamp(22px,6.2vw,50px)] font-black leading-[1.1] tracking-[-0.02em] text-white block">
              ยอดรวมทั้งหมด
            </span>
            <span className="text-[clamp(16px,4.5vw,38px)] font-bold leading-[1.2] text-white/90 font-num block mt-0.5">
              รวม {items.reduce((sum, item) => sum + item.qty, 0).toLocaleString('en-US')} ชิ้น
            </span>
          </div>
          <div className="text-right min-w-0 ml-auto">
            <div className="font-num text-[clamp(28px,7.5vw,56px)] font-black leading-[1.05] tracking-[-0.03em] text-white break-all">
              {formatMoney(grandTotal)}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 card-3d-orange rounded-2xl px-4 py-3.5 flex items-center justify-between gap-4 text-white shrink-0">
          <div>
            <span className="text-sm font-bold text-white/95 block">ยอดรวมทั้งหมด</span>
            <span className="text-xs text-white/80 font-num">
              รวม {items.reduce((sum, item) => sum + item.qty, 0).toLocaleString('en-US')} ชิ้น
            </span>
          </div>
          <div className="text-right min-w-0">
            <div className="font-num text-3xl sm:text-4xl font-black tracking-tight text-white truncate">
              {formatMoney(grandTotal)}
            </div>
          </div>
        </div>
      )}

      {/* Itemized List */}
      <div className={`mt-3 sm:mt-4 flex-1 min-h-0 overflow-y-auto pr-1 ${isModal ? 'space-y-3' : 'space-y-2.5'}`}>
        {items.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 py-8 rounded-2xl border-2 border-dashed border-[#EBC6A6] bg-[#FFF4E8]">
            <p
              className={
                isModal
                  ? 'text-[clamp(22px,6vw,50px)] font-black text-[#6E3E22] leading-[1.2]'
                  : 'text-base font-bold text-[#6E3E22]'
              }
            >
              ยังไม่มีรายการที่บันทึกไว้
            </p>
            <p
              className={
                isModal
                  ? 'text-[clamp(17px,4.8vw,40px)] font-bold text-[#9A7157] mt-2 leading-[1.25]'
                  : 'text-sm text-[#9A7157] mt-1'
              }
            >
              กรอกราคาต่อหน่วยและจำนวน แล้วกด “บันทึก”
            </p>
          </div>
        ) : (
          items.map((item, idx) =>
            isModal ? (
              <div
                key={item.id}
                className="animate-pop-in rounded-2xl bg-white border-2 border-[#F0D1B5] px-4 py-3 sm:px-5 sm:py-4 shadow-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[clamp(22px,6vw,50px)] font-black text-[#3d2112] leading-[1.1] min-w-0">
                    รายการที่ {idx + 1}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    className="min-h-[clamp(48px,8.5vw,70px)] min-w-[clamp(48px,8.5vw,70px)] flex items-center justify-center rounded-xl text-[#A87D62] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                    aria-label={`ลบรายการที่ ${idx + 1}`}
                  >
                    <Trash2 className="w-[clamp(24px,5.4vw,40px)] h-[clamp(24px,5.4vw,40px)]" strokeWidth={2.2} />
                  </button>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <div className="text-[clamp(18px,5.2vw,42px)] font-bold text-[#8E654C] font-num leading-[1.15]">
                    {formatMoney(item.price)} × {item.qty.toLocaleString('en-US')}
                  </div>
                  <span className="font-num text-[clamp(24px,6.6vw,50px)] font-black text-[#D65111] leading-[1.1] ml-auto">
                    {formatMoney(item.price * item.qty)}
                  </span>
                </div>
              </div>
            ) : (
              <div
                key={item.id}
                className="animate-pop-in flex items-center justify-between gap-3 rounded-2xl bg-white border border-[#F0D1B5] px-4 py-3 shadow-xs"
              >
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-[#3d2112]">รายการที่ {idx + 1}</div>
                  <div className="text-xs sm:text-sm text-[#8E654C] font-num mt-0.5 truncate">
                    {formatMoney(item.price)} × {item.qty.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-num text-lg font-black text-[#D65111]">
                    {formatMoney(item.price * item.qty)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A87D62] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    aria-label={`ลบรายการที่ ${idx + 1}`}
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ),
          )
        )}
      </div>

      {items.length > 0 && (
        <div className="pt-3 sm:pt-4 mt-2 border-t border-[#F2D8C2] shrink-0">
          <button
            type="button"
            onClick={onRequestReset}
            className={
              isModal
                ? 'keycap-3d keycap-soft w-full min-h-[clamp(56px,9.5vw,88px)] px-4 py-2.5 rounded-2xl text-[clamp(20px,5.6vw,50px)] font-black leading-[1.15] inline-flex items-center justify-center gap-2.5 cursor-pointer'
                : 'keycap-3d keycap-soft w-full min-h-[48px] rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer'
            }
          >
            <RotateCcw
              className={isModal ? 'w-[clamp(22px,5vw,40px)] h-[clamp(22px,5vw,40px)] shrink-0' : 'w-4 h-4'}
              strokeWidth={isModal ? 2.4 : 2}
              aria-hidden="true"
            />
            <span>ล้างรายการและเริ่มรอบใหม่</span>
          </button>
        </div>
      )}
    </div>
  );
};
