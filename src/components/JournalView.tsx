import React, { useMemo, useState } from 'react';
import { BookOpenText, Check, Pencil, Trash2 } from 'lucide-react';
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
    <section className="max-w-5xl w-full mx-auto pt-16 md:pt-8 px-4 md:px-8 pb-24 md:pb-12">
      <div className="mb-6 pb-4 border-b border-white/[0.08]">
        <h1 className="font-display text-2xl font-extrabold text-[#F5F2EC]">
          دفتر التأملات اليومي
        </h1>
        <p className="text-xs text-[#9C978E] mt-1">
          سجل متابعتك اليومية والخواطر التي دونتها حول الرسائل الملهمة
        </p>
      </div>

      {/* Stats Strip (Unboxed clean grid with tabular-nums) */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-[#111114] border border-white/[0.08] rounded-2xl p-4">
          <div className="text-xs text-[#9C978E] mb-1">أيام المتابعة</div>
          <div className="font-display text-2xl font-extrabold text-[#D6C5AE] tabular-nums">
            {streakCount}
          </div>
        </div>
        <div className="bg-[#111114] border border-white/[0.08] rounded-2xl p-4">
          <div className="text-xs text-[#9C978E] mb-1">رسائل مفضلة</div>
          <div className="font-display text-2xl font-extrabold text-[#F5F2EC] tabular-nums">
            {likedCount}
          </div>
        </div>
        <div className="bg-[#111114] border border-white/[0.08] rounded-2xl p-4">
          <div className="text-xs text-[#9C978E] mb-1">خواطر وتصاميم</div>
          <div className="font-display text-2xl font-extrabold text-[#F5F2EC] tabular-nums">
            {notesList.length + creationsCount}
          </div>
        </div>
      </div>

      {/* 14-day Reading Consistency Strip */}
      <div className="bg-[#111114] border border-white/[0.08] rounded-2xl p-5 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-sm font-bold text-[#F5F2EC]">
            سجل الانتظام خلال آخر ١٤ يوماً
          </h2>
          <span className="text-xs text-[#9C978E] tabular-nums">
            {visitedDays.length} يوماً مسجلاً
          </span>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
          {last14Days.map((d) => (
            <div
              key={d.key}
              className={`flex flex-col items-center justify-center py-2 rounded-xl border text-center ${
                d.visited
                  ? 'bg-[#D6C5AE]/18 border-[#D6C5AE]/45 text-[#D6C5AE]'
                  : 'bg-[#16161B] border-white/[0.05] text-[#6E6A63]'
              }`}
            >
              <span className="text-[10px] font-medium">{d.shortDay}</span>
              <span className="text-xs font-bold tabular-nums mt-0.5">{d.dayNum}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Saved Reflections List */}
      <div>
        <h2 className="font-display text-base font-bold text-[#F5F2EC] mb-4">
          الخواطر المدونة ({notesList.length})
        </h2>

        {notesList.length === 0 ? (
          <div className="bg-[#111114] border border-white/[0.08] rounded-2xl py-14 px-6 text-center text-[#8C877E]">
            <BookOpenText className="w-9 h-9 mx-auto mb-3 text-[#D6C5AE]/40" />
            <p className="text-sm font-semibold text-[#F5F2EC] mb-1">
              دفترك بانتظار أول خاطرة
            </p>
            <p className="text-xs">
              افتح أي رسالة في قسم &quot;رسالة اليوم&quot; واكتب تأملك الخاص ليظهر هنا
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {notesList.map((note) => {
              const quote = QUOTES_DATA.find((q) => q.id === note.quoteId);
              const isEditing = editingId === note.quoteId;
              const dateLabel = new Date(note.updatedAt).toLocaleDateString('ar-EG', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              });

              return (
                <article
                  key={note.quoteId}
                  className="bg-[#111114] border border-white/[0.08] rounded-2xl p-4 flex gap-4 items-start"
                >
                  {quote && (
                    <img
                      src={quote.src}
                      alt={quote.title}
                      className="w-16 h-24 rounded-xl object-cover shrink-0 border border-white/10 bg-[#08080A]"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="text-xs text-[#9C978E] truncate">
                        <span className="text-[#D6C5AE] font-semibold">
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
                            className="w-9 h-9 rounded-lg bg-[#D6C5AE] text-[#08080A] flex items-center justify-center cursor-pointer"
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
                            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 text-[#A8A39B] hover:text-[#F5F2EC] flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSaveReflection(note.quoteId, '')}
                          aria-label="حذف الخاطرة"
                          className="w-9 h-9 rounded-lg bg-white/5 hover:bg-red-500/20 text-[#A8A39B] hover:text-red-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <textarea
                        rows={3}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="w-full bg-[#17171C] border border-[#D6C5AE]/40 rounded-xl p-2.5 text-sm text-[#F5F2EC] outline-none resize-none"
                      />
                    ) : (
                      <p className="text-sm text-[#F5F2EC] leading-relaxed whitespace-pre-wrap">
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
