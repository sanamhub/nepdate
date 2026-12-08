// The header's theme switch (ThemeToggle.astro). It stores the choice under Starlight's key, so the
// landing page, the docs and the patro open in the same theme. Where the browser has view
// transitions, the page crossfades into the new theme.
const root = document.documentElement;
const buttons = document.querySelectorAll<HTMLButtonElement>(".theme-toggle");

function sync() {
  const dark = root.dataset.theme === "dark";
  for (const button of buttons) button.setAttribute("aria-checked", String(dark));
}

function apply(next: "light" | "dark") {
  root.dataset.theme = next;
  sync();
  try {
    localStorage.setItem("starlight-theme", next);
  } catch {
    // Storage blocked (private window): the choice lasts for this page only.
  }
}

// The theme is read when the switch happens, not when the click lands, so two quick clicks during
// a crossfade end where they should.
const flip = () => apply(root.dataset.theme === "dark" ? "light" : "dark");

function toggle(this: HTMLButtonElement) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || calm) return flip();
  // Only the clicked switch gets the name (names must be unique, and the docs render two), so its
  // knob slides live above the page's crossfade.
  this.style.viewTransitionName = "theme-toggle";
  const transition = document.startViewTransition(flip);
  transition.finished.finally(() => (this.style.viewTransitionName = ""));
}

for (const button of buttons) button.addEventListener("click", toggle);
sync();
