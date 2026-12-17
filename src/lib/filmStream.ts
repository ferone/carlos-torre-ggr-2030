/** Short, keyframe-aligned HTTP requests keep a scrub from opening a download
 * of the entire remaining movie. MP4 headers come from scripts/index-film.mjs.
 * The dialog, non-MSE browsers and any failed range use ordinary native MP4.
 */
type Part = { at: number; start: number; end: number; head: string };
type FilmIndex = {
  codec: string;
  shift: number;
  duration: number;
  bytes: number;
  init: string;
  parts: Part[];
};
export type Playhead = { time: number; playing: boolean };

function decode(encoded: string) {
  return Uint8Array.from(atob(encoded), (byte) => byte.charCodeAt(0));
}

export function attachFilm(video: HTMLVideoElement, file: string, remember: (state: Playhead) => void) {
  let active = true;
  const native = () => {
    video.dataset.delivery = 'native';
    video.src = file;
  };
  const detach = () => {
    video.removeAttribute('src');
    video.load();
  };
  let source: MediaSource;
  let url: string;
  try {
    if (
      typeof MediaSource === 'undefined' ||
      !MediaSource.isTypeSupported?.('video/mp4; codecs="avc1.64001f"')
    ) {
      native();
      return detach;
    }
    source = new MediaSource();
    url = URL.createObjectURL(source);
  } catch {
    // A few embedded browsers expose the API but cannot create a media URL.
    native();
    return detach;
  }
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  let index: FilmIndex;
  let buffer: SourceBuffer;
  let timer: number | undefined;
  let inflight: { start: number; end: number; controller: AbortController } | undefined;
  const loaded = new Set<number>();

  function close() {
    active = false;
    lifecycle.abort();
    inflight?.controller.abort();
    clearTimeout(timer);
    URL.revokeObjectURL(url);
  }
  function fallback() {
    if (!active) return;
    if (video.readyState) remember({ time: video.currentTime, playing: !video.paused });
    close();
    native();
  }
  function guard() {
    clearTimeout(timer);
    timer = window.setTimeout(fallback, 9000);
  }

  async function pull(i: number) {
    // Seek with one keyframe group. For sequential playback combine adjoining
    // groups to avoid a whole network round trip every half second.
    const { parts } = index;
    const start = parts[i].start;
    let last = i;
    const until = parts[i].at + (video.paused || video.seeking ? 0 : 1.8);
    while (
      last + 1 < parts.length &&
      !loaded.has(last + 1) &&
      parts[last + 1].at < until &&
      parts[last + 1].start === parts[last].end + 1 &&
      parts[last + 1].end - start < 1200000
    )
      last++;
    const end = parts[last].end;
    const request = new AbortController();
    inflight = { start: i, end: last, controller: request };
    guard();
    try {
      const response = await fetch(file, {
        signal: request.signal,
        headers: { Range: 'bytes=' + start + '-' + end },
      });
      if (!active || request.signal.aborted) return;
      const range = 'bytes ' + start + '-' + end + '/' + index.bytes;
      if (response.status !== 206 || response.headers.get('Content-Range') !== range) {
        request.abort();
        fallback();
        return;
      }
      const payload = new Uint8Array(await response.arrayBuffer());
      if (!active || request.signal.aborted) return;
      if (payload.length !== end - start + 1) throw Error('Partial fragment');
      const headers = parts.slice(i, last + 1).map((part) => decode(part.head));
      const data = new Uint8Array(headers.reduce((n, head) => n + head.length, payload.length));
      let offset = 0;
      for (let j = i; j <= last; j++) {
        const part = parts[j];
        const header = headers[j - i];
        data.set(header, offset);
        offset += header.length;
        data.set(payload.subarray(part.start - start, part.end - start + 1), offset);
        offset += part.end - part.start + 1;
        loaded.add(j);
      }
      inflight = undefined;
      buffer.appendBuffer(data);
    } catch {
      if (!request.signal.aborted) fallback();
    }
  }

  function pump() {
    if (!active || !buffer || buffer.updating) return;
    const time = video.currentTime;
    const parts = index.parts;
    let i = parts.length - 1;
    while (i > 0 && parts[i].at > time + 0.00001) i--;
    const horizon = time + (video.paused ? 0.12 : 4.5);
    // On memory-constrained browsers a previously appended range can be
    // evicted. Request that group again when the user returns to it.
    if (loaded.has(i) && video.seeking && video.readyState < 2) {
      const ranges = video.buffered;
      let present = false;
      for (let r = 0; r < ranges.length; r++) {
        if (time >= ranges.start(r) - 0.01 && time <= ranges.end(r) + 0.01) present = true;
      }
      if (!present) loaded.delete(i);
    }
    while (i < parts.length && loaded.has(i)) i++;
    if (inflight) {
      // Preserve a useful request when the seeker is moving within its GOP.
      if ((i >= inflight.start && i <= inflight.end) || !video.seeking) return;
      inflight.controller.abort();
      inflight = undefined;
    }
    clearTimeout(timer);
    if (i < parts.length && parts[i].at < horizon) {
      void pull(i);
    } else if (i === parts.length && source.readyState === 'open') {
      // Flush the final delayed pictures even if earlier chapters were skipped.
      try {
        source.endOfStream();
      } catch {
        fallback();
      }
    }
  }

  async function open() {
    try {
      const metadata = await fetch(file.replace('.mp4', '.index.json'), { signal });
      if (!metadata.ok) throw Error('Missing film index');
      index = await metadata.json();
      if (!active) return;
      const mime = 'video/mp4; codecs="' + index.codec + '"';
      if (!MediaSource.isTypeSupported(mime)) throw Error('Codec unavailable');
      buffer = source.addSourceBuffer(mime);
      source.duration = index.duration;
      buffer.timestampOffset = index.shift;
      buffer.addEventListener('error', fallback, { signal });
      buffer.addEventListener('updateend', pump, { signal });
      for (const type of ['seeking', 'seeked', 'timeupdate', 'play', 'waiting'])
        video.addEventListener(type, pump, { signal });
      buffer.appendBuffer(decode(index.init));
    } catch {
      fallback();
    }
  }

  guard();
  source.addEventListener('sourceopen', open, { once: true, signal });
  video.addEventListener('error', fallback, { signal });
  video.dataset.delivery = 'ranges';
  video.src = url;
  return () => {
    if (active) close();
    detach();
  };
}
