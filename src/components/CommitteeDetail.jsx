import React, { useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Calendar, Camera, ClipboardList, Download, ImageIcon, Loader2, MapPin, MessageCircle, Pencil, Printer, RefreshCw, Stethoscope, Tag, Trash2 } from 'lucide-react';
import { getCommitteePlace, inferCommitteeCity } from '../utils/committeeCatalog';
import { getCommitteeCounts, getCommitteeDoctors, getCommitteePhotos } from '../utils/committeeStats';
import { formatDate, formatNumber, formatPhotoCount } from '../utils/format';
import CommitteeReport from './CommitteeReport';
import Overlay, { PageHeader } from './Overlay';

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3 px-4 py-3">
      <Icon className="mt-1 h-5 w-5 shrink-0 text-muted" />
      <div className="min-w-0">
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="break-words text-[17px] font-medium leading-relaxed">{children}</dd>
      </div>
    </div>
  );
}

export default function CommitteeDetail({ committee, imagesFailed, onClose, onEdit, onDelete, onShare, onDownload, onOpenPhoto, onRetryImages }) {
  const [busy, setBusy] = useState(''); // '', 'pdf', 'print' or 'edit'
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [printing, setPrinting] = useState(false);
  const reportRef = useRef(null);
  const busyRef = useRef(false);

  const { males, females, total } = getCommitteeCounts(committee);
  const doctors = getCommitteeDoctors(committee);
  const { loaded, photos, count: photoCount } = getCommitteePhotos(committee);

  const run = async (name, task) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(name);
    setError('');
    setProgress('جاري التجهيز');
    try {
      await task();
    } catch (failure) {
      console.error(`Committee action "${name}" failed:`, failure);
      setError(failure.message || 'تعذر إعداد التقرير. حاول مرة أخرى.');
    } finally {
      busyRef.current = false;
      setBusy('');
    }
  };

  // The report stays mounted afterwards: phones return from print() before
  // the print preview has finished reading the page.
  const print = () => run('print', async () => {
    const { prepareReportAssets } = await import('../utils/committeePdf');
    flushSync(() => setPrinting(true));
    await prepareReportAssets(reportRef.current);
    window.print();
  });

  const edit = () => run('edit', () => onEdit(committee));

  return (
    <Overlay label={getCommitteePlace(committee)} onClose={onClose}>
      <PageHeader title="تفاصيل اللجنة" onBack={onClose}>
        <button type="button" onClick={edit} disabled={Boolean(busy)} className="btn px-3">
          {busy === 'edit' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Pencil className="h-5 w-5" />}
          تعديل
        </button>
      </PageHeader>

      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="px-5 pt-5">
          <h3 className="break-words text-2xl font-bold leading-snug">{getCommitteePlace(committee)}</h3>
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-4 text-[17px]">
            <span className="font-bold">{formatNumber(total)} كلب</span>
            {(males > 0 || females > 0) && (
              <>
                <span className="text-male">ذكور {formatNumber(males)}</span>
                <span className="text-female">إناث {formatNumber(females)}</span>
              </>
            )}
          </p>
        </div>

        <div className="space-y-6 p-4">
          <dl className="panel divide-y divide-line">
            <Fact icon={ClipboardList} label="النوع">{committee.type || 'غير محدد'}</Fact>
            <Fact icon={MapPin} label="المدينة">{inferCommitteeCity(committee)}</Fact>
            {committee.monthYear && <Fact icon={Tag} label="فترة الحملة">{committee.monthYear}</Fact>}
            <Fact icon={Calendar} label="تاريخ اللجنة">{formatDate(committee.date)}</Fact>
            <Fact icon={Stethoscope} label="الأطباء">
              {doctors.length > 0 ? doctors.map((doctor, index) => <span key={index} className="block">{doctor}</span>) : 'غير مسجل'}
            </Fact>
          </dl>

          {committee.notes && (
            <section>
              <h3 className="mb-2 px-1 text-lg font-bold">الملاحظات</h3>
              <p dir="auto" className="panel whitespace-pre-wrap break-words p-4 text-[17px] leading-loose">{committee.notes}</p>
            </section>
          )}

          <section>
            <div className="mb-2 flex min-h-11 items-center justify-between px-1">
              <h3 className="text-lg font-bold">{photoCount > 0 ? formatPhotoCount(photoCount) : 'الصور'}</h3>
              {photoCount > 0 && (
                <button type="button" onClick={edit} disabled={Boolean(busy)} className="flex min-h-11 items-center gap-1.5 font-bold text-primary">
                  <Camera className="h-5 w-5" />إضافة صور
                </button>
              )}
            </div>

            {imagesFailed && !loaded && (
              <button type="button" onClick={() => onRetryImages(committee)} className="btn btn-quiet mb-3 w-full text-danger">
                <RefreshCw className="h-5 w-5 shrink-0" />تعذر تحميل الصور. اضغط لإعادة المحاولة
              </button>
            )}

            {photos.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {photos.map((photo, index) => (
                  <button type="button" key={index} onClick={() => onOpenPhoto(index)} aria-label={photo.caption || `صورة ${index + 1}`} className={`overflow-hidden rounded-2xl bg-sunken ${index === 0 && photos.length % 2 === 1 ? 'col-span-2 aspect-[16/10]' : 'aspect-square'}`}>
                    <img src={photo.url || photo.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            {!loaded && !imagesFailed && photoCount > 0 && (
              <p role="status" className="mt-3 flex items-center gap-2 px-1 text-muted">
                <Loader2 className="h-5 w-5 animate-spin" />جاري تحميل الصور الكاملة
              </p>
            )}
            {photoCount === 0 && (
              <button type="button" onClick={edit} disabled={Boolean(busy)} className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-line font-bold text-primary">
                <ImageIcon className="h-7 w-7" />أضف صور اللجنة
              </button>
            )}
          </section>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button type="button" onClick={print} disabled={Boolean(busy) || !loaded} className="btn bg-surface">
              {busy === 'print' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Printer className="h-5 w-5" />}طباعة
            </button>
            <button type="button" onClick={() => onDelete(committee)} disabled={Boolean(busy)} className="btn bg-surface text-danger">
              <Trash2 className="h-5 w-5" />حذف اللجنة
            </button>
          </div>
        </div>
      </div>

      <div className="safe-bottom shrink-0 border-t border-line bg-surface px-4 pt-3">
        {error && <p role="alert" className="mb-2 font-medium text-danger">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => onShare(committee)} disabled={Boolean(busy)} className="btn btn-send flex-1">
            <MessageCircle className="h-5 w-5" />إرسال واتساب
          </button>
          <button type="button" onClick={() => run('pdf', () => onDownload(committee, setProgress))} disabled={Boolean(busy)} className="btn btn-quiet flex-1">
            {busy === 'pdf' ? <Loader2 className="h-5 w-5 shrink-0 animate-spin" /> : <Download className="h-5 w-5" />}
            <span aria-live="polite" className={busy === 'pdf' ? 'text-sm' : ''}>{busy === 'pdf' ? progress : 'تحميل PDF'}</span>
          </button>
        </div>
      </div>

      {printing && createPortal(
        <div className="committee-report-modal print-host" aria-hidden="true">
          <CommitteeReport committee={committee} reportRef={reportRef} />
        </div>,
        document.body
      )}
    </Overlay>
  );
}
