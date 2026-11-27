import type { Metadata } from "next";
import { Manrope, Space_Grotesk, Silkscreen } from "next/font/google";
import "./globals.css";
import "./landing.css";
import "./immersive.css";
import "./pages.css";
import { DocumentBoot } from "@/components/layout/DocumentBoot";
import { isLocale } from "@/lib/i18n";
import { siteConfig } from "@/lib/site";
import { THEME_META_ID, themeInitScript } from "@/lib/theme";
import { immersiveInitScript } from "@/lib/ribbon/detect";

const defaultSocialImage = "/assets/img/og-default.png";
const defaultKeywords = [
  "agence digitale Rouen",
  "site internet",
  "communication",
  "image de marque",
  "stratégie réseaux sociaux",
  "conception web",
  "Pixel Prestige",
  "développement web",
  "développement",
];

// Titres (h1 = LCP) : swap pour peindre tout de suite en police de repli ajustée.
const displayFont = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

// Texte courant : "optional" → jamais de changement de police en cours de lecture
// (CLS nul) ; sur connexion très lente, le corps reste en police système.
const bodyFont = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
  display: "optional",
});

// Police pixel d'accent (univers "arcade") — utilisée uniquement sur de courts
// labels / numéros via la classe `.pixel-label`, jamais sur le texte courant.
const pixelFont = Silkscreen({
  variable: "--font-pixel",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: defaultKeywords,
  verification: {
    google: "uXUCfCKsPFvpl_ueg0vSlsYzxKLOfEVz-e5j9d_WTdg",
  },
  icons: {
    icon: [
      { url: "/assets/img/icone.svg", type: "image/svg+xml" },
      { url: "/assets/img/icone.ico", sizes: "any" },
      { url: "/assets/img/icone.png", type: "image/png" },
    ],
    apple: [{ url: "/assets/img/icone.png" }],
  },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    images: [{ url: defaultSocialImage }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [defaultSocialImage],
  },
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale?: string }>;
}>) {
  const resolvedParams = await params;
  const lang = isLocale(resolvedParams?.locale ?? "") ? resolvedParams.locale : "fr";

  return (
    <html lang={lang} suppressHydrationWarning data-theme="dark">
      <head>
        <meta id={THEME_META_ID} name="theme-color" content="#0e0f15" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: immersiveInitScript }} />
      </head>
      <body className={`${displayFont.variable} ${bodyFont.variable} ${pixelFont.variable} text-text antialiased`}>
        <DocumentBoot />
        {children}
      </body>
    </html>
  );
}
