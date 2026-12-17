// Create a small seek index and ISO BMFF headers for each assembly film.
// The byte ranges are offsets into the original MP4, so native playback,
// offline use and random-access playback all share one encoded video.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function indexFilm(file) {
  const input = readFileSync(file);
  const opts = { windowsHide: true, maxBuffer: 128 * 1024 * 1024 };
  const packets = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'packet=pos,size,pts_time,dts_time,duration_time,flags',
        '-of',
        'json',
        file,
      ],
      opts,
    ),
  ).packets;
  const keys = packets.filter((p) => p.flags.includes('K'));
  const mux = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      file,
      '-map',
      '0:v:0',
      '-c:v',
      'copy',
      '-movflags',
      '+empty_moov+default_base_moof+frag_keyframe',
      '-f',
      'mp4',
      'pipe:1',
    ],
    opts,
  );
  // FFmpeg rebases the first DTS to zero. Undo its B-frame presentation
  // delay in SourceBuffer, rounding inward to preserve the first keyframe.
  const shift = +packets[0].dts_time + 0.000001;
  const duration = Math.max(...packets.map((p) => +p.pts_time + +p.duration_time));
  const parts = [];
  let header, init;
  for (let offset = 0; offset < mux.length;) {
    const bytes = mux.readUInt32BE(offset);
    assert.ok(bytes > 7 && offset + bytes <= mux.length);
    const kind = mux.toString('ascii', offset + 4, offset + 8);
    if (kind === 'moof') {
      if (!init) init = mux.subarray(0, offset);
      header = offset;
    }
    if (kind === 'mdat') {
      assert.ok(header !== undefined);
      const key = keys[parts.length];
      const start = Number(key.pos),
        end = start + bytes - 9;
      assert.ok(
        mux.subarray(offset + 8, offset + bytes).equals(input.subarray(start, end + 1)),
        'Sample layout changed',
      );
      parts.push({
        at: Number(key.pts_time),
        start,
        end,
        head: mux.subarray(header, offset + 8).toString('base64'),
      });
      header = undefined;
    }
    offset += bytes;
  }
  assert.equal(parts.length, keys.length);
  assert.equal(parts[0].at, 0);
  assert.equal(
    parts.reduce((n, p) => n + p.end - p.start + 1, 0),
    packets.reduce((n, p) => n + Number(p.size), 0),
  );
  const avc = init.indexOf('avcC');
  assert.ok(avc > 0);
  const codec = 'avc1.' + init.toString('hex', avc + 5, avc + 8);
  const index = JSON.stringify({
    codec,
    shift,
    duration,
    bytes: input.length,
    init: init.toString('base64'),
    parts,
  });
  console.log(file, codec, parts.length, 'keyframes', index.length, 'index bytes');
  writeFileSync(file.replace(/\.mp4$/, '.index.json'), index);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const id of ['george', 'endurance'])
    for (const suffix of ['', '-small', '-4k']) indexFilm('public/video/assembly-' + id + suffix + '.mp4');
}
