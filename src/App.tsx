import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { LettersHubMode, LettersHubView } from './components/LettersHubView';
import { Navigation } from './components/Navigation';
import { HelpModal, ProfileModal } from './components/NavigationModals';
import { SettingsModal } from './components/SettingsModal';
import { SharedLetterRecipientView } from './components/SharedLetterRecipientView';
import { StudioView } from './components/StudioView';
import { useAppStorage } from './hooks/useAppStorage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useSidebarState } from './hooks/useSidebarState';
import { useTheme } from './hooks/useTheme';
import { ActiveTab, QuoteItem, StudioRemixPayload } from './types';
import { getDueScheduledReminders } from './utils/favoritesEngine';
import { isFutureCapsuleReady, parseShareTokenFromLocation } from './utils/lettersEngine';
import { downloadImageUrl, resolveAssetPath } from './utils/media';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastSeqRef = useRef(0);
  const firedReminderIdsRef = useRef<Set<string>>(new Set());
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
  const [pendingFavoriteOpenId, setPendingFavoriteOpenId] = useState<string | null>(null);
  const [lettersHubMode, setLettersHubMode] = useState<LettersHubMode>('future');
  const [replyRecipientName, setReplyRecipientName] = useState<string | undefined>(undefined);
  const [routeShareToken, setRouteShareToken] = useState<string | null>(() =>
    parseShareTokenFromLocation(window.location.pathname, window.location.search)
  );
  const [previewShareToken, setPreviewShareToken] = useState<string | null>(null);
  const firedCapsuleIdsRef = useRef<Set<string>>(new Set());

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
      toastSeqRef.current += 1;
      const id = Date.now() * 1000 + (toastSeqRef.current % 1000);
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

  // Scheduled "ذكّرني بهذه الرسالة" dispatcher (runs immediately + every 15s + on tab focus)
  useEffect(() => {
    const checkDueReminders = () => {
      const due = getDueScheduledReminders(storage.scheduledReminders, new Date());
      due.forEach((rem) => {
        if (firedReminderIdsRef.current.has(rem.id)) return;
        firedReminderIdsRef.current.add(rem.id);
        storage.markScheduledReminderFired(rem.id);
        const targetItemId = rem.quoteId || rem.creationId || null;
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            const notif = new Notification(`تذكير: ${rem.title}`, {
              body: rem.snippet,
              icon: resolveAssetPath('images/icon.png'),
            });
            notif.onclick = () => {
              window.focus();
              setActiveTab('favorites');
              if (targetItemId) setPendingFavoriteOpenId(targetItemId);
            };
          } catch {
            // Safari / restricted iframe fallback to toast below
          }
        }
        showToast(`تذكير: ${rem.title}`, {
          actionLabel: targetItemId ? 'فتح الرسالة' : undefined,
          onAction: targetItemId
            ? () => {
                setActiveTab('favorites');
                setPendingFavoriteOpenId(targetItemId);
              }
            : undefined,
          durationMs: 7000,
        });
      });
    };

    checkDueReminders();
    const interval = window.setInterval(checkDueReminders, 15000);
    const onVis = () => {
      if (document.visibilityState === 'visible') checkDueReminders();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [storage.scheduledReminders, storage.markScheduledReminderFired, showToast]);

  // Listen to browser navigation for /l/:token shared letter links
  useEffect(() => {
    const syncRoute = () => {
      setRouteShareToken(
        parseShareTokenFromLocation(window.location.pathname, window.location.search)
      );
    };
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  // Scheduled reminders for "رسائلي للمستقبل" when opening date arrives
  useEffect(() => {
    const checkDueCapsules = () => {
      const now = new Date();
      storage.timeCapsules.forEach((cap) => {
        if (
          cap.reminderEnabled === false ||
          cap.openedAt ||
          cap.reminderNotifiedAt ||
          firedCapsuleIdsRef.current.has(cap.id)
        ) {
          return;
        }
        if (isFutureCapsuleReady(cap, now)) {
          firedCapsuleIdsRef.current.add(cap.id);
          storage.markCapsuleReminderNotified(cap.id);
          if ('Notification' in window && Notification.permission === 'granted') {
            try {
              const notif = new Notification(`رسالة من الماضي: ${cap.title}`, {
                body: 'حان موعد فتح رسالتك إلى نفسك المستقبلية',
                icon: resolveAssetPath('images/icon.png'),
              });
              notif.onclick = () => {
                window.focus();
                setLettersHubMode('future');
                setActiveTab('capsules');
              };
            } catch {
              // ignore restricted notification environments
            }
          }
          showToast(`رسالتك «${cap.title}» جاهزة للفتح الآن`, {
            actionLabel: 'فتح الظرف',
            onAction: () => {
              setLettersHubMode('future');
              setActiveTab('capsules');
            },
            durationMs: 7000,
          });
        }
      });
    };

    checkDueCapsules();
    const id = window.setInterval(checkDueCapsules, 30000);
    return () => window.clearInterval(id);
  }, [storage.timeCapsules, storage.markCapsuleReminderNotified, showToast]);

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

  const activeRecipientToken = previewShareToken || routeShareToken;

  if (activeRecipientToken) {
    return (
      <div className="min-h-[100dvh] bg-stationery text-ink">
        <SharedLetterRecipientView
          shareToken={activeRecipientToken}
          isPreviewFromSender={Boolean(previewShareToken)}
          onWriteLetter={(replyTo) => {
            setPreviewShareToken(null);
            setRouteShareToken(null);
            if (window.location.pathname.startsWith('/l/')) {
              window.history.replaceState({}, '', '/');
            }
            setReplyRecipientName(replyTo);
            setLettersHubMode('send');
            setActiveTab('capsules');
          }}
          onGoHome={() => {
            setPreviewShareToken(null);
            setRouteShareToken(null);
            if (window.location.pathname.startsWith('/l/')) {
              window.history.replaceState({}, '', '/');
            }
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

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
            pinnedIds={storage.pinnedIds}
            itemTags={storage.itemTags}
            itemMeta={storage.itemMeta}
            scheduledReminders={storage.scheduledReminders}
            pendingOpenItemId={pendingFavoriteOpenId}
            onConsumePendingOpen={() => setPendingFavoriteOpenId(null)}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onCreateFolder={storage.createFolder}
            onUpdateFolder={storage.updateFolder}
            onDeleteFolder={storage.deleteFolder}
            onOpenFolderAssign={(itemId) => setFolderAssignItemId(itemId)}
            onAssignItemToFolder={storage.assignItemToFolder}
            onBulkAssignToFolder={storage.bulkAssignToFolder}
            onTogglePin={storage.togglePinItem}
            onAddTag={storage.addTagToItem}
            onRemoveTag={storage.removeTagFromItem}
            onRecordViewed={storage.recordItemViewed}
            onReorderItems={storage.reorderLikedIds}
            onBulkRemove={storage.bulkRemoveFavorites}
            onRestoreSnapshot={storage.restoreFavoritesSnapshot}
            onMergeDuplicateGroup={storage.mergeAndDeduplicateGroup}
            onScheduleReminder={storage.scheduleMessageReminder}
            onDeleteReminder={storage.deleteScheduledReminder}
            onShareQuote={handleShareQuote}
            onShareCreation={(creation) =>
              setShareTarget({ src: creation.dataUrl, title: creation.caption || 'تصميم خاص' })
            }
            onDownload={handleDownload}
            onRemixInStudio={handleRemixInStudio}
            onToast={showToast}
          />
        )}

        {activeTab === 'journal' && (
          <JournalView
            initialSubTab="entries"
            streakCount={storage.streakCount}
            likedIds={storage.likedIds}
            seenQuoteIds={storage.seenQuoteIds}
            creationsCount={storage.customCreations.length}
            visitedDays={storage.visitedDays}
            recommendationSignals={storage.recommendationSignals}
            journalEntries={storage.journalEntries}
            trashedJournalEntries={storage.trashedJournalEntries}
            hiddenMemoryIds={storage.hiddenMemoryIds}
            timeCapsules={storage.timeCapsules}
            pinUnlocked={journalPinUnlocked}
            onUnlockSession={() => setJournalPinUnlocked(true)}
            onLockSession={() => setJournalPinUnlocked(false)}
            onAddEntry={storage.addJournalEntry}
            onUpdateEntry={storage.updateJournalEntry}
            onDeleteEntry={storage.deleteJournalEntry}
            onRestoreEntry={storage.restoreJournalEntry}
            onPermanentlyDeleteEntry={storage.permanentlyDeleteJournalEntry}
            onEmptyTrash={storage.emptyJournalTrash}
            onToggleFavoriteEntry={storage.toggleFavoriteJournalEntry}
            onHideMemory={storage.hideMemoryFromOnThisDay}
            onRestoreHiddenMemories={storage.restoreHiddenMemories}
            onAddCapsule={storage.addTimeCapsule}
            onUpdateCapsule={storage.updateTimeCapsule}
            onOpenCapsule={storage.markCapsuleOpened}
            onDeleteCapsule={storage.deleteTimeCapsule}
            signature={storage.signature}
            onExportBackup={storage.exportBackupPayload}
            onToast={showToast}
          />
        )}

        {activeTab === 'capsules' && (
          <LettersHubView
            initialMode={lettersHubMode}
            initialRecipientName={replyRecipientName}
            onConsumeInitialRecipient={() => setReplyRecipientName(undefined)}
            signature={storage.signature}
            timeCapsules={storage.timeCapsules}
            onAddCapsule={storage.addTimeCapsule}
            onUpdateCapsule={storage.updateTimeCapsule}
            onOpenCapsule={storage.markCapsuleOpened}
            onDeleteCapsule={storage.deleteTimeCapsule}
            sentLetters={storage.sentLetters}
            onAddSentLetter={storage.addSentLetter}
            onUpdateSentLetter={storage.updateSentLetterRecord}
            onRemoveSentLetter={storage.removeSentLetter}
            onPreviewSharedToken={(tok) => setPreviewShareToken(tok)}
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
        scheduledMessageReminders={storage.scheduledReminders}
        onDeleteScheduledMessageReminder={storage.deleteScheduledReminder}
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
