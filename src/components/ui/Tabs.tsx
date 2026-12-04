"use client";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import "./system.css";

// Filters: one choice from a short list. Replaces be-tb and be-pill (Blog), lg-docs (legal) and the home's l-tab.
//   Tabs  variant  title (--type-h3, the current one marked with the green dot: a section's own filter) | pill (--type-button chips)
//         value / onChange to control it, or defaultValue and let it hold its own state
//         label  names the group for screen readers
//   Chip  a single toggle (pressed / not), the pill on its own
// They are buttons with aria-pressed (filters change a list on the same page; they are not tabpanels).
type Item = { id: string; label: ReactNode; count?: number };
export type TabsProps = { items: Item[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; variant?: "title" | "pill"; label: string };

export function Tabs({ items, value, defaultValue, onChange, variant = "pill", label }: TabsProps) {
  const [own, setOwn] = useState(defaultValue ?? items[0]?.id);
  const current = value ?? own;
  const pick = (id: string) => { if (value === undefined) setOwn(id); onChange?.(id); };
  return (
    <div className={`ui-tabs ui-tabs--${variant}`} role="group" aria-label={label}>
      {items.map((it) => variant === "pill"
        ? <Chip key={it.id} pressed={current === it.id} onClick={() => pick(it.id)}>{it.label}{it.count != null && <span className="ui-chip__n">{it.count}</span>}</Chip>
        : (
          <button key={it.id} type="button" className="ui-tab t-h3" aria-pressed={current === it.id} onClick={() => pick(it.id)}>
            <span className="ui-tab__dot" aria-hidden="true" />{it.label}
          </button>
        ))}
    </div>
  );
}

export function Chip({ pressed, children, ...rest }: { pressed?: boolean; children: ReactNode } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return <button type="button" className="ui-chip t-button" aria-pressed={pressed} {...rest}>{children}</button>;
}
