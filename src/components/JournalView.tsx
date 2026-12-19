import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Pencil, Trash2 } from 'lucide-react';
import { getTodayKey, QUOTES_DATA } from '../data/quotes';
import { ReflectionNote } from '../types';

interface JournalViewProps {
  streakCount: number;
  likedCount: number;
  creationsCount: number;
  visitedDays: string[];
  reflections: Record<string, ReflectionNote>;
  onSaveReflection: (quoteId: string, text: string) => void;
}

export const JournalView: React.FC<JournalViewProps> = ({
  streakCount,
  likedCount,
  creationsCount,
  visitedDays,
  reflections,
  onSaveReflection,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const notesList = useMemo(() => {
    return Object.values(reflections).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }, [reflections]);

  const last14Days = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = getTodayKey(d);
      const dayNum = d.getDate();
      const shortDay = d.toLocaleDateString('ar-EG', { weekday: 'narrow' });
      return {
        key,
        dayNum,
        shortDay,
        visited: visitedDays.includes(key),
      };
    });
  }, [visitedDays]);

  return (
    <section className="max-w-4xl w-full mx-auto mobile-page-padding md:pt-8 md:pb-12 px-4 md:px-10">
      <div className="mb-8 pb-4 border-b border-[#1B1917]/[0.09]">
        <h1 className="font-display text-3xl font-bold text-[#1B1917] leading-tight">
          الخواطر
        </h1>
        <p className="text-xs text-[#665E53] mt-1">
          سجل متابعتك اليومية والملاحظات التي دوّنتها
        </p>
      </div>

      {/* Unboxed Clean Numeric Strip */}
      <div className="grid grid-cols-3 gap-6 pb-7 mb-7 border-b border-[#1B1917]/[0.09]">
        <div>
          <div className="text-xs text-[#7C7469] mb-1">أيام المتابعة</div>
          <div className="font-display text-4xl font-bold text-[#1B1917] tabular-nums">
            {streakCount}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#7C7469] mb-1">محفوظة</div>
          <div className="font-display text-4xl font-bold text-[#1B1917] tabular-nums">
            {likedCount}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#7C7469] mb-1">خواطر وتصاميم</div>
          <div className="font-display text-4xl font-bold text-[#9A7B4F] tabular-nums">
            {notesList.length + creationsCount}
          </div>
        </div>
      </div>

      {/* 14-day Reading Consistency Strip */}
      <div className="pb-7 mb-8 border-b border-[#1B1917]/[0.09]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold text-[#5C554B]">آخر ١٤ يوماً</h2>
          <span className="text-xs text-[#7C7469] tabular-nums">
            {visitedDays.length} يوماً مسجلاً
          </span>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
          {last14Days.map((d) => (
            <div
              key={d.key}
              className={`flex flex-col items-center justify-center py-2.5 rounded-lg text-center border ${
                d.visited
                  ? 'bg-[#1B1917] border-[#1B1917] text-[#F9F7F2]'
                  : 'bg-[#F9F7F2] border-[#1B1917]/[0.06] text-[#7C7469]'
              }`}
            >
              <span className="text-[10px] font-medium opacity-80">{d.shortDay}</span>
              <span className="text-xs font-semibold tabular-nums mt-0.5">{d.dayNum}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Saved Reflections List */}
      <div>
        <h2 className="text-xs font-semibold text-[#5C554B] mb-4">
          الخواطر المدونة ({notesList.length})
        </h2>

        {notesList.length === 0 ? (
          <div className="py-16 text-center text-[#7C7469]">
            <BookOpen className="w-8 h-8 mx-auto mb-3 text-[#9A7B4F]/60" strokeWidth={1.5} />
            <p className="text-sm font-semibold text-[#1B1917] mb-1">
              دفترك بانتظار أول خاطرة
            </p>
            <p className="text-xs">
              افتح أي رسالة وسجّل شعوراً أو فكرة لتظهر هنا
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-[#1B1917]/[0.08]">
            {notesList.map((note) => {
              const quote = QUOTES_DATA.find((q) => q.id === note.quoteId);
              const isEditing = editingId === note.quoteId;
              const dateLabel = new Date(note.updatedAt).toLocaleDateString('ar-EG', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              });

              return (
                <article key={note.quoteId} className="py-4 flex gap-4 items-start">
                  {quote && (
                    <img
                      src={quote.src}
                      alt={quote.title}
                      className="w-14 h-20 rounded-md object-cover shrink-0 border border-[#1B1917]/[0.1] bg-[#F9F7F2]"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="text-xs text-[#7C7469] truncate">
                        <span className="text-[#9A7B4F] font-semibold">
                          {quote?.category || 'تأمل'}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{dateLabel}</span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isEditing ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSaveReflection(note.quoteId, editValue);
                              setEditingId(null);
                            }}
                            aria-label="حفظ التعديل"
                            className="w-9 h-9 rounded-lg bg-[#1B1917] text-[#F9F7F2] flex items-center justify-center cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(note.quoteId);
                              setEditValue(note.text);
                            }}
                            aria-label="تعديل الخاطرة"
                            className="w-9 h-9 rounded-lg hover:bg-[#1B1917]/[0.06] text-[#665E53] hover:text-[#1B1917] flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSaveReflection(note.quoteId, '')}
                          aria-label="حذف الخاطرة"
                          className="w-9 h-9 rounded-lg hover:bg-[#9F332E]/10 text-[#665E53] hover:text-[#9F332E] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <textarea
                        rows={3}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="w-full bg-[#F9F7F2] border border-[#9A7B4F]/45 rounded-lg p-2.5 text-sm text-[#1B1917] outline-none resize-none"
                      />
                    ) : (
                      <p className="text-sm text-[#2F2B26] leading-relaxed whitespace-pre-wrap">
                        {note.text}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
