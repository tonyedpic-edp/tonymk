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
    <div className="flex flex-col h-full min-h-0">
      {isModal && (
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-3 sm:hidden shrink-0" />
      )}

      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200/80 shrink-0">
        <div>
          <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900">
            รายการที่บันทึกแล้ว
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-num">
            {items.length} รายการ · บันทึกในเครื่องอัตโนมัติ
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>คัดลอกสรุป</span>
                </>
              )}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              aria-label="ปิดรายการที่บันทึก"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Grand Total Banner */}
      <div className="mt-4 oled-3d rounded-2xl px-4 py-3.5 flex items-center justify-between gap-4 shrink-0">
        <div>
          <span className="text-xs font-medium text-slate-400 block">ยอดรวมทั้งหมด</span>
          <span className="text-[11px] text-slate-500 font-num">
            รวม {items.reduce((sum, item) => sum + item.qty, 0).toLocaleString('en-US')} ชิ้น
          </span>
        </div>
        <div className="text-right min-w-0">
          <div className="font-num text-2xl sm:text-3xl font-extrabold tracking-tight text-[#B6F500] truncate">
            {formatMoney(grandTotal)}
          </div>
        </div>
      </div>

      {/* Itemized List */}
      <div className="mt-4 flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5">
        {items.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 py-8 rounded-2xl border border-dashed border-slate-300/90 bg-slate-50/70">
            <p className="text-sm font-semibold text-slate-700">ยังไม่มีรายการที่บันทึกไว้</p>
            <p className="text-xs text-slate-500 mt-1">
              กรอกราคาต่อหน่วยและจำนวน แล้วกด “บันทึกรายการ”
            </p>
          </div>
        ) : (
          items.map((item, idx) => (
            <div
              key={item.id}
              className="animate-pop-in flex items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200/90 px-3.5 py-3 shadow-xs"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">รายการที่ {idx + 1}</div>
                <div className="text-xs text-slate-500 font-num mt-0.5 truncate">
                  {formatMoney(item.price)} × {item.qty.toLocaleString('en-US')}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-num text-base font-extrabold text-[#E24812]">
                  {formatMoney(item.price * item.qty)}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  aria-label={`ลบรายการที่ ${idx + 1}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {items.length > 0 && (
        <div className="pt-4 mt-2 border-t border-slate-200/80 shrink-0">
          <button
            type="button"
            onClick={onRequestReset}
            className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>ล้างรายการและเริ่มรอบใหม่</span>
          </button>
        </div>
      )}
    </div>
  );
};
