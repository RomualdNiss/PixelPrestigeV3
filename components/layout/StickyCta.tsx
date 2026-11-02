"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { TrackedLink } from "@/components/analytics/TrackedLink";

const DISMISS_KEY = "pp_sticky_cta_dismissed";

type StickyCtaProps = {
  href: string;
  title: string;
  body: string;
  cta: string;
  close: string;
};

// Carte d'appel à l'action flottante (grand écran uniquement, cf. CSS) : apparaît
// après le premier écran, s'efface à l'approche du bas de page, et peut être
// masquée pour la session.
export function StickyCta({ href, title, body, cta, close }: StickyCtaProps) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      let wasDismissed = false;

      try {
        wasDismissed = window.sessionStorage.getItem(DISMISS_KEY) === "1";
      } catch {
        wasDismissed = false;
      }

      const viewport = window.innerHeight;
      const end = document.documentElement.scrollHeight - viewport * 2.2;
      const y = window.scrollY;
      setVisible(!wasDismissed && y > viewport * 0.9 && y < end);
    };

    const handleScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* stockage indisponible : masqué pour cette page seulement */
    }
  };

  const shown = visible && !dismissed;

  return (
    <aside className="pp-sticky-cta pixel-frame" data-visible={shown ? "true" : "false"} inert={!shown}>
      <button type="button" onClick={dismiss} aria-label={close} className="pp-sticky-cta__close">
        <X size={14} />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element -- export statique, SVG local */}
      <img src="/assets/img/icone.svg" alt="" width={181} height={200} className="h-9 w-auto" />
      <div className="min-w-0">
        <p className="font-display text-[0.98rem] font-semibold text-text">{title}</p>
        <p className="text-[0.8rem] text-text-muted">{body}</p>
      </div>
      <TrackedLink href={href} location="home_sticky_cta" className="pp-sticky-cta__button">
        {cta}
      </TrackedLink>
    </aside>
  );
}
