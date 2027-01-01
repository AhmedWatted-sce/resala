import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CalendarClock,
  Check,
  Copy,
  Eye,
  ImagePlus,
  KeyRound,
  Link2,
  Mail,
  QrCode,
  RefreshCw,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  EnvelopeDesignId,
  LetterBackgroundId,
  LetterFontId,
  LetterPaperDesignId,
  SentLetterRecord,
} from '../types';
import {
  createSharedLetterOnServer,
  ENVELOPE_DESIGNS,
  fetchManageStatusFromServer,
  formatArabicDateFriendly,
  getLetterBackground,
  LETTER_BACKGROUNDS,
  LETTER_FONTS,
  LETTER_PAPER_DESIGNS,
  revokeSharedLetterOnServer,
  toDateKey,
} from '../utils/lettersEngine';
import { compressImageFile, copyShareLink } from '../utils/media';
import { generateQrDataUrl } from '../utils/qr';
import { DigitalEnvelope } from './DigitalEnvelope';
import { LetterStationeryCard } from './LetterStationeryCard';

interface SendLetterViewProps {
  defaultSenderName: string;
  initialRecipientName?: string;
  onConsumeInitialRecipient?: () => void;
  sentLetters: SentLetterRecord[];
  onAddSentLetter: (record: SentLetterRecord) => void;
  onUpdateSentLetter: (shareToken: string, patch: Partial<SentLetterRecord>) => void;
  onRemoveSentLetter: (shareToken: string) => void;
  onPreviewSharedToken: (token: string) => void;
  onToast: (message: string) => void;
}

type ExpiryOption = 'none' | '7d' | '30d' | '90d' | 'custom';

export const SendLetterView: React.FC<SendLetterViewProps> = ({
  defaultSenderName,
  initialRecipientName,
  onConsumeInitialRecipient,
  sentLetters,
  onAddSentLetter,
  onUpdateSentLetter,
  onRemoveSentLetter,
  onPreviewSharedToken,
  onToast,
}) => {
  const [recipientName, setRecipientName] = useState(initialRecipientName || '');
  const [senderName, setSenderName] = useState(defaultSenderName || '');
  const [message, setMessage] = useState('');
  const [envelopeDesign, setEnvelopeDesign] = useState<EnvelopeDesignId>('ivory-brass');
  const [letterDesign, setLetterDesign] = useState<LetterPaperDesignId>('classic-framed');
  const [backgroundId, setBackgroundId] = useState<LetterBackgroundId>('alabaster');
  const [fontId, setFontId] = useState<LetterFontId>('amiri');
  const [signature, setSignature] = useState(defaultSenderName || '');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [openingAtInput, setOpeningAtInput] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [expiryOption, setExpiryOption] = useState<ExpiryOption>('none');
  const [customExpiryDate, setCustomExpiryDate] = useState('');

  const [previewMode, setPreviewMode] = useState<'envelope' | 'letter'>('envelope');
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<SentLetterRecord | null>(null);
  const [qrModalRecord, setQrModalRecord] = useState<SentLetterRecord | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [busyToken, setBusyToken] = useState<string | null>(null);

  useEffect(() => {
    if (initialRecipientName) {
      setRecipientName(initialRecipientName);
      onConsumeInitialRecipient?.();
    }
  }, [initialRecipientName, onConsumeInitialRecipient]);

  useEffect(() => {
    if (!qrModalRecord) {
      setQrDataUrl('');
      return;
    }
    const url = `${window.location.origin}${qrModalRecord.sharePath}`;
    void generateQrDataUrl(url).then(setQrDataUrl).catch(() => setQrDataUrl(''));
  }, [qrModalRecord]);

  const computedExpiresAt = useMemo(() => {
    const now = new Date();
    if (expiryOption === 'none') return undefined;
    if (expiryOption === '7d') {
      const d = new Date(now.getTime() + 7 * 86400_000);
      return d.toISOString();
    }
    if (expiryOption === '30d') {
      const d = new Date(now.getTime() + 30 * 86400_000);
      return d.toISOString();
    }
    if (expiryOption === '90d') {
      const d = new Date(now.getTime() + 90 * 86400_000);
      return d.toISOString();
    }
    if (expiryOption === 'custom' && customExpiryDate) {
      return `${customExpiryDate}T23:59:59.000Z`;
    }
    return undefined;
  }, [expiryOption, customExpiryDate]);

  const computedOpeningAt = useMemo(() => {
    if (!openingAtInput) return undefined;
    return `${openingAtInput}T00:00:00.000Z`;
  }, [openingAtInput]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 960, 0.8);
      setImageDataUrl(compressed);
    } catch {
      onToast('تعذر تحميل الصورة');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim()) {
      onToast('يرجى إدخال اسم المستلم');
      return;
    }
    if (!message.trim()) {
      onToast('يرجى كتابة نص الرسالة');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSharedLetterOnServer({
        recipientName: recipientName.trim(),
        senderName: senderName.trim(),
        message: message.trim(),
        envelopeDesign,
        letterDesign,
        backgroundId,
        fontId,
        signature: signature.trim() || senderName.trim(),
        imageDataUrl,
        openingAt: computedOpeningAt,
        expiresAt: computedExpiresAt,
        accessCode: accessCode.trim() || undefined,
      });

      const record: SentLetterRecord = {
        id: created.id,
        shareToken: created.shareToken,
        manageToken: created.manageToken,
        sharePath: created.sharePath,
        recipientName: recipientName.trim(),
        senderName: senderName.trim(),
        envelopeDesign,
        letterDesign,
        backgroundId,
        fontId,
        openingAt: created.envelope.openingAt,
        expiresAt: created.envelope.expiresAt,
        hasPasscode: created.envelope.requiresPasscode,
        createdAt: created.createdAt,
        revokedAt: null,
        lastKnownStatus: created.envelope.isLockedByDate ? 'scheduled' : 'active',
      };

      onAddSentLetter(record);
      setCreatedResult(record);
      onToast('تم إنشاء رابط الرسالة الخاص بنجاح');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'تعذر إنشاء رابط الرسالة');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUrl = async (record: SentLetterRecord) => {
    const fullUrl = `${window.location.origin}${record.sharePath}`;
    const ok = await copyShareLink(fullUrl);
    if (ok) {
      setCopiedToken(record.shareToken);
      window.setTimeout(() => setCopiedToken(null), 2000);
      onToast('تم نسخ رابط الرسالة الخاص');
    }
  };

  const handleNativeShare = async (record: SentLetterRecord) => {
    const fullUrl = `${window.location.origin}${record.sharePath}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `رسالة إلى ${record.recipientName}`,
          text: `هناك رسالة لك من ${record.senderName || 'محب لك'} عبر تطبيق رسالة`,
          url: fullUrl,
        });
        return;
      } catch {
        // user cancelled or unavailable -> fallback to copy
      }
    }
    await handleCopyUrl(record);
  };

  const handleRevoke = async (record: SentLetterRecord) => {
    setBusyToken(record.shareToken);
    try {
      const res = await revokeSharedLetterOnServer(record.shareToken, record.manageToken);
      onUpdateSentLetter(record.shareToken, {
        revokedAt: res.revokedAt,
        lastKnownStatus: 'revoked',
      });
      if (createdResult?.shareToken === record.shareToken) {
        setCreatedResult((prev) =>
          prev ? { ...prev, revokedAt: res.revokedAt, lastKnownStatus: 'revoked' } : prev
        );
      }
      onToast('تم إلغاء الرابط وإيقاف الوصول إليه نهائياً');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'تعذر إلغاء الرابط');
    } finally {
      setBusyToken(null);
    }
  };

  const handleRefreshStatus = async (record: SentLetterRecord) => {
    setBusyToken(record.shareToken);
    try {
      const res = await fetchManageStatusFromServer(record.shareToken, record.manageToken);
      onUpdateSentLetter(record.shareToken, {
        revokedAt: res.revokedAt,
        openingAt: res.openingAt,
        expiresAt: res.expiresAt,
        lastKnownStatus: res.status,
      });
      onToast('تم تحديث حالة الرابط من الخادم');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'تعذر التحقق من الحالة');
    } finally {
      setBusyToken(null);
    }
  };

  const previewBg = getLetterBackground(backgroundId);

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="pb-5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            أرسل رسالة لشخص عزيز
          </h2>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">
            صمّم ظرفاً شخصياً ورسالة أنيقة برابط خاص غير قابل للتخمين؛ يفتحها المستلم بدون الحاجة إلى حساب.
          </p>
        </div>
      </div>

      {/* Just-Created Share Link Banner */}
      {createdResult && (
        <div className="bg-ivory border border-brass/50 rounded-2xl p-5 flex flex-col gap-4 print-elevation animate-view-in">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-brass-text mb-1">
                الرسالة جاهزة للمشاركة
              </div>
              <h3 className="font-display text-xl font-bold text-ink">
                ظرف خاص إلى {createdResult.recipientName}
              </h3>
              <p className="text-xs text-ink-soft mt-0.5">
                الرابط خاص ومفهرَس لمنع الظهور في محركات البحث، ويمكنك إلغاؤه في أي وقت.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatedResult(null)}
              aria-label="إغلاق التنبيه"
              className="w-8 h-8 rounded-[8px] hover:bg-canvas text-ink-muted flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div
              dir="ltr"
              className="flex-1 bg-canvas border border-line rounded-[8px] px-3 py-2.5 text-xs text-ink truncate font-mono"
            >
              {`${window.location.origin}${createdResult.sharePath}`}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyUrl(createdResult)}
                className="h-10 px-3.5 rounded-[8px] bg-cta-bg text-cta-fg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedToken === createdResult.shareToken ? (
                  <Check className="w-3.5 h-3.5 text-brass-light" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-brass-light" />
                )}
                <span>{copiedToken === createdResult.shareToken ? 'تم النسخ' : 'نسخ الرابط'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleNativeShare(createdResult)}
                className="h-10 px-3.5 rounded-[8px] bg-canvas border border-line hover:border-brass text-xs font-semibold text-ink flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-brass-text" />
                <span>مشاركة</span>
              </button>

              <button
                type="button"
                onClick={() => setQrModalRecord(createdResult)}
                className="h-10 px-3 rounded-[8px] bg-canvas border border-line hover:border-brass text-xs font-semibold text-ink flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-brass-text" />
                <span>رمز QR</span>
              </button>

              <button
                type="button"
                onClick={() => onPreviewSharedToken(createdResult.shareToken)}
                className="h-10 px-3.5 rounded-[8px] bg-canvas border border-line hover:border-brass text-xs font-semibold text-brass-text flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>معاينة تجربة المستلم</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Split Composer + Live Envelope/Letter Preview */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left/Right Controls Column */}
        <div className="lg:col-span-6 bg-ivory border border-line rounded-2xl p-5 flex flex-col gap-5">
          {/* Names */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-2">اسم المستلم *</label>
              <input
                type="text"
                required
                maxLength={80}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="مثلاً: سارة، أخي عمر..."
                className="bg-canvas border border-line focus:border-brass rounded-[8px] px-3 py-2.5 text-sm text-ink outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-2">اسم المرسل</label>
              <input
                type="text"
                maxLength={80}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="اسمك أو لقبك"
                className="bg-canvas border border-line focus:border-brass rounded-[8px] px-3 py-2.5 text-sm text-ink outline-none"
              />
            </div>
          </div>

          {/* Message Body */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-ink-2">نص الرسالة *</label>
              <span className="text-[11px] text-ink-muted tabular-nums">
                {message.length} / 6000
              </span>
            </div>
            <textarea
              required
              rows={5}
              maxLength={6000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب كلماتك الدافئة التي تود أن تترك أثراً جميلاً في قلبه..."
              className="w-full bg-canvas border border-line focus:border-brass rounded-xl p-3.5 text-sm leading-relaxed text-ink outline-none resize-y"
            />
          </div>

          {/* Signature & Optional Image */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-ink-2">التوقيع الختامي</label>
              <input
                type="text"
                maxLength={80}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="مثلاً: أخوك المحب، صديقك..."
                className="bg-canvas border border-line focus:border-brass rounded-[8px] px-3 py-2.5 text-sm text-ink outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="flex-1 h-[42px] px-3 rounded-[8px] border border-dashed border-brass/50 text-xs font-medium text-brass-text flex items-center justify-center gap-1.5 cursor-pointer hover:bg-canvas">
                <ImagePlus className="w-4 h-4" />
                <span>{imageDataUrl ? 'تغيير الصورة المرفقة' : 'إرفاق صورة (اختياري)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {imageDataUrl && (
                <button
                  type="button"
                  onClick={() => setImageDataUrl(undefined)}
                  className="h-[42px] px-2.5 rounded-[8px] text-xs text-crimson hover:bg-crimson/10 cursor-pointer"
                >
                  حذف
                </button>
              )}
            </div>
          </div>

          {/* Envelope Design */}
          <div className="flex flex-col gap-2 pt-2 border-t border-line">
            <span className="text-xs font-semibold text-ink-2">تصميم الظرف</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ENVELOPE_DESIGNS.map((d) => {
                const active = envelopeDesign === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setEnvelopeDesign(d.id);
                      setPreviewMode('envelope');
                    }}
                    className={`p-2.5 rounded-[8px] border text-right flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'border-brass bg-canvas font-semibold text-ink'
                        : 'border-line bg-ivory text-ink-2 hover:border-brass/60'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border shrink-0"
                      style={{ backgroundColor: d.outerBg, borderColor: d.sealBg }}
                    />
                    <span className="text-xs truncate">{d.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Letter Design, Background, Font */}
          <div className="flex flex-col gap-3 pt-2 border-t border-line">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-ink-2">تصميم ورقة الرسالة</span>
              <div className="flex flex-wrap gap-1.5">
                {LETTER_PAPER_DESIGNS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setLetterDesign(p.id);
                      setPreviewMode('letter');
                    }}
                    className={`h-8 px-3 rounded-[8px] text-xs border cursor-pointer ${
                      letterDesign === p.id
                        ? 'bg-cta-bg border-cta-bg text-cta-fg font-semibold'
                        : 'bg-canvas border-line text-ink-2 hover:border-brass'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-2">الخلفية</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {LETTER_BACKGROUNDS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setBackgroundId(b.id);
                        setPreviewMode('letter');
                      }}
                      className={`py-1.5 px-2 rounded-[8px] border text-[11px] flex items-center gap-1.5 cursor-pointer ${
                        backgroundId === b.id
                          ? 'border-brass bg-canvas font-semibold text-ink'
                          : 'border-line bg-ivory text-ink-2'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border shrink-0"
                        style={{ backgroundColor: b.paperBg, borderColor: b.accentColor }}
                      />
                      <span className="truncate">{b.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-2">خط الرسالة</label>
                <select
                  value={fontId}
                  onChange={(e) => {
                    setFontId(e.target.value as LetterFontId);
                    setPreviewMode('letter');
                  }}
                  className="bg-canvas border border-line focus:border-brass rounded-[8px] px-3 py-2 text-xs text-ink outline-none"
                >
                  {LETTER_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Optional Security & Dates */}
          <div className="flex flex-col gap-3 pt-2 border-t border-line">
            <span className="text-xs font-semibold text-ink-2">
              خيارات الخصوصية والصلاحية (اختياري)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-ink-muted flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5 text-brass-text" />
                  <span>موعد السماح بفتحها</span>
                </label>
                <input
                  type="date"
                  min={toDateKey(new Date())}
                  value={openingAtInput}
                  onChange={(e) => setOpeningAtInput(e.target.value)}
                  className="bg-canvas border border-line rounded-[8px] px-3 py-2 text-xs text-ink tabular-nums outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-ink-muted flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-brass-text" />
                  <span>رمز وصول خاص للفتح</span>
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="مثلاً: تاريخ مميز أو كلمة سر"
                  className="bg-canvas border border-line rounded-[8px] px-3 py-2 text-xs text-ink outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-ink-muted">صلاحية الرابط</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'none', label: 'بدون انتهاء' },
                    { id: '7d', label: '7 أيام' },
                    { id: '30d', label: '30 يوماً' },
                    { id: '90d', label: '3 أشهر' },
                    { id: 'custom', label: 'تاريخ مخصص' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setExpiryOption(opt.id)}
                    className={`h-8 px-3 rounded-[8px] text-xs border cursor-pointer ${
                      expiryOption === opt.id
                        ? 'bg-cta-bg border-cta-bg text-cta-fg font-semibold'
                        : 'bg-canvas border-line text-ink-2'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {expiryOption === 'custom' && (
                <input
                  type="date"
                  min={toDateKey(new Date(Date.now() + 86400_000))}
                  value={customExpiryDate}
                  onChange={(e) => setCustomExpiryDate(e.target.value)}
                  className="bg-canvas border border-line rounded-[8px] px-3 py-2 text-xs text-ink tabular-nums outline-none w-full sm:w-56"
                />
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] py-2.5 px-4 rounded-[8px] bg-cta-bg hover:bg-cta-hover disabled:opacity-60 text-cta-fg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4 text-brass-light" />
            <span>{submitting ? 'جارٍ إنشاء الرابط الآمن...' : 'إنشاء رابط الرسالة الخاص'}</span>
          </button>
        </div>

        {/* Live Interactive Preview Column */}
        <div className="lg:col-span-6 flex flex-col gap-3 lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink-2">معاينة حية لتجربة المستلم</span>
            <div className="inline-flex items-center gap-1 p-1 bg-linen rounded-[10px] border border-line">
              <button
                type="button"
                onClick={() => setPreviewMode('envelope')}
                className={`h-8 px-3 rounded-[8px] text-xs font-medium cursor-pointer ${
                  previewMode === 'envelope'
                    ? 'bg-ivory text-ink font-semibold shadow-[var(--shadow-xs)]'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                الظرف المختوم
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('letter')}
                className={`h-8 px-3 rounded-[8px] text-xs font-medium cursor-pointer ${
                  previewMode === 'letter'
                    ? 'bg-ivory text-ink font-semibold shadow-[var(--shadow-xs)]'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                الرسالة المفتوحة
              </button>
            </div>
          </div>

          <div
            className="rounded-2xl p-5 sm:p-8 border border-line transition-colors min-h-[380px] flex flex-col items-center justify-center"
            style={{ background: previewBg.pageBg }}
          >
            {previewMode === 'envelope' ? (
              <div className="w-full max-w-md flex flex-col items-center gap-4">
                <div
                  className="text-center"
                  style={{ color: previewBg.textColor }}
                >
                  <div className="font-display text-2xl sm:text-3xl font-bold">
                    هناك رسالة لك
                  </div>
                  <div className="text-xs mt-1" style={{ color: previewBg.mutedColor }}>
                    إلى {recipientName.trim() || 'اسم المستلم'}
                  </div>
                </div>

                <DigitalEnvelope
                  designId={envelopeDesign}
                  recipientName={recipientName.trim() || 'شخص عزيز'}
                  senderName={senderName.trim() || undefined}
                  subtitle={
                    openingAtInput
                      ? `تُفتح في ${formatArabicDateFriendly(openingAtInput)}`
                      : accessCode.trim()
                        ? 'محمية برمز وصول'
                        : 'اضغط لفتح الظرف'
                  }
                  isLocked={Boolean(accessCode.trim() || openingAtInput)}
                  ctaLabel="افتح الرسالة"
                  onClick={() => setPreviewMode('letter')}
                />
              </div>
            ) : (
              <div className="w-full">
                <LetterStationeryCard
                  recipientName={recipientName.trim() || 'شخص عزيز'}
                  senderName={senderName.trim()}
                  message={message}
                  envelopeDesign={envelopeDesign}
                  letterDesign={letterDesign}
                  backgroundId={backgroundId}
                  fontId={fontId}
                  signature={signature.trim() || senderName.trim()}
                  imageDataUrl={imageDataUrl}
                />
              </div>
            )}
          </div>
        </div>
      </form>

      {/* Sent Letters Link Management Section */}
      <div className="pt-4 border-t border-line flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold text-ink">
              الروابط المرسلة وإدارتها ({sentLetters.length})
            </h3>
            <p className="text-xs text-ink-soft">
              يمكنك نسخ الرابط أو معاينته أو إلغاء صلاحيته في أي وقت من الخادم مباشرة.
            </p>
          </div>
        </div>

        {sentLetters.length === 0 ? (
          <div className="py-10 text-center bg-ivory border border-line rounded-2xl text-ink-muted">
            <Mail className="w-7 h-7 mx-auto mb-2 text-brass/65" strokeWidth={1.5} />
            <p className="text-sm font-semibold text-ink mb-1">لم ترسل أي رسالة بعد</p>
            <p className="text-xs">ستظهر هنا كل الرسائل التي أنشأت لها رابطاً لإدارتها لاحقاً.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sentLetters.map((item) => {
              const status = item.revokedAt
                ? 'revoked'
                : item.expiresAt && Date.now() > Date.parse(item.expiresAt)
                  ? 'expired'
                  : item.openingAt && Date.now() < Date.parse(item.openingAt)
                    ? 'scheduled'
                    : item.lastKnownStatus || 'active';

              const statusText =
                status === 'revoked'
                  ? 'رابط ملغى'
                  : status === 'expired'
                    ? 'منتهي الصلاحية'
                    : status === 'scheduled'
                      ? 'مجدول للفتح لاحقاً'
                      : 'نشط ومهيأ للفتح';

              return (
                <div
                  key={item.shareToken}
                  className="bg-ivory border border-line rounded-2xl p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-ink-muted mb-0.5">
                        <span
                          className={`font-semibold ${
                            status === 'revoked' || status === 'expired'
                              ? 'text-crimson'
                              : 'text-brass-text'
                          }`}
                        >
                          {statusText}
                        </span>
                        {item.hasPasscode && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>محمي برمز</span>
                          </>
                        )}
                      </div>
                      <h4 className="font-display text-lg font-bold text-ink truncate">
                        إلى {item.recipientName}
                      </h4>
                      <div className="text-[11px] text-ink-muted tabular-nums">
                        أُنشئت في {formatArabicDateFriendly(item.createdAt)}
                        {item.expiresAt ? ` · تنتهي في ${formatArabicDateFriendly(item.expiresAt)}` : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busyToken === item.shareToken}
                      onClick={() => void handleRefreshStatus(item)}
                      aria-label="تحديث حالة الرابط"
                      title="تحديث الحالة من الخادم"
                      className="w-8 h-8 rounded-[8px] hover:bg-canvas text-ink-muted hover:text-ink flex items-center justify-center cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          busyToken === item.shareToken ? 'animate-spin' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {status !== 'revoked' && status !== 'expired' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleCopyUrl(item)}
                            className="h-8 px-3 rounded-[8px] bg-canvas border border-line hover:border-brass text-xs font-medium text-ink flex items-center gap-1 cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5 text-brass-text" />
                            <span>
                              {copiedToken === item.shareToken ? 'تم النسخ' : 'نسخ الرابط'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setQrModalRecord(item)}
                            className="h-8 px-2.5 rounded-[8px] bg-canvas border border-line hover:border-brass text-xs text-ink-2 flex items-center gap-1 cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onPreviewSharedToken(item.shareToken)}
                            className="h-8 px-3 rounded-[8px] bg-canvas border border-line hover:border-brass text-xs font-medium text-brass-text flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>معاينة</span>
                          </button>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {status !== 'revoked' && (
                        <button
                          type="button"
                          disabled={busyToken === item.shareToken}
                          onClick={() => void handleRevoke(item)}
                          className="h-8 px-3 rounded-[8px] border border-crimson/40 text-crimson hover:bg-crimson/10 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>إلغاء الرابط</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveSentLetter(item.shareToken);
                          onToast('تمت إزالة السجل من قائمتك');
                        }}
                        aria-label="حذف من القائمة"
                        className="w-8 h-8 rounded-[8px] hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* QR Code Modal */}
      {qrModalRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="رمز الاستجابة السريعة للرسالة"
          className="fixed inset-0 z-[80] bg-scrim backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQrModalRecord(null);
          }}
        >
          <div className="bg-ivory border border-line rounded-2xl p-6 w-full max-w-sm shadow-[var(--shadow-dialog)] flex flex-col items-center gap-4 text-center">
            <div className="w-full flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-ink">
                رمز QR — إلى {qrModalRecord.recipientName}
              </h3>
              <button
                type="button"
                onClick={() => setQrModalRecord(null)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-[8px] hover:bg-canvas text-ink-muted flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="رمز QR لرابط الرسالة"
                className="w-52 h-52 rounded-xl border border-line bg-white p-2"
              />
            ) : (
              <div className="w-52 h-52 rounded-xl border border-line bg-canvas flex items-center justify-center text-xs text-ink-muted">
                جارٍ توليد الرمز...
              </div>
            )}
            <p className="text-xs text-ink-soft">
              امسح الرمز بكاميرا الهاتف لفتح الظرف مباشرة دون الحاجة لتسجيل الدخول.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
