// The handoff's playback controller (graphics/motion.js, D492), typed; the logic is unchanged. Each figure[data-near-graphic] holds an inline SVG
// whose SMIL runs its loop: the controller plays it while at least 25 % of it is in view, and below that pauses it back at its first frame, so it
// starts from the top each time it returns. Reduced motion: paused on its still frame (quantum at 0 s, signatures at 7.2 s with every mark shown).
export function mountProtocolGraphics(root: ParentNode = document) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const svgs = [...root.querySelectorAll<SVGSVGElement>("figure[data-near-graphic] > svg")];
  const visible = new Set<Element>();
  function sync() {
    for (const svg of svgs) {
      if (media.matches || !visible.has(svg)) {
        svg.pauseAnimations();
        svg.setCurrentTime(media.matches && svg.parentElement?.dataset.nearGraphic === "signatures" ? 7.2 : 0);
      } else {
        svg.unpauseAnimations();
      }
    }
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= 0.25) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  }, { threshold: 0.25 });
  sync();
  svgs.forEach((svg) => observer.observe(svg));
  media.addEventListener("change", sync);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", sync);
    svgs.forEach((svg) => svg.pauseAnimations());
  };
}
