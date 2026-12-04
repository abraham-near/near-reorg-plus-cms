import Link from "next/link";

// The switcher at the top of /design-system, /proposed and /compare: the audit of the site as it is, the proposal applied, and the broken components
// next to their fix.
export function DsSwitch({ current }: { current: "today" | "proposed" | "compare" }) {
  return (
    <div className="ds-seg ds-switch" aria-label="Design system views">
      <Link href="/design-system" aria-current={current === "today" ? "page" : undefined}>Today</Link>
      <Link href="/design-system/proposed" aria-current={current === "proposed" ? "page" : undefined}>Proposal applied</Link>
      <Link href="/design-system/compare" aria-current={current === "compare" ? "page" : undefined}>Before / after</Link>
    </div>
  );
}
