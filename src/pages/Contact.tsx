import PublicLayout from '@/components/PublicLayout';
import PageHero from '@/components/PageHero';
import { useLanguage } from '@/i18n/LanguageContext';
import { Mail, MapPin, Phone, Globe, ExternalLink, MessageSquare } from 'lucide-react';

const Contact = () => {
  const { t, lang } = useLanguage();

  const contactInfo = [
    { icon: Mail, label: t('contact.email'), value: 'info@observatory.ps', href: 'mailto:info@observatory.ps' },
    { icon: Phone, label: t('contact.phone'), value: '+970 2 123 4567', href: 'tel:+97021234567' },
    { icon: MapPin, label: t('contact.address'), value: lang === 'ar' ? 'فلسطين' : 'Palestine', href: null },
  ];

  const links = [
    { icon: Globe, label: lang === 'ar' ? 'الموقع الإلكتروني' : 'Website', value: 'observatory.ps', href: '#' },
    { icon: ExternalLink, label: lang === 'ar' ? 'تويتر / إكس' : 'Twitter / X', value: '@observatory_ps', href: '#' },
    { icon: ExternalLink, label: lang === 'ar' ? 'فيسبوك' : 'Facebook', value: 'Palestinian Observatory', href: '#' },
    { icon: ExternalLink, label: lang === 'ar' ? 'تيليجرام' : 'Telegram', value: '@observatory_ps', href: '#' },
  ];

  return (
    <PublicLayout>
      <PageHero
        icon={MessageSquare}
        title={t('contact.title')}
        subtitle={t('contact.subtitle')}
        center
      />

      <section className="py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Contact info */}
            <div className="rounded-3xl border border-border bg-card p-8">
              <h2 className="text-lg font-black text-foreground mb-8">{t('contact.info.title')}</h2>
              <div className="space-y-5">
                {contactInfo.map((item, i) => (
                  <div key={i} className="flex items-center gap-4 group">
                    <div className="w-11 h-11 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/20 transition-colors duration-300">
                      <item.icon size={17} className="text-accent" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">{item.label}</p>
                      {item.href ? (
                        <a href={item.href} className="text-sm font-semibold text-foreground hover:text-accent transition-colors">
                          {item.value}
                        </a>
                      ) : (
                        <p className="text-sm font-semibold text-foreground">{item.value}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Social links */}
            <div className="rounded-3xl border border-border bg-card p-8">
              <h2 className="text-lg font-black text-foreground mb-8">{t('contact.links.title')}</h2>
              <div className="space-y-3">
                {links.map((link, i) => (
                  <a
                    key={i}
                    href={link.href}
                    className="flex items-center gap-4 p-3.5 rounded-2xl hover:bg-muted/60 transition-all duration-200 group"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/20 transition-colors duration-300">
                      <link.icon size={16} className="text-accent" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors">{link.label}</p>
                      <p className="text-xs text-muted-foreground">{link.value}</p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Contact;