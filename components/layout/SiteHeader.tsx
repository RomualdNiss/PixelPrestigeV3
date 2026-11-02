"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { localizedPath, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types/content";

type SiteHeaderProps = {
  locale: Locale;
  nav: NavItem[];
  labels: {
    ctaContact: string;
    localeSwitch: string;
  };
};

const headerLabels: Record<
  Locale,
  {
    closeMenu: string;
    mobileMenu: string;
    navigation: string;
    openMenu: string;
  }
> = {
  fr: {
    closeMenu: "Fermer le menu",
    mobileMenu: "Menu principal",
    navigation: "Navigation principale",
    openMenu: "Ouvrir le menu",
  },
  en: {
    closeMenu: "Close menu",
    mobileMenu: "Main menu",
    navigation: "Primary navigation",
    openMenu: "Open menu",
  },
};

export function SiteHeader({ locale, nav, labels: siteLabels }: SiteHeaderProps) {
  const pathname = usePathname();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [isCompact, setIsCompact] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const labels = headerLabels[locale];
  const isCondensed = isCompact || isMenuOpen;
  const headerVars = {
    "--active-header-height": isCondensed ? "var(--header-height-compact)" : "var(--header-height)",
  } as CSSProperties;

  // État « compact » : une sentinelle en haut de page sort du viewport dès qu'on
  // a défilé de 24 px. Pas d'écouteur scroll.
  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsCompact(!entry.isIntersecting);
    });

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsMenuOpen(false);
      }
    };

    media.addEventListener("change", handleChange);

    return () => {
      media.removeEventListener("change", handleChange);
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <>
      <div ref={sentinelRef} aria-hidden className="pointer-events-none absolute left-0 top-0 h-6 w-px" />
      <header
        style={headerVars}
        className={cn(
          "sticky top-0 z-[95] border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200",
          isCondensed
            ? "border-border bg-bg/85 shadow-[0_18px_50px_rgba(0,0,0,0.32)]"
            : "border-border-soft bg-bg/68",
        )}
      >
        <div
          className={cn(
            "container-default flex h-[var(--active-header-height)] items-center justify-between gap-4 transition-[height,padding] duration-200",
            isCondensed ? "py-3" : "py-4",
          )}
        >
          <Link href={localizedPath(locale, "/")} className="flex shrink-0 items-center">
            <Image
              src="/assets/img/logo_complet.svg"
              alt="Pixel Prestige"
              width={494}
              height={161}
              priority
              className={cn(
                "h-auto transition-[width] duration-200",
                isCondensed ? "w-[124px] sm:w-[140px]" : "w-[132px] sm:w-[148px]",
              )}
            />
          </Link>

          <nav aria-label={labels.navigation} className="hidden items-center gap-6 md:flex">
            {nav.map((item) => {
              const href = localizedPath(locale, item.href);
              const isActive = pathname === href;

              return (
                <Link
                  key={item.href}
                  href={href}
                  className={cn(
                    "text-sm transition-colors hover:text-text",
                    isActive ? "text-text" : "text-text-muted",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <LocaleSwitcher locale={locale} label={siteLabels.localeSwitch} />
            <ThemeToggle locale={locale} />
            <Link href={localizedPath(locale, "/contact")} className="btn-primary text-sm md:inline-flex">
              {siteLabels.ctaContact}
            </Link>
          </div>

          <div className="flex items-center md:hidden">
            <button
              type="button"
              aria-controls="mobile-navigation"
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? labels.closeMenu : labels.openMenu}
              onClick={() => setIsMenuOpen((open) => !open)}
              className="theme-icon-button h-11 w-11"
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Menu mobile : toujours dans le DOM, animé en CSS via data-open (cf.
          `.mobile-menu` dans globals.css) ; `inert` le retire du focus quand fermé. */}
      <div className="mobile-menu md:hidden" data-open={isMenuOpen ? "true" : "false"} inert={!isMenuOpen}>
        <button
          type="button"
          tabIndex={-1}
          aria-label={labels.closeMenu}
          onClick={() => setIsMenuOpen(false)}
          className="mobile-menu__backdrop fixed inset-0 z-[96] bg-overlay"
        />

        <div className="pointer-events-none fixed inset-0 z-[97] flex items-center justify-center px-4 py-4">
          <div
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label={labels.mobileMenu}
            className="mobile-menu__panel pointer-events-auto relative max-h-[calc(100dvh-2rem)] w-full overflow-y-auto rounded-[4px] border border-border bg-bg-soft shadow-[0_24px_70px_rgba(0,0,0,0.45)]"
          >
            <div
              aria-hidden
              className="mobile-menu__line pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-brand/80 to-transparent"
            />
            <div className="flex flex-col p-5">
              <div className="mobile-menu__item flex items-center justify-between gap-4 border-b border-border-soft pb-4">
                <p className="pixel-label text-[0.65rem] text-text-muted">{labels.mobileMenu}</p>
                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label={labels.closeMenu}
                  onClick={() => setIsMenuOpen(false)}
                  className="theme-icon-button h-10 w-10"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>

              <nav aria-label={labels.navigation} className="mt-6 flex flex-col gap-2">
                {nav.map((item, index) => {
                  const href = localizedPath(locale, item.href);
                  const isActive = pathname === href;

                  return (
                    <div
                      key={item.href}
                      className="mobile-menu__item relative w-full"
                      style={{ "--i": index + 1 } as CSSProperties}
                    >
                      <Link
                        href={href}
                        onClick={() => setIsMenuOpen(false)}
                        className={cn(
                          "flex w-full items-center rounded-[3px] border px-4 py-4 text-lg font-medium leading-[1.15] transition-colors",
                          isActive
                            ? "border-brand/40 bg-brand/18 text-white"
                            : "border-border-soft bg-surface-subtle text-text-muted hover:border-brand/35 hover:text-text",
                        )}
                      >
                        {item.label}
                      </Link>
                    </div>
                  );
                })}
              </nav>

              <div
                className="mobile-menu__item mt-5 flex flex-col gap-4 pt-5"
                style={{ "--i": nav.length + 1 } as CSSProperties}
              >
                <div className="flex items-center gap-3">
                  <LocaleSwitcher
                    locale={locale}
                    label={siteLabels.localeSwitch}
                    onNavigate={() => setIsMenuOpen(false)}
                  />
                  <ThemeToggle locale={locale} />
                </div>
                <Link
                  href={localizedPath(locale, "/contact")}
                  onClick={() => setIsMenuOpen(false)}
                  className="btn-primary w-full justify-center"
                >
                  {siteLabels.ctaContact}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
