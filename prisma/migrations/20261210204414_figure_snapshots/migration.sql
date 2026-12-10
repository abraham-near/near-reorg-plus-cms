-- CreateTable
CREATE TABLE "FigureSnapshot" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "row" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FigureSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FigureSnapshot_kind_createdAt_idx" ON "FigureSnapshot"("kind", "createdAt");
