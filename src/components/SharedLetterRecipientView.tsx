import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Ban,
  Clock,
  Download,
  KeyRound,
  Lock,
  MailQuestion,
  PenLine,
  Send,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { SharedEnvelopePublic, SharedLetterContent } from '../types';
import {
  fetchPublicLetterFromServer,
  formatArabicDateFriendly,
  getCountdownBreakdown,
  getLetterBackground,
  unlockSharedLetterOnServer,
} from '../utils/lettersEngine';
import { DigitalEnvelope } from './DigitalEnvelope';
import { LetterStationeryCard } from './LetterStationeryCard';

interface SharedLetterRecipientViewProps {
  shareToken: string;
  onWriteLetter: (replyToName?: string) => void;
  onGoHome: () => void;
  isPreviewFromSender?: boolean;
}

type RecipientPhase =
  | { kind: 'loading' }
  | { kind: 'not_found' }
  | { kind: 'revoked' }
  | { kind: 'expired' }
  | { kind: 'scheduled'; envelope: SharedEnvelopePublic }
  | { kind: 'passcode'; envelope: SharedEnvelopePublic }
  | { kind: 'envelope_ready'; envelope: SharedEnvelopePublic; letter: SharedLetterContent }
  | { kind: 'opening'; envelope: SharedEnvelopePublic; letter: SharedLetterContent }
  | { kind: 'revealed'; envelope: SharedEnvelopePublic; letter: SharedLetterContent };

export const SharedLetterRecipientView: React.FC<SharedLetterRecipientViewProps> = ({
  shareToken,
  onWriteLetter,
  onGoHome,
  isPreviewFromSender = false,
}) => {
  const [phase, setPhase] = useState<RecipientPhase>({ kind: 'loading' });
  const [now, setNow] = useState<Date>(() => new Date());
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [savingImage, setSavingImage] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');
  const letterCardRef = useRef<HTMLDivElement | null>(null);

  // Inject noindex meta tag dynamically while viewing a shared letter route
  useEffect(() => {
    const existing = document.querySelector('meta[name="robots"]');
    let created: HTMLMetaElement | null = null;
    if (!existing) {
      created = document.createElement('meta');
      created.name = 'robots';
      created.content = 'noindex, nofollow, noarchive';
      document.head.appendChild(created);
    }
    return () => {
      if (created && created.parentNode) {
        created.parentNode.removeChild(created);
      }
    };
  }, []);

  // Load envelope metadata (or ready letter if unsealed & no passcode) from backend
  useEffect(() => {
    let active = true;
    setPhase({ kind: 'loading' });
    setPasscodeError('');
    setPasscodeInput('');

    void (async () => {
      try {
        const res = await fetchPublicLetterFromServer(shareToken);
        if (!active) return;
        if (res.status === 'not_found') {
          setPhase({ kind: 'not_found' });
        } else if (res.status === 'revoked') {
          setPhase({ kind: 'revoked' });
        } else if (res.status === 'expired') {
          setPhase({ kind: 'expired' });
        } else if (res.status === 'scheduled') {
          setPhase({ kind: 'scheduled', envelope: res.envelope });
        } else if (res.status === 'passcode_required') {
          setPhase({ kind: 'passcode', envelope: res.envelope });
        } else {
          setPhase({ kind: 'envelope_ready', envelope: res.envelope, letter: res.letter });
        }
      } catch {
        if (active) setPhase({ kind: 'not_found' });
      }
    })();

    return () => {
      active = false;
    };
  }, [shareToken]);

  // Live countdown ticker for scheduled shared envelopes
  useEffect(() => {
    if (phase.kind !== 'scheduled') return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [phase.kind]);

  const triggerEnvelopeReveal = (envelope: SharedEnvelopePublic, letter: SharedLetterContent) => {
    const reduced =
      document.documentElement.getAttribute('data-reduced-motion') === 'true' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPhase({ kind: 'opening', envelope, letter });
    window.setTimeout(
      () => {
        setPhase({ kind: 'revealed', envelope, letter });
      },
      reduced ? 60 : 620
    );
  };

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim() || phase.kind !== 'passcode') return;
    setUnlocking(true);
    setPasscodeError('');
    try {
      const unlocked = await unlockSharedLetterOnServer(shareToken, passcodeInput.trim());
      triggerEnvelopeReveal(unlocked.envelope, unlocked.letter);
    } catch (err) {
      setPasscodeError(err instanceof Error ? err.message : 'رمز الوصول غير صحيح');
    } finally {
      setUnlocking(false);
    }
  };

  const handleSaveAsImage = async () => {
    if (!letterCardRef.current || phase.kind !== 'revealed') return;
    setSavingImage(true);
    setSaveFeedback('');
    try {
      const dataUrl = await toPng(letterCardRef.current, {
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `risala-${phase.letter.recipientName || 'letter'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setSaveFeedback('تم حفظ الرسالة كصورة على جهازك');
    } catch {
      setSaveFeedback('تعذر حفظ الصورة؛ يمكنك التقاط لقطة شاشة بدلاً من ذلك');
    } finally {
      setSavingImage(false);
    }
  };

  const pageBg =
    phase.kind === 'revealed'
      ? getLetterBackground(phase.letter.backgroundId).pageBg
      : 'radial-gradient(circle at 50% 25%, #FAF7F0 0%, #ECE6DA 100%)';

  const isDarkCanvas =
    phase.kind === 'revealed' && getLetterBackground(phase.letter.backgroundId).isDark;

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] w-full flex flex-col justify-between px-4 py-6 sm:px-8 sm:py-10 transition-colors"
      style={{ background: pageBg }}
    >
      {/* Top Quiet Header */}
      <header className="w-full max-w-2xl mx-auto flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className={`h-10 px-3 rounded-[8px] border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            isDarkCanvas
              ? 'border-white/20 bg-white/10 text-white hover:bg-white/15'
              : 'border-line bg-ivory/80 text-ink hover:border-brass'
          }`}
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>{isPreviewFromSender ? 'العودة إلى المحرر' : 'تطبيق رسالة'}</span>
        </button>

        <span
          className={`font-display text-xl font-bold ${
            isDarkCanvas ? 'text-white/90' : 'text-ink'
          }`}
        >
          رسالة
        </span>
      </header>

      {/* Main Focal Stage */}
      <main className="w-full max-w-2xl mx-auto my-auto py-8 flex flex-col items-center justify-center">
        {phase.kind === 'loading' && (
          <div className="text-center py-16">
            <div className="font-display text-2xl font-bold text-ink mb-2">رسالة</div>
            <p className="text-sm text-ink-soft">جارٍ تحضير الظرف...</p>
          </div>
        )}

        {phase.kind === 'not_found' && (
          <div className="w-full max-w-md bg-ivory border border-line rounded-2xl p-8 text-center shadow-[var(--shadow-md)]">
            <MailQuestion className="w-10 h-10 mx-auto mb-3 text-brass-text" strokeWidth={1.5} />
            <h1 className="font-display text-2xl font-bold text-ink mb-2">
              الرسالة غير موجودة
            </h1>
            <p className="text-sm text-ink-soft mb-6">
              لم يُعثر على رسالة بهذا الرابط؛ تأكد من اكتمال الرابط أو تواصل مع المرسل.
            </p>
            <button
              type="button"
              onClick={() => onWriteLetter()}
              className="h-11 px-5 rounded-[8px] bg-cta-bg text-cta-fg text-xs font-semibold cursor-pointer"
            >
              اكتب رسالة لشخص عزيز
            </button>
          </div>
        )}

        {phase.kind === 'revoked' && (
          <div className="w-full max-w-md bg-ivory border border-line rounded-2xl p-8 text-center shadow-[var(--shadow-md)]">
            <Ban className="w-10 h-10 mx-auto mb-3 text-crimson" strokeWidth={1.5} />
            <h1 className="font-display text-2xl font-bold text-ink mb-2">
              تم إلغاء رابط هذه الرسالة
            </h1>
            <p className="text-sm text-ink-soft mb-6">
              قام المرسل بإلغاء صلاحية هذا الرابط فلم تعد الرسالة متاحة للعرض.
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="h-11 px-5 rounded-[8px] bg-cta-bg text-cta-fg text-xs font-semibold cursor-pointer"
            >
              الانتقال إلى رسالة
            </button>
          </div>
        )}

        {phase.kind === 'expired' && (
          <div className="w-full max-w-md bg-ivory border border-line rounded-2xl p-8 text-center shadow-[var(--shadow-md)]">
            <Clock className="w-10 h-10 mx-auto mb-3 text-ink-muted" strokeWidth={1.5} />
            <h1 className="font-display text-2xl font-bold text-ink mb-2">
              انتهت صلاحية الرابط
            </h1>
            <p className="text-sm text-ink-soft mb-6">
              انقضت المدة المحددة لعرض هذه الرسالة.
            </p>
            <button
              type="button"
              onClick={() => onWriteLetter()}
              className="h-11 px-5 rounded-[8px] bg-cta-bg text-cta-fg text-xs font-semibold cursor-pointer"
            >
              أرسل رسالة جديدة
            </button>
          </div>
        )}

        {phase.kind === 'scheduled' && (
          <div className="w-full max-w-lg flex flex-col items-center gap-6 text-center">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink">
                هناك رسالة لك
              </h1>
              <p className="text-base text-ink-2 mt-1.5 font-medium">
                إلى {phase.envelope.recipientName}
              </p>
            </div>

            <DigitalEnvelope
              designId={phase.envelope.envelopeDesign}
              recipientName={phase.envelope.recipientName}
              senderName={phase.envelope.senderName || undefined}
              subtitle={
                phase.envelope.openingAt
                  ? `تُفتح في ${formatArabicDateFriendly(phase.envelope.openingAt)}`
                  : 'مجدولة للفتح لاحقاً'
              }
              isLocked
            />

            {phase.envelope.openingAt && (
              <div className="w-full bg-ivory border border-line rounded-2xl p-4 shadow-[var(--shadow-sm)]">
                <div className="text-xs text-ink-soft mb-2 flex items-center justify-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-brass-text" />
                  <span>يُفتح هذا الظرف تلقائياً بعد:</span>
                </div>
                {(() => {
                  const cd = getCountdownBreakdown(phase.envelope.openingAt, now);
                  return (
                    <div className="grid grid-cols-4 gap-2 tabular-nums">
                      <div>
                        <div className="font-display text-xl font-bold text-ink">{cd.days}</div>
                        <div className="text-[11px] text-ink-muted">يوم</div>
                      </div>
                      <div>
                        <div className="font-display text-xl font-bold text-ink">
                          {String(cd.hours).padStart(2, '0')}
                        </div>
                        <div className="text-[11px] text-ink-muted">ساعة</div>
                      </div>
                      <div>
                        <div className="font-display text-xl font-bold text-ink">
                          {String(cd.minutes).padStart(2, '0')}
                        </div>
                        <div className="text-[11px] text-ink-muted">دقيقة</div>
                      </div>
                      <div>
                        <div className="font-display text-xl font-bold text-brass-text">
                          {String(cd.seconds).padStart(2, '0')}
                        </div>
                        <div className="text-[11px] text-ink-muted">ثانية</div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {phase.kind === 'passcode' && (
          <div className="w-full max-w-lg flex flex-col items-center gap-6">
            <div className="text-center">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink">
                هناك رسالة لك
              </h1>
              <p className="text-base text-ink-2 mt-1.5 font-medium">
                إلى {phase.envelope.recipientName}
              </p>
            </div>

            <DigitalEnvelope
              designId={phase.envelope.envelopeDesign}
              recipientName={phase.envelope.recipientName}
              senderName={phase.envelope.senderName || undefined}
              subtitle="ظرف خاص محمي برمز وصول"
              isLocked
            />

            <form
              onSubmit={handlePasscodeSubmit}
              className="w-full bg-ivory border border-line rounded-2xl p-5 shadow-[var(--shadow-sm)] flex flex-col gap-3"
            >
              <label className="text-xs font-semibold text-ink-2 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-brass-text" />
                <span>أدخل رمز الوصول الذي أرسله لك المرسل لفتح الظرف</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    setPasscodeError('');
                  }}
                  placeholder="أدخل رمز الوصول"
                  className="flex-1 bg-canvas border border-line focus:border-brass rounded-[8px] px-3.5 py-2.5 text-sm text-ink outline-none min-h-[44px]"
                />
                <button
                  type="submit"
                  disabled={unlocking || !passcodeInput.trim()}
                  className="h-11 px-5 rounded-[8px] bg-cta-bg hover:bg-cta-hover disabled:opacity-50 text-cta-fg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  {unlocking ? 'جارٍ التحقق...' : 'فتح الظرف'}
                </button>
              </div>
              {passcodeError && (
                <div role="alert" className="text-xs font-medium text-crimson">
                  {passcodeError}
                </div>
              )}
            </form>
          </div>
        )}

        {(phase.kind === 'envelope_ready' || phase.kind === 'opening') && (
          <div className="w-full max-w-lg flex flex-col items-center gap-6">
            <div className="text-center">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink">
                هناك رسالة لك
              </h1>
              <p className="text-base sm:text-lg text-ink-2 mt-1.5 font-medium">
                إلى {phase.envelope.recipientName}
              </p>
            </div>

            <DigitalEnvelope
              designId={phase.envelope.envelopeDesign}
              recipientName={phase.envelope.recipientName}
              senderName={phase.envelope.senderName || undefined}
              subtitle="اضغط على الظرف لفتحه وقراءة رسالتك"
              isOpening={phase.kind === 'opening'}
              ctaLabel={phase.kind === 'opening' ? 'جارٍ الفتح...' : 'افتح الظرف'}
              onClick={() => triggerEnvelopeReveal(phase.envelope, phase.letter)}
            />
          </div>
        )}

        {phase.kind === 'revealed' && (
          <div className="w-full flex flex-col gap-5 animate-letter-rise">
            <LetterStationeryCard
              cardRef={letterCardRef}
              recipientName={phase.letter.recipientName}
              senderName={phase.letter.senderName}
              message={phase.letter.message}
              envelopeDesign={phase.letter.envelopeDesign}
              letterDesign={phase.letter.letterDesign}
              backgroundId={phase.letter.backgroundId}
              fontId={phase.letter.fontId}
              signature={phase.letter.signature}
              imageDataUrl={phase.letter.imageDataUrl}
              createdAt={phase.letter.createdAt}
            />

            {saveFeedback && (
              <div
                className={`text-xs text-center font-medium ${
                  isDarkCanvas ? 'text-white/90' : 'text-brass-text'
                }`}
              >
                {saveFeedback}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={savingImage}
                onClick={() => void handleSaveAsImage()}
                className="h-11 px-4 rounded-[8px] bg-ivory border border-line hover:border-brass text-ink text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-[var(--shadow-xs)]"
              >
                <Download className="w-4 h-4 text-brass-text" />
                <span>{savingImage ? 'جارٍ الحفظ...' : 'حفظ الرسالة كصورة'}</span>
              </button>

              {phase.letter.senderName && (
                <button
                  type="button"
                  onClick={() => onWriteLetter(phase.letter.senderName)}
                  className="h-11 px-4 rounded-[8px] bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-[var(--shadow-xs)]"
                >
                  <Send className="w-4 h-4 text-brass-light" />
                  <span>اكتب رداً إلى {phase.letter.senderName}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onWriteLetter()}
                className={`h-11 px-4 rounded-[8px] border text-xs sm:text-sm font-medium flex items-center gap-2 cursor-pointer ${
                  isDarkCanvas
                    ? 'border-white/25 bg-white/10 text-white hover:bg-white/15'
                    : 'border-line bg-ivory/90 text-ink-2 hover:border-brass hover:text-ink'
                }`}
              >
                <PenLine className="w-4 h-4" />
                <span>أرسل رسالة لشخص عزيز</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Minimal Privacy Note Footer */}
      <footer
        className={`w-full max-w-2xl mx-auto text-center text-[11px] ${
          isDarkCanvas ? 'text-white/60' : 'text-ink-muted'
        }`}
      >
        رسالة خاصة غير مفهرسة في محركات البحث · بدون تتبع
      </footer>
    </div>
  );
};
