import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type WordRevealProps = {
  text: string;
  /** Portion du texte mise en valeur (dégradé de marque). */
  highlight?: string;
  as?: "h1" | "h2" | "p";
  /**
   * hero : chaque mot monte en place au chargement, opacité toujours à 1 (LCP sûr).
   * statement : les mots s'allument en cascade quand le bloc entre à l'écran
   * (à placer dans <Reveal mode="words">).
   */
  variant?: "hero" | "statement";
  /** Passe à la ligne avant la partie mise en valeur (une ligne = une couleur). */
  breakBeforeHighlight?: boolean;
  className?: string;
};

type Word = { text: string; highlighted: boolean };

function splitWords(text: string, highlight?: string): Word[] {
  const index = highlight ? text.indexOf(highlight) : -1;

  if (!highlight || index < 0) {
    return text.split(/\s+/).filter(Boolean).map((word) => ({ text: word, highlighted: false }));
  }

  const parts: Array<[string, boolean]> = [
    [text.slice(0, index), false],
    [highlight, true],
    [text.slice(index + highlight.length), false],
  ];

  return parts.flatMap(([part, highlighted]) =>
    part
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({ text: word, highlighted })),
  );
}

export function WordReveal({
  text,
  highlight,
  as: Tag = "h2",
  variant = "statement",
  breakBeforeHighlight = false,
  className,
}: WordRevealProps) {
  const words = splitWords(text, highlight);

  return (
    <Tag className={cn("pp-words", `pp-words--${variant}`, className)}>
      {words.map((word, index) => (
        <span key={`${word.text}-${index}`}>
          {breakBeforeHighlight && word.highlighted && index > 0 && !words[index - 1].highlighted ? <br /> : null}
          <span
            className={cn("pp-word", word.highlighted && "pp-word--hl")}
            style={{ "--w": index } as CSSProperties}
          >
            {word.text}
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
