import React, { useEffect, useState } from 'react';
import { ChevronLeft, DatabaseBackup, Download, History, Loader2, LogOut, Moon, RotateCcw, Trash2, Upload } from 'lucide-react';
import { fetchAuditLogs, fetchTrashBin } from '../cloudDb';
import { getCommitteePlace, inferCommitteeCity } from '../utils/committeeCatalog';
import { getCommitteeCounts } from '../utils/committeeStats';
import { formatDate, formatNumber } from '../utils/format';
import { useFeedback } from './Feedback';
import Overlay, { PageHeader } from './Overlay';

const LOG_COLORS = { create: 'bg-send', update: 'bg-male', delete: 'bg-danger' };

function Row({ icon: Icon, label, hint, onClick, danger, children }) {
  return (
    <button type="button" onClick={onClick} className={`flex min-h-16 w-full items-center gap-3.5 px-4 py-3 text-start active:bg-sunken ${danger ? 'text-danger' : ''}`}>
      <Icon className="h-6 w-6 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-bold">{label}</span>
        {hint && <span className="block text-[15px] leading-snug text-muted">{hint}</span>}
      </span>
      {children}
    </button>
  );
}

const Loading = () => (
  <p role="status" className="flex items-center justify-center gap-2 py-16 text-muted"><Loader2 className="h-5 w-5 animate-spin" />جاري التحميل</p>
);

function LogPage({ onClose }) {
  const [logs, setLogs] = useState(null);
  useEffect(() => {
    let active = true;
    fetchAuditLogs().then(items => { if (active) setLogs(items); });
    return () => { active = false; };
  }, []);

  return (
    <Overlay label="سجل العمليات" onClose={onClose}>
      <PageHeader title="سجل العمليات" onBack={onClose} />
      <div className="flex-1 overflow-y-auto overscroll-contain p-4">
        {!logs && <Loading />}
        {logs?.length === 0 && <p className="py-16 text-center text-muted">لا توجد عمليات مسجلة. كل إضافة أو تعديل أو حذف سيظهر هنا.</p>}
        {logs?.length > 0 && (
          <ul className="panel divide-y divide-line">
            {logs.map((log, index) => (
              <li key={log.id || index} className="flex gap-3 px-4 py-3">
                <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${LOG_COLORS[log.type] || 'bg-muted'}`} />
                <div className="min-w-0">
                  <p className="break-words font-medium leading-relaxed">{log.message}</p>
                  <p className="break-words text-[15px] text-muted"><bdi>{log.user || 'الأدمن'}</bdi><span className="block">{log.timestamp}</span></p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Overlay>
  );
}

function TrashPage({ onClose, onRestore, onDeleteForever }) {
  const [items, setItems] = useState(null);
  const [busyId, setBusyId] = useState('');
  const load = () => fetchTrashBin().then(setItems);
  useEffect(() => { load(); }, []);

  const run = async (item, action) => {
    setBusyId(item.id);
    try {
      if (await action(item)) await load();
    } finally {
      setBusyId('');
    }
  };

  return (
    <Overlay label="المحذوفات" onClose={onClose}>
      <PageHeader title="المحذوفات" onBack={onClose} />
      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
        {!items && <Loading />}
        {items?.length === 0 && <p className="py-16 text-center text-muted">لا توجد لجان محذوفة. ما تحذفه يبقى هنا حتى تستعيده.</p>}
        {items?.map(item => (
          <article key={item.id} className="panel p-4">
            <div>
              <div>
                <h3 className="break-words text-[17px] font-bold leading-snug">{getCommitteePlace(item)}</h3>
                <p className="text-[15px] text-muted">{inferCommitteeCity(item)}{item.monthYear && `، حملة ${item.monthYear}`}</p>
                <p className="text-[15px] text-muted">{formatDate(item.date)}، {formatNumber(getCommitteeCounts(item).total)} كلب</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" disabled={Boolean(busyId)} onClick={() => run(item, onRestore)} className="btn btn-primary">
                {busyId === item.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <RotateCcw className="h-5 w-5" />}استعادة
              </button>
              <button type="button" disabled={Boolean(busyId)} onClick={() => run(item, onDeleteForever)} className="btn btn-quiet text-danger">حذف نهائي</button>
            </div>
          </article>
        ))}
      </div>
    </Overlay>
  );
}

function BackupPage({ onClose, onExport, onImport, onReset }) {
  const { notify } = useFeedback();
  const [busy, setBusy] = useState('');
  const run = async (name, action) => {
    setBusy(name);
    try {
      await action();
    } catch (error) {
      console.error(`Backup action "${name}" failed:`, error);
      notify(error.message, { error: true });
    } finally {
      setBusy('');
    }
  };
  const chooseFile = event => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) run('import', () => onImport(file));
  };
  const spinner = <Loader2 className="h-5 w-5 animate-spin" />;

  return (
    <Overlay label="النسخ الاحتياطي" onClose={() => { if (!busy) onClose(); }}>
      <PageHeader title="النسخ الاحتياطي" onBack={() => { if (!busy) onClose(); }} />
      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        <section className="panel space-y-3 p-4">
          <h3 className="text-lg font-bold">حفظ نسخة</h3>
          <p className="leading-relaxed text-muted">ملف واحد فيه كل اللجان وصورها، يُحفظ على هذا الجهاز.</p>
          <button type="button" disabled={Boolean(busy)} onClick={() => run('export', onExport)} className="btn btn-primary w-full">
            {busy === 'export' ? spinner : <Download className="h-5 w-5" />}{busy === 'export' ? 'جاري تجميع الصور' : 'تحميل النسخة'}
          </button>
        </section>
        <section className="panel space-y-3 p-4">
          <h3 className="text-lg font-bold">استرجاع نسخة</h3>
          <p className="leading-relaxed text-muted">تحل اللجان الموجودة في الملف محل كل اللجان الحالية.</p>
          <label className={`btn btn-quiet w-full cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-primary ${busy ? 'opacity-60' : ''}`}>
            {busy === 'import' ? spinner : <Upload className="h-5 w-5" />}اختيار ملف
            <input type="file" accept=".json,application/json" disabled={Boolean(busy)} onChange={chooseFile} className="sr-only" />
          </label>
        </section>
        <section className="panel space-y-3 p-4">
          <h3 className="text-lg font-bold">بيانات تجريبية</h3>
          <p className="leading-relaxed text-muted">يمسح كل اللجان الحقيقية ويضع مكانها أمثلة للتجربة.</p>
          <button type="button" disabled={Boolean(busy)} onClick={() => run('reset', onReset)} className="btn btn-quiet w-full text-danger">
            {busy === 'reset' && spinner}استبدال اللجان ببيانات تجريبية
          </button>
        </section>
      </div>
    </Overlay>
  );
}

export default function MorePage({ userEmail, darkMode, onDarkMode, onLogout, onRestore, onDeleteForever, onExport, onImport, onReset }) {
  const [page, setPage] = useState('');
  const close = () => setPage('');
  const username = String(userEmail || '').replace(/@tnvr\.local$/, '');

  return (
    <>
      <header className="safe-top border-b border-line bg-surface">
        <div className="mx-auto max-w-2xl px-4 pb-5 pt-3 sm:px-6">
          <h1 className="text-2xl font-bold">المزيد</h1>
          {username && <p className="mt-1 text-muted">الحساب: <bdi>{username}</bdi></p>}
        </div>
      </header>

      <div className="mx-auto max-w-2xl space-y-4 p-4 sm:px-6">
        <div className="panel divide-y divide-line">
          <Row icon={History} label="سجل العمليات" hint="من أضاف وعدّل وحذف" onClick={() => setPage('logs')}><ChevronLeft className="h-5 w-5 text-muted" /></Row>
          <Row icon={Trash2} label="المحذوفات" hint="استعادة لجنة محذوفة" onClick={() => setPage('trash')}><ChevronLeft className="h-5 w-5 text-muted" /></Row>
          <Row icon={DatabaseBackup} label="النسخ الاحتياطي" hint="حفظ كل البيانات أو استرجاعها" onClick={() => setPage('backup')}><ChevronLeft className="h-5 w-5 text-muted" /></Row>
        </div>

        <div className="panel divide-y divide-line">
          <button type="button" role="switch" aria-checked={darkMode} onClick={() => onDarkMode(!darkMode)} className="flex min-h-16 w-full items-center gap-3.5 px-4 text-start">
            <Moon className="h-6 w-6 shrink-0" />
            <span className="flex-1 text-[17px] font-bold">الوضع الداكن</span>
            <span aria-hidden="true" className={`flex h-8 w-14 items-center rounded-full p-1 ${darkMode ? 'justify-end bg-primary' : 'justify-start bg-muted'}`}>
              <span className="h-6 w-6 rounded-full bg-surface" />
            </span>
          </button>
          <Row icon={LogOut} label="تسجيل الخروج" danger onClick={onLogout} />
        </div>
      </div>

      {page === 'logs' && <LogPage onClose={close} />}
      {page === 'trash' && <TrashPage onClose={close} onRestore={onRestore} onDeleteForever={onDeleteForever} />}
      {page === 'backup' && <BackupPage onClose={close} onExport={onExport} onImport={onImport} onReset={onReset} />}
    </>
  );
}
