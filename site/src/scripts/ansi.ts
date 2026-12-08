// Turns the colour codes nepdate prints (SGR: bold, dim, reverse, red) into HTML spans, at build
// time, for the /cli page's terminal. Other codes are dropped; text is escaped.

const CLASSES: Record<string, string> = { "1": "t-bold", "2": "t-dim", "7": "t-today", "31": "t-red" };

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function ansiToHtml(input: string): string {
  let html = "";
  let open = new Set<string>();
  // Each piece is either plain text or one escape sequence's parameters.
  for (const [, params, text] of input.matchAll(/\x1b\[([\d;]*)m|([^\x1b]+)/g)) {
    if (text !== undefined) {
      html += open.size ? `<span class="${[...open].join(" ")}">${escape(text)}</span>` : escape(text);
      continue;
    }
    for (const code of (params || "0").split(";")) {
      if (code === "0") open = new Set();
      else if (CLASSES[code]) open.add(CLASSES[code]);
    }
  }
  return html;
}
