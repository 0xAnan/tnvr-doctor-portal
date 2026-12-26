import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Download, Loader2, RefreshCw } from 'lucide-react';
import { canSharePdf, sharePdf, downloadPdfFile } from '../utils/pdfShare';
import { getCommitteePlace } from '../utils/committeeCatalog';
import Overlay, { SheetHeader } from './Overlay';

export default function ShareSheet({ committee, onPreparePdf, onClose }) {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState('جاري إعداد التقرير');
  const [error, setError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const preparation = useRef(null);
  const shareBusy = useRef(false);
  const preparePdf = useRef(onPreparePdf);
  const progressListener = useRef(null);
  preparePdf.current = onPreparePdf;

  useEffect(() => {
    let active = true;
    setFile(null);
    setError('');
    setProgress('جاري إعداد التقرير');
    progressListener.current = message => { if (active) setProgress(message); };
    // Reuse the same preparation during StrictMode's effect replay.
    if (!preparation.current || preparation.current.committee !== committee || preparation.current.attempt !== attempt) {
      preparation.current = {
        committee, attempt,
        promise: Promise.resolve().then(() => preparePdf.current(committee, message => progressListener.current?.(message)))
      };
    }
    preparation.current.promise.then(
      prepared => { if (active) setFile(prepared); },
      failure => { if (active) setError(failure.message || 'تعذر إعداد PDF. حاول مرة أخرى.'); }
    );
    return () => { active = false; progressListener.current = null; };
  }, [committee, attempt]);

  const supported = file && canSharePdf(file);
  const handleShare = async () => {
    if (!file || shareBusy.current) return;
    shareBusy.current = true;
    setSharing(true);
    setError('');
    try {
      await sharePdf(file, `تقرير اللجنة: ${committee.title}`);
      onClose();
    } catch (failure) {
      if (failure.name !== 'AbortError') {
        setError('تعذر فتح المشاركة. أعد المحاولة أو حمّل PDF وأرفقه في واتساب.');
      }
    } finally {
      shareBusy.current = false;
      setSharing(false);
    }
  };

  return (
    <Overlay variant="sheet" label="إرسال التقرير عبر واتساب" onClose={() => { if (!sharing) onClose(); }}>
      <SheetHeader title="إرسال التقرير عبر واتساب" onClose={onClose} disabled={sharing} />
      <div className="safe-bottom space-y-4 px-5">
        <p className="break-words text-muted">{getCommitteePlace(committee)}</p>
        {!file && !error && (
          <p role="status" className="flex min-h-12 items-center gap-3 font-medium">
            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />{progress}
          </p>
        )}
        {file && (
          <p className="leading-relaxed">
            {supported
              ? 'التقرير جاهز. اضغط إرسال، ثم اختر واتساب من القائمة.'
              : 'هذا الجهاز لا يدعم إرسال الملف مباشرة. حمّل التقرير، ثم أرفقه في محادثة واتساب.'}
          </p>
        )}
        {error && <p role="alert" className="font-medium text-danger">{error}</p>}
        {file && (
          <div className="grid gap-2">
            {supported && (
              <button type="button" onClick={handleShare} disabled={sharing} className="btn btn-send">
                {sharing ? <Loader2 className="h-5 w-5 animate-spin" /> : <MessageCircle className="h-5 w-5" />}إرسال واتساب
              </button>
            )}
            <button type="button" onClick={() => downloadPdfFile(file)} disabled={sharing} className={`btn ${supported ? 'btn-quiet' : 'btn-primary'}`}>
              <Download className="h-5 w-5" />تحميل PDF
            </button>
          </div>
        )}
        {!file && error && (
          <button type="button" onClick={() => setAttempt(previous => previous + 1)} className="btn btn-primary w-full">
            <RefreshCw className="h-5 w-5" />إعادة المحاولة
          </button>
        )}
      </div>
    </Overlay>
  );
}
