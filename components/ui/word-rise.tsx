import { Fragment } from "react";
import { Accent } from "@/components/ui/accent";
import { splitWords, staggerIndex } from "@/lib/motion";
import type { RichText } from "@/lib/types";
import { cssVars } from "@/lib/utils";

/*
 * Titolo che entra parola per parola, in puro CSS (`.word-rise`): parte al primo paint,
 * senza JavaScript. Ogni parola è un `inline-block` (solo `transform`/`opacity`), gli
 * spazi restano nodi di testo: a capo, lettura e copia del testo non cambiano.
 */
export function WordRise({ value, start = 0 }: { value: RichText; start?: number }) {
  const words = splitWords(value.text);
  const accentWords = value.accent ? splitWords(value.accent) : [];

  const word = (text: string, index: number) => (
    <span className="word-rise" style={cssVars({ "--w": staggerIndex(start + index, 12) })}>
      {text}
    </span>
  );

  return (
    <>
      {words.map((text, index) => (
        <Fragment key={`t${index}`}>
          {index > 0 ? " " : null}
          {word(text, index)}
        </Fragment>
      ))}
      {accentWords.length > 0 ? (
        <>
          {" "}
          <Accent>
            {accentWords.map((text, index) => (
              <Fragment key={`a${index}`}>
                {index > 0 ? " " : null}
                {word(text, words.length + index)}
              </Fragment>
            ))}
          </Accent>
        </>
      ) : null}
    </>
  );
}
