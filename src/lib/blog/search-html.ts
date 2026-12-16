// A post body (the editor's HTML) as the plain text a reader sees, for the search inside posts (lib/blog/search.ts). Server only in practice: it brings
// an HTML parser (parse5), far quicker than the jsdom the page uses (lib/blog/html.ts), since it reads every post. Its result is text, never markup.
import { parseFragment, type DefaultTreeAdapterTypes as Tree } from "parse5";

const BLOCK = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "ul", "ol", "dl", "dt", "dd", "blockquote", "pre", "table", "tr", "td", "th", "caption", "figure", "figcaption", "div", "section", "article", "aside", "header", "footer", "hr", "details", "summary"]);
const SKIP = new Set(["script", "style", "iframe", "video", "audio", "object", "svg", "noscript", "template", "textarea", "select"]);

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

type El = Tree.Element;
const isEl = (n: Tree.ChildNode): n is El => "tagName" in n;
const attr = (e: El, name: string) => e.attrs.find((a) => a.name === name)?.value ?? "";

/** the captions of a line that only holds images (the page draws one per image, or the first one's under a pair); null: the line has more than images */
function captions(nodes: Tree.ChildNode[]): string[] | null {
  const kids = nodes.filter((n) => !(n.nodeName === "#text" && !(n as Tree.TextNode).value.trim()) && n.nodeName !== "br" && n.nodeName !== "#comment");
  if (!kids.length || !kids.every((n) => isEl(n) && n.tagName === "img")) return null;
  const caps = (kids as El[]).map((e) => (attr(e, "src") ? clean(attr(e, "title")) : "")).filter(Boolean);
  return kids.length === 2 ? caps.slice(0, 1) : caps;
}

/**
 * the text of each block, in order, as the post's page shows it (lib/blog/html.ts): headings, paragraphs, list items, cells, code, captions and, last,
 * the footnotes. Words split by formatting stay whole ("<b>pri</b>vate"). Not addresses, alt texts, hidden parts or what an embed holds.
 */
export function htmlBlocks(html: string): string[] {
  const out: string[] = [], notes: string[] = [];
  let line = "";
  const flush = () => { const t = clean(line); if (t) out.push(t); line = ""; };
  const root = parseFragment(html);
  // a stack, not recursion: depth is the document's
  const stack: (Tree.ChildNode | "end")[] = [...root.childNodes].reverse();
  while (stack.length) {
    const n = stack.pop()!;
    if (n === "end") { flush(); continue; }
    if (n.nodeName === "#text") {
      // a figures band shows its items and its note only
      const up = (n as Tree.TextNode).parentNode;
      if (!(up && "tagName" in up && up.tagName === "figure" && attr(up, "data-type") === "figures")) line += (n as Tree.TextNode).value;
      continue;
    }
    if (!isEl(n) || SKIP.has(n.tagName) || n.attrs.some((a) => a.name === "hidden") || attr(n, "data-type") === "embed-block") continue;
    if (n.tagName === "br") { line += " "; continue; }
    if (n.parentNode === root && (n.tagName === "img" || n.tagName === "p")) {
      const caps = captions(n.tagName === "img" ? [n] : n.childNodes);
      if (caps) { flush(); out.push(...caps); continue; }
    }
    if (n.tagName === "img") continue;
    if (n.tagName === "sup" && attr(n, "data-type") === "footnote") { const t = clean(attr(n, "data-footnote")).slice(0, 600); if (t) notes.push(t); continue; }
    if (BLOCK.has(n.tagName)) { flush(); stack.push("end"); }
    for (let i = n.childNodes.length - 1; i >= 0; i--) stack.push(n.childNodes[i]);
  }
  flush();
  return [...out, ...notes];
}
