import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Globe, LogOut, Moon, Sun, Shield } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import { useTheme } from '@/hooks/useTheme';

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { t, lang, setLang } = useLanguage();
  const { adminUser, adminLogout, getAdminFullName } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const navItems = [
    { path: '/', label: t('nav.home') },
    { path: '/incidents', label: t('nav.incidents') },
    { path: '/map', label: t('nav.map') },
    { path: '/analytics', label: t('nav.analytics') },
    { path: '/about', label: t('nav.about') },
    { path: '/contact', label: t('nav.contact') },
  ];

  const toggleLang = () => setLang(lang === 'ar' ? 'en' : 'ar');
  const handleAdminLogout = () => { adminLogout(); navigate('/admin/login'); setMobileOpen(false); };
  const getDashboardPath = () => adminUser?.role?.toLowerCase() === 'researcher' ? '/admin/field' : '/admin/dashboard';

  return (
    <header className={`sticky top-0 z-50 hero-gradient transition-all duration-300 ${scrolled ? 'shadow-xl' : ''}`}>
      {/* bottom accent line */}
      <div className="absolute bottom-0 inset-x-0 h-px bg-white/10" />

      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          <div className="w-9 h-9 rounded-xl overflow-hidden border border-white/15 group-hover:border-white/30 transition-all duration-300">
            <img src="/Logo1.PNG" alt="Logo" className="w-full h-full object-cover" />
          </div>
          <div className="hidden sm:block">
            <p className="text-white font-bold text-sm leading-tight tracking-tight">{t('site.name')}</p>
            <p className="text-white/35 text-[11px]">{t('site.tagline')}</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-0.5 flex-1 justify-center">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  px-3.5 py-2 rounded-lg text-[13.5px] transition-all duration-200 whitespace-nowrap
                  ${active
                    ? 'text-white font-bold bg-white/12'
                    : 'text-white/50 font-normal hover:text-white/90 hover:bg-white/7'
                  }
                `}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="hidden md:flex items-center gap-1 shrink-0">

          {/* theme */}
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/8 transition-all duration-200"
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>

          {/* lang */}
          <button
            onClick={toggleLang}
            className="h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-[12px] font-bold text-white/40 hover:text-white hover:bg-white/8 transition-all duration-200"
          >
            <Globe size={13} />
            {lang === 'ar' ? 'EN' : 'AR'}
          </button>

          {/* separator */}
          <div className="w-px h-5 bg-white/12 mx-1" />

          {/* admin auth */}
          {adminUser && (
            <>
              <Link
                to={getDashboardPath()}
                className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-[12px] font-bold hover:bg-white/8 transition-all duration-200"
                style={{ color: 'hsl(var(--accent))' }}
              >
                <Shield size={12} />
                {getAdminFullName()}
              </Link>
              <button
                onClick={handleAdminLogout}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white/30 hover:text-red-400 hover:bg-red-400/10 transition-all duration-200"
              >
                <LogOut size={14} />
              </button>
            </>
          )}
        </div>

        {/* Mobile hamburger — only shows on mobile */}
        <button
          className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center text-white/80 hover:bg-white/10 transition-all duration-200"
          onClick={() => setMobileOpen(v => !v)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/8 pb-3">
          {/* nav links */}
          <div className="px-3 pt-2 flex flex-col gap-0.5">
            {navItems.map(item => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-4 py-2.5 rounded-xl text-sm transition-all ${
                    active ? 'text-white font-bold bg-white/10' : 'text-white/55 font-normal'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="mx-4 my-2.5 border-t border-white/8" />

          {/* util row */}
          <div className="px-3 flex gap-2">
            <button
              onClick={toggleTheme}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] text-white/55 bg-white/6"
            >
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              {theme === 'light' ? (lang === 'ar' ? 'داكن' : 'Dark') : (lang === 'ar' ? 'فاتح' : 'Light')}
            </button>
            <button
              onClick={() => { toggleLang(); setMobileOpen(false); }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-bold text-white/55 bg-white/6"
            >
              <Globe size={14} />
              {lang === 'ar' ? 'English' : 'عربي'}
            </button>
          </div>

          {/* mobile auth */}
          {adminUser && (
            <>
              <div className="mx-4 my-2.5 border-t border-white/8" />
              <div className="px-3 flex flex-col gap-0.5">
                <Link
                  to={getDashboardPath()}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-bold flex items-center gap-2 bg-white/5"
                  style={{ color: 'hsl(var(--accent))' }}
                >
                  <Shield size={14} /> {getAdminFullName()}
                </Link>
                <button
                  onClick={handleAdminLogout}
                  className="px-4 py-2.5 rounded-xl text-[13px] text-white/40 flex items-center gap-2 w-full"
                >
                  <LogOut size={14} /> {lang === 'ar' ? 'تسجيل خروج' : 'Logout'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;