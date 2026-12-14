// Types for the handoff's module (./lake.js: source/hero.js of 04_references/raw/2026-12-14-home-lake-handoff, as supplied but for its video URL, which
// the site always passes: the handoff's default resolved a lake.mp4 beside the module).
/** Mounts the lake on its section (.near-lake: the h1, the still's picture, the canvas, the copy); plays `url`; returns the clean-up. */
export function mountLake(root: HTMLElement, url: string): () => void;
