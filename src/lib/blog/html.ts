// A CMS post body (sanitized HTML from the editor) made ready for the post layouts (components/v3/post): sanitized once more here (the site does not
// trust what it did not write), then given the pb-* markup the layouts already style: numbered h2s with ids (for the contents and scroll-spy), paragraphs,
// lists, quotes, figures and code. Tags with no pb-* twin (tables, h4, hr, inline code…) are styled under .pb-body--html (post.css).
// Plus the small text helpers: heading ids, word count, reading time. Runs on the server only (jsdom, through isomorphic-dompurify).
import DOMPurify from "isomorphic-dompurify";
import { cmsSrcSet, SIZES } from "@/lib/media/cms-image";
import { embedSrc, ownMediaPath, ownOrigins } from "@/lib/blog/embeds";
import { youtubeFacade } from "@/lib/blog/youtube";

/** how wide a body picture is drawn, for its srcset: the text column, wider ("wide"), the screen ("bleed"); a pair's picture, half the wider frame */
const FIG_SIZES: Record<string, string> = { col: SIZES.column, wide: "(max-width: 1100px) 100vw, 1200px", bleed: SIZES.full };
const PAIR_SIZES = "(max-width: 860px) 100vw, 600px";

export type Section = { id: string; t: string };
/** what the Media table knows about an image, by its URL */
export type MediaInfo = { w: number | null; h: number | null; alt: string | null };
/** notes: the footnotes' texts, in order (the body's markers link to #fn-1…; the layouts list them, Body.tsx Footnotes) */
export type PreparedBody = { html: string; sections: Section[]; words: number; readMin: number; summary: string; notes: string[] };

/** ids the page around the body already uses */
const RESERVED = ["main", "pa-t", "pa-more-t", "pbv-t", "pbv-next-t", "pc-t", "pc-more-t"];

/** a heading's text as an id: lower case, ascii, words joined by "-" */
export function slugify(text: string) {
  const s = text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return s || "section";
}

/** hands out ids, each once: a repeat gets -2, -3… */
export function idMaker(taken: Iterable<string> = RESERVED) {
  const used = new Set(taken);
  return (text: string) => {
    const base = slugify(text);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  };
}

export const countWords = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** minutes at ~220 words a minute, never under one */
export const readMinutes = (words: number) => Math.max(1, Math.round(words / 220));

/** the first ~160 characters of a text, cut at a word */
export function summarize(text: string, max = 160) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1), at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.–—-]+$/, "")}…`;
}

/** the URLs of a body's images (to look their sizes up in the Media table) */
export const imageUrls = (html: string) => [...html.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/gi)].map((m) => m[1]);

// The CMS's own sanitizer settings (src/cms/lib/sanitize.ts); what may be embedded is in ./embeds (iframe players, our own videos).
const PURIFY = {
  ADD_TAGS: ["iframe", "figure", "figcaption", "video", "source"],
  ADD_ATTR: ["allow", "allowfullscreen", "frameborder", "target", "rel", "controls", "loop", "muted", "playsinline", "poster", "preload", "colspan", "rowspan", "data-type", "data-callout", "data-footnote", "data-size"],
  FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "object", "embed", "base", "meta", "link"],
  FORBID_ATTR: ["style", "autoplay"],
  ALLOW_DATA_ATTR: false,
};
const safeSrc = (v: string | null) => !!v && ((v.startsWith("/") && !v.startsWith("//")) || /^https?:\/\//i.test(v));

const text = (el: Element) => (el.textContent || "").replace(/\s+/g, " ").trim();
const isBlank = (el: Element) => !text(el) && !el.querySelector("img, iframe, video, .pb-yt");
/** the text of a tree with a space between blocks (textContent runs "Title</h2><p>Text" together) */
const BLOCK = /^(P|H[1-6]|LI|BLOCKQUOTE|PRE|TD|TH|FIGCAPTION|FIGURE|DIV|UL|OL|TABLE|TR|BR|HR)$/;
function plain(node: Node): string {
  let s = "";
  node.childNodes.forEach((c) => {
    if (c.nodeType === 3) s += c.nodeValue;
    else if (c.nodeType === 1) { const pad = BLOCK.test((c as Element).tagName) ? " " : ""; s += pad + plain(c) + pad; }
  });
  return s;
}

export function prepareBody(html: string, media: Record<string, MediaInfo> = {}, opts: { dek?: string } = {}): PreparedBody {
  const frag = DOMPurify.sanitize(html, { ...PURIFY, RETURN_DOM_FRAGMENT: true }) as DocumentFragment;
  const doc = frag.ownerDocument;
  const el = (tag: string, cls?: string) => { const e = doc.createElement(tag); if (cls) e.className = cls; return e; };
  const rename = (from: Element, tag: string) => {
    const to = el(tag);
    for (const a of [...from.attributes]) to.setAttribute(a.name, a.value);
    to.append(...from.childNodes);
    from.replaceWith(to);
    return to;
  };

  // iframes only as an allowed player (YouTube rewritten to its privacy mode), sandboxed
  frag.querySelectorAll("iframe").forEach((f) => {
    const src = embedSrc(f.getAttribute("src"));
    if (!src) { f.remove(); return; }
    f.setAttribute("src", src);
    f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups");
    f.setAttribute("loading", "lazy");
    f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    if (!f.getAttribute("title")) f.setAttribute("title", "Embedded player");
    // a YouTube video: its thumbnail until the reader presses play (lib/blog/youtube.ts); Body.tsx loads the player then
    const yt = youtubeFacade(src);
    if (!yt) return;
    const a = doc.createElement("a");
    a.className = "pb-yt"; a.href = yt.watch; a.setAttribute("data-yt", yt.player);
    a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener noreferrer"); a.setAttribute("aria-label", "Play the YouTube video");
    const img = doc.createElement("img");
    img.className = "pb-yt__img"; img.src = yt.thumb; img.alt = ""; img.setAttribute("loading", "lazy"); img.setAttribute("decoding", "async");
    img.setAttribute("width", "480"); img.setAttribute("height", "360");
    const btn = doc.createElement("span"); btn.className = "pb-yt__btn"; btn.setAttribute("aria-hidden", "true");
    a.append(img, btn);
    f.replaceWith(a);
  });
  // videos only from our own media library (their sources and poster too); one with nothing of ours left goes, with a figure it was alone in
  const origins = ownOrigins();
  frag.querySelectorAll("video, source").forEach((v) => {
    if (v.hasAttribute("src")) { const own = ownMediaPath(v.getAttribute("src"), "video", origins); if (own) v.setAttribute("src", own); else v.removeAttribute("src"); }
    if (v.tagName !== "VIDEO") return;
    const poster = ownMediaPath(v.getAttribute("poster"), "image", origins);
    if (poster) v.setAttribute("poster", poster); else v.removeAttribute("poster");
    // with a poster to show, nothing of the file loads until play; without one, its first frame (a few KB) stands in for it
    v.setAttribute("controls", ""); v.setAttribute("preload", poster ? "none" : "metadata"); v.setAttribute("playsinline", "");
  });
  frag.querySelectorAll("source:not([src])").forEach((s) => s.remove());
  frag.querySelectorAll("video").forEach((v) => {
    if (v.getAttribute("src") || v.querySelector("source[src]")) return;
    const fig = v.parentElement?.tagName === "FIGURE" ? v.parentElement : null;
    if (fig && fig.querySelectorAll("img, iframe, video").length === 1) fig.remove(); else v.remove();
  });
  // every other src / href safe
  frag.querySelectorAll("[src]").forEach((e) => { if (!safeSrc(e.getAttribute("src"))) e.removeAttribute("src"); });
  frag.querySelectorAll("a[target=_blank]").forEach((a) => a.setAttribute("rel", "noopener noreferrer"));

  // blocks: empty paragraphs go, an h1 in the body becomes an h2 (the page has its own h1)
  for (const b of [...frag.children]) {
    if ((b.tagName === "P" || /^H[1-6]$/.test(b.tagName)) && isBlank(b)) b.remove();
    else if (b.tagName === "H1") rename(b, "h2");
  }

  const all = plain(frag);
  const summary = summarize(all), words = countWords(`${opts.dek || ""} ${all}`);

  // footnotes: <sup data-type="footnote" data-footnote="…"> (the CMS editor's) become numbered links to the notes, in order; an empty one goes.
  // Their text is an attribute, so it never counts as the body's words or summary
  const notes: string[] = [];
  frag.querySelectorAll('sup[data-type="footnote"]').forEach((s) => {
    const t = (s.getAttribute("data-footnote") || "").replace(/\s+/g, " ").trim().slice(0, 600);
    if (!t) { s.remove(); return; }
    const n = notes.push(t);
    const sup = el("sup", "pb-fn"), a = el("a");
    a.id = `fnref-${n}`; a.setAttribute("href", `#fn-${n}`); a.setAttribute("aria-label", `Note ${n}`); a.textContent = String(n);
    sup.append(a); s.replaceWith(sup);
  });

  // h2s: an id from the text, the layouts' number + title spans (never one of the notes' ids)
  const nextId = idMaker([...RESERVED, ...notes.flatMap((_, i) => [`fn-${i + 1}`, `fnref-${i + 1}`])]);
  const sections: Section[] = [];
  frag.querySelectorAll("h2").forEach((h, i) => {
    const t = text(h), id = nextId(t);
    sections.push({ id, t });
    const n = el("span", "pb-h2__n"); n.setAttribute("aria-hidden", "true"); n.textContent = String(i + 1).padStart(2, "0");
    const span = el("span", "pb-h2__t"); span.append(...h.childNodes);
    h.id = id; h.className = "pb-h2"; h.setAttribute("data-reveal", "");
    h.replaceChildren(n, span);
  });
  frag.querySelectorAll("h3").forEach((h) => h.classList.add("pb-h3"));

  // images: lazy, async, their size and alt from the Media table when known
  frag.querySelectorAll("img").forEach((img) => {
    if (!img.getAttribute("src")) { img.remove(); return; }
    if (!img.hasAttribute("loading")) img.setAttribute("loading", "lazy");
    if (!img.hasAttribute("decoding")) img.setAttribute("decoding", "async");
    const m = media[img.getAttribute("src")!];
    if (m?.w && m.h && !img.hasAttribute("width") && !img.hasAttribute("height")) { img.setAttribute("width", String(m.w)); img.setAttribute("height", String(m.h)); }
    if (!img.getAttribute("alt")) img.setAttribute("alt", m?.alt || "");
  });

  // a library photo also comes 640 and 1280 px wide (lib/media/cms-image.ts): its srcset, at the width it is drawn (the column, wider, the screen)
  const responsive = (img: Element, sizes: string) => {
    const src = img.getAttribute("src")!, set = cmsSrcSet(src, media[src]?.w);
    if (set && !img.hasAttribute("srcset")) { img.setAttribute("srcset", set); img.setAttribute("sizes", sizes); }
  };

  // a figure in the layouts' markup around one image (its own proportions: .pb-fig--free), as wide as the editor set it (data-size: wide / bleed)
  const figure = (img: Element, cap: string | null) => {
    const asked = img.getAttribute("data-size"), size = asked === "wide" || asked === "bleed" ? asked : "col";
    img.removeAttribute("data-size");
    const fig = el("figure", size === "bleed" ? "pb-fig" : "pb-fig pb-fig--free"); fig.setAttribute("data-size", size); fig.setAttribute("data-reveal", "");
    responsive(img, FIG_SIZES[size]);
    const ph = el("div", "pb-fig__ph"); img.classList.add("pb-fig__img"); ph.append(img); fig.append(ph);
    if (cap) { const c = el("figcaption", "pb-cap"); c.textContent = cap; fig.append(c); }
    return fig;
  };

  // two images side by side, one caption (the editor's "Image pair": two images on one line)
  const pair = (imgs: Element[]) => {
    const fig = el("figure", "pb-pair"); fig.setAttribute("data-reveal", "");
    const row = el("div", "pb-pair__row");
    const cap = imgs.map((img) => img.getAttribute("title")).find((t) => t && t.trim()) ?? null;
    for (const img of imgs) { img.removeAttribute("title"); img.removeAttribute("data-size"); responsive(img, PAIR_SIZES); img.classList.add("pb-fig__img"); const ph = el("div", "pb-fig__ph"); ph.append(img); row.append(ph); }
    fig.append(row);
    if (cap) { const c = el("figcaption", "pb-cap"); c.textContent = cap; fig.append(c); }
    return fig;
  };
  // the figures band (the editor's "Figures"): numbers with labels, and a note
  const stats = (b: Element) => {
    const box = el("div", "pb-stats"); box.setAttribute("data-reveal", "");
    const list = el("ul", "pb-stats__list");
    for (const li of b.querySelectorAll("li")) {
      const n = text(li.querySelector("strong") ?? el("i")), l = text(li.querySelector("span") ?? el("i"));
      if (!n && !l) continue;
      const item = el("li", "pb-stat"), sn = el("strong", "pb-stat__n"), sl = el("span", "pb-stat__l");
      sn.textContent = n; sl.textContent = l; item.append(sn, sl); list.append(item);
    }
    box.append(list);
    const note = text(b.querySelector("figcaption") ?? el("i"));
    if (note) { const p = el("p", "pb-stats__note"); p.textContent = note; box.append(p); }
    return list.children.length ? box : null;
  };
  // the editor's Video block: <figure data-type="video"><video …></video><figcaption>…</figcaption></figure>, in the embeds' 16:9 frame
  const videoFigure = (b: Element) => {
    const fig = el("figure", "pb-embed pb-video"); fig.setAttribute("data-reveal", "");
    const video = b.querySelector("video");
    if (!video) return fig;
    fig.append(video);
    const cap = text(b.querySelector("figcaption") ?? el("i"));
    if (cap) { const c = el("figcaption", "pb-cap"); c.textContent = cap; fig.append(c); }
    return fig;
  };
  // a callout: its first paragraph is the title, the rest the text
  const callout = (b: Element) => {
    b.className = "pb-callout"; b.setAttribute("data-reveal", "");
    const ps = [...b.children].filter((c) => c.tagName === "P" && text(c));
    [...b.children].filter((c) => c.tagName === "P" && !text(c)).forEach((c) => c.remove());
    ps.forEach((p, i) => p.classList.add(i === 0 && ps.length > 1 ? "pb-callout__t" : "pb-callout__b"));
  };

  for (const b of [...frag.children]) {
    switch (b.tagName) {
      case "P": {
        // a paragraph that only holds images (the editor's inline images): one figure each, the title as its caption
        const imgs = [...b.querySelectorAll("img")];
        if (imgs.length && !text(b) && [...b.children].every((c) => c.tagName === "IMG" || c.tagName === "BR")) {
          // two images on one line: a pair side by side (the first title is its caption); otherwise one figure each
          if (imgs.length === 2) b.replaceWith(pair(imgs));
          else b.replaceWith(...imgs.map((img) => { const cap = img.getAttribute("title"); img.removeAttribute("title"); return figure(img, cap); }));
        } else b.classList.add("pb-p");
        break;
      }
      case "UL": case "OL": {
        if (b.getAttribute("data-type") === "taskList") { b.classList.add("pb-tasks"); break; }
        b.classList.add("pb-list");
        if (b.tagName === "OL") {
          b.classList.add("pb-list--ol");
          const start = parseInt(b.getAttribute("start") || "1", 10);
          if (start > 1) b.setAttribute("style", `counter-reset: pb ${start - 1}`);
        }
        break;
      }
      case "BLOCKQUOTE": {
        // the quote in a figure; a last paragraph that starts with a dash is its attribution
        const fig = el("figure", "pb-quote"); fig.setAttribute("data-reveal", "");
        b.replaceWith(fig); fig.append(b);
        const ps = [...b.children].filter((c) => c.tagName === "P");
        const last = ps.at(-1);
        if (ps.length > 1 && last && /^[—–-]\s*/.test(text(last))) {
          const by = el("figcaption", "pb-quote__by"); by.textContent = text(last).replace(/^[—–-]\s*/, ""); last.remove(); fig.append(by);
        }
        break;
      }
      case "IMG": {
        // an image on its own line (a block image): a figure, the title as its caption
        const cap = b.getAttribute("title"); b.removeAttribute("title");
        const at = el("i"); b.replaceWith(at); at.replaceWith(figure(b, cap));   // hold its place while figure() moves it
        break;
      }
      case "FIGURE": {
        if (b.getAttribute("data-type") === "figures") { const s = stats(b); if (s) b.replaceWith(s); else b.remove(); break; }
        if (b.getAttribute("data-type") === "video") { b.replaceWith(videoFigure(b)); break; }
        if (b.querySelector("iframe, video, .pb-yt")) { b.classList.add("pb-embed"); break; }
        const img = b.querySelector("img");
        if (!img) break;
        const cap = b.querySelector("figcaption");
        b.replaceWith(figure(img, cap ? text(cap) : null));
        break;
      }
      case "VIDEO": {
        // a video on its own line (older posts): the same figure as the editor's Video block
        const fig = el("figure"); b.replaceWith(fig); fig.append(b); fig.replaceWith(videoFigure(fig));
        break;
      }
      case "PRE": {
        b.classList.add("pb-code");
        const lang = /(?:^|\s)language-([\w+#-]+)/.exec(b.querySelector("code")?.className || "")?.[1];
        if (lang && lang !== "plaintext") b.setAttribute("data-lang", lang);
        break;
      }
      case "TABLE": {
        // tables scroll sideways inside their own box, never the page
        b.removeAttribute("class");
        const box = el("div", "pb-table"); box.setAttribute("role", "region"); box.setAttribute("aria-label", "Table"); box.setAttribute("tabindex", "0");
        b.replaceWith(box); box.append(b);
        break;
      }
      case "DIV": {
        if (b.getAttribute("data-type") === "embed-block") {
          if (!b.querySelector("iframe, .pb-yt")) b.remove();
          else { b.className = "pb-embed"; b.querySelector("iframe")?.removeAttribute("class"); }
        } else if (b.hasAttribute("data-callout")) b.classList.add("pb-callout");
        break;
      }
      case "ASIDE": if (b.hasAttribute("data-callout") || b.getAttribute("data-type") === "callout") callout(b); break;
    }
  }

  const box = doc.createElement("div");
  box.append(frag);
  return { html: box.innerHTML, sections, words, readMin: readMinutes(words), summary, notes };
}
