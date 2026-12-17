// Pure-JS H.264 (WebCodecs AVC) -> Standard MP4 Muxer
(function(global) {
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

  function buildMp4(samples, avcCBytes, width, height, fps) {
    const timescale = 90000;
    const frameDur = Math.round(timescale / fps);
    const totalSamples = samples.length;
    const totalDuration = totalSamples * frameDur;

    // 1. ftyp
    const ftyp = box("ftyp", strBytes("isom"), u32(512), strBytes("isomiso2avc1mp41"));

    // 2. mdat
    let mdatSize = 8;
    for (const s of samples) mdatSize += s.data.length;
    const mdatOffset = ftyp.length;
    const firstSampleOffset = mdatOffset + 8;

    // 3. moov
    const matrix = concat([
      u32(0x00010000), u32(0), u32(0),
      u32(0), u32(0x00010000), u32(0),
      u32(0), u32(0), u32(0x40000000)
    ]);

    const mvhd = fullBox("mvhd", 0, 0,
      u32(0), u32(0), // creation, modification
      u32(timescale),
      u32(totalDuration),
      u32(0x00010000), // rate 1.0
      u16(0x0100),     // volume 1.0
      new Uint8Array(10),
      matrix,
      new Uint8Array(24),
      u32(2) // next_track_ID
    );

    const tkhd = fullBox("tkhd", 0, 3,
      u32(0), u32(0),
      u32(1), // track_ID
      u32(0),
      u32(totalDuration),
      new Uint8Array(8),
      u16(0), u16(0), u16(0), u16(0),
      matrix,
      u32(width << 16),
      u32(height << 16)
    );

    const mdhd = fullBox("mdhd", 0, 0,
      u32(0), u32(0),
      u32(timescale),
      u32(totalDuration),
      u16(0x55c4), // und
      u16(0)
    );

    const hdlr = fullBox("hdlr", 0, 0,
      u32(0),
      strBytes("vide"),
      new Uint8Array(12),
      strBytes("VideoHandler\0")
    );

    const vmhd = fullBox("vmhd", 0, 1, new Uint8Array(8));
    const urlBox = fullBox("url ", 0, 1);
    const dref = fullBox("dref", 0, 0, u32(1), urlBox);
    const dinf = box("dinf", dref);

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
    const stsd = fullBox("stsd", 0, 0, u32(1), avc1);

    const stts = fullBox("stts", 0, 0, u32(1), u32(totalSamples), u32(frameDur));

    const keyIndices = [];
    for (let i = 0; i < totalSamples; i++) {
      if (samples[i].isKey) keyIndices.push(i + 1);
    }
    if (keyIndices.length === 0 && totalSamples > 0) keyIndices.push(1);
    const stssParts = [u32(keyIndices.length)];
    for (const k of keyIndices) stssParts.push(u32(k));
    const stss = fullBox("stss", 0, 0, ...stssParts);

    const stsc = fullBox("stsc", 0, 0, u32(1), u32(1), u32(totalSamples), u32(1));

    const stszParts = [u32(0), u32(totalSamples)];
    for (const s of samples) stszParts.push(u32(s.data.length));
    const stsz = fullBox("stsz", 0, 0, ...stszParts);

    const stco = fullBox("stco", 0, 0, u32(1), u32(firstSampleOffset));

    const stbl = box("stbl", stsd, stts, stss, stsc, stsz, stco);
    const minf = box("minf", vmhd, dinf, stbl);
    const mdia = box("mdia", mdhd, hdlr, minf);
    const trak = box("trak", tkhd, mdia);
    const moov = box("moov", mvhd, trak);

    const mdatHeader = concat([u32(mdatSize), strBytes("mdat")]);
    const chunks = [ftyp, mdatHeader];
    for (const s of samples) chunks.push(s.data);
    chunks.push(moov);

    return new Blob(chunks, { type: "video/mp4" });
  }

  global.MP4Muxer = { buildMp4 };
})(window);
