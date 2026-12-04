import Link from "next/link";

// The switcher at the top of /design-system, /proposed and /compare: the audit frozen before the scale, the scale itself (live), and the broken
// components next to how they are now.
export function DsSwitch({ current }: { current: "today" | "proposed" | "compare" }) {
  return (
    <div className="ds-seg ds-switch" aria-label="Design system views">
      <Link href="/design-system" aria-current={current === "today" ? "page" : undefined}>Before</Link>
      <Link href="/design-system/proposed" aria-current={current === "proposed" ? "page" : undefined}>The scale</Link>
      <Link href="/design-system/compare" aria-current={current === "compare" ? "page" : undefined}>Before / after</Link>
    </div>
  );
}
