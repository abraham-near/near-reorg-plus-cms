// The header's type is the site's Montreal (styles/fonts.ts: Regular 400 and the Medium cut for 500), loaded once. It used to load the same two
// files again under its own name (montrealNav); --font-montreal-nav stays as a name the menu's CSS reads, pointing at the one family (globals.css).
export { montreal as montrealNav } from "@/styles/fonts";
