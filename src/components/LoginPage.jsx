import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, PawPrint } from 'lucide-react';

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async event => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onLogin(username.trim(), password);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] flex-col md:items-center md:justify-center">
      <div className="safe-top flex flex-1 flex-col justify-end px-6 pb-8 pt-10 md:w-full md:max-w-md md:flex-none">
        <PawPrint aria-hidden="true" className="mb-5 h-12 w-12 text-primary" />
        <h1 className="text-3xl font-bold leading-snug">سجل اللجان الميدانية</h1>
        <p className="mt-2 text-lg leading-relaxed text-muted">تعقيم وتحصين كلاب الشوارع، موثقة لجنة بلجنة.</p>
      </div>

      <form onSubmit={submit} className="safe-bottom space-y-4 rounded-t-[28px] bg-surface px-6 pt-7 md:w-full md:max-w-md md:rounded-[28px] md:pb-7">
        <div>
          <label htmlFor="login-username" className="label">اسم المستخدم</label>
          <input id="login-username" type="text" required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck="false" dir="ltr" value={username} onChange={event => setUsername(event.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="login-password" className="label">كلمة المرور</label>
          <div className="relative" dir="ltr">
            <input id="login-password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className="field pe-12" />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} className="icon-btn absolute end-0 top-0 text-muted">
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="flex items-start gap-2 font-medium text-danger"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />{error}</p>}
        <button type="submit" disabled={submitting} className="btn btn-primary w-full">
          {submitting && <Loader2 className="h-5 w-5 animate-spin" />}{submitting ? 'جاري الدخول' : 'تسجيل الدخول'}
        </button>
      </form>
    </main>
  );
}
