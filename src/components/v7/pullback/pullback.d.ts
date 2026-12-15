// Types for the handoff's module (./pullback.js: source/hero.js of 04_references/raw/2026-12-14-home-lake-handoff, as supplied but for its video URL, which
// the site always passes: the handoff's default resolved a lake.mp4 beside the module).
/** Mounts the lake on its section (.near-pullback: the h1, the still's picture, the canvas, the copy); plays `url`; returns the clean-up. */
/** opts.pull (D504, home v13): the scroll pulls the camera back into the rail (html[data-pull]) */
export function mountLake(root: HTMLElement, url: string, opts?: { pull?: boolean }): () => void;
