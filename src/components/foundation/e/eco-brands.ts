import type { EcoBrand } from "./EcoIso";

// The projects on section 7's isometric option (EcoIso.tsx), checked live on 2026-12-12. Each logo is the project's own file, copied unchanged into
// public/foundation/ecosystem/; sources, dates and brand notes: NEARGIT 04_references/raw/2026-12-12-ecosystem-logos/SOURCES.md. Plate colours are
// One plate rule (critic, 2026-12-12): every mark sits on the stack's white top at the same visible size; a brand colour fills the plate only where
// the official file is drawn for a coloured ground (Sweat's white mark on Sweat Pink #FF0D75, from its media kit; Meta Pool's lime mark, which has no
// light version, on ink). pad evens out the files' own margins and their weight (critic 2026-12-12: Meta Pool's solid mark smaller,
// Aurora's outline and Rhea's fine laurel larger); the mark keeps one size at rest and in colour. Aurora: its 2023 brand-kit mark (green outline triangle, the kit's colours). Its site
// now shows a filled triangle on a dark app tile (aurora.dev favicon, "Aurora Intents"), so the kit may be out of date: ask Aurora for a current flat mark.
// One-colour marks (mono/, Lawrence 2026-12-12: black at rest, colour on hover): each is the same official file with its colours set to ink #111 and
// nothing else changed (same paths). Aurora's 2023 kit allows black. The others publish no one-colour file we found: HOT's yellow parts become
// white (the inner flame stays a cut-out), LiNEAR's gradients, Meta Pool's lime, Rhea's green and Sweat's white become ink. Confirm with each project.
// Not used: Paras (left NFT trading, now Narrative Protocol), Mintbase / Bitte (acquired Feb 2026, site down), Potlock (its mark is an emoji),
// Orderly (now mostly on other chains). NEAR's own products (Intents, near.com, NEAR AI) are not "the ecosystem".
const SWEAT: EcoBrand = { name: "Sweat Economy", src: "/foundation/ecosystem/sweat-economy.svg", mono: "/foundation/ecosystem/mono/sweat-economy.svg", bg: "#FF0D75", pad: 0.17, href: "https://swe.at" };
const HOT: EcoBrand = { name: "HOT", src: "/foundation/ecosystem/hot.svg", mono: "/foundation/ecosystem/mono/hot.svg", pad: 0.1, href: "https://hot-labs.org" };
const AURORA: EcoBrand = { name: "Aurora", src: "/foundation/ecosystem/aurora.svg", mono: "/foundation/ecosystem/mono/aurora.svg", pad: -0.2, href: "https://aurora.dev" };
const META_POOL: EcoBrand = { name: "Meta Pool", src: "/foundation/ecosystem/meta-pool.svg", mono: "/foundation/ecosystem/mono/meta-pool.svg", bg: "#111", pad: 0.14, href: "https://www.metapool.app" };
const LINEAR: EcoBrand = { name: "LiNEAR", src: "/foundation/ecosystem/linear.svg", mono: "/foundation/ecosystem/mono/linear.svg", pad: -0.16, href: "https://linearprotocol.org" };
const RHEA: EcoBrand = { name: "Rhea Finance", src: "/foundation/ecosystem/rhea-finance.svg", mono: "/foundation/ecosystem/mono/rhea-finance.svg", pad: -0.04, href: "https://rhea.finance" };

/** A (recommended): three districts, as in Lawrence's sketch; one coloured plate */
export const ECO_A: EcoBrand[] = [SWEAT, HOT, AURORA];
/** B: six in one dense block (D482) */
export const ECO_B: EcoBrand[] = [SWEAT, AURORA, HOT, META_POOL, LINEAR, RHEA];
