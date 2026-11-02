"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Dictionary, ProcessStep } from "@/types/content";
import { observeOffscreen } from "@/lib/offscreen-observer";
import { PixelScreen } from "@/components/ui/PixelScreen";

type ProcessStoryProps = {
  title: string;
  lead: string;
  steps: ProcessStep[];
  monitor: Dictionary["home"]["processMonitor"];
};

// Mini-illustrations du moniteur, une par étape (empilées, fondu via data-active).
function ScopeIllustration() {
  return (
    <div className="pp-illus pp-illus--scope">
      {[0, 1, 2, 3].map((index) => (
        <p key={index} style={{ "--i": index } as CSSProperties}>
          <i />
          <span />
        </p>
      ))}
    </div>
  );
}

function DesignIllustration() {
  return (
    <div className="pp-illus pp-illus--design">
      <span className="pp-illus-block pp-illus-block--wide" />
      <span className="pp-illus-block pp-illus-block--tall" />
      <span className="pp-illus-block" />
      <span className="pp-illus-block" />
      <i className="pp-illus-pointer" />
    </div>
  );
}

function BuildIllustration() {
  return (
    <div className="pp-illus pp-illus--build">
      {[62, 40, 78, 30, 54, 70].map((width, index) => (
        <span
          key={index}
          style={{ "--w": `${width}%`, "--i": index, "--indent": index % 3 === 1 ? "14%" : "0%" } as CSSProperties}
        />
      ))}
    </div>
  );
}

function LaunchIllustration({ live }: { live: string }) {
  return (
    <div className="pp-illus pp-illus--launch">
      <p className="pp-illus-live pixel-label">
        <i className="pp-live-dot" />
        {live}
      </p>
      <div className="pp-illus-uptime">
        {Array.from({ length: 18 }, (_, index) => (
          <span key={index} style={{ "--i": index } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}

// Méthode en « scroll storytelling » : sur grand écran, un moniteur pixel reste
// collé à gauche et change d'étape (barre de progression, numéro, illustration)
// à mesure que les cartes de droite passent au centre de l'écran.
export function ProcessStory({ title, lead, steps, monitor }: ProcessStoryProps) {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;

    if (!list) {
      return;
    }

    const items = Array.from(list.querySelectorAll<HTMLElement>("[data-step]"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(Number((entry.target as HTMLElement).dataset.step));
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );

    items.forEach((item) => observer.observe(item));

    return () => observer.disconnect();
  }, []);

  const illustrations = [
    <ScopeIllustration key="scope" />,
    <DesignIllustration key="design" />,
    <BuildIllustration key="build" />,
    <LaunchIllustration key="launch" live={monitor.live} />,
  ];

  return (
    <section className="pp-process pp-section pp-cv pp-cv--tall">
      <div className="container-wide">
        <div className="pp-section-head">
          <p className="pp-eyebrow pixel-label">{monitor.stepLabel} 01 — 04</p>
          <h2 className="display-2 max-w-[20ch]">{title}</h2>
          <p className="lead max-w-2xl text-text-muted">{lead}</p>
        </div>

        <div className="pp-process__grid">
          <div className="pp-process__aside">
            <div ref={observeOffscreen} className="pp-process__sticky">
              <PixelScreen title={monitor.title} kind="terminal" className="pp-monitor">
                <div className="pp-monitor__head">
                  <span className="pp-monitor__num pixel-label">{String(active + 1).padStart(2, "0")}</span>
                  <div className="min-w-0">
                    <p className="pixel-label text-[0.62rem] text-[var(--mock-muted)]">
                      {monitor.stepLabel} {active + 1}/{steps.length}
                    </p>
                    <p className="pp-monitor__title">{steps[active]?.title}</p>
                  </div>
                </div>
                <div className="pp-seg" role="presentation">
                  {steps.map((step, index) => (
                    <i key={step.title} data-on={index <= active ? "true" : undefined} />
                  ))}
                </div>
                <div className="pp-monitor__stage">
                  {illustrations.slice(0, steps.length).map((illustration, index) => (
                    <div key={index} className="pp-monitor__layer" data-active={index === active ? "true" : undefined}>
                      {illustration}
                    </div>
                  ))}
                </div>
              </PixelScreen>
            </div>
          </div>

          <ol ref={listRef} className="pp-process__steps">
            {steps.map((step, index) => (
              <li
                key={step.title}
                data-step={index}
                data-active={index === active ? "true" : undefined}
                className="pp-step"
              >
                <p className="pp-step__num pixel-label">
                  {monitor.stepLabel} {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="display-3 mt-4">{step.title}</h3>
                <p className="mt-3 max-w-lg text-text-muted">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
