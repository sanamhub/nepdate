// The two controls the landing pages share: tabs (the ARIA tabs pattern, arrows and Home/End move
// and pick) and copy buttons. Both work on the build-time HTML: without JavaScript the first tab
// stays open and the commands can still be selected by hand.

/** Wires one tab list; returns a function that picks a tab, for a page that opens another first. */
export function tabs(root: HTMLElement): (tab: HTMLButtonElement, focus?: boolean) => void {
  const list = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const select = (tab: HTMLButtonElement, focus = false) => {
    for (const other of list) {
      const on = other === tab;
      other.setAttribute("aria-selected", String(on));
      other.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(other.getAttribute("aria-controls") ?? "");
      if (panel) panel.hidden = !on;
    }
    if (focus) tab.focus();
  };
  list.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const moves: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 };
      const to = moves[event.key];
      if (to === undefined) return;
      event.preventDefault();
      select(list[(to + list.length) % list.length], true);
    });
  });
  return select;
}

/** Every `[data-copy]` button copies its value and says so for a moment. */
export function copyButtons() {
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy ?? "");
        button.textContent = "Copied";
      } catch {
        button.textContent = "Select and copy";
      }
      setTimeout(() => (button.textContent = "Copy"), 1600);
    });
  }
}

/** The visitor's desktop system, to open its tab first; null on phones and unknown systems. */
export function detectOs(): "windows" | "macos" | "linux" | null {
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.userAgent;
  if (/win/i.test(platform)) return "windows";
  if (/mac/i.test(platform) && !/iphone|ipad/i.test(navigator.userAgent)) return "macos";
  if (/linux|x11/i.test(platform) && !/android/i.test(navigator.userAgent)) return "linux";
  return null;
}
