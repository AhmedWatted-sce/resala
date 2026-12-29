import React, { useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { AppearanceModal } from './components/AppearanceModal';
import { ExploreView } from './components/ExploreView';
import { FavoritesView } from './components/FavoritesView';
import { FeedView } from './components/FeedView';
import { JournalView } from './components/JournalView';
import {
  ContemplationModal,
  FolderAssignModal,
  IOSInstallModal,
  ReminderModal,
  ShareSheetModal,
  ShareTargetPayload,
  ToastContainer,
  ToastItem,
} from './components/Modals';
import { Navigation } from './components/Navigation';
import { HelpModal, ProfileModal } from './components/NavigationModals';
import { SettingsModal } from './components/SettingsModal';
import { StudioView } from './components/StudioView';
import { useAppStorage } from './hooks/useAppStorage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useSidebarState } from './hooks/useSidebarState';
import { useTheme } from './hooks/useTheme';
import { ActiveTab, QuoteItem, StudioRemixPayload } from './types';
import { downloadImageUrl, resolveAssetPath } from './utils/media';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [appearanceModalOpen, setAppearanceModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsFocusSection, setSettingsFocusSection] = useState<'recommendations' | null>(null);
  const [iosInstallOpen, setIosInstallOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);
  const [folderAssignItemId, setFolderAssignItemId] = useState<string | null>(null);
  const [focusQuote, setFocusQuote] = useState<QuoteItem | null>(null);
  const [studioRemix, setStudioRemix] = useState<StudioRemixPayload | null>(null);
  const [journalPinUnlocked, setJournalPinUnlocked] = useState(false);

  const storage = useAppStorage();
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();
  const sidebar = useSidebarState();
  const {
    activeTheme,
    isDark,
    preferences,
    systemPrefersDark,
    setTheme,
    toggleTheme,
    startLivePreview,
    commitPreferences,
    revertPreview,
  } = useTheme();

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      options?: { actionLabel?: string; onAction?: () => void; durationMs?: number }
    ) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [
        ...prev,
        {
          id,
          message,
          actionLabel: options?.actionLabel,
          onAction: options?.onAction,
        },
      ]);
      const delay = options?.durationMs ?? (options?.actionLabel ? 5000 : 2600);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, delay);
    },
    []
  );

  // Smart multi-reminder scheduler (runs while app is active in browser/PWA)
  useEffect(() => {
    const activeRules = storage.reminderRules.filter((r) => r.enabled);
    if (activeRules.length === 0) return;

    const interval = window.setInterval(() => {
      const now = new Date();
      const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayStr = now.toDateString();

      activeRules.forEach((rule) => {
        const key = `lastNotified_${rule.id}`;
        if (hm === rule.time && localStorage.getItem(key) !== todayStr) {
          localStorage.setItem(key, todayStr);
          const body =
            rule.category === 'الكل'
              ? 'رسالتك لليوم جاهزة.. افتح التطبيق لتقرأها الآن'
              : `رسالتك من تصنيف "${rule.category}" جاهزة الآن`;
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(rule.label || 'رسالة اليوم', {
              body,
              icon: resolveAssetPath('images/icon.png'),
            });
          } else {
            showToast(body);
          }
        }
      });
    }, 20000);
    return () => window.clearInterval(interval);
  }, [storage.reminderRules, showToast]);

  const handleToggleLike = (quoteId: string) => {
    const added = storage.toggleLike(quoteId);
    if (added) showToast('تم الحفظ في مفضلاتي');
  };

  const handleRemixInStudio = (payload: StudioRemixPayload) => {
    setStudioRemix(payload);
    setActiveTab('studio');
    showToast('تم فتح الرسالة في استوديو التصميم');
  };

  const handleDownload = (src: string) => {
    downloadImageUrl(src);
    showToast('بدأ التحميل');
  };

  const handleSaveReminder = async (time: string) => {
    if ('Notification' in window && Notification.permission === 'default') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        showToast('يرجى السماح بالإشعارات من إعدادات المتصفح');
      }
    }
    storage.setReminderTime(time);
    storage.setReminderEnabled(true);
    setReminderModalOpen(false);
    showToast(`تم ضبط التنبيه اليومي الساعة ${time}`);
  };

  const handleDisableReminder = () => {
    storage.setReminderEnabled(false);
    setReminderModalOpen(false);
    showToast('تم إيقاف التنبيه اليومي');
  };

  const handleInstallClick = async () => {
    if (pwa.isInstallable) {
      const accepted = await pwa.install();
      if (accepted) showToast('تم تثبيت التطبيق بنجاح');
    } else if (pwa.isIOS) {
      setIosInstallOpen(true);
    }
  };

  const handleShareQuote = (quote: QuoteItem) => {
    storage.recordQuoteShared(quote.id);
    setShareTarget({
      src: quote.src,
      title: quote.title,
      text: quote.text,
      sourceRef: quote.sourceRef,
      author: quote.author,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-stationery text-ink">
      <Navigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isCollapsed={sidebar.isCollapsed}
        onToggleCollapse={sidebar.toggleCollapsed}
        streakCount={storage.streakCount}
        signature={storage.signature}
        reminderEnabled={storage.reminderEnabled}
        reminderTime={storage.reminderTime}
        onOpenProfile={() => setProfileModalOpen(true)}
        onOpenReminder={() => setReminderModalOpen(true)}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenAppearance={() => setAppearanceModalOpen(true)}
        onOpenHelp={() => setHelpModalOpen(true)}
        themeName={activeTheme.name}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        isInstallable={pwa.isInstallable}
        isIOS={pwa.isIOS}
        isInstalled={pwa.isInstalled}
        onInstallClick={handleInstallClick}
      />

      {/* Offline Banner */}
      {!isOnline && (
        <div
          className="fixed left-4 z-50 flex items-center gap-2 rounded-lg bg-cta-bg px-3.5 py-2 text-xs font-medium text-cta-fg shadow-lg"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 72px)' }}
        >
          <WifiOff className="w-4 h-4 shrink-0 text-brass-light" />
          <span>دون اتصال — يتم عرض المحفوظ محلياً</span>
        </div>
      )}

      <main
        key={activeTab}
        className={`min-h-[100dvh] animate-view-in transition-[margin-right] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          sidebar.isCollapsed ? 'md:mr-[76px]' : 'md:mr-[264px]'
        }`}
      >
        {activeTab === 'today' && (
          <FeedView
            initialViewMode="reflect"
            likedIds={storage.likedIds}
            onToggleLike={handleToggleLike}
            onEnsureLiked={storage.ensureLiked}
            onOpenFolderAssign={(itemId) => setFolderAssignItemId(itemId)}
            onShare={handleShareQuote}
            onDownload={handleDownload}
            onRemixInStudio={handleRemixInStudio}
            onOpenFocus={(quote) => {
              storage.recordQuoteOpened(quote.id);
              setFocusQuote(quote);
            }}
            reflections={storage.reflections}
            onSaveReflection={storage.saveReflection}
            seenQuoteIds={storage.seenQuoteIds}
            hiddenQuoteIds={storage.hiddenQuoteIds}
            onMarkSeen={storage.markQuoteSeen}
            onHideQuote={storage.hideQuote}
            onUnhideQuote={storage.unhideQuote}
            onResetSeenCycle={storage.resetSeenCycle}
            onCategoryVisit={storage.recordCategoryVisit}
            visitedDays={storage.visitedDays}
            onToast={showToast}
          />
        )}

        {activeTab === 'explore' && (
          <ExploreView
            likedIds={storage.likedIds}
            onToggleLike={handleToggleLike}
            onShare={handleShareQuote}
            onRemixInStudio={handleRemixInStudio}
            reflections={storage.reflections}
            onSaveReflection={storage.saveReflection}
            seenQuoteIds={storage.seenQuoteIds}
            hiddenQuoteIds={storage.hiddenQuoteIds}
            onMarkSeen={storage.markQuoteSeen}
            recommendationSettings={storage.recommendationSettings}
            recommendationSignals={storage.recommendationSignals}
            onUpdateRecommendationSettings={storage.updateRecommendationSettings}
            onCategoryVisit={storage.recordCategoryVisit}
            onQuoteOpened={storage.recordQuoteOpened}
            onQuotesShown={storage.recordQuotesShown}
            onOpenRecommendationSettings={() => {
              setSettingsFocusSection('recommendations');
              setSettingsModalOpen(true);
            }}
            onToast={showToast}
          />
        )}

        {activeTab === 'studio' && (
          <StudioView
            initialRemix={studioRemix}
            onConsumeInitialRemix={() => setStudioRemix(null)}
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
            folders={storage.folders}
            folderAssignments={storage.folderAssignments}
            onCreateFolder={storage.createFolder}
            onDeleteFolder={storage.deleteFolder}
            onOpenFolderAssign={(itemId) => setFolderAssignItemId(itemId)}
            onRemoveLike={(id) => {
              storage.toggleLike(id);
              showToast('تمت الإزالة من المفضلة');
            }}
            onRemoveCreation={(id) => {
              storage.removeCustomCreation(id);
              showToast('تم حذف التصميم');
            }}
            onShareQuote={handleShareQuote}
            onShareCreation={(creation) =>
              setShareTarget({ src: creation.dataUrl, title: creation.caption || 'تصميم خاص' })
            }
            onDownload={handleDownload}
            onRemixInStudio={handleRemixInStudio}
            onToast={showToast}
          />
        )}

        {(activeTab === 'journal' || activeTab === 'capsules') && (
          <JournalView
            initialSubTab={activeTab === 'capsules' ? 'capsules' : 'entries'}
            streakCount={storage.streakCount}
            likedIds={storage.likedIds}
            seenQuoteIds={storage.seenQuoteIds}
            creationsCount={storage.customCreations.length}
            visitedDays={storage.visitedDays}
            journalEntries={storage.journalEntries}
            timeCapsules={storage.timeCapsules}
            pinUnlocked={journalPinUnlocked}
            onUnlockSession={() => setJournalPinUnlocked(true)}
            onLockSession={() => setJournalPinUnlocked(false)}
            onAddEntry={storage.addJournalEntry}
            onUpdateEntry={storage.updateJournalEntry}
            onDeleteEntry={storage.deleteJournalEntry}
            onAddCapsule={storage.addTimeCapsule}
            onOpenCapsule={storage.markCapsuleOpened}
            onDeleteCapsule={storage.deleteTimeCapsule}
            onToast={showToast}
          />
        )}
      </main>

      <ProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        signature={storage.signature}
        onSignatureChange={storage.setSignature}
        streakCount={storage.streakCount}
        savedCount={storage.likedIds.length}
        journalCount={storage.journalEntries.length}
        creationsCount={storage.customCreations.length}
        capsulesCount={storage.timeCapsules.length}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onToast={showToast}
      />

      <HelpModal
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        isIOS={pwa.isIOS}
        isInstalled={pwa.isInstalled}
        onOpenIOSInstall={() => setIosInstallOpen(true)}
      />

      <ReminderModal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        enabled={storage.reminderEnabled}
        time={storage.reminderTime}
        onSave={handleSaveReminder}
        onDisable={handleDisableReminder}
        onOpenSettings={() => setSettingsModalOpen(true)}
      />

      <AppearanceModal
        open={appearanceModalOpen}
        savedPreferences={preferences}
        systemPrefersDark={systemPrefersDark}
        onLivePreview={startLivePreview}
        onApply={(next) => {
          commitPreferences(next);
          setAppearanceModalOpen(false);
        }}
        onCancel={() => {
          revertPreview();
          setAppearanceModalOpen(false);
        }}
        onToast={showToast}
      />

      <SettingsModal
        open={settingsModalOpen}
        focusSection={settingsFocusSection}
        onClose={() => {
          setSettingsModalOpen(false);
          setSettingsFocusSection(null);
        }}
        activeTheme={activeTheme}
        onSetTheme={setTheme}
        onOpenAppearance={() => setAppearanceModalOpen(true)}
        recommendationSettings={storage.recommendationSettings}
        onUpdateRecommendationSettings={storage.updateRecommendationSettings}
        onToggleRecommendationInterest={storage.toggleRecommendationInterest}
        onClearReadingHistory={storage.clearReadingHistory}
        onResetRecommendations={storage.resetRecommendations}
        openedCount={storage.recommendationSignals.openedQuoteIds.length}
        reminderRules={storage.reminderRules}
        onAddReminder={storage.addReminderRule}
        onUpdateReminder={storage.updateReminderRule}
        onDeleteReminder={storage.deleteReminderRule}
        hiddenCount={storage.hiddenQuoteIds.length}
        seenCount={storage.seenQuoteIds.length}
        onRestoreHidden={storage.restoreHiddenQuotes}
        onResetSeenCycle={storage.resetSeenCycle}
        onExportBackup={storage.exportBackupPayload}
        onImportBackup={storage.importBackupPayload}
        onPinChanged={() => setJournalPinUnlocked(false)}
        onToast={showToast}
      />

      <FolderAssignModal
        itemId={folderAssignItemId}
        folders={storage.folders}
        assignedFolderIds={
          folderAssignItemId ? storage.folderAssignments[folderAssignItemId] || [] : []
        }
        onToggleFolder={(itemId, folderId) => {
          const added = storage.toggleItemInFolder(itemId, folderId);
          showToast(added ? 'أُضيف إلى المجلد' : 'أُزيل من المجلد');
        }}
        onCreateFolder={storage.createFolder}
        onClose={() => setFolderAssignItemId(null)}
        onToast={showToast}
      />

      <ShareSheetModal
        target={shareTarget}
        onClose={() => setShareTarget(null)}
        onToast={showToast}
        onOpenStudio={() => setActiveTab('studio')}
      />

      <IOSInstallModal
        open={iosInstallOpen}
        onClose={() => setIosInstallOpen(false)}
      />

      <ContemplationModal
        quote={focusQuote}
        onClose={() => setFocusQuote(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
