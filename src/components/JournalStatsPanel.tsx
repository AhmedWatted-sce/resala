import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getTodayKey, QUOTES_DATA } from '../data/quotes';
import { JournalEntry, RecommendationSignals } from '../types';
import {
  buildYearlyActivityHeatmap,
  computeJournalStatistics,
  HeatmapDayCell,
} from '../utils/journalEngine';

interface JournalStatsPanelProps {
  streakCount: number;
  visitedDays: string[];
  journalEntries: JournalEntry[];
  likedIds: string[];
  seenQuoteIds: string[];
  creationsCount: number;
  recommendationSignals?: RecommendationSignals;
  onSelectDateInCalendar?: (dateKey: string) => void;
}

const HEATMAP_LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-canvas border-line/70',
  1: 'bg-brass/25 border-brass/30',
  2: 'bg-brass/50 border-brass/55',
  3: 'bg-brass/75 border-brass/80',
  4: 'bg-cta-bg border-cta-bg',
};

export const JournalStatsPanel: React.FC<JournalStatsPanelProps> = ({
  streakCount,
  visitedDays,
  journalEntries,
  likedIds,
  seenQuoteIds,
  creationsCount,
  recommendationSignals,
  onSelectDateInCalendar,
}) => {
  const currentYear = new Date().getFullYear();
  const [heatmapYear, setHeatmapYear] = useState(currentYear);
  const [hoveredCell, setHoveredCell] = useState<HeatmapDayCell | null>(null);

  const todayKey = useMemo(() => getTodayKey(), []);
  const stats = useMemo(
    () =>
      computeJournalStatistics({
        visitedDays,
        journalEntries,
        likedIds,
        seenQuoteIds,
        creationsCount,
        streakCount,
        allQuotes: QUOTES_DATA,
        recommendationSignals,
        referenceDateKey: todayKey,
      }),
    [
      visitedDays,
      journalEntries,
      likedIds,
      seenQuoteIds,
      creationsCount,
      streakCount,
      recommendationSignals,
      todayKey,
    ]
  );

  const heatmapWeeks = useMemo(
    () =>
      buildYearlyActivityHeatmap({
        year: heatmapYear,
        visitedDays,
        journalEntries,
      }),
    [heatmapYear, visitedDays, journalEntries]
  );

  const maxMonthlyVal = useMemo(() => {
    let max = 1;
    stats.monthlySeries.forEach((m) => {
      max = Math.max(max, m.readingDays + m.entriesCount);
    });
    return max;
  }, [stats.monthlySeries]);

  const currentMonthName = new Date().toLocaleDateString('ar-EG', { month: 'long' });

  return (
    <div className="flex flex-col gap-6">
      {/* Core Real-Data Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-line">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-ink-muted">أيام القراءة</span>
          <span className="font-display text-3xl font-bold text-ink tabular-nums">
            {stats.readingDaysTotal}
          </span>
          <span className="text-[11px] text-ink-soft tabular-nums">
            هذا الشهر: {stats.readingDaysThisMonth} · هذا العام: {stats.readingDaysThisYear}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs text-ink-muted">أيام التدوين</span>
          <span className="font-display text-3xl font-bold text-brass-text tabular-nums">
            {stats.writingDaysTotal}
          </span>
          <span className="text-[11px] text-ink-soft tabular-nums">
            هذا الشهر: {stats.writingDaysThisMonth} · هذا العام: {stats.writingDaysThisYear}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs text-ink-muted">إجمالي الخواطر</span>
          <span className="font-display text-3xl font-bold text-ink tabular-nums">
            {stats.totalReflections}
          </span>
          <span className="text-[11px] text-ink-soft tabular-nums">
            {stats.totalWordsWritten} كلمة · {stats.favoriteReflectionsCount} مفضلة
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs text-ink-muted">الرسائل المحفوظة</span>
          <span className="font-display text-3xl font-bold text-ink tabular-nums">
            {stats.savedMessagesCount}
          </span>
          <span className="text-[11px] text-ink-soft tabular-nums">
            التصاميم الخاصة: {stats.creationsCount}
          </span>
        </div>
      </div>

      {/* Streaks, Category & Period Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-ivory border border-line rounded-2xl p-4 flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink-2">سلاسل الانتظام</span>
          <div className="flex items-baseline justify-between gap-2 pt-1">
            <span className="text-xs text-ink-muted">سلسلة القراءة الحالية</span>
            <span className="font-display text-2xl font-bold text-ink tabular-nums">
              {stats.currentReadingStreak} يوم
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-ink-muted">أطول سلسلة قراءة</span>
            <span className="text-sm font-semibold text-brass-text tabular-nums">
              {stats.bestReadingStreak} يوم
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-line">
            <span className="text-xs text-ink-muted">أطول سلسلة تدوين</span>
            <span className="text-sm font-semibold text-ink tabular-nums">
              {stats.bestWritingStreak} يوم
            </span>
          </div>
        </div>

        <div className="bg-ivory border border-line rounded-2xl p-4 flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink-2">
            النشاط الشهري ({currentMonthName})
          </span>
          <div className="flex items-baseline justify-between gap-2 pt-1">
            <span className="text-xs text-ink-muted">خواطر هذا الشهر</span>
            <span className="font-display text-2xl font-bold text-brass-text tabular-nums">
              {stats.reflectionsThisMonth}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-ink-muted">أيام التدوين الشهرية</span>
            <span className="text-sm font-semibold text-ink tabular-nums">
              {stats.writingDaysThisMonth} يوم
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-line">
            <span className="text-xs text-ink-muted">أكثر تصنيف زيارةً</span>
            <span className="text-sm font-semibold text-brass-text">
              {stats.mostVisitedCategory || 'لا يوجد بعد'}
            </span>
          </div>
        </div>

        <div className="bg-ivory border border-line rounded-2xl p-4 flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink-2">
            النشاط السنوي ({currentYear})
          </span>
          <div className="flex items-baseline justify-between gap-2 pt-1">
            <span className="text-xs text-ink-muted">خواطر العام</span>
            <span className="font-display text-2xl font-bold text-ink tabular-nums">
              {stats.reflectionsThisYear}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-ink-muted">أيام القراءة السنوية</span>
            <span className="text-sm font-semibold text-ink tabular-nums">
              {stats.readingDaysThisYear} يوم
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-line">
            <span className="text-xs text-ink-muted">أيام التدوين السنوية</span>
            <span className="text-sm font-semibold text-brass-text tabular-nums">
              {stats.writingDaysThisYear} يوم
            </span>
          </div>
        </div>
      </div>

      {/* 6-Month Activity Rhythm */}
      <div className="bg-ivory border border-line rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-xs font-semibold text-ink-2">وتيرة النشاط خلال آخر 6 أشهر</h3>
          <div className="flex items-center gap-3 text-[11px] text-ink-muted">
            <span>قراءة</span>
            <span aria-hidden="true">·</span>
            <span className="text-brass-text">تدوين</span>
          </div>
        </div>
        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-28">
          {stats.monthlySeries.map((m) => {
            const readH = Math.round((m.readingDays / maxMonthlyVal) * 76);
            const writeH = Math.round((m.entriesCount / maxMonthlyVal) * 76);
            return (
              <div key={m.monthKey} className="flex flex-col items-center justify-end gap-1.5 h-full">
                <div className="flex items-end gap-1 h-20">
                  <div
                    title={`قراءة: ${m.readingDays} يوم`}
                    style={{ height: `${Math.max(m.readingDays > 0 ? 6 : 2, readH)}px` }}
                    className="w-2.5 sm:w-3.5 rounded-t bg-ink/25 transition-all"
                  />
                  <div
                    title={`خواطر: ${m.entriesCount}`}
                    style={{ height: `${Math.max(m.entriesCount > 0 ? 6 : 2, writeH)}px` }}
                    className="w-2.5 sm:w-3.5 rounded-t bg-brass transition-all"
                  />
                </div>
                <span className="text-[11px] text-ink-muted truncate max-w-full">{m.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Yearly Activity Calendar Heatmap */}
      <div className="bg-ivory border border-line rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-xs font-semibold text-ink-2">
              خريطة النشاط السنوية ({heatmapYear})
            </h3>
            <p className="text-[11px] text-ink-muted mt-0.5 min-h-[16px]">
              {hoveredCell
                ? hoveredCell.tooltip
                : 'مرّر فوق أي يوم لمعرفة القراءة والخواطر المدونة فيه'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHeatmapYear((y) => y - 1)}
              aria-label="السنة السابقة"
              className="w-8 h-8 rounded-lg bg-canvas hover:bg-linen text-ink-2 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-ink tabular-nums px-1.5">
              {heatmapYear}
            </span>
            <button
              type="button"
              onClick={() => setHeatmapYear((y) => Math.min(currentYear, y + 1))}
              disabled={heatmapYear >= currentYear}
              aria-label="السنة التالية"
              className="w-8 h-8 rounded-lg bg-canvas hover:bg-linen text-ink-2 flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="inline-flex gap-1" dir="ltr" role="grid" aria-label={`خريطة النشاط لعام ${heatmapYear}`}>
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((cell, dIdx) => {
                  if (!cell) {
                    return <span key={`pad-${wIdx}-${dIdx}`} className="w-3 h-3 rounded-[3px]" />;
                  }
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      title={cell.tooltip}
                      aria-label={cell.tooltip}
                      onMouseEnter={() => setHoveredCell(cell)}
                      onFocus={() => setHoveredCell(cell)}
                      onClick={() => onSelectDateInCalendar?.(cell.dateKey)}
                      className={`w-3 h-3 rounded-[3px] border transition-transform hover:scale-125 cursor-pointer ${HEATMAP_LEVEL_CLASSES[cell.level]}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5 text-[10px] text-ink-muted mt-2">
          <span>أقل</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`w-2.5 h-2.5 rounded-[2px] border ${HEATMAP_LEVEL_CLASSES[lvl]}`}
            />
          ))}
          <span>أكثر</span>
        </div>
      </div>
    </div>
  );
};
