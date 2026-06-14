import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Loader2, Shield } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import type { AdminRole } from '@/auth/AuthContext';
import heroBg from '@/assets/hero-bg.jpg';

const roleRedirect: Record<AdminRole, string> = {
  admin: '/admin/dashboard',
  manager: '/admin/dashboard',
  legal: '/admin/dashboard',
  researcher: '/admin/field',
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { adminLogin, adminUser } = useAuth();

  useEffect(() => {
    if (adminUser) navigate(roleRedirect[adminUser.role] || '/admin/dashboard', { replace: true });
  }, [adminUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    const result = await adminLogin(email, password);
    if (result.success && result.role) {
      if (result.role === 'researcher') {
        setError(lang === 'ar' ? 'الباحث الميداني يستخدم التطبيق المحمول فقط' : 'Field researchers use the mobile app only');
        setIsSubmitting(false);
        return;
      }
      navigate(roleRedirect[result.role] || '/admin/dashboard');
    } else {
      const translateError = (err: string) => {
        if (lang === 'en') return err;
        const map: Record<string, string> = {
          'Login failed': 'فشل تسجيل الدخول',
          'Invalid email or password': 'البريد أو كلمة المرور غير صحيحة',
          'Connection error': 'تعذر الاتصال بالخادم',
        };
        return map[err] || err;
      };
      setError(translateError(result.error || t('login.error')));
    }
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen flex flex-row-reverse">

      {/* Right→rendered Left in RTL — branding panel (hidden on mobile) */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] relative overflow-hidden">
        <img src={heroBg} alt="" className="absolute inset-0 w-full h-full object-cover scale-105" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/85 via-black/70 to-transparent" />
        {/* grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'linear-gradient(hsl(var(--accent)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--accent)) 1px, transparent 1px)',
            backgroundSize: '52px 52px',
          }}
        />
        {/* glow */}
        <div
          className="absolute bottom-0 start-0 w-80 h-80 rounded-full opacity-15 blur-[80px]"
          style={{ background: 'hsl(var(--accent))' }}
        />

        {/* top logo */}
        <div className="relative z-10 p-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-white/15">
              <img src="/Logo1.PNG" alt="Logo" className="w-full h-full object-cover" />
            </div>
            <span className="text-white font-bold text-sm">{t('site.name')}</span>
          </div>
        </div>

        {/* bottom text */}
        <div className="relative z-10 p-10">
          <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-4">
            <Shield size={18} style={{ color: 'hsl(var(--accent))' }} />
          </div>
          <p className="text-white/45 text-sm leading-relaxed max-w-xs">
            {t('login.subtitle')}
          </p>
        </div>
      </div>

      {/* Right — form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 relative overflow-hidden"
        style={{
          background: 'hsl(var(--background))',
        }}
      >
        {/* dot pattern */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: 'radial-gradient(circle, hsl(var(--foreground)) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        {/* top gradient fade */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-accent/5 to-transparent" />
        {/* bottom gradient fade */}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-accent/5 to-transparent" />

        <div className="w-full max-w-sm relative z-10">

          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-10">
            <div className="w-14 h-14 rounded-2xl overflow-hidden border border-border mx-auto mb-4">
              <img src="/Logo1.PNG" alt="Logo" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-xl font-black text-foreground">{t('login.title')}</h1>
            <p className="text-muted-foreground text-sm mt-1">{t('login.subtitle')}</p>
          </div>

          {/* Desktop heading */}
          <div className="hidden lg:block mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-accent/20 bg-accent/8 text-accent text-xs font-bold mb-5 tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              {t('login.subtitle')}
            </div>
            <h1 className="text-2xl font-black text-foreground mb-1">
              {t('login.title')}
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Error */}
            {error && (
              <div className="flex items-start gap-2.5 bg-destructive/8 border border-destructive/25 text-destructive rounded-2xl p-4 text-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                {error}
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                {t('login.email')}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gmail.com"
                className="w-full px-4 py-3 rounded-2xl border border-input bg-muted/40 text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/50 transition-all"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                {t('login.password')}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 pe-12 rounded-2xl border border-input bg-muted/40 text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/50 transition-all"
                  required
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all duration-200 hover:opacity-90 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100 mt-2"
              style={{ background: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }}
            >
              {isSubmitting
                ? <><Loader2 size={17} className="animate-spin" /> {t('login.loggingIn') || '...'}</>
                : <><LogIn size={17} /> {t('login.submit')}</>
              }
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;