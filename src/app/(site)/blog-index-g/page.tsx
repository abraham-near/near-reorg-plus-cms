import type { Metadata } from "next";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { BlogG } from "@/components/blog/g/BlogG";
import { CMS_POSTS } from "@/components/blog/g/posts";

// REFERENCE ONLY, for Abraham (Lawrence, 2026-12-02): Lawrence's version of the blog index (version G, from his Stack-Second branch, D317) at its own
// address. It replaces nothing: /blog stays index E, and nothing links here. It shows its own hard-coded posts (components/blog/g/posts.ts: the
// CMS's 24 newest as of 2026-11-20, with the hero images picked for them), so it needs no database. Never indexed (/blog-index-:v, next.config.ts).
export const metadata: Metadata = {
  title: "News (reference)",
  description: "Announcements, stories, press and talks from across the NEAR ecosystem.",
};

export default function BlogIndexG() {
  return <BlogShell home="/"><BlogG posts={CMS_POSTS} /></BlogShell>;
}
