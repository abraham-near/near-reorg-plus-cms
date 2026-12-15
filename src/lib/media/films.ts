// A film in several encodes (scripts/encode-film.sh: AV1, HEVC, H.264), and the pick of the one this browser should play: the first it can play,
// where an `efficient` encode (AV1, HEVC) is taken only if decoding it at the film's size is smooth and power-efficient, so a laptop without
// the hardware decoder gets H.264 instead of a hot software decode. The same rule as Economics' fan film (economics/x/fan-scene.ts).
export type FilmSource = { src: string; type: string; efficient?: boolean };
export type FilmSize = { width: number; height: number; framerate: number; bitrate: number };

/** the encodes of one film, best first, from the base scripts/encode-film.sh wrote (`<base>-av1.mp4`, `-hevc`, `-h264`) */
export function filmSources(base: string, codecs: { av1: string; hevc: string; h264: string }): FilmSource[] {
  return [
    { src: `${base}-av1.mp4`, type: `video/mp4; codecs="${codecs.av1}"`, efficient: true },
    { src: `${base}-hevc.mp4`, type: `video/mp4; codecs="${codecs.hevc}"`, efficient: true },
    { src: `${base}-h264.mp4`, type: `video/mp4; codecs="${codecs.h264}"` },
  ];
}

/** the encode to play in `video` (a plain file, not MSE); the last source if nothing answers */
export async function pickFilm(video: HTMLVideoElement, sources: FilmSource[], size: FilmSize): Promise<string> {
  for (const f of sources) {
    if (!video.canPlayType(f.type)) continue;
    if (!f.efficient) return f.src;
    try {
      const info = await navigator.mediaCapabilities?.decodingInfo({ type: "file", video: { contentType: f.type, ...size } });
      if (info?.smooth && info.powerEfficient) return f.src;
    } catch { /* not supported: the next encode */ }
  }
  return sources[sources.length - 1].src;
}
