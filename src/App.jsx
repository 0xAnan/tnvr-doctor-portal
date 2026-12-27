import React, { useState, useEffect } from 'react';
import { ClipboardList, Loader2, Plus, SearchX } from 'lucide-react';
import AppNav from './components/AppNav';
import CommitteeDetail from './components/CommitteeDetail';
import CommitteeForm from './components/CommitteeForm';
import CommitteeList from './components/CommitteeList';
import { useFeedback } from './components/Feedback';
import { CityChips, PeriodPicker, ResultBar, SearchBar, YearTabs } from './components/Filters';
import LoginPage from './components/LoginPage';
import MorePage from './components/MorePage';
import PhotoViewer from './components/PhotoViewer';
import ShareSheet from './components/ShareSheet';
import StatsPage from './components/StatsPage';
import Summary from './components/Summary';
import {
  loginWithIdentifier,
  logoutFromFirebase,
  subscribeToAuthState
} from './auth';
import {
  subscribeToCloudCommittees,
  upsertCommitteeInCloud,
  moveToTrashBin,
  restoreFromTrashBin,
  deletePermanentlyFromTrash,
  resetCloudDBToDefault,
  processOfflineQueue,
  fetchAllCommitteesWithImages,
  fetchCommitteeImages,
  saveAllCommitteesToCloud,
  generateUniqueId,
  getPendingUpsertIds
} from './cloudDb';
import { loadCommittees, saveCommittees } from './storage';
import {
  getCommitteeCities,
  getCommitteePlace,
  getCommitteeYear,
  inferCommitteeCity,
  matchesCommitteeSearch,
  normalizeArabic
} from './utils/committeeCatalog';
import { getCommitteeDoctors } from './utils/committeeStats';
import { formatCommitteeCount, todayIso } from './utils/format';
import { downloadPdfFile } from './utils/pdfShare';

const THEME_KEY = 'tnvr_theme';

export default function App() {
  const { confirm, notify } = useFeedback();
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains('dark'));
  const [authState, setAuthState] = useState({ ready: false, user: null });

  useEffect(() => subscribeToAuthState(
    user => setAuthState({ ready: true, user }),
    error => {
      console.error('Firebase authentication state error:', error);
      setAuthState({ ready: true, user: null });
    }
  ), []);

  const [committees, setCommittees] = useState(loadCommittees);
  const [isSyncing, setIsSyncing] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('connecting');
  const [cloudError, setCloudError] = useState('');

  // Keep one realtime connection open. Firebase sends only the committee that
  // changed instead of downloading the full collection every few seconds.
  useEffect(() => {
    if (!authState.user) {
      setCloudStatus('offline');
      return undefined;
    }

    let active = true;
    let cloudConnected = false;
    setCloudStatus(navigator.onLine ? 'connecting' : 'offline');

    const applyCloudData = cloudData => {
      if (!active || !Array.isArray(cloudData)) return;

      setCommittees(previous => {
        const pendingIds = getPendingUpsertIds();
        const cloudIds = new Set(cloudData.map(item => item.id));
        const pendingLocalItems = previous.filter(item => (
          pendingIds.has(item.id) && !cloudIds.has(item.id)
        ));
        const loadedImages = new Map(
          previous
            .filter(item => Array.isArray(item.images))
            .map(item => [item.id, item.images])
        );
        const mergedCloudData = cloudData.map(item => (
          loadedImages.has(item.id)
            ? { ...item, images: loadedImages.get(item.id) }
            : item
        ));
        const merged = [...pendingLocalItems, ...mergedCloudData];

        saveCommittees(merged);
        return merged;
      });
      cloudConnected = true;
      setCloudError('');
      setCloudStatus('online');
    };

    const handleCloudError = error => {
      console.error('Firebase realtime sync unavailable; using cached data:', error);
      if (active) {
        cloudConnected = false;
        setCloudError('تعذر قراءة البيانات من Firebase. تحقق من قواعد قاعدة البيانات وصلاحية الحساب.');
        setCloudStatus('error');
      }
    };

    processOfflineQueue().catch(handleCloudError);
    const unsubscribe = subscribeToCloudCommittees(applyCloudData, handleCloudError);

    const retryQueuedWrites = () => {
      if (!active) return;
      setCloudStatus('connecting');
      processOfflineQueue()
        .then(result => {
          if (!active) return;
          setCloudStatus(
            result?.pending > 0 || result?.error
              ? 'offline'
              : cloudConnected
                ? 'online'
                : 'connecting'
          );
        })
        .catch(handleCloudError);
    };
    const handleOffline = () => {
      cloudConnected = false;
      setCloudStatus('offline');
    };

    window.addEventListener('focus', retryQueuedWrites);
    window.addEventListener('online', retryQueuedWrites);
    window.addEventListener('offline', handleOffline);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('focus', retryQueuedWrites);
      window.removeEventListener('online', retryQueuedWrites);
      window.removeEventListener('offline', handleOffline);
    };
  }, [authState.user?.uid]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.querySelector('meta[name="theme-color"]').content = darkMode ? '#1f2322' : '#ffffff';
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // The theme still applies for this visit.
    }
  }, [darkMode]);

  const [tab, setTab] = useState('committees');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedCity, setSelectedCity] = useState('all');
  const [sortOrder, setSortOrder] = useState('desc');

  const [form, setForm] = useState(null); // { committee } while adding or editing
  const [detailId, setDetailId] = useState(null);
  const [failedImagesId, setFailedImagesId] = useState(null);
  const [photoIndex, setPhotoIndex] = useState(null);
  const [shareCommittee, setShareCommittee] = useState(null);
  const [shareSummary, setShareSummary] = useState(null); // { committees, title }

  if (!authState.ready) {
    return (
      <div role="status" className="flex min-h-[100dvh] items-center justify-center gap-3 font-medium">
        <Loader2 className="h-6 w-6 animate-spin" />جاري فتح السجل
      </div>
    );
  }

  if (!authState.user) return <LoginPage onLogin={loginWithIdentifier} />;

  const handleLogout = async () => {
    if (!await confirm({ title: 'تسجيل الخروج؟', confirmLabel: 'تسجيل الخروج' })) return;
    try {
      await logoutFromFirebase();
      setTab('committees');
    } catch (error) {
      console.error('Failed to sign out:', error);
      notify('تعذر تسجيل الخروج. حاول مرة أخرى.', { error: true });
    }
  };

  const handleSaveCommittee = async (committeeData) => {
    setIsSyncing(true);

    const isEdit = Boolean(committeeData.id);
    const targetId = committeeData.id || generateUniqueId();
    const fullEntry = { ...committeeData, id: targetId };
    const previousEntry = isEdit
      ? committees.find(committee => committee.id === targetId)
      : null;

    // Optimistic local state update
    setCommittees(prev => {
      const exists = prev.some(c => c.id === targetId);
      const next = exists
        ? prev.map(c => c.id === targetId ? fullEntry : c)
        : [fullEntry, ...prev];
      saveCommittees(next);
      return next;
    });

    // Atomic cloud update + record audit log
    try {
      const result = await upsertCommitteeInCloud(fullEntry, isEdit);

      if (result.ok) {
        setCloudError('');
        setCloudStatus('online');
        return result;
      }

      if (result.queued) {
        setCloudStatus('offline');
        return result;
      }

      setCommittees(previous => {
        const reverted = previousEntry
          ? previous.map(committee => committee.id === targetId ? previousEntry : committee)
          : previous.filter(committee => committee.id !== targetId);
        saveCommittees(reverted);
        return reverted;
      });
      setCloudError(result.message);
      setCloudStatus('error');
      return result;
    } finally {
      setIsSyncing(false);
    }
  };

  // Resolves true when the item left the trash.
  const handleRestoreFromTrash = async item => {
    setIsSyncing(true);
    try {
      const result = await restoreFromTrashBin(item);
      notify(result.ok ? 'تمت استعادة اللجنة' : 'لا يوجد اتصال. ستُستعاد اللجنة عند عودته.');
      return result.ok;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteCommittee = async committee => {
    const accepted = await confirm({
      title: 'حذف هذه اللجنة؟',
      body: `ستنتقل "${getCommitteePlace(committee)}" إلى المحذوفات، ويمكنك استعادتها من صفحة المزيد.`,
      confirmLabel: 'حذف اللجنة',
      danger: true
    });
    if (!accepted) return;

    setDetailId(null);
    setIsSyncing(true);
    setCommittees(previous => {
      const next = previous.filter(item => item.id !== committee.id);
      saveCommittees(next);
      return next;
    });
    try {
      const result = await moveToTrashBin(committee);
      if (result.ok) {
        notify('حُذفت اللجنة', { action: { label: 'تراجع', run: () => handleRestoreFromTrash(committee) } });
      } else {
        notify('تعذر الوصول إلى السحابة. ستُحذف اللجنة عند عودة الاتصال.');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePermanentDelete = async item => {
    const accepted = await confirm({
      title: 'حذف نهائي؟',
      body: `ستُمسح "${getCommitteePlace(item)}" وصورها، ولن يمكن استعادتها.`,
      confirmLabel: 'حذف نهائي',
      danger: true
    });
    if (!accepted) return false;
    const deleted = await deletePermanentlyFromTrash(item.id);
    notify(deleted ? 'حُذفت اللجنة نهائيًا' : 'تعذر الحذف. تحقق من الاتصال وحاول مرة أخرى.', { error: !deleted });
    return deleted;
  };

  // Read from the cloud, not from state: state holds photos only for
  // committees opened on this device, and a restore replaces everything.
  const handleExportData = async () => {
    let items = [];
    try {
      items = await fetchAllCommitteesWithImages();
    } catch (error) {
      console.error('Failed to read backup data:', error);
    }
    if (items.length === 0) {
      throw new Error(committees.length === 0
        ? 'لا توجد لجان لحفظها.'
        : 'تعذر تجميع كل اللجان وصورها. تحقق من الاتصال وحاول مرة أخرى.');
    }
    downloadPdfFile(new File(
      [JSON.stringify(items, null, 2)],
      `TNVR_Committees_Backup_${todayIso()}.json`,
      { type: 'application/json' }
    ));
    notify(`حُفظت نسخة من ${formatCommitteeCount(items.length)}`);
  };

  const handleImportData = async file => {
    let items;
    try {
      items = JSON.parse(await file.text());
    } catch {
      throw new Error('تعذر قراءة الملف. اختر ملف نسخة احتياطية بصيغة JSON.');
    }
    if (!Array.isArray(items) || items.length === 0 || !items.every(item => item?.id && item?.title)) {
      throw new Error('هذا الملف ليس نسخة احتياطية من السجل.');
    }

    const withoutPhotos = items.filter(item => !Array.isArray(item.images) && Number(item.imageCount) > 0).length;
    const accepted = await confirm({
      title: `استبدال كل اللجان بـ${formatCommitteeCount(items.length)} من الملف؟`,
      body: withoutPhotos > 0
        ? `تنبيه: الملف لا يحتوي على صور ${formatCommitteeCount(withoutPhotos)}، وستُمسح صورها الحالية نهائيًا.`
        : 'ستُمسح اللجان الحالية غير الموجودة في الملف.',
      confirmLabel: 'استبدال اللجان',
      danger: true
    });
    if (!accepted) return;

    if (!await saveAllCommitteesToCloud(items)) {
      throw new Error('تعذر حفظ النسخة في السحابة. لم تتغير بياناتك الحالية.');
    }
    setCommittees(items);
    saveCommittees(items);
    notify('تم استرجاع النسخة');
  };

  const handleResetData = async () => {
    const accepted = await confirm({
      title: 'مسح كل اللجان الحقيقية؟',
      body: 'ستحل محلها أمثلة للتجربة على كل الأجهزة. حمّل نسخة احتياطية أولًا، فلا يمكن التراجع عن هذا.',
      confirmLabel: 'مسح واستبدال',
      danger: true
    });
    if (!accepted) return;
    if (!await resetCloudDBToDefault()) {
      throw new Error('تعذر الاستبدال. لم تتغير بياناتك الحالية.');
    }
    notify('وُضعت البيانات التجريبية');
  };

  const loadCommitteeImages = async committee => {
    if (Array.isArray(committee.images)) return committee;

    const images = await fetchCommitteeImages(committee.id);
    if (!Array.isArray(images)) {
      return { ...committee, _preserveExistingImages: true };
    }

    const hydrated = { ...committee, images, _preserveExistingImages: false };
    setCommittees(previous => previous.map(item => (
      item.id === committee.id ? { ...item, images, _preserveExistingImages: false } : item
    )));
    return hydrated;
  };

  const openDetail = async committee => {
    setDetailId(committee.id);
    setFailedImagesId(null);
    const hydrated = await loadCommitteeImages(committee);
    if (!Array.isArray(hydrated.images)) setFailedImagesId(committee.id);
  };

  const openEditor = async committee => {
    setForm({ committee: await loadCommitteeImages(committee) });
  };

  const prepareCommitteePdf = async (committee, onProgress) => {
    onProgress('جاري تحميل الصور');
    const hydrated = await loadCommitteeImages(committee);
    if (!Array.isArray(hydrated.images)) {
      throw new Error('تعذر تحميل صور اللجنة. تحقق من الاتصال ثم أعد المحاولة.');
    }
    const { createCommitteePdfFile } = await import('./utils/committeePdf');
    return createCommitteePdfFile(hydrated, { onProgress });
  };

  const prepareSummaryPdf = async (summary, onProgress) => {
    const { createSummaryPdfFile } = await import('./utils/committeePdf');
    return createSummaryPdfFile(summary, { onProgress });
  };

  const downloadReport = async (committee, onProgress) => {
    downloadPdfFile(await prepareCommitteePdf(committee, onProgress));
  };

  const existingDoctors = [...new Set(committees.flatMap(getCommitteeDoctors))];
  const cities = getCommitteeCities(committees);
  const years = [...new Set(committees.map(getCommitteeYear).filter(Boolean))].sort().reverse();
  const periodCounts = new Map();
  committees.forEach(({ monthYear }) => periodCounts.set(monthYear, (periodCounts.get(monthYear) || 0) + 1));

  const filtered = committees.filter(committee => (
    (selectedYear === 'all' || getCommitteeYear(committee) === selectedYear) &&
    (selectedMonth === 'all' || committee.monthYear === selectedMonth) &&
    (selectedCity === 'all' || normalizeArabic(inferCommitteeCity(committee)) === selectedCity) &&
    matchesCommitteeSearch(committee, searchQuery)
  ));
  const scope = [
    selectedCity !== 'all' && cities.find(option => option.key === selectedCity)?.city,
    selectedMonth !== 'all' ? selectedMonth : selectedYear !== 'all' && `سنة ${selectedYear}`,
    searchQuery.trim() && `"${searchQuery.trim()}"`
  ].filter(Boolean).join('، ');

  const applyFilters = ({ year = 'all', period = 'all', city = 'all' } = {}) => {
    setSearchQuery('');
    setSelectedYear(year);
    setSelectedMonth(period);
    setSelectedCity(city);
  };
  const selectYear = year => {
    setSelectedYear(year);
    setSelectedMonth('all');
  };
  const selectMonth = period => {
    setSelectedMonth(period);
    if (period !== 'all' && selectedYear !== 'all') setSelectedYear(getCommitteeYear({ monthYear: period }));
  };

  const detail = detailId ? committees.find(committee => committee.id === detailId) : null;
  const selectTab = next => {
    setTab(next);
    window.scrollTo(0, 0);
  };

  return (
    <div className="lg:ps-60">
      <AppNav active={tab} onSelect={selectTab} onAdd={() => setForm({ committee: null })} />

      {tab === 'committees' ? (
        <main className="app-main">
          <Summary committees={filtered} scope={scope} cloudStatus={cloudStatus} isSyncing={isSyncing} />

          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            {(cloudStatus === 'offline' || cloudStatus === 'error') && (
              <p role={cloudStatus === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-xl px-4 py-3 font-medium leading-relaxed ${cloudStatus === 'error' ? 'bg-danger text-surface' : 'bg-notice text-noticeink'}`}>
                {cloudStatus === 'error'
                  ? cloudError || 'رفضت السحابة العملية. تحقق من صلاحيات الحساب.'
                  : 'أنت دون اتصال. ما تسجله يُحفظ على هذا الجهاز ويُرسل عند عودة الإنترنت.'}
              </p>
            )}

            {committees.length > 0 && (
              <>
                <SearchBar query={searchQuery} onQuery={setSearchQuery} />
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <YearTabs years={years} selected={selectedYear} onSelect={selectYear} />
                    <PeriodPicker years={years} counts={periodCounts} year={selectedYear} selected={selectedMonth} onSelect={selectMonth} />
                  </div>
                  <CityChips cities={cities} selected={selectedCity} onSelect={setSelectedCity} />
                </div>
                <ResultBar count={filtered.length} isFiltered={Boolean(scope)} onClear={() => applyFilters()} sortOrder={sortOrder} onSortOrder={setSortOrder} />
              </>
            )}

            <div className="pt-1">
              {filtered.length > 0 ? (
                <CommitteeList committees={filtered} sortOrder={sortOrder} showCity={selectedCity === 'all'} onOpen={openDetail} />
              ) : committees.length > 0 ? (
                <div className="space-y-4 py-12 text-center">
                  <SearchX className="mx-auto h-10 w-10 text-muted" />
                  <p className="text-lg font-bold">لا توجد لجان تطابق بحثك</p>
                  <button type="button" onClick={() => applyFilters()} className="btn btn-primary">عرض كل اللجان</button>
                </div>
              ) : cloudStatus === 'connecting' ? (
                <p role="status" className="flex items-center justify-center gap-2 py-16 text-muted">
                  <Loader2 className="h-5 w-5 animate-spin" />جاري تحميل اللجان
                </p>
              ) : (
                <div className="space-y-4 py-12 text-center">
                  <ClipboardList className="mx-auto h-10 w-10 text-muted" />
                  <p className="text-lg font-bold">لم تُسجل أي لجنة بعد</p>
                  <button type="button" onClick={() => setForm({ committee: null })} className="btn btn-primary"><Plus className="h-5 w-5" />إضافة لجنة</button>
                </div>
              )}
            </div>
          </div>
        </main>
      ) : tab === 'stats' ? (
        <main className="app-main">
          <StatsPage
            committees={committees}
            years={years}
            year={selectedYear}
            onYear={selectYear}
            cities={cities}
            city={selectedCity}
            onCity={setSelectedCity}
            onReport={setShareSummary}
            onOpen={filters => {
              applyFilters(filters);
              selectTab('committees');
            }}
          />
        </main>
      ) : (
        <main className="app-main">
          <MorePage
            userEmail={authState.user.email}
            darkMode={darkMode}
            onDarkMode={setDarkMode}
            onLogout={handleLogout}
            onRestore={handleRestoreFromTrash}
            onDeleteForever={handlePermanentDelete}
            onExport={handleExportData}
            onImport={handleImportData}
            onReset={handleResetData}
          />
        </main>
      )}

      {detail && (
        <CommitteeDetail
          committee={detail}
          imagesFailed={failedImagesId === detail.id}
          onClose={() => setDetailId(null)}
          onEdit={openEditor}
          onDelete={handleDeleteCommittee}
          onShare={setShareCommittee}
          onDownload={downloadReport}
          onOpenPhoto={setPhotoIndex}
          onRetryImages={openDetail}
        />
      )}
      {detail && photoIndex !== null && (
        <PhotoViewer committee={detail} initialIndex={photoIndex} onClose={() => setPhotoIndex(null)} />
      )}
      {form && (
        <CommitteeForm
          committee={form.committee}
          existingDoctors={existingDoctors}
          existingCities={cities.map(option => option.city)}
          onSave={handleSaveCommittee}
          onClose={() => setForm(null)}
        />
      )}
      {shareCommittee && (
        <ShareSheet
          subject={shareCommittee}
          title={`تقرير اللجنة: ${shareCommittee.title}`}
          description={getCommitteePlace(shareCommittee)}
          onPreparePdf={prepareCommitteePdf}
          onClose={() => setShareCommittee(null)}
        />
      )}
      {shareSummary && (
        <ShareSheet
          subject={shareSummary}
          title={shareSummary.title}
          description={shareSummary.title}
          onPreparePdf={prepareSummaryPdf}
          onClose={() => setShareSummary(null)}
        />
      )}
    </div>
  );
}
