import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import PublicLayout from '@/components/PublicLayout';
import { useLanguage } from '@/i18n/LanguageContext';

const NotFound = () => {
  const location = useLocation();
  const { t, lang } = useLanguage();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <PublicLayout>
      <div className="flex min-h-screen items-center justify-center bg-muted">
        <div className="text-center">
          <h1 className="mb-4 text-6xl font-black text-foreground">404</h1>
          <p className="mb-4 text-xl text-muted-foreground">
            {lang === 'ar' ? 'الصفحة غير موجودة' : 'Page not found'}
          </p>
          <Link
            to="/"
            className="text-primary underline hover:text-primary/90"
          >
            {lang === 'ar' ? 'العودة للرئيسية' : 'Go home'}
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
};

export default NotFound;