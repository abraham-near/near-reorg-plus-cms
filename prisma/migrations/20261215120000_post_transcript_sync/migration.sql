-- A video post's transcript synced to its video: a start time per sentence (src/cms/lib/posts/align.ts)
ALTER TABLE "Post" ADD COLUMN "transcriptSync" JSONB;
