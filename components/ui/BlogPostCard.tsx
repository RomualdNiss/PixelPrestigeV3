import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { localizedPath, type Locale } from "@/lib/i18n";
import type { BlogPost, Dictionary } from "@/types/content";
import { formatPostDate } from "@/lib/format-date";

type BlogPostCardProps = {
  locale: Locale;
  post: BlogPost;
  dictionary: Dictionary;
};

// Carte d'article : toute la carte est cliquable, date et durée en police pixel.
export function BlogPostCard({ locale, post, dictionary }: BlogPostCardProps) {
  const href = localizedPath(locale, `/blog/${post.slug}`);

  return (
    <article className="group h-full">
      <Link href={href} className="pg-card">
        <div className="pg-card__meta pixel-label">
          <time dateTime={post.date}>{formatPostDate(post.date, locale)}</time>
          {post.readingMinutes ? (
            <>
              <span aria-hidden>·</span>
              <span>
                {post.readingMinutes} {dictionary.blogPage.minutesLabel}
              </span>
            </>
          ) : null}
        </div>
        <h2 className="pg-card__title">{post.title}</h2>
        <p className="pg-card__text">{post.description}</p>
        <span className="pg-card__more">
          {dictionary.blogPage.readMore}
          <ArrowUpRight size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </Link>
    </article>
  );
}
