// Decides whether a dropdown should open above its button instead of below,
// so it doesn't run off the bottom of the window.

export function shouldOpenUpwards(trigger: HTMLElement | null, panelHeight: number): boolean {
  if (trigger === null) {
    return false;
  }

  const box = trigger.getBoundingClientRect();
  const spaceBelow = window.innerHeight - box.bottom;
  const spaceAbove = box.top;

  if (spaceBelow >= panelHeight) {
    return false;
  }
  return spaceAbove > spaceBelow;
}
