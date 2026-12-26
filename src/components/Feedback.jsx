import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check } from 'lucide-react';
import Overlay from './Overlay';

const FeedbackContext = createContext(null);
export const useFeedback = () => useContext(FeedbackContext);

/** In-app replacements for window.confirm and window.alert. */
export function FeedbackProvider({ children }) {
  const [question, setQuestion] = useState(null);
  const [notice, setNotice] = useState(null);

  const confirm = useCallback(options => new Promise(resolve => {
    setQuestion({ ...options, resolve });
  }), []);
  const notify = useCallback((message, options = {}) => {
    setNotice({ message, ...options, key: Date.now() });
  }, []);
  const api = useMemo(() => ({ confirm, notify }), [confirm, notify]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), notice.action || notice.error ? 8000 : 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const answer = value => {
    question.resolve(value);
    setQuestion(null);
  };

  return (
    <FeedbackContext.Provider value={api}>
      {children}

      {question && (
        <Overlay variant="sheet" label={question.title} onClose={() => answer(false)}>
          <div className="safe-bottom space-y-5 px-5 pt-6">
            <div className="space-y-2">
              <h2 className="text-xl font-bold leading-snug">{question.title}</h2>
              {question.body && <p className="leading-relaxed text-muted">{question.body}</p>}
            </div>
            <div className="grid gap-2">
              <button type="button" onClick={() => answer(true)} className={`btn ${question.danger ? 'btn-danger' : 'btn-primary'}`}>
                {question.confirmLabel}
              </button>
              <button type="button" onClick={() => answer(false)} className="btn btn-quiet">
                {question.cancelLabel || 'إلغاء'}
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {createPortal(
        <div className="no-print pointer-events-none fixed inset-x-3 z-[60] flex justify-center" style={{ bottom: 'calc(104px + env(safe-area-inset-bottom))' }} aria-live="polite">
          {notice && (
            <div key={notice.key} role={notice.error ? 'alert' : 'status'} className="pointer-events-auto flex min-h-14 w-full max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-2 text-page">
              {notice.error ? <AlertCircle className="h-5 w-5 shrink-0" /> : <Check className="h-5 w-5 shrink-0" />}
              <p className="flex-1 py-1 text-[15px] font-medium leading-snug">{notice.message}</p>
              {notice.action && (
                <button type="button" onClick={() => { setNotice(null); notice.action.run(); }} className="min-h-11 shrink-0 px-2 font-bold underline underline-offset-4">
                  {notice.action.label}
                </button>
              )}
            </div>
          )}
        </div>,
        document.body
      )}
    </FeedbackContext.Provider>
  );
}
