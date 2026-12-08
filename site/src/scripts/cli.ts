// The /cli page in the browser: the terminal's command tabs, the install and MCP tabs, and the
// copy buttons. Once the tool is released, the install tabs open on the visitor's system. Without
// JavaScript the first tab of each stays open.
//
// The terminal plays once on load: each command types and prints (the times are in cli.css), then
// the next command's pill opens, and the playing pill fills as it goes. Picking a pill stops the
// run and shows that command whole; the round button pauses it, and at the end offers a replay.
// With reduced motion it never starts.
import { copyButtons, detectOs, tabs } from "./ui";

for (const root of document.querySelectorAll<HTMLElement>("[data-tabs]")) {
  const select = tabs(root);
  if (root.hasAttribute("data-term")) {
    terminal(root, select);
    continue;
  }
  const os = detectOs();
  const mine = os && root.querySelector<HTMLButtonElement>(`[role="tab"][data-os~="${os}"]`);
  // A tab marked "Soon" has nothing to install yet, so the page stays on the one that works.
  if (mine && !mine.querySelector(".soon")) select(mine);
}
copyButtons();

function terminal(root: HTMLElement, select: (tab: HTMLButtonElement) => void) {
  if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const list = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const button = root.querySelector<HTMLButtonElement>("[data-term-play]");
  if (!button || list.length === 0) return;

  const panelOf = (tab: HTMLButtonElement) => document.getElementById(tab.getAttribute("aria-controls") ?? "");
  // How long one command takes, matching cli.css: a pause, 42ms a character, a beat, 60ms a line,
  // then time to read it, longer for longer output.
  const length = (tab: HTMLButtonElement) => {
    const pre = panelOf(tab)?.querySelector("pre");
    const chars = Number(pre?.style.getPropertyValue("--len") || 0);
    const lines = pre?.querySelectorAll(".t-line").length ?? 0;
    return 350 + chars * 42 + 300 + lines * 60 + 2200 + lines * 180;
  };

  let index = 0;
  let timer = 0;
  let left = 0; // ms of the current command still to play
  let started = 0; // when the current stretch began
  let state: "playing" | "paused" | "done" = "done";

  const clearTyping = () => {
    for (const tab of list) {
      panelOf(tab)?.classList.remove("is-typing");
      tab.classList.remove("is-running");
    }
  };
  const show = (next: typeof state, label: string) => {
    state = next;
    button.dataset.state = next;
    button.setAttribute("aria-label", label);
  };
  const schedule = () => {
    started = performance.now();
    timer = window.setTimeout(() => (index + 1 < list.length ? play(index + 1) : finish()), left);
  };
  const play = (i: number) => {
    index = i;
    select(list[i]);
    clearTyping();
    left = length(list[i]);
    const panel = panelOf(list[i]);
    if (panel) {
      void panel.offsetWidth; // restart the CSS animations
      panel.classList.add("is-typing");
    }
    list[i].style.setProperty("--dur", `${left}ms`);
    list[i].classList.add("is-running");
    root.classList.remove("is-paused");
    show("playing", "Pause");
    schedule();
  };
  const pause = () => {
    if (state !== "playing") return;
    window.clearTimeout(timer);
    left -= performance.now() - started;
    root.classList.add("is-paused");
    show("paused", "Play");
  };
  const resume = () => {
    if (state !== "paused") return;
    root.classList.remove("is-paused");
    show("playing", "Pause");
    schedule();
  };
  // Ends the run, leaving the current command whole.
  const finish = () => {
    window.clearTimeout(timer);
    root.classList.remove("is-paused");
    clearTyping();
    show("done", "Replay");
  };

  button.hidden = false;
  button.addEventListener("click", () => {
    if (state === "playing") pause();
    else if (state === "paused") resume();
    else play(0);
  });
  // A visitor picking a command takes over from the run.
  for (const tab of list) {
    tab.addEventListener("click", finish);
    tab.addEventListener("keydown", (event) => {
      if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) finish();
    });
  }
  // A background tab stops the clock but not always the animations, so hold both.
  let hiddenPause = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "playing") {
      pause();
      hiddenPause = true;
    } else if (!document.hidden && hiddenPause) {
      hiddenPause = false;
      resume();
    }
  });

  play(0);
}
