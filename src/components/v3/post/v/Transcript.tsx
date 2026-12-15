"use client";
// A video post's transcript beside the video (PostV, 1100px and up: open, a column as tall as the video that scrolls inside itself) or under it
// (narrower screens): a native <details>, closed, so the page stays the video's and the transcript is one quiet line.
// The text is in the server HTML whether it is open or not: search engines index content in disclosures that people can open, and AI crawlers,
// which do not run JavaScript, read it as is. Nothing here hides it any other way. Works without JavaScript; find-in-page opens it in Chrome.
//
// Synced (an uploaded video whose transcript the CMS lined up with its subtitles, Post.transcriptSync): each sentence is a span with its start
// time. Only while the transcript is open, the sentence being said is marked (and, while the video plays, the rest steps back) and kept in view inside the transcript's own box (never by
// scrolling the page), and a click on a sentence plays the video from there. The words, and what crawlers read, are the same either way.
import { useEffect, useRef, type ReactNode } from "react";
import type { SyncSegment, TranscriptSync } from "@/lib/blog/transcript";

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};
const seconds = (ms: number) => (ms / 1000).toFixed(2);

/** one paragraph, cut where its synced stretches start; the spaces between them stay outside the spans */
function syncedParagraph(text: string, segs: SyncSegment[]): ReactNode[] {
  const out: ReactNode[] = [];
  if (segs[0][1] > 0) out.push(text.slice(0, segs[0][1]));
  segs.forEach(([, off, ms], k) => {
    const piece = text.slice(off, segs[k + 1]?.[1] ?? text.length);
    const words = piece.trimEnd();
    out.push(<span key={off} className="pv-tr__seg" data-t={seconds(ms)}>{words}</span>);
    if (piece.length > words.length) out.push(piece.slice(words.length));
  });
  return out;
}

/** the last start at or before `t` (seconds); -1 before the first */
export function segmentAt(times: ArrayLike<number>, t: number): number {
  let lo = 0, hi = times.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t + 0.05) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

const QUIET_AFTER_SCROLL = 4000;

/** marks the sentence being said and seeks on click; attached only while the transcript is open */
function useSync(ref: React.RefObject<HTMLDetailsElement | null>, sync: TranscriptSync | null) {
  useEffect(() => {
    const details = ref.current;
    const video = details?.closest("article")?.querySelector<HTMLVideoElement>(".pv-player video");
    const box = details?.querySelector<HTMLElement>(".pv-tr__t");
    if (!sync || !details || !video || !box) return;
    const spans = [...box.querySelectorAll<HTMLElement>(".pv-tr__seg")];
    const times = Float64Array.from(spans, (s) => Number(s.dataset.t));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let current = -1, quietUntil = 0, listening = false;
    details.dataset.live = "";
    // the box is a keyboard stop only when it scrolls
    const scrollable = () => {
      if (box.scrollHeight > box.clientHeight + 1) { box.tabIndex = 0; box.setAttribute("role", "region"); box.setAttribute("aria-label", "Transcript"); }
      else { box.removeAttribute("tabindex"); box.removeAttribute("role"); box.removeAttribute("aria-label"); }
    };
    const resize = new ResizeObserver(scrollable);
    resize.observe(box);

    const follow = (el: HTMLElement) => {
      if (performance.now() < quietUntil || box.scrollHeight <= box.clientHeight) return;
      const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
      if (top >= box.scrollTop && top + el.offsetHeight <= box.scrollTop + box.clientHeight) return;
      box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: reduced.matches ? "auto" : "smooth" });
    };
    const mark = () => {
      const i = segmentAt(times, video.currentTime);
      if (i === current) return;
      spans[current]?.classList.remove("is-on");
      spans[current]?.removeAttribute("aria-current");
      current = i;
      const el = spans[i];
      if (!el) return;
      el.classList.add("is-on");
      el.setAttribute("aria-current", "true");
      follow(el);
    };
    const play = (target: HTMLElement) => {
      video.currentTime = Number(target.dataset.t);
      quietUntil = 0;
      void video.play().catch(() => {});
      mark();
    };
    // a click on a sentence seeks once it is clearly a click: a double click or a drag selects words to copy instead
    let pending = 0;
    const seek = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>("[data-t]");
      if (!target || !box.contains(target)) return;
      if (target.classList.contains("pv-tr__go")) { play(target); return; }
      clearTimeout(pending);
      if (event.detail > 1) return;
      pending = window.setTimeout(() => { if (!window.getSelection()?.toString()) play(target); }, 250);
    };
    const quiet = () => { quietUntil = performance.now() + QUIET_AFTER_SCROLL; };
    // while the video plays, the text around the marked sentence steps back (post-v.css [data-playing])
    const playing = () => { if (video.paused || video.ended) delete details.dataset.playing; else details.dataset.playing = ""; };
    const passive = { passive: true };
    const handlers: [EventTarget, string, EventListener, AddEventListenerOptions?][] = [
      [video, "timeupdate", mark], [video, "seeked", mark], [video, "play", playing], [video, "pause", playing], [video, "ended", playing], [box, "click", seek as EventListener],
      [box, "wheel", quiet, passive], [box, "touchmove", quiet, passive], [box, "keydown", quiet],
    ];
    const listen = (yes: boolean) => {
      if (yes === listening) return;
      listening = yes;
      for (const [target, type, fn, options] of handlers) {
        if (yes) target.addEventListener(type, fn, options);
        else target.removeEventListener(type, fn, options);
      }
      if (yes) mark();
      if (yes) playing(); else delete details.dataset.playing;
    };
    const toggle = () => listen(details.open);
    details.addEventListener("toggle", toggle);
    toggle();
    return () => {
      details.removeEventListener("toggle", toggle);
      listen(false);
      clearTimeout(pending);
      spans[current]?.classList.remove("is-on");
      spans[current]?.removeAttribute("aria-current");
      resize.disconnect();
      delete details.dataset.live;
      delete details.dataset.playing;
      box.removeAttribute("tabindex");
      box.removeAttribute("role");
      box.removeAttribute("aria-label");
    };
  }, [ref, sync]);
}

/** beside the video (PostV's split row, 1100px and up) the transcript is a column, not a disclosure: it stays open and its label is only a label */
const SIDE = "(min-width: 1100px)";
function useSide(ref: React.RefObject<HTMLDetailsElement | null>) {
  useEffect(() => {
    const details = ref.current, summary = details?.querySelector<HTMLElement>("summary");
    if (!details || !summary || !details.closest(".pv-media")) return;
    const mq = matchMedia(SIDE);
    const keep = (event: Event) => { if (mq.matches) event.preventDefault(); };
    const apply = () => {
      if (mq.matches) { details.open = true; summary.tabIndex = -1; }
      else summary.removeAttribute("tabindex");
    };
    apply();
    mq.addEventListener("change", apply);
    summary.addEventListener("click", keep);
    return () => { mq.removeEventListener("change", apply); summary.removeEventListener("click", keep); summary.removeAttribute("tabindex"); };
  }, [ref]);
}

export function Transcript({ paragraphs, sync = null }: { paragraphs: string[]; sync?: TranscriptSync | null }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useSide(ref);
  useSync(ref, sync);
  if (!paragraphs.length) return null;
  const byParagraph = paragraphs.map((_, p) => sync?.segments.filter((s) => s[0] === p) ?? []);
  return (
    <details ref={ref} className="pv-tr" data-rv="">
      <summary className="pv-tr__s">
        <span>Transcript</span>
        <span className="pv-tr__x" aria-hidden="true" />
      </summary>
      <div className="pv-tr__t">
        {paragraphs.map((p, i) => {
          const segs = byParagraph[i];
          if (!segs.length) return <p key={i}>{p}</p>;
          // a keyboard way in, one per paragraph (not one per sentence): no text of its own, so the transcript's words stay exactly the text
          const go = <button type="button" className="pv-tr__go" data-t={seconds(segs[0][2])} aria-label={`Play from ${clock(segs[0][2])}`} />;
          return <p key={i}>{go}{syncedParagraph(p, segs)}</p>;
        })}
      </div>
    </details>
  );
}
