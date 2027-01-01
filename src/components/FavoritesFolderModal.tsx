import React, { useEffect, useState } from 'react';
import { Check, Folder, ImagePlus, Palette, Sparkles, X } from 'lucide-react';
import { FolderCoverType, FolderTone, SavedFolder } from '../types';
import {
  EXTRA_FOLDER_HEX_PALETTE,
  FOLDER_COLOR_SWATCHES,
  FOLDER_COVER_PATTERNS,
  resolveFolderCoverStyle,
} from '../utils/favoritesEngine';

interface FavoritesFolderModalProps {
  open: boolean;
  editingFolder: SavedFolder | null;
  onSave: (payload: {
    folderId?: string;
    name: string;
    tone: FolderTone;
    customColor?: string;
    coverType: FolderCoverType;
    coverValue?: string;
  }) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

/** Compress uploaded folder cover image cleanly so localStorage quota stays safe */
async function compressCoverImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('read error'));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 540;
      const scale = Math.min(1, maxW / Math.max(1, img.width));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export const FavoritesFolderModal: React.FC<FavoritesFolderModalProps> = ({
  open,
  editingFolder,
  onSave,
  onClose,
  onToast,
}) => {
  const [name, setName] = useState('');
  const [tone, setTone] = useState<FolderTone>('brass');
  const [customColor, setCustomColor] = useState<string>('#9A7B4F');
  const [coverType, setCoverType] = useState<FolderCoverType>('tone');
  const [coverValue, setCoverValue] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    if (editingFolder) {
      setName(editingFolder.name);
      setTone(editingFolder.tone);
      setCustomColor(
        editingFolder.customColor ||
          FOLDER_COLOR_SWATCHES.find((s) => s.tone === editingFolder.tone)?.color ||
          '#9A7B4F'
      );
      setCoverType(editingFolder.coverType || 'tone');
      setCoverValue(editingFolder.coverValue || '');
    } else {
      setName('');
      setTone('brass');
      setCustomColor('#9A7B4F');
      setCoverType('tone');
      setCoverValue('');
    }
  }, [open, editingFolder]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const previewFolder: SavedFolder = {
    id: editingFolder?.id || 'preview',
    name: name.trim() || 'اسم المجلد الجديد',
    tone,
    customColor,
    coverType,
    coverValue,
    createdAt: editingFolder?.createdAt || new Date().toISOString(),
  };
  const coverStyle = resolveFolderCoverStyle(previewFolder);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressCoverImage(file);
      setCoverType('image');
      setCoverValue(compressed);
    } catch {
      onToast('تعذر تحميل صورة الغلاف');
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onToast('يرجى كتابة اسم المجلد');
      return;
    }
    onSave({
      folderId: editingFolder?.id,
      name: name.trim(),
      tone,
      customColor,
      coverType,
      coverValue: coverType === 'tone' ? undefined : coverValue,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingFolder ? 'تعديل المجلد' : 'إنشاء مجلد جديد'}
      className="fixed inset-0 z-[84] bg-scrim backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-md max-h-[90dvh] overflow-y-auto pb-safe sm:pb-6 shadow-[var(--shadow-dialog)] flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-ink">
            {editingFolder ? 'تعديل المجلد والغلاف' : 'إنشاء مجلد جديد'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Folder Cover Card Preview */}
        <div
          style={{
            backgroundColor: coverStyle.backgroundColor,
            backgroundImage: coverStyle.backgroundImage,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          className="h-28 rounded-xl border border-line p-4 flex flex-col justify-between overflow-hidden"
        >
          <span
            style={{ backgroundColor: customColor }}
            className="w-8 h-8 rounded-lg text-[#FAF8F4] flex items-center justify-center shadow-xs"
          >
            <Folder className="w-4 h-4" />
          </span>
          <div className={coverStyle.isDarkSurface ? 'text-[#FAF8F4]' : 'text-ink'}>
            <div className="font-display text-lg font-bold leading-snug truncate">
              {previewFolder.name}
            </div>
          </div>
        </div>

        {/* Folder Name */}
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
          <span>اسم المجلد</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: أدعية الصباح، اقتباسات ملهمة..."
            className="w-full h-10 bg-canvas border border-line focus:border-brass rounded-lg px-3.5 text-sm text-ink outline-none"
          />
        </label>

        {/* Folder Colors */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-ink">
            <span className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-brass-text" />
              <span>لون المجلد</span>
            </span>
            <label className="flex items-center gap-1.5 text-[11px] text-ink-soft cursor-pointer">
              <span>لون مخصّص</span>
              <input
                type="color"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                aria-label="اختيار لون مخصص للمجلد"
                className="w-6 h-6 rounded border border-line cursor-pointer bg-transparent p-0"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {FOLDER_COLOR_SWATCHES.map((sw) => {
              const selected = customColor.toLowerCase() === sw.color.toLowerCase();
              return (
                <button
                  key={sw.tone}
                  type="button"
                  title={sw.label}
                  aria-label={sw.label}
                  onClick={() => {
                    setTone(sw.tone);
                    setCustomColor(sw.color);
                  }}
                  style={{ backgroundColor: sw.color }}
                  className={`w-7 h-7 rounded-full cursor-pointer flex items-center justify-center transition-transform ${
                    selected ? 'scale-110 ring-2 ring-offset-2 ring-brass' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-[#FAF8F4]" />}
                </button>
              );
            })}
            {EXTRA_FOLDER_HEX_PALETTE.map((sw) => {
              const selected = customColor.toLowerCase() === sw.color.toLowerCase();
              return (
                <button
                  key={sw.color}
                  type="button"
                  title={sw.label}
                  aria-label={sw.label}
                  onClick={() => {
                    setTone('stone');
                    setCustomColor(sw.color);
                  }}
                  style={{ backgroundColor: sw.color }}
                  className={`w-7 h-7 rounded-full cursor-pointer flex items-center justify-center transition-transform ${
                    selected ? 'scale-110 ring-2 ring-offset-2 ring-brass' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-[#FAF8F4]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Folder Cover Selection */}
        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold text-ink">غلاف المجلد</div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCoverType('tone');
                setCoverValue('');
              }}
              className={`h-9 px-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                coverType === 'tone'
                  ? 'bg-cta-bg border-cta-bg text-cta-fg'
                  : 'bg-canvas border-line text-ink-2 hover:border-brass/60'
              }`}
            >
              لون بسيط
            </button>
            <button
              type="button"
              onClick={() => {
                setCoverType('pattern');
                if (!coverValue || !FOLDER_COVER_PATTERNS.some((p) => p.id === coverValue)) {
                  setCoverValue(FOLDER_COVER_PATTERNS[0].id);
                }
              }}
              className={`h-9 px-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                coverType === 'pattern'
                  ? 'bg-cta-bg border-cta-bg text-cta-fg'
                  : 'bg-canvas border-line text-ink-2 hover:border-brass/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>غلاف فني</span>
            </button>
            <label
              className={`h-9 px-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                coverType === 'image'
                  ? 'bg-cta-bg border-cta-bg text-cta-fg'
                  : 'bg-canvas border-line text-ink-2 hover:border-brass/60'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>صورة</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>

          {coverType === 'pattern' && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {FOLDER_COVER_PATTERNS.map((pat) => {
                const active = coverValue === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => setCoverValue(pat.id)}
                    style={{ backgroundImage: pat.backgroundCss }}
                    className={`h-14 rounded-lg border p-2 flex items-end text-right cursor-pointer transition-all ${
                      active ? 'border-brass ring-2 ring-brass/35' : 'border-line'
                    }`}
                  >
                    <span
                      style={{ color: pat.accentColor }}
                      className="text-[10px] font-bold truncate"
                    >
                      {pat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-line">
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-bold cursor-pointer"
          >
            {editingFolder ? 'حفظ التعديلات' : 'إنشاء المجلد'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-canvas border border-line text-ink text-xs font-semibold cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};
