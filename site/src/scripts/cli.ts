// The /cli page in the browser: the terminal's command tabs, the install and MCP tabs, and the
// copy buttons. Once the tool is released, the install tabs open on the visitor's system. Without
// JavaScript the first tab of each stays open.
import { copyButtons, detectOs, tabs } from "./ui";

for (const root of document.querySelectorAll<HTMLElement>("[data-tabs]")) {
  const select = tabs(root);
  const os = detectOs();
  const mine = os && root.querySelector<HTMLButtonElement>(`[role="tab"][data-os~="${os}"]`);
  // A tab marked "Soon" has nothing to install yet, so the page stays on the one that works.
  if (mine && !mine.querySelector(".soon")) select(mine);
}
copyButtons();
