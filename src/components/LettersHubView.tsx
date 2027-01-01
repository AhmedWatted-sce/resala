import React, { useEffect, useState } from 'react';
import { Mail, Send } from 'lucide-react';
import { SentLetterRecord, TimeCapsule } from '../types';
import { FutureLettersView } from './FutureLettersView';
import { SendLetterView } from './SendLetterView';

export type LettersHubMode = 'future' | 'send';

interface LettersHubViewProps {
  initialMode?: LettersHubMode;
  initialRecipientName?: string;
  onConsumeInitialRecipient?: () => void;
  signature: string;
  timeCapsules: TimeCapsule[];
  onAddCapsule: (input: Omit<TimeCapsule, 'id' | 'createdAt'>) => TimeCapsule;
  onUpdateCapsule: (id: string, patch: Partial<Omit<TimeCapsule, 'id' | 'createdAt'>>) => void;
  onOpenCapsule: (id: string) => void;
  onDeleteCapsule: (id: string) => void;
  sentLetters: SentLetterRecord[];
  onAddSentLetter: (record: SentLetterRecord) => void;
  onUpdateSentLetter: (shareToken: string, patch: Partial<SentLetterRecord>) => void;
  onRemoveSentLetter: (shareToken: string) => void;
  onPreviewSharedToken: (token: string) => void;
  onToast: (message: string) => void;
}

export const LettersHubView: React.FC<LettersHubViewProps> = ({
  initialMode = 'future',
  initialRecipientName,
  onConsumeInitialRecipient,
  signature,
  timeCapsules,
  onAddCapsule,
  onUpdateCapsule,
  onOpenCapsule,
  onDeleteCapsule,
  sentLetters,
  onAddSentLetter,
  onUpdateSentLetter,
  onRemoveSentLetter,
  onPreviewSharedToken,
  onToast,
}) => {
  const [mode, setMode] = useState<LettersHubMode>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  return (
    <section
      aria-label="الرسائل والظروف"
      className="min-h-[100dvh] px-4 sm:px-8 lg:px-10 py-6 md:py-10 mobile-page-padding max-w-6xl mx-auto"
    >
      {/* Top Dual-Mode Switcher */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="أقسام الرسائل"
          className="inline-flex items-center gap-1 p-1 bg-linen rounded-xl border border-line"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'future'}
            onClick={() => setMode('future')}
            className={`h-10 px-4 rounded-[8px] text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              mode === 'future'
                ? 'bg-ivory text-ink shadow-[var(--shadow-xs)]'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Mail className="w-4 h-4 text-brass-text" />
            <span>رسائلي للمستقبل</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'send'}
            onClick={() => setMode('send')}
            className={`h-10 px-4 rounded-[8px] text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              mode === 'send'
                ? 'bg-ivory text-ink shadow-[var(--shadow-xs)]'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Send className="w-4 h-4 text-brass-text" />
            <span>أرسل رسالة لشخص عزيز</span>
          </button>
        </div>
      </div>

      {mode === 'future' ? (
        <FutureLettersView
          timeCapsules={timeCapsules}
          signature={signature}
          onAddCapsule={onAddCapsule}
          onUpdateCapsule={onUpdateCapsule}
          onOpenCapsule={onOpenCapsule}
          onDeleteCapsule={onDeleteCapsule}
          onToast={onToast}
        />
      ) : (
        <SendLetterView
          defaultSenderName={signature}
          initialRecipientName={initialRecipientName}
          onConsumeInitialRecipient={onConsumeInitialRecipient}
          sentLetters={sentLetters}
          onAddSentLetter={onAddSentLetter}
          onUpdateSentLetter={onUpdateSentLetter}
          onRemoveSentLetter={onRemoveSentLetter}
          onPreviewSharedToken={onPreviewSharedToken}
          onToast={onToast}
        />
      )}
    </section>
  );
};
