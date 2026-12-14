// Where to cut the economics hero's film (D494): its entrance and its repeating cycle, read from the file itself so any encode works (the
// handoff's Fan.mp4, or the smaller AV1 and H.264 versions of 2026-12-14). The film is a fragmented MP4 (ftyp, moov, then moof+mdat pairs,
// then usually mfra): the entrance is every byte before the first fragment that starts at the seam (4 s), the cycle runs from there to the
// end of the last fragment. Works on a file that is still arriving: a cut is returned once the bytes that decide it are in.

export type FilmCuts = { loopStart?: number; filmEnd?: number };

const name = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);

/** a box's [size, header length] at `at`, or null if its header has not arrived */
function head(b: Uint8Array, at: number, end: number): [number, number] | null {
  if (at + 8 > end) return null;
  const v = new DataView(b.buffer, b.byteOffset);
  const n = v.getUint32(at);
  if (n === 1) return at + 16 > end ? null : [Number(v.getBigUint64(at + 8)), 16];
  return [n === 0 ? end - at : n, 8];
}

/** the content [start, end) of the first child box named `type` inside [from, to) */
function child(b: Uint8Array, from: number, to: number, type: string): [number, number] | null {
  for (let at = from; at + 8 <= to; ) {
    const h = head(b, at, to);
    if (!h || h[0] < 8) return null;
    if (name(b, at + 4) === type) return [at + h[1], at + h[0]];
    at += h[0];
  }
  return null;
}

/** the box at `path` (each step a child of the last) inside [from, to) */
function find(b: Uint8Array, from: number, to: number, path: string[]): [number, number] | null {
  let box: [number, number] | null = [from, to];
  for (const type of path) { box = child(b, box[0], box[1], type); if (!box) return null; }
  return box;
}

/**
 * @param bytes  the file's buffer (may be only partly filled)
 * @param received  how many bytes from the start have arrived
 * @param size  the file's full length
 * @param seam  the media time where the cycle starts, in seconds
 */
export function filmCuts(bytes: Uint8Array, received: number, size: number, seam: number): FilmCuts {
  const out: FilmCuts = {};
  const v = new DataView(bytes.buffer, bytes.byteOffset);
  let scale = 0;
  for (let at = 0; ; ) {
    if (at >= size) { if (out.loopStart !== undefined) out.filmEnd = size; return out; }
    const h = head(bytes, at, received);
    if (!h || h[0] < 8) return out;
    const type = name(bytes, at + 4), end = at + h[0];
    if (type === "moov" || type === "moof") {
      if (end > received) return out;   // its timing is inside: wait for all of it
      if (type === "moov") {
        const mdhd = find(bytes, at + h[1], end, ["trak", "mdia", "mdhd"]);
        if (mdhd) scale = v.getUint32(mdhd[0] + (bytes[mdhd[0]] === 1 ? 20 : 12));
      } else if (out.loopStart === undefined) {
        const tfdt = find(bytes, at + h[1], end, ["traf", "tfdt"]);
        if (!tfdt || !scale) return out;
        const t = bytes[tfdt[0]] === 1 ? Number(v.getBigUint64(tfdt[0] + 4)) : v.getUint32(tfdt[0] + 4);
        if (t / scale >= seam - 0.001) out.loopStart = at;
      }
    } else if (type !== "mdat" && out.loopStart !== undefined) {
      out.filmEnd = at;   // mfra (or anything else) after the last fragment
      return out;
    }
    at = end;
  }
}
