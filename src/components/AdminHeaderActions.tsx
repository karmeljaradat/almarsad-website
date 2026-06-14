import { Moon, Sun, Globe } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useTheme } from '@/hooks/useTheme';

/**
 * زر الترجمة والـ Dark Mode — يتضاف لكل header بالصفحات الإدارية
 */
const AdminHeaderActions = () => {
  const { lang, setLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const toggleLang = () => setLang(lang === 'ar' ? 'en' : 'ar');

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={toggleTheme}
        className="p-2 rounded-lg text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10 transition-all"
        title={theme === 'light' ? (lang === 'ar' ? 'الوضع الداكن' : 'Dark Mode') : (lang === 'ar' ? 'الوضع الفاتح' : 'Light Mode')}
      >
        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
      </button>

      <button
        onClick={toggleLang}
        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10 transition-all"
      >
        <Globe size={16} />
        {lang === 'ar' ? 'EN' : 'AR'}
      </button>
    </div>
  );
};

export default AdminHeaderActions;