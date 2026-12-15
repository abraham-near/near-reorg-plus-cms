// A tool page, not part of the site: Solutions D's plate rendered from the hub's model (D505 v08). See components/solutions/d/Plate3D.tsx.
import type { Metadata } from "next";
import { Plate3D } from "@/components/solutions/d/Plate3D";

export const metadata: Metadata = { title: "Solutions D: plate render (tool)", robots: { index: false, follow: false } };

export default function Page() {
  return <Plate3D />;
}
