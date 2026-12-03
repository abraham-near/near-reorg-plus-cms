# News from NEAR: covers per aspect ratio (option C, to pick up later)

Status: **not built**. Option A is live (Dec 3, 2026); this is the follow-up agreed on the same day.

## Where we are (option A)

The News sections (the homepage's "News from NEAR", and the News section of /protocol, /chain-abstraction and /quantum-security) show two covers and a
capped list:

- the first cover is **1:1**, the second **9:16**, the same height in their exact ratios. Their columns are sized so that
  `(b − 2·pad) · 16/9 = a − 2·pad`: with the list's column `L` and `R = 100% − L`, `b = (9R + 14·pad) / 25` and `a = (16R − 14·pad) / 25`
  (`src/components/v3/proof-deeper/proof-deeper.css` and `src/components/protocol/final/protocol-final.css`, "News from NEAR's shape");
- the list never sets the section's height (size-contained to the covers' rows, clipped, titles held to two lines) and is capped: four posts on the
  homepage, three on the inner pages;
- tablet: the covers side by side, the list under them; phone: the square full width, the tall one as a row (cover ~38 % | text), three posts.

**The limit:** the CMS keeps one image per post (`Post.featuredImage`), so both covers are that image **cropped from its centre** (`object-fit: cover`).
A subject off-centre can be cut, most of all in the 9:16 cover (a 16:9 image keeps only its middle third).

## Option C: the CMS keeps a cut per ratio

Each post carries its cover in the three ratios the site uses, composed for each one, so nothing is cropped by the browser:

| Ratio | Where it is used |
|---|---|
| 16:9 | the post's own page, Open Graph, wide cards |
| 1:1  | News from NEAR's first cover, square cards |
| 9:16 | News from NEAR's second cover, the phone's tall row |

### What it needs

1. **Schema** (`prisma/schema.prisma`, `Post`): two optional fields next to `featuredImage`, e.g. `imageSquare String?` and `imageTall String?`
   (Media URLs, like `featuredImage`). A migration, nothing else changes.
2. **CMS editor**: in the post's image panel, the two cuts under the main image, each with its own upload / pick from the media library, and a preview
   of each ratio. Optional: a crop tool that makes a cut from the main image (a box locked to the ratio, saved as a new Media item), for posts whose
   image was not generated in three sizes.
3. **Image generator** (the blog image skill, Granola Dec 1: "on final image selection, auto-generate 16:9, 1:1 and 9:16"): when an image is chosen,
   it writes the three cuts and fills `featuredImage`, `imageSquare` and `imageTall`.
4. **The site's reads** (`src/lib/blog/posts.ts` → `PostCard`, `src/lib/blog/deeper.ts` → `DeeperPost`): carry `square` and `tall` beside `img`.
5. **The sections**: the first cover takes `square ?? img`, the second `tall ?? img`. With a cut missing, option A's centre crop is the fallback,
   so posts without the new fields keep working and the change can ship before every post has them.

### Why it is worth it

- No subject is cut: each ratio is composed for itself (a tall image can stack what a wide one spreads).
- The covers stay sharp: a 9:16 crop of a 16:9 image uses a third of its pixels; a proper tall cut uses all of them.
- Editors see exactly what each section will show.

### Related

- Notion: "Evaluate a CMS focal point (per-image pin) or a crop overlay when uploading the image" (deprecated in favour of the image generator)
  and the blog image skill task (Abraham / Lawrence).
- A lighter middle step, if C waits: a **focal point** per image (`imageFocus` as `x,y` percentages) used as `object-position`, so the centre crop
  keeps the subject. One field, one click in the editor; still crops, but in the right place.
