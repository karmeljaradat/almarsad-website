import { useLanguage } from '@/i18n/LanguageContext';
import type { ApiNewsItem } from '@/hooks/useHomeData';
import newsImg1 from '@/assets/news-1.jpg';
import newsImg2 from '@/assets/news-2.jpg';
import newsImg3 from '@/assets/news-3.jpg';

const newsImagesFallback = [newsImg1, newsImg2, newsImg3];

interface LatestNewsSectionProps {
  news: ApiNewsItem[];
  loading?: boolean;
}

const NewsSkeleton = () => (
  <div className="rounded-2xl border border-border bg-card overflow-hidden animate-pulse">
    <div className="aspect-[4/3] bg-muted" />
    <div className="p-6 space-y-3">
      <div className="h-4 bg-muted rounded w-3/4" />
      <div className="h-3 bg-muted rounded w-full" />
      <div className="h-3 bg-muted rounded w-2/3" />
    </div>
  </div>
);

const LatestNewsSection = ({ news, loading }: LatestNewsSectionProps) => {
  const { t } = useLanguage();

  return (
    <section className="py-20 bg-muted/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <span className="text-accent font-bold text-sm uppercase tracking-wider">
            {t('home.latestNews')}
          </span>
          <h2 className="text-3xl font-black text-foreground mt-2">
            {t('home.latestNews')}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <NewsSkeleton key={i} />)
          ) : (
            news.map((item, i) => (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm hover:shadow-xl transition-all duration-500 animate-fade-in"
                style={{ animationDelay: `${i * 0.15}s` }}
              >
                <div className="relative overflow-hidden aspect-[4/3]">
                  <img
                    src={item.image ?? newsImagesFallback[i % newsImagesFallback.length]}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/60 to-transparent" />
                  <span className="absolute bottom-3 start-3 text-xs text-primary-foreground/80 font-medium bg-primary/50 backdrop-blur-sm px-3 py-1 rounded-lg">
                    {item.publishDate}
                  </span>
                </div>
                <div className="p-6">
                  <h3 className="text-lg font-bold text-foreground mb-3 line-clamp-2 group-hover:text-accent transition-colors duration-300">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                    {item.summary}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
};

export default LatestNewsSection;