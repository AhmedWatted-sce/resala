import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  BookOpen,
  Eraser,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Mic,
  MicOff,
  Quote,
  Radio,
  RotateCcw,
  Square,
  Star,
  Tag,
  Trash2,
  Underline,
  Volume2,
  X,
} from 'lucide-react';
import { getTodayKey, QUOTES_DATA } from '../data/quotes';
import { JournalAudioNote, JournalDraft, JournalEntry, QuoteItem } from '../types';
import {
  htmlToPlainText,
  JOURNAL_DRAFT_KEY,
  normalizeJournalTag,
  parseJournalDraft,
  plainTextToHtml,
  sanitizeJournalHtml,
  SUGGESTED_JOURNAL_TAGS,
} from '../utils/journalEngine';
import { compressImageFile } from '../utils/media';
import { normalizeArabic } from '../utils/quoteEngine';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export interface JournalComposerModalProps {
  open: boolean;
  editingEntry: JournalEntry | null;
  initialDateKey?: string;
  initialLinkedQuoteId?: string;
  memoryContext?: { entryId: string; title: string; dateKey: string } | null;
  likedIds: string[];
  existingTags: string[];
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    title: string;
    body: string;
    bodyHtml: string;
    entryDateKey: string;
    tags: string[];
    isFavorite: boolean;
    linkedQuoteId?: string;
    memoryRefId?: string;
    mediaDataUrls: string[];
    audioNotes: JournalAudioNote[];
  }) => void;
  onToast: (msg: string) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const JournalComposerModal: React.FC<JournalComposerModalProps> = ({
  open,
  editingEntry,
  initialDateKey,
  initialLinkedQuoteId,
  memoryContext,
  likedIds,
  existingTags,
  onClose,
  onSave,
  onToast,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [entryDateKey, setEntryDateKey] = useState(() => getTodayKey());
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [linkedQuoteId, setLinkedQuoteId] = useState<string | undefined>(undefined);
  const [memoryRefId, setMemoryRefId] = useState<string | undefined>(undefined);
  const [mediaDataUrls, setMediaDataUrls] = useState<string[]>([]);
  const [audioNotes, setAudioNotes] = useState<JournalAudioNote[]>([]);
  const [draftStatus, setDraftStatus] = useState<'idle' | 'saving' | 'saved' | 'restored'>('idle');

  // Linked quote picker popover
  const [quotePickerOpen, setQuotePickerOpen] = useState(false);
  const [quoteSearch, setQuoteSearch] = useState('');

  // Audio recording state
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingSecondsRef = useRef(0);

  // Arabic speech-to-text state
  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);
  const [isDictating, setIsDictating] = useState(false);
  const [interimSpeech, setInterimSpeech] = useState('');
  const speechRecRef = useRef<SpeechRecognitionInstance | null>(null);

  // Rich text editor ref
  const editorRef = useRef<HTMLDivElement | null>(null);
  const initializedForKeyRef = useRef<string | null>(null);

  // Initialize fields & restore draft when modal opens
  useEffect(() => {
    if (!open) {
      initializedForKeyRef.current = null;
      return;
    }

    const sessionKey = editingEntry
      ? `edit:${editingEntry.id}`
      : `new:${initialDateKey || ''}:${initialLinkedQuoteId || ''}:${memoryContext?.entryId || ''}`;
    if (initializedForKeyRef.current === sessionKey) return;
    initializedForKeyRef.current = sessionKey;

    let savedDraft: JournalDraft | null = null;
    try {
      const raw = localStorage.getItem(JOURNAL_DRAFT_KEY);
      if (raw) savedDraft = parseJournalDraft(JSON.parse(raw));
    } catch {
      savedDraft = null;
    }

    if (editingEntry) {
      const matchesDraft =
        savedDraft && savedDraft.mode === 'edit' && savedDraft.entryId === editingEntry.id;
      const initialHtml = editingEntry.bodyHtml
        ? sanitizeJournalHtml(editingEntry.bodyHtml)
        : plainTextToHtml(editingEntry.body);

      if (matchesDraft && savedDraft) {
        setTitle(savedDraft.title);
        setBody(savedDraft.body);
        setBodyHtml(savedDraft.bodyHtml);
        setEntryDateKey(savedDraft.entryDateKey);
        setTags(savedDraft.tags);
        setIsFavorite(savedDraft.isFavorite);
        setLinkedQuoteId(savedDraft.linkedQuoteId);
        setMemoryRefId(savedDraft.memoryRefId);
        setMediaDataUrls(savedDraft.mediaDataUrls);
        setAudioNotes(savedDraft.audioNotes);
        setDraftStatus('restored');
        window.setTimeout(() => {
          if (editorRef.current) editorRef.current.innerHTML = savedDraft!.bodyHtml || '';
        }, 0);
      } else {
        setTitle(editingEntry.title);
        setBody(editingEntry.body);
        setBodyHtml(initialHtml);
        setEntryDateKey(editingEntry.entryDateKey);
        setTags(editingEntry.tags || []);
        setIsFavorite(Boolean(editingEntry.isFavorite));
        setLinkedQuoteId(editingEntry.linkedQuoteId);
        setMemoryRefId(editingEntry.memoryRefId);
        setMediaDataUrls(editingEntry.mediaDataUrls || []);
        setAudioNotes(editingEntry.audioNotes || []);
        setDraftStatus('idle');
        window.setTimeout(() => {
          if (editorRef.current) editorRef.current.innerHTML = initialHtml;
        }, 0);
      }
    } else {
      const canRestoreNewDraft =
        savedDraft &&
        savedDraft.mode === 'new' &&
        !initialLinkedQuoteId &&
        !memoryContext &&
        (!initialDateKey || savedDraft.entryDateKey === initialDateKey);

      if (canRestoreNewDraft && savedDraft) {
        setTitle(savedDraft.title);
        setBody(savedDraft.body);
        setBodyHtml(savedDraft.bodyHtml);
        setEntryDateKey(savedDraft.entryDateKey);
        setTags(savedDraft.tags);
        setIsFavorite(savedDraft.isFavorite);
        setLinkedQuoteId(savedDraft.linkedQuoteId);
        setMemoryRefId(savedDraft.memoryRefId);
        setMediaDataUrls(savedDraft.mediaDataUrls);
        setAudioNotes(savedDraft.audioNotes);
        setDraftStatus('restored');
        window.setTimeout(() => {
          if (editorRef.current) editorRef.current.innerHTML = savedDraft!.bodyHtml || '';
        }, 0);
      } else {
        const defaultTitle = memoryContext
          ? `تأمل حول ذكرى: ${memoryContext.title || memoryContext.dateKey}`
          : '';
        setTitle(defaultTitle);
        setBody('');
        setBodyHtml('');
        setEntryDateKey(initialDateKey || getTodayKey());
        setTags([]);
        setIsFavorite(false);
        setLinkedQuoteId(initialLinkedQuoteId);
        setMemoryRefId(memoryContext?.entryId);
        setMediaDataUrls([]);
        setAudioNotes([]);
        setDraftStatus('idle');
        window.setTimeout(() => {
          if (editorRef.current) editorRef.current.innerHTML = '';
        }, 0);
      }
    }
    setTagInput('');
    setQuotePickerOpen(false);
    setQuoteSearch('');
  }, [open, editingEntry, initialDateKey, initialLinkedQuoteId, memoryContext]);

  // Cleanup active mic/speech streams when modal closes
  useEffect(() => {
    if (open) return;
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    setIsDictating(false);
    setInterimSpeech('');

    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecordingAudio(false);
    setRecordingSec(0);
  }, [open]);

  // Automatic Draft Saving (debounced 400ms)
  useEffect(() => {
    if (!open) return;
    const hasContent =
      title.trim().length > 0 ||
      body.trim().length > 0 ||
      mediaDataUrls.length > 0 ||
      audioNotes.length > 0;
    if (!hasContent) return;

    setDraftStatus((prev) => (prev === 'restored' ? 'restored' : 'saving'));
    const timer = window.setTimeout(() => {
      try {
        const draft: JournalDraft = {
          mode: editingEntry ? 'edit' : 'new',
          entryId: editingEntry?.id,
          title,
          body,
          bodyHtml,
          tags,
          isFavorite,
          linkedQuoteId,
          memoryRefId,
          mediaDataUrls,
          audioNotes,
          entryDateKey,
          updatedAt: new Date().toISOString(),
        };
        localStorage.setItem(JOURNAL_DRAFT_KEY, JSON.stringify(draft));
        setDraftStatus('saved');
      } catch {
        // ignore storage quota
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    open,
    editingEntry,
    title,
    body,
    bodyHtml,
    tags,
    isFavorite,
    linkedQuoteId,
    memoryRefId,
    mediaDataUrls,
    audioNotes,
    entryDateKey,
  ]);

  const syncEditorContent = () => {
    const el = editorRef.current;
    if (!el) return;
    const cleanHtml = sanitizeJournalHtml(el.innerHTML);
    const plain = htmlToPlainText(cleanHtml);
    setBodyHtml(cleanHtml);
    setBody(plain);
  };

  const applyRichCommand = (command: string, value?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand(command, false, value);
    } catch {
      // ignore unsupported execCommand
    }
    syncEditorContent();
  };

  const applyHighlight = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      const mark = document.createElement('mark');
      try {
        range.surroundContents(mark);
      } catch {
        document.execCommand('hiliteColor', false, '#f2e2b8');
      }
    } else {
      document.execCommand('bold', false);
    }
    syncEditorContent();
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(JOURNAL_DRAFT_KEY);
    } catch {
      // ignore
    }
    setTitle('');
    setBody('');
    setBodyHtml('');
    setTags([]);
    setIsFavorite(false);
    setLinkedQuoteId(undefined);
    setMediaDataUrls([]);
    setAudioNotes([]);
    setDraftStatus('idle');
    if (editorRef.current) editorRef.current.innerHTML = '';
    onToast('تم مسح المسودة');
  };

  const handleAddTag = (raw: string) => {
    const clean = normalizeJournalTag(raw);
    if (!clean) return;
    if (tags.includes(clean)) {
      setTagInput('');
      return;
    }
    setTags((prev) => [...prev, clean].slice(0, 10));
    setTagInput('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = 6 - mediaDataUrls.length;
    if (remaining <= 0) {
      onToast('الحد الأقصى 6 صور لكل خاطرة');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await Promise.all(
        files.slice(0, remaining).map((f) => compressImageFile(f, 1080, 0.8))
      );
      setMediaDataUrls((prev) => [...prev, ...compressed]);
    } catch {
      onToast('تعذر إرفاق الصورة');
    }
    e.target.value = '';
  };

  // Real Voice Recording (MediaRecorder)
  const toggleAudioRecording = async () => {
    if (isRecordingAudio) {
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecordingAudio(false);
      return;
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || typeof MediaRecorder === 'undefined') {
      onToast('التسجيل الصوتي غير مدعوم في هذا المتصفح');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      recordingChunksRef.current = [];
      recordingSecondsRef.current = 0;
      setRecordingSec(0);

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordingChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(recordingChunksRef.current, { type: mimeType });
        const duration = Math.max(1, recordingSecondsRef.current);
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        if (blob.size > 0) {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') {
              const note: JournalAudioNote = {
                id: `aud-${Date.now()}`,
                dataUrl: reader.result,
                mimeType,
                durationSec: duration,
                createdAt: new Date().toISOString(),
                label: `تسجيل صوتي (${formatDuration(duration)})`,
              };
              setAudioNotes((prev) => [...prev, note]);
              onToast('تم حفظ التسجيل الصوتي داخل الخاطرة');
            }
          };
          reader.readAsDataURL(blob);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingAudio(true);
      recordingTimerRef.current = window.setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSec(recordingSecondsRef.current);
      }, 1000);
    } catch {
      onToast('تعذر الوصول إلى الميكروفون. تحقق من أذونات المتصفح');
    }
  };

  // Arabic Speech-to-Text (Web Speech API)
  const toggleSpeechToText = () => {
    if (isDictating) {
      if (speechRecRef.current) {
        try {
          speechRecRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsDictating(false);
      setInterimSpeech('');
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      onToast('الإملاء الصوتي بالعربية غير مدعوم في هذا المتصفح');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'ar-SA';
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let interim = '';
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const transcript = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalChunk += `${transcript} `;
          } else {
            interim += transcript;
          }
        }
        setInterimSpeech(interim);

        if (finalChunk.trim() && editorRef.current) {
          const currentPlain = htmlToPlainText(editorRef.current.innerHTML);
          const nextText = currentPlain
            ? `${currentPlain} ${finalChunk.trim()}`
            : finalChunk.trim();
          const nextHtml = plainTextToHtml(nextText);
          editorRef.current.innerHTML = nextHtml;
          syncEditorContent();
        }
      };

      rec.onerror = () => {
        setIsDictating(false);
        setInterimSpeech('');
        onToast('توقف الإملاء الصوتي، تحقق من إذن الميكروفون');
      };

      rec.onend = () => {
        setIsDictating(false);
        setInterimSpeech('');
      };

      speechRecRef.current = rec;
      rec.start();
      setIsDictating(true);
    } catch {
      onToast('تعذر بدء الإملاء الصوتي');
    }
  };

  const linkedQuote: QuoteItem | undefined = useMemo(
    () => (linkedQuoteId ? QUOTES_DATA.find((q) => q.id === linkedQuoteId) : undefined),
    [linkedQuoteId]
  );

  const filteredLinkQuotes = useMemo(() => {
    const qNorm = normalizeArabic(quoteSearch);
    const likedSet = new Set(likedIds);
    const base = [...QUOTES_DATA].sort((a, b) => {
      const aLiked = likedSet.has(a.id) ? 1 : 0;
      const bLiked = likedSet.has(b.id) ? 1 : 0;
      return bLiked - aLiked;
    });
    if (!qNorm) return base.slice(0, 12);
    return base
      .filter((item) =>
        normalizeArabic(`${item.title} ${item.text} ${item.category} ${item.author || ''}`).includes(
          qNorm
        )
      )
      .slice(0, 16);
  }, [quoteSearch, likedIds]);

  const quickTagSuggestions = useMemo(() => {
    const merged = Array.from(new Set([...existingTags, ...SUGGESTED_JOURNAL_TAGS]));
    return merged.filter((t) => !tags.includes(t)).slice(0, 8);
  }, [existingTags, tags]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const elHtml = editorRef.current ? sanitizeJournalHtml(editorRef.current.innerHTML) : bodyHtml;
    const plain = htmlToPlainText(elHtml) || body.trim();
    if (!plain && !title.trim() && mediaDataUrls.length === 0 && audioNotes.length === 0) {
      onToast('اكتب عنواناً أو نصاً أو أرفق صوتاً/صورة للخاطرة');
      return;
    }

    try {
      localStorage.removeItem(JOURNAL_DRAFT_KEY);
    } catch {
      // ignore
    }

    onSave({
      id: editingEntry?.id,
      title: title.trim(),
      body: plain,
      bodyHtml: elHtml || plainTextToHtml(plain),
      entryDateKey,
      tags,
      isFavorite,
      linkedQuoteId,
      memoryRefId,
      mediaDataUrls,
      audioNotes,
    });
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingEntry ? 'تعديل الخاطرة' : 'كتابة خاطرة جديدة'}
      className="fixed inset-0 z-[75] bg-scrim backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-ivory border border-line rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-2xl pb-safe sm:pb-6 relative shadow-[var(--shadow-dialog)] flex flex-col gap-3.5 max-h-[92dvh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
          <div className="min-w-0">
            <h3 className="font-display text-2xl font-bold text-ink leading-tight">
              {editingEntry ? 'تعديل الخاطرة' : 'خاطرة جديدة'}
            </h3>
            <div className="flex items-center gap-2 text-[11px] text-ink-muted mt-0.5">
              <span>محفوظة بخصوصية على جهازك</span>
              {draftStatus !== 'idle' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-brass-text font-medium">
                    {draftStatus === 'saving'
                      ? 'يتم الحفظ التلقائي...'
                      : draftStatus === 'restored'
                      ? 'تمت استعادة المسودة غير المحفوظة'
                      : 'تم حفظ المسودة تلقائياً'}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {draftStatus !== 'idle' && (
              <button
                type="button"
                onClick={handleDiscardDraft}
                title="مسح المسودة"
                className="h-8 px-2.5 rounded-lg border border-line hover:border-crimson/50 text-[11px] text-ink-soft hover:text-crimson flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>مسح المسودة</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsFavorite((prev) => !prev)}
              aria-label={isFavorite ? 'إزالة من الخواطر المفضلة' : 'إضافة إلى الخواطر المفضلة'}
              title={isFavorite ? 'خاطرة مفضلة' : 'تفضيل الخاطرة'}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                isFavorite
                  ? 'bg-canvas border-brass text-brass-text'
                  : 'bg-canvas border-line text-ink-soft hover:text-ink'
              }`}
            >
              <Star className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="w-9 h-9 rounded-lg hover:bg-canvas text-ink-2 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Memory Follow-up Context */}
        {memoryContext && (
          <div className="px-3.5 py-2.5 rounded-xl bg-canvas border border-line flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="text-brass-text font-semibold">إضافة تأمل على ذكرى </span>
              <span className="text-ink-2 truncate">
                «{memoryContext.title || memoryContext.dateKey}»
              </span>
            </div>
          </div>
        )}

        {/* Title & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان الخاطرة (اختياري)"
            className="bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none"
          />
          <input
            type="date"
            aria-label="تاريخ الخاطرة"
            value={entryDateKey}
            onChange={(e) => setEntryDateKey(e.target.value)}
            className="bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-lg px-3 py-2.5 text-xs text-ink tabular-nums outline-none"
          />
        </div>

        {/* Rich Text Toolbar + Voice & Dictation Actions */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-canvas border border-line rounded-xl px-2.5 py-1.5">
            <div className="flex flex-wrap items-center gap-0.5" role="toolbar" aria-label="تنسيق النص">
              {[
                { label: 'عريض', icon: Bold, action: () => applyRichCommand('bold') },
                { label: 'مائل', icon: Italic, action: () => applyRichCommand('italic') },
                { label: 'تسطير', icon: Underline, action: () => applyRichCommand('underline') },
                { label: 'عنوان فرعي', icon: Heading3, action: () => applyRichCommand('formatBlock', 'h3') },
                { label: 'قائمة نقطية', icon: List, action: () => applyRichCommand('insertUnorderedList') },
                { label: 'قائمة مرقمة', icon: ListOrdered, action: () => applyRichCommand('insertOrderedList') },
                { label: 'اقتباس', icon: Quote, action: () => applyRichCommand('formatBlock', 'blockquote') },
                { label: 'تمييز النص', icon: Highlighter, action: applyHighlight },
                { label: 'مسح التنسيق', icon: Eraser, action: () => applyRichCommand('removeFormat') },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={btn.action}
                    title={btn.label}
                    aria-label={btn.label}
                    className="w-8 h-8 rounded-lg hover:bg-ivory text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {/* Arabic Speech-to-Text */}
              <button
                type="button"
                onClick={toggleSpeechToText}
                title={
                  speechSupported
                    ? isDictating
                      ? 'إيقاف الإملاء الصوتي'
                      : 'إملاء صوتي بالعربية'
                    : 'الإملاء الصوتي غير مدعوم في هذا المتصفح'
                }
                aria-label="الإملاء الصوتي بالعربية"
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  isDictating
                    ? 'bg-crimson/15 border-crimson text-crimson'
                    : speechSupported
                    ? 'bg-ivory border-line hover:border-brass text-ink-2 hover:text-ink'
                    : 'bg-ivory/60 border-line text-ink-muted'
                }`}
              >
                {isDictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{isDictating ? 'إيقاف الإملاء' : 'إملاء عربي'}</span>
              </button>

              {/* Real Voice Recording */}
              <button
                type="button"
                onClick={toggleAudioRecording}
                title={isRecordingAudio ? 'إيقاف وحفظ التسجيل' : 'تسجيل ملاحظة صوتية'}
                aria-label={isRecordingAudio ? 'إيقاف التسجيل الصوتي' : 'تسجيل صوتي'}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors tabular-nums ${
                  isRecordingAudio
                    ? 'bg-crimson text-white border-crimson'
                    : 'bg-ivory border-line hover:border-brass text-ink-2 hover:text-ink'
                }`}
              >
                {isRecordingAudio ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span>إيقاف {formatDuration(recordingSec)}</span>
                  </>
                ) : (
                  <>
                    <Radio className="w-3.5 h-3.5" />
                    <span>تسجيل صوتي</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {interimSpeech && (
            <div className="px-3 py-1.5 rounded-lg bg-canvas border border-brass/30 text-xs text-ink-soft">
              جاري الاستماع: {interimSpeech}
            </div>
          )}

          {/* Rich Text Editable Area */}
          <div className="relative">
            {!body.trim() && (
              <span className="pointer-events-none absolute top-3.5 right-3.5 text-sm text-ink-faint">
                اكتب ما في ذهنك بحرية وخصوصية...
              </span>
            )}
            <div
              ref={editorRef}
              role="textbox"
              aria-multiline="true"
              aria-label="نص الخاطرة"
              contentEditable
              suppressContentEditableWarning
              onInput={syncEditorContent}
              dir="rtl"
              className="journal-rich-body w-full min-h-[150px] max-h-[280px] overflow-y-auto bg-canvas border border-line focus:border-brass focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brass)_14%,transparent)] rounded-xl p-3.5 text-sm text-ink leading-[1.9] outline-none"
            />
          </div>
        </div>

        {/* Audio Recordings Attached */}
        {audioNotes.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="text-[11px] font-semibold text-ink-2">التسجيلات الصوتية المرفقة</div>
            <div className="flex flex-col gap-2">
              {audioNotes.map((aud) => (
                <div
                  key={aud.id}
                  className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-canvas border border-line"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Volume2 className="w-4 h-4 text-brass-text shrink-0" />
                    <audio controls src={aud.dataUrl} className="h-8 w-full max-w-xs" />
                    <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                      {formatDuration(aud.durationSec)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAudioNotes((prev) => prev.filter((a) => a.id !== aud.id))}
                    aria-label="حذف التسجيل الصوتي"
                    className="w-7 h-7 rounded-lg hover:bg-crimson/10 text-ink-muted hover:text-crimson flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Image Attachments */}
        <div className="flex flex-col gap-1.5">
          <div className="text-[11px] font-semibold text-ink-2">الصور المرفقة ({mediaDataUrls.length}/6)</div>
          <div className="flex items-center gap-2 flex-wrap">
            {mediaDataUrls.map((src, idx) => (
              <div key={idx} className="relative w-16 h-16">
                <img
                  src={src}
                  alt={`مرفق ${idx + 1}`}
                  className="w-full h-full object-cover rounded-lg border border-line"
                />
                <button
                  type="button"
                  onClick={() => setMediaDataUrls((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="إزالة الصورة"
                  className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-cta-bg text-cta-fg flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {mediaDataUrls.length < 6 && (
              <label className="w-16 h-16 rounded-lg border border-dashed border-brass/50 bg-canvas/60 hover:bg-canvas text-brass-text flex flex-col items-center justify-center gap-0.5 cursor-pointer text-[10px]">
                <ImagePlus className="w-4 h-4" />
                <span>صورة</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Personal Tags */}
        <div className="flex flex-col gap-2 pt-2 border-t border-line">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-ink-2 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-brass-text" />
              <span>الوسوم الشخصية</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag(tagInput);
                }
              }}
              placeholder="أضف وسماً واضغط Enter (مثلاً: امتنان)"
              className="flex-1 bg-canvas border border-line focus:border-brass rounded-lg px-3 py-2 text-xs text-ink outline-none"
            />
            <button
              type="button"
              onClick={() => handleAddTag(tagInput)}
              className="h-9 px-3 rounded-lg border border-line bg-canvas hover:border-brass text-xs font-semibold text-ink-2 hover:text-ink cursor-pointer"
            >
              إضافة
            </button>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTags((prev) => prev.filter((item) => item !== t))}
                  className="h-7 px-2.5 rounded-lg bg-canvas border border-brass/40 text-xs text-brass-text font-medium flex items-center gap-1 cursor-pointer hover:border-crimson/50 hover:text-crimson"
                >
                  <span>#{t}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}

          {quickTagSuggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-ink-muted">اقتراحات:</span>
              {quickTagSuggestions.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleAddTag(t)}
                  className="text-ink-soft hover:text-brass-text underline-offset-2 hover:underline cursor-pointer"
                >
                  #{t}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Link to Original Message */}
        <div className="flex flex-col gap-2 pt-2 border-t border-line">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-ink-2 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-brass-text" />
              <span>ربط برسالة أصلية (اختياري)</span>
            </span>
            <button
              type="button"
              onClick={() => setQuotePickerOpen((prev) => !prev)}
              className="text-xs font-semibold text-brass-text hover:underline cursor-pointer"
            >
              {linkedQuote ? 'تغيير الرسالة' : quotePickerOpen ? 'إخفاء القائمة' : 'اختيار رسالة'}
            </button>
          </div>

          {linkedQuote && (
            <div className="flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-canvas border border-line">
              <div className="min-w-0">
                <div className="text-[11px] text-brass-text font-semibold">
                  {linkedQuote.title || linkedQuote.category} · {linkedQuote.category}
                </div>
                <p className="text-xs text-ink-2 line-clamp-2 mt-0.5">«{linkedQuote.text}»</p>
              </div>
              <button
                type="button"
                onClick={() => setLinkedQuoteId(undefined)}
                aria-label="فك ارتباط الرسالة"
                className="text-xs text-ink-muted hover:text-crimson shrink-0 cursor-pointer"
              >
                إزالة
              </button>
            </div>
          )}

          {quotePickerOpen && (
            <div className="rounded-xl bg-canvas border border-line p-3 flex flex-col gap-2">
              <input
                type="text"
                value={quoteSearch}
                onChange={(e) => setQuoteSearch(e.target.value)}
                placeholder="ابحث في الرسائل لربطها بخاطرتك..."
                className="w-full bg-ivory border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none focus:border-brass"
              />
              <div className="max-h-40 overflow-y-auto divide-y divide-line">
                {filteredLinkQuotes.map((q) => {
                  const selected = q.id === linkedQuoteId;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setLinkedQuoteId(q.id);
                        setQuotePickerOpen(false);
                      }}
                      className={`w-full text-right py-2 px-2 hover:bg-ivory transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                        selected ? 'bg-ivory font-semibold' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-ink truncate">
                          <BookOpen className="w-3 h-3 inline ml-1 text-brass-text" />
                          {q.title || q.category}
                        </div>
                        <div className="text-[11px] text-ink-muted line-clamp-1">{q.text}</div>
                      </div>
                      <span className="text-[10px] text-brass-text shrink-0">{q.category}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="w-full min-h-[44px] py-2.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-sm)] transition-all duration-150 font-semibold text-sm cursor-pointer mt-1"
        >
          {editingEntry ? 'حفظ التعديلات' : 'حفظ الخاطرة'}
        </button>
      </form>
    </div>
  );
};
