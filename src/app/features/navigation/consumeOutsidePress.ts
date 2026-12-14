/**
 * A press outside a temporary surface (finder, browse panel) only dismisses that surface: the press
 * itself and the click that follows it must not reach what is underneath. Blocking lasts until that
 * click has been swallowed or the next press begins, so slow presses and touch taps (whose click
 * arrives late) are covered too.
 */
export function consumeOutsidePress(event: Event) {
  event.preventDefault();
  event.stopPropagation();
  const types = ["mousedown", "mouseup", "click", "auxclick", "contextmenu"] as const;
  const release = () => {
    for (const type of types) document.removeEventListener(type, swallow, true);
    document.removeEventListener("pointerdown", onNextPress, true);
  };
  function swallow(next: Event) {
    next.preventDefault();
    next.stopPropagation();
    if (next.type === "click" || next.type === "auxclick") release();
  }
  // A new press is a new intention: stop blocking before it is handled.
  function onNextPress() { release(); }
  for (const type of types) document.addEventListener(type, swallow, true);
  // Registered after the current press has finished dispatching.
  window.setTimeout(() => document.addEventListener("pointerdown", onNextPress, true), 0);
}
