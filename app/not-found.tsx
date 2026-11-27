import type { Metadata } from "next";
import Link from "next/link";
import { AmbientBackdrop } from "@/components/effects/AmbientBackdrop";
import { BackdropMount } from "@/components/immersive/BackdropMount";
import { RibbonMount } from "@/components/immersive/RibbonMount";
import { ScrambleText } from "@/components/effects/ScrambleText";

export const metadata: Metadata = {
  title: "404 — Page introuvable",
  robots: { index: false, follow: true },
};

// La page 404 est servie telle quelle pour n'importe quelle adresse inconnue
// (ErrorDocument dans .htaccess) : elle ne connaît pas la langue à l'avance. Les
// deux versions sont dans le HTML ; ce script choisit avant affichage d'après
// l'URL (/en/… → anglais), sans dépendre de l'hydratation.
const langScript = `(function(){try{if(/^\\/en(\\/|$)/.test(location.pathname)){document.documentElement.dataset.nfLang="en";document.documentElement.lang="en"}}catch(e){}})();`;

const copy = {
  fr: {
    kicker: "Erreur 404",
    title: "Cette page s'est perdue en route.",
    lead: "Le ruban a tourné en rond : l'adresse demandée n'existe pas, ou elle a été déplacée.",
    home: "Retour à l'accueil",
    homeHref: "/fr/",
    links: [
      { href: "/fr/services/", label: "Services" },
      { href: "/fr/blog/", label: "Blog" },
      { href: "/fr/contact/", label: "Nous contacter" },
    ],
  },
  en: {
    kicker: "Error 404",
    title: "This page got lost along the way.",
    lead: "The ribbon went round in circles: the address you asked for does not exist, or it has moved.",
    home: "Back to home",
    homeHref: "/en/",
    links: [
      { href: "/en/services/", label: "Services" },
      { href: "/en/blog/", label: "Blog" },
      { href: "/en/contact/", label: "Contact us" },
    ],
  },
} as const;

// 404 dans le même univers que le reste du site : fond « aurore en trame » et, au
// milieu du « 404 », le ruban de pixels plié en zéro qui tourne sur lui-même (arrêt
// « lost » de lib/ribbon/journey.ts). Sans WebGL, un zéro en police pixel le remplace.
export default function NotFound() {
  return (
    <div className="nf relative isolate flex min-h-dvh flex-col">
      <script dangerouslySetInnerHTML={{ __html: langScript }} />
      <AmbientBackdrop />
      <div id="backdrop-host" aria-hidden className="backdrop-host" />
      <div id="ribbon-host" aria-hidden className="ribbon-host" />
      <BackdropMount />
      <RibbonMount />

      <header className="nf__header container-wide">
        <Link href="/fr/" className="nf-only-fr" aria-label="Pixel Prestige — accueil">
          {/* eslint-disable-next-line @next/next/no-img-element -- export statique, SVG local */}
          <img src="/assets/img/logo_complet.svg" alt="Pixel Prestige" width={494} height={161} className="nf__logo" />
        </Link>
        <Link href="/en/" className="nf-only-en" aria-label="Pixel Prestige — home">
          {/* eslint-disable-next-line @next/next/no-img-element -- export statique, SVG local */}
          <img src="/assets/img/logo_complet.svg" alt="Pixel Prestige" width={494} height={161} className="nf__logo" />
        </Link>
      </header>

      <main className="nf__main container-wide">
        {/* Le « 404 » : deux chiffres en police pixel, et le ruban plié en zéro entre les deux. */}
        <p className="nf__digits pixel-label" aria-hidden>
          <span>4</span>
          <span className="nf__zero" data-ribbon-anchor="lost">
            <i>0</i>
          </span>
          <span>4</span>
        </p>

        {(["fr", "en"] as const).map((lang) => {
          const text = copy[lang];

          return (
            <div key={lang} lang={lang} className={`nf__copy nf-only-${lang}`}>
              <p className="nf__kicker pixel-label">
                <i aria-hidden />
                <ScrambleText text={text.kicker} />
              </p>
              <h1 className="display-2">{text.title}</h1>
              <p className="lead text-text-muted">{text.lead}</p>
              <div className="nf__actions">
                <Link href={text.homeHref} className="btn-primary">
                  {text.home}
                </Link>
                <ul className="nf__links">
                  {text.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="theme-link">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
