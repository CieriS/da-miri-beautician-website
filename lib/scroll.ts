/** Bordi verticali in pixel, rispetto alla finestra. */
export interface VerticalSpan {
  top: number;
  bottom: number;
}

/**
 * Di quanti pixel scorrere perché `target` stia dentro `area` (la parte di finestra libera da
 * header e barra). Zero se si vede già tutto; se è più alto dell'area conta l'inizio.
 */
export function scrollToReveal(target: VerticalSpan, area: VerticalSpan): number {
  const fromTop = target.top - area.top;
  const fromBottom = target.bottom - area.bottom;
  if (fromTop < 0) return fromTop;
  return Math.max(0, Math.min(fromBottom, fromTop));
}
