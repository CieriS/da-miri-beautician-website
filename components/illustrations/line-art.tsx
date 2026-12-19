import { Reveal } from "@/components/ui/reveal";
import { cn, cssVars } from "@/lib/utils";

interface Illustration {
  viewBox: string;
  strokeWidth: number;
  transform?: string;
  /** Tracciati disegnati in sequenza, nell'ordine dell'array. */
  paths: string[];
}

/* Illustrazioni line-art a tema relax, disegnate a mano in SVG. Sempre decorative (`aria-hidden`). */
const leaf: Illustration = {
  /** Foglia con nervatura centrale, venature e un piccolo stelo. */
  viewBox: "0 0 120 160",
  strokeWidth: 1.8,
  paths: [
    "M60 148C26 120 18 74 34 42C42 26 52 16 60 10C68 16 78 26 86 42C102 74 94 120 60 148z",
    "M60 156V24",
    "M60 64L40 48M60 88L34 70M60 112L40 98",
    "M60 64L80 48M60 88L86 70M60 112L80 98",
  ],
};

const oil: Illustration = {
  /** Goccia d'olio che cade su una superficie, con riflesso e piccole onde. */
  viewBox: "0 0 120 170",
  strokeWidth: 1.8,
  paths: [
    "M60 12C46 40 30 60 30 86c0 18 13 32 30 32s30-14 30-32c0-26-16-46-30-74z",
    "M44 84c0 10 6 18 14 20",
    "M60 132v6",
    "M28 150c10-6 22-6 32 0s22 6 32 0",
    "M16 162c14-5 30-5 44 0s30 5 44 0",
  ],
};

const stones: Illustration = {
  /** Pietre impilate in equilibrio, con una fogliolina accanto. */
  viewBox: "0 0 200 120",
  strokeWidth: 1.6,
  paths: [
    "M44 112c-18 0-30-6-30-16s16-18 46-18 50 6 50 16-14 18-36 18z",
    "M48 76c-6-10 4-20 22-20s32 6 30 16c-2 6-14 8-28 8s-20 0-24-4z",
    "M58 54c-2-8 6-14 16-14s18 4 16 12c-1 4-8 6-16 6s-14 0-16-4z",
    "M150 112c0-26 10-44 24-54",
    "M174 58c4 12-2 26-16 32c-4-12 2-26 16-32z",
    "M6 116h188",
  ],
};

const illustrations = {
  leaf,
  oil,
  stones,
  /* Alias temporanei dei vecchi soggetti (unghie): da togliere quando le sezioni usano i nuovi nomi. */
  polish: oil,
  file: stones,
  nails: leaf,
} satisfies Record<string, Illustration>;

export type IllustrationName = keyof typeof illustrations;

interface LineArtProps {
  name: IllustrationName;
  /** Classi del contenitore (larghezza): l'SVG lo riempie mantenendo le proporzioni. */
  className?: string;
}

/** Illustrazione a linea sottile che si traccia all'ingresso nel viewport (`.draw-path`). */
export function LineArt({ name, className }: LineArtProps) {
  const art: Illustration = illustrations[name];

  return (
    <Reveal className={className}>
      <svg
        viewBox={art.viewBox}
        fill="none"
        stroke="currentColor"
        strokeWidth={art.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        focusable="false"
        className={cn("block h-auto w-full overflow-visible")}
      >
        <g transform={art.transform}>
          {art.paths.map((d, index) => (
            <path key={d} d={d} pathLength={1} className="draw-path" style={cssVars({ "--draw-i": index })} />
          ))}
        </g>
      </svg>
    </Reveal>
  );
}
