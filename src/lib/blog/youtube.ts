// A YouTube player shown as its thumbnail until the reader presses play (a "facade"): a YouTube iframe costs about half a megabyte of
// scripts the moment it loads, a thumbnail about 20 KB. Used by the post body (lib/blog/html.ts, the swap in components/v3/post/Body.tsx)
// and a video post's player (components/v3/post/v/PostV.tsx). Without JavaScript the thumbnail is a link to the video on YouTube.

export type YouTubeFacade = { id: string; player: string; watch: string; thumb: string };

const PLAYER = /^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})(?:\?start=(\d+))?$/;

/** a stored privacy-mode player (lib/blog/embeds.ts) → what its facade needs; null for anything else (a playlist, another player) */
export function youtubeFacade(src: string | null | undefined): YouTubeFacade | null {
  const m = src ? PLAYER.exec(src) : null;
  if (!m || m[1] === "videoseries") return null;
  const [, id, start] = m;
  return {
    id,
    player: src!,
    watch: `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ""}`,
    thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}

/** the player to load on a press: playing at once (the press is the reader's gesture) */
export const autoplaySrc = (player: string) => `${player}${player.includes("?") ? "&" : "?"}autoplay=1`;

/** the attributes the real player gets, the same as the body's other players */
export const PLAYER_ATTRS = {
  sandbox: "allow-scripts allow-same-origin allow-presentation allow-popups",
  allow: "autoplay; fullscreen; picture-in-picture; encrypted-media",
  referrerpolicy: "strict-origin-when-cross-origin",
} as const;

/** swaps a body facade (<a class="pb-yt" data-yt="…">) for the real player, playing; false when it is not one */
export function playFacade(a: HTMLAnchorElement): boolean {
  const facade = youtubeFacade(a.dataset.yt);
  if (!facade) return false;
  const frame = document.createElement("iframe");
  frame.src = autoplaySrc(facade.player);
  frame.title = a.getAttribute("aria-label")?.replace(/^Play: /, "") || "YouTube video";
  frame.allowFullscreen = true;
  for (const [k, v] of Object.entries(PLAYER_ATTRS)) frame.setAttribute(k, v);
  a.replaceWith(frame);
  frame.focus();
  return true;
}
