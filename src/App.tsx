import React, { useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { FavoritesView } from './components/FavoritesView';
import { FeedView } from './components/FeedView';
import { JournalView } from './components/JournalView';
import {
  ContemplationModal,
  IOSInstallModal,
  ReminderModal,
  ShareSheetModal,
  ToastContainer,
  ToastItem,
} from './components/Modals';
import { Navigation } from './components/Navigation';
import { StudioView } from './components/StudioView';
import { useAppStorage } from './hooks/useAppStorage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { ActiveTab, QuoteItem } from './types';
import { downloadImageUrl, resolveAssetPath } from './utils/media';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [iosInstallOpen, setIosInstallOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<{ src: string; title: string } | null>(null);
  const [focusQuote, setFocusQuote] = useState<QuoteItem | null>(null);
  const [studioRemixBg, setStudioRemixBg] = useState<string | null>(null);

  const storage = useAppStorage();
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();

  const showToast = useCallback((message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  // Smart daily morning reminder check
  useEffect(() => {
    if (!storage.reminderEnabled) return;
    const interval = window.setInterval(() => {
      const now = new Date();
      const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayStr = now.toDateString();
      if (
        hm === storage.reminderTime &&
        localStorage.getItem('lastNotifiedDate') !== todayStr
      ) {
        localStorage.setItem('lastNotifiedDate', todayStr);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('رسالة اليوم', {
            body: 'رسالتك لليوم جاهزة.. افتح التطبيق لتقرأها الآن',
            icon: resolveAssetPath('images/icon.png'),
          });
        } else {
          showToast('رسالتك لليوم جاهزة');
        }
      }
    }, 20000);
    return () => window.clearInterval(interval);
  }, [storage.reminderEnabled, storage.reminderTime, showToast]);

  const handleToggleLike = (quoteId: string) => {
    const added = storage.toggleLike(quoteId);
    if (added) showToast('تم الحفظ في المفضلة');
  };

  const handleRemixInStudio = (src: string) => {
    setStudioRemixBg(src);
    setActiveTab('studio');
    showToast('تم فتح البطاقة في استوديو التصميم');
  };

  const handleDownload = (src: string) => {
    downloadImageUrl(src);
    showToast('بدأ التحميل');
  };

  const handleSaveReminder = async (time: string) => {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        showToast('يرجى السماح بالإشعارات من إعدادات المتصفح');
      }
    }
    storage.setReminderTime(time);
    storage.setReminderEnabled(true);
    setReminderModalOpen(false);
    showToast(`تم ضبط الإشعار الصباحي الساعة ${time}`);
  };

  const handleDisableReminder = () => {
    storage.setReminderEnabled(false);
    setReminderModalOpen(false);
    showToast('تم إيقاف الإشعار الصباحي');
  };

  const handleInstallClick = async () => {
    if (pwa.isInstallable) {
      const accepted = await pwa.install();
      if (accepted) showToast('تم تثبيت التطبيق بنجاح');
    } else if (pwa.isIOS) {
      setIosInstallOpen(true);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-stationery text-[#1B1917]">
      <Navigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        streakCount={storage.streakCount}
        reminderEnabled={storage.reminderEnabled}
        reminderTime={storage.reminderTime}
        onOpenReminder={() => setReminderModalOpen(true)}
        isInstallable={pwa.isInstallable}
        isIOS={pwa.isIOS}
        isInstalled={pwa.isInstalled}
        onInstallClick={handleInstallClick}
      />

      {/* Offline Banner */}
      {!isOnline && (
        <div
          className="fixed left-4 z-50 flex items-center gap-2 rounded-lg bg-[#1B1917] px-3.5 py-2 text-xs font-medium text-[#F9F7F2] shadow-lg"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 72px)' }}
        >
          <WifiOff className="w-4 h-4 shrink-0 text-[#C9AE86]" />
          <span>دون اتصال — يتم عرض المحفوظ محلياً</span>
        </div>
      )}

      <main key={activeTab} className="md:mr-[244px] min-h-[100dvh] animate-view-in">
        {activeTab === 'today' && (
          <FeedView
            likedIds={storage.likedIds}
            onToggleLike={handleToggleLike}
            onEnsureLiked={storage.ensureLiked}
            onShare={(src, title) => setShareTarget({ src, title })}
            onDownload={handleDownload}
            onRemixInStudio={handleRemixInStudio}
            onOpenFocus={(quote) => setFocusQuote(quote)}
            reflections={storage.reflections}
            onSaveReflection={storage.saveReflection}
            visitedDays={storage.visitedDays}
            onToast={showToast}
          />
        )}

        {activeTab === 'studio' && (
          <StudioView
            initialBackgroundSrc={studioRemixBg}
            onConsumeInitialBg={() => setStudioRemixBg(null)}
            signature={storage.signature}
            onSignatureChange={storage.setSignature}
            drafts={storage.drafts}
            onSaveDraft={storage.saveDraft}
            onDeleteDraft={storage.deleteDraft}
            onSaveCreation={storage.addCustomCreation}
            onToast={showToast}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            likedIds={storage.likedIds}
            customCreations={storage.customCreations}
            onRemoveLike={(id) => {
              storage.toggleLike(id);
              showToast('تمت الإزالة من المفضلة');
            }}
            onRemoveCreation={(id) => {
              storage.removeCustomCreation(id);
              showToast('تم حذف التصميم');
            }}
            onShare={(src, title) => setShareTarget({ src, title })}
            onDownload={handleDownload}
            onRemixInStudio={handleRemixInStudio}
          />
        )}

        {activeTab === 'journal' && (
          <JournalView
            streakCount={storage.streakCount}
            likedCount={storage.likedIds.length}
            creationsCount={storage.customCreations.length}
            visitedDays={storage.visitedDays}
            reflections={storage.reflections}
            onSaveReflection={(id, text) => {
              storage.saveReflection(id, text);
              showToast(text.trim() ? 'تم تحديث الخاطرة' : 'تم حذف الخاطرة');
            }}
          />
        )}
      </main>

      <ReminderModal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        enabled={storage.reminderEnabled}
        time={storage.reminderTime}
        onSave={handleSaveReminder}
        onDisable={handleDisableReminder}
      />

      <ShareSheetModal
        src={shareTarget?.src || null}
        title={shareTarget?.title}
        onClose={() => setShareTarget(null)}
        onToast={showToast}
      />

      <IOSInstallModal
        open={iosInstallOpen}
        onClose={() => setIosInstallOpen(false)}
      />

      <ContemplationModal
        quote={focusQuote}
        onClose={() => setFocusQuote(null)}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
