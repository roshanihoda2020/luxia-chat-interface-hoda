/**
 * A press outside a temporary surface (finder, browse panel) only dismisses that surface: the press
 * itself and the click that follows it must not reach what is underneath.
 */
export function consumeOutsidePress(event: Event) {
  event.preventDefault();
  event.stopPropagation();
  const swallow = (next: Event) => {
    next.preventDefault();
    next.stopPropagation();
  };
  const types = ["mousedown", "mouseup", "click", "auxclick"] as const;
  for (const type of types) document.addEventListener(type, swallow, true);
  const release = () => {
    for (const type of types) document.removeEventListener(type, swallow, true);
  };
  // The click follows pointerup in the same task sequence; release shortly after the press ends.
  const onUp = () => {
    document.removeEventListener("pointerup", onUp, true);
    document.removeEventListener("pointercancel", onUp, true);
    window.setTimeout(release, 0);
  };
  document.addEventListener("pointerup", onUp, true);
  document.addEventListener("pointercancel", onUp, true);
  window.setTimeout(release, 1500);
}
