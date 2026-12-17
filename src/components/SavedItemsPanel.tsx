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

      {/* Grand Total Banner */}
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

      {/* Itemized List */}
      <div className="mt-4 flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5">
        {items.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 py-8 rounded-2xl border-2 border-dashed border-[#EBC6A6] bg-[#FFF4E8]">
            <p className="text-base font-bold text-[#6E3E22]">ยังไม่มีรายการที่บันทึกไว้</p>
            <p className="text-sm text-[#9A7157] mt-1">
              กรอกราคาต่อหน่วยและจำนวน แล้วกด “บันทึกรายการ”
            </p>
          </div>
        ) : (
          items.map((item, idx) => (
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
          ))
        )}
      </div>

      {items.length > 0 && (
        <div className="pt-4 mt-2 border-t border-[#F2D8C2] shrink-0">
          <button
            type="button"
            onClick={onRequestReset}
            className="keycap-3d keycap-soft w-full min-h-[48px] rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>ล้างรายการและเริ่มรอบใหม่</span>
          </button>
        </div>
      )}
    </div>
  );
};
