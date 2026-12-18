// Pure-JS H.264 (WebCodecs AVC) [+ optional AAC audio] -> Standard ISO MP4 Muxer
// - 박스 순서: ftyp → moov → mdat (faststart: moov 를 앞에 배치해 갤러리·유튜브 미리보기 호환)
// - 안드로이드 갤러리·유튜브 앱 호환 규격: H.264(avc1, yuv420p) + AAC(mp4a.40.2) 또는 H.264 단독
(function(global) {
  function u8(n) {
    return new Uint8Array([n & 255]);
  }
  function u24(n) {
    return new Uint8Array([(n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  }
  function u32(n) {
    return new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  }
  function u16(n) {
    return new Uint8Array([(n >>> 8) & 255, n & 255]);
  }
  function strBytes(s) {
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
    return out;
  }
  function concat(parts) {
    let total = 0;
    for (const p of parts) total += p.length;
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of parts) {
      out.set(p, off);
      off += p.length;
    }
    return out;
  }
  function box(type, ...parts) {
    const body = concat(parts);
    return concat([u32(8 + body.length), strBytes(type), body]);
  }
  function fullBox(type, version, flags, ...parts) {
    const vf = new Uint8Array([version & 255, (flags >>> 16) & 255, (flags >>> 8) & 255, flags & 255]);
    return box(type, vf, ...parts);
  }
  function varlen(n) {
    // ISO 14496-1 expandable size (4-byte form)
    return new Uint8Array([0x80 | ((n >> 21) & 0x7f), 0x80 | ((n >> 14) & 0x7f), 0x80 | ((n >> 7) & 0x7f), n & 0x7f]);
  }

  function buildEsds(ascBytes, sampleRate, channels, bitrate) {
    let asc = ascBytes && ascBytes.length ? ascBytes : null;
    if (!asc) {
      const rates = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
      let fi = rates.indexOf(sampleRate);
      if (fi < 0) fi = 3;
      const ch = Math.min(7, channels || 2);
      // AAC-LC (2), 5-bit frequency index, 4-bit channel config
      asc = new Uint8Array([(2 << 3) | (fi >> 1), ((fi & 1) << 7) | (ch << 3)]);
    }
    const br = bitrate || 128000;
    const dsi = concat([u8(0x05), varlen(asc.length), asc]);
    const dcdPayload = concat([u8(0x40), u8(0x15), u24(0), u32(br), u32(br), dsi]);
    const dcd = concat([u8(0x04), varlen(dcdPayload.length), dcdPayload]);
    const slc = concat([u8(0x06), varlen(1), u8(0x02)]);
    const esPayload = concat([u16(1), u8(0), dcd, slc]);
    const es = concat([u8(0x03), varlen(esPayload.length), esPayload]);
    return fullBox("esds", 0, 0, es);
  }

  function buildStts(durations) {
    const entries = [];
    for (let i = 0; i < durations.length; i++) {
      const d = durations[i];
      if (entries.length && entries[entries.length - 1].d === d) entries[entries.length - 1].c++;
      else entries.push({ c: 1, d: d });
    }
    const parts = [u32(entries.length)];
    for (const e of entries) {
      parts.push(u32(e.c));
      parts.push(u32(e.d));
    }
    return fullBox("stts", 0, 0, ...parts);
  }

  function buildMp4(samples, avcCBytes, width, height, fps, audio) {
    const timescale = 90000;
    const frameDur = Math.round(timescale / fps);
    const totalSamples = samples.length;
    const videoDuration = totalSamples * frameDur;

    const hasAudio = !!(audio && audio.samples && audio.samples.length && audio.sampleRate);
    let audioTimescale = 48000, audioDuration = 0, audioDurs = [], audioTotalBytes = 0;
    if (hasAudio) {
      audioTimescale = Math.round(audio.sampleRate) || 48000;
      for (const a of audio.samples) {
        const durUs = a.durUs || Math.round(1024 * 1e6 / audioTimescale);
        audioDurs.push(Math.max(1, Math.round(durUs * audioTimescale / 1e6)));
        audioTotalBytes += a.data.length;
      }
      for (const d of audioDurs) audioDuration += d;
    }
    const audioMovieDuration = hasAudio ? Math.round(audioDuration * timescale / audioTimescale) : 0;
    const movieDuration = Math.max(videoDuration, audioMovieDuration);

    const ftyp = box("ftyp", strBytes("isom"), u32(512), strBytes("isomiso2avc1mp41"));

    const matrix = concat([
      u32(0x00010000), u32(0), u32(0),
      u32(0), u32(0x00010000), u32(0),
      u32(0), u32(0), u32(0x40000000)
    ]);

    function makeTrak(opts) {
      const tkhd = fullBox("tkhd", 0, 3,
        u32(0), u32(0),
        u32(opts.id),
        u32(0),
        u32(opts.movieDuration),
        new Uint8Array(8),
        u16(0), u16(0), u16(opts.volume ? 0x0100 : 0), u16(0),
        matrix,
        u32((opts.width || 0) << 16),
        u32((opts.height || 0) << 16)
      );
      const mdhd = fullBox("mdhd", 0, 0,
        u32(0), u32(0),
        u32(opts.timescale),
        u32(opts.duration),
        u16(0x55c4), // und
        u16(0)
      );
      const hdlr = fullBox("hdlr", 0, 0,
        u32(0),
        strBytes(opts.handler),
        new Uint8Array(12),
        strBytes(opts.handler === "soun" ? "SoundHandler\0" : "VideoHandler\0")
      );
      const urlBox = fullBox("url ", 0, 1);
      const dref = fullBox("dref", 0, 0, u32(1), urlBox);
      const dinf = box("dinf", dref);
      const mediaHeader = opts.handler === "soun"
        ? fullBox("smhd", 0, 0, u16(0), u16(0))
        : fullBox("vmhd", 0, 1, new Uint8Array(8));

      const stsc = fullBox("stsc", 0, 0, u32(1), u32(1), u32(opts.sampleSizes.length), u32(1));
      const stszParts = [u32(0), u32(opts.sampleSizes.length)];
      for (const sz of opts.sampleSizes) stszParts.push(u32(sz));
      const stsz = fullBox("stsz", 0, 0, ...stszParts);
      const stco = fullBox("stco", 0, 0, u32(1), u32(opts.chunkOffset));
      const stblParts = [opts.stsd, opts.stts];
      if (opts.stss) stblParts.push(opts.stss);
      stblParts.push(stsc, stsz, stco);
      const stbl = box("stbl", ...stblParts);
      const minf = box("minf", mediaHeader, dinf, stbl);
      const mdia = box("mdia", mdhd, hdlr, minf);
      return box("trak", tkhd, mdia);
    }

    const avcC = box("avcC", avcCBytes);
    const compressor = new Uint8Array(32);
    const avc1 = box("avc1",
      new Uint8Array(6),
      u16(1), // data_reference_index
      new Uint8Array(16),
      u16(width),
      u16(height),
      u32(0x00480000), // 72 dpi
      u32(0x00480000),
      u32(0),
      u16(1), // frame_count
      compressor,
      u16(0x0018), // depth 24
      u16(0xffff),
      avcC
    );
    const stsdV = fullBox("stsd", 0, 0, u32(1), avc1);

    const keyIndices = [];
    for (let i = 0; i < totalSamples; i++) {
      if (samples[i].isKey) keyIndices.push(i + 1);
    }
    if (keyIndices.length === 0 && totalSamples > 0) keyIndices.push(1);
    const stssParts = [u32(keyIndices.length)];
    for (const k of keyIndices) stssParts.push(u32(k));
    const stss = fullBox("stss", 0, 0, ...stssParts);

    const videoStts = fullBox("stts", 0, 0, u32(1), u32(totalSamples), u32(frameDur));

    const videoSizes = [];
    let videoBytes = 0;
    for (const s of samples) {
      videoSizes.push(s.data.length);
      videoBytes += s.data.length;
    }

    let audioStsd = null, audioStts = null, audioSizes = null;
    if (hasAudio) {
      const esds = buildEsds(audio.asc, audioTimescale, audio.channels || 2, audio.bitrate);
      const mp4a = box("mp4a",
        new Uint8Array(6),
        u16(1),            // data_reference_index
        new Uint8Array(8), // reserved[2]
        u16(audio.channels || 2),
        u16(16),           // samplesize
        u16(0),            // pre_defined
        u16(0),            // reserved
        u32((audioTimescale & 0xffff) << 16),
        esds
      );
      audioStsd = fullBox("stsd", 0, 0, u32(1), mp4a);
      audioStts = buildStts(audioDurs);
      audioSizes = [];
      for (const a of audio.samples) audioSizes.push(a.data.length);
    }

    function makeMoov(videoOffset, audioOffset) {
      const mvhd = fullBox("mvhd", 0, 0,
        u32(0), u32(0),
        u32(timescale),
        u32(movieDuration),
        u32(0x00010000), // rate 1.0
        u16(0x0100),     // volume 1.0
        new Uint8Array(10),
        matrix,
        new Uint8Array(24),
        u32(hasAudio ? 3 : 2) // next_track_ID
      );
      const tracks = [
        makeTrak({
          id: 1, handler: "vide", timescale: timescale, duration: videoDuration, movieDuration: videoDuration,
          stsd: stsdV, stts: videoStts, stss: stss, sampleSizes: videoSizes, chunkOffset: videoOffset,
          width: width, height: height, volume: false
        })
      ];
      if (hasAudio) {
        tracks.push(makeTrak({
          id: 2, handler: "soun", timescale: audioTimescale, duration: audioDuration, movieDuration: audioMovieDuration,
          stsd: audioStsd, stts: audioStts, stss: null, sampleSizes: audioSizes, chunkOffset: audioOffset,
          width: 0, height: 0, volume: true
        }));
      }
      return box("moov", mvhd, ...tracks);
    }

    // faststart: ftyp → moov → mdat (stco 오프셋은 moov 길이를 먼저 구해 계산)
    const moovProbe = makeMoov(0, 0);
    const mdatDataStart = ftyp.length + moovProbe.length + 8;
    const videoOffset = mdatDataStart;
    const audioOffset = mdatDataStart + videoBytes;
    const moov = makeMoov(videoOffset, audioOffset);

    const mdatSize = 8 + videoBytes + (hasAudio ? audioTotalBytes : 0);
    const chunks = [ftyp, moov, u32(mdatSize), strBytes("mdat")];
    for (const s of samples) chunks.push(s.data);
    if (hasAudio) for (const a of audio.samples) chunks.push(a.data);

    return new Blob(chunks, { type: "video/mp4" });
  }

  global.MP4Muxer = { buildMp4 };
})(window);
