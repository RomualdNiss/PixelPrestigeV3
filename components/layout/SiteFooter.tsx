import Link from "next/link";
import { localizedPath, type Locale } from "@/lib/i18n";
import { siteConfig } from "@/lib/site";
import type { Dictionary } from "@/types/content";

type SiteFooterProps = {
  locale: Locale;
  dictionary: Dictionary;
};

export function SiteFooter({ locale, dictionary }: SiteFooterProps) {
  const { footer } = dictionary;
  const year = new Date().getFullYear();

  return (
    <footer className="pp-footer pp-cv">
      <div className="container-wide">
        <hr className="pixel-divider" />
        <div className="pp-footer__grid">
          <div className="max-w-sm">
            {/* eslint-disable-next-line @next/next/no-img-element -- export statique, SVG local */}
            <img src="/assets/img/logo_complet.svg" alt="Pixel Prestige" width={494} height={161} loading="lazy" className="h-auto w-[148px]" />
            <p className="mt-4 text-sm leading-relaxed text-text-muted">{dictionary.footerText}</p>
            <p className="pixel-label mt-4 text-[0.62rem] text-text-muted">{footer.location}</p>
          </div>

          <nav aria-label={footer.navTitle}>
            <p className="pp-footer__title pixel-label">{footer.navTitle}</p>
            <ul className="pp-footer__links">
              {dictionary.nav.map((item) => (
                <li key={item.href}>
                  <Link href={localizedPath(locale, item.href)}>{item.label}</Link>
                </li>
              ))}
              <li>
                <Link href={localizedPath(locale, "/contact")}>{dictionary.common.ctaContact}</Link>
              </li>
            </ul>
          </nav>

          <div>
            <p className="pp-footer__title pixel-label">{footer.contactTitle}</p>
            <ul className="pp-footer__links">
              <li>
                <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>
              </li>
              <li>
                <p className="text-text-muted">{dictionary.contactPage.responseInfo}</p>
              </li>
            </ul>
            <p className="pp-footer__title pixel-label mt-8">{footer.legalTitle}</p>
            <ul className="pp-footer__links">
              <li>
                <Link href={localizedPath(locale, "/mentions-legales")}>{dictionary.legalPage.title}</Link>
              </li>
              <li>
                <Link href={localizedPath(locale, "/politique-confidentialite")}>{dictionary.privacyPage.title}</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pp-footer__bottom">
          <p>
            © {year} {siteConfig.name}. {footer.rights}
          </p>
        </div>

        <p aria-hidden className="pp-footer__ghost pixel-label">
          Pixel Prestige
        </p>
      </div>
    </footer>
  );
}
