(() => {
  'use strict';

  // WebM uses EBML element IDs followed by a variable-length payload size.
  function element(bytes, start, limit) {
    function width(byte) {
      return byte ? Math.clz32(byte) - 23 : 0;
    }
    const idWidth = width(bytes[start]);
    if (!idWidth || idWidth > 4 || start + idWidth >= limit) return null;
    let id = 0;
    for (let i = start; i < start + idWidth; i++) id = id * 256 + bytes[i];
    const sizeAt = start + idWidth;
    const sizeWidth = width(bytes[sizeAt]);
    const data = sizeAt + sizeWidth;
    if (!sizeWidth || data > limit) return null;
    const mask = (1 << (8 - sizeWidth)) - 1;
    let size = bytes[sizeAt] & mask;
    let unknown = size === mask;
    for (let i = sizeAt + 1; i < data; i++) {
      size = size * 256 + bytes[i];
      unknown = unknown && bytes[i] === 255;
    }
    if (!unknown && !Number.isSafeInteger(size)) return null;
    return {id, sizeAt, sizeWidth, data, end:unknown ? Infinity : data + size};
  }

  function sizeBytes(size, width) {
    while (size >= 2 ** (7 * width) - 1) width++;
    const bytes = new Uint8Array(width);
    for (let i = width - 1; i >= 0; i--) {
      bytes[i] = size % 256;
      size = Math.floor(size / 256);
    }
    bytes[0] |= 1 << (8 - width);
    return bytes;
  }

  async function finalize(blob, durationMs) {
    if (!/^video\/webm\b/i.test(blob.type) || !Number.isFinite(durationMs) || durationMs <= 0) return blob;
    // Only inspect the header; video frames stay in their original Blob storage.
    const bytes = new Uint8Array(await blob.slice(0, 65536).arrayBuffer());
    const ebml = element(bytes, 0, bytes.length);
    if (ebml?.id !== 0x1a45dfa3 || ebml.end >= bytes.length) return blob;
    const segment = element(bytes, ebml.end, bytes.length);
    if (segment?.id !== 0x18538067) return blob;

    let info, indexed = false;
    for (let at = segment.data; at < bytes.length;) {
      const entry = element(bytes, at, bytes.length);
      if (!entry || entry.id === 0x1f43b675) break; // First media cluster.
      if (entry.id === 0x1549a966) info = entry;
      if (entry.id === 0x114d9b74 || entry.id === 0x1c53bb6b) indexed = true;
      at = entry.end;
    }
    if (!info || info.end > bytes.length) return blob;
    let scaleNs = 1000000, duration;
    for (let at = info.data; at < info.end;) {
      const entry = element(bytes, at, info.end);
      if (!entry || entry.end > info.end || entry.id === 0xbf) return blob; // CRC-protected header.
      if (entry.id === 0x2ad7b1) {
        scaleNs = 0;
        for (let i = entry.data; i < entry.end; i++) scaleNs = scaleNs * 256 + bytes[i];
      }
      if (entry.id === 0x4489) duration = entry;
      at = entry.end;
    }
    if (!Number.isSafeInteger(scaleNs) || scaleNs <= 0) return blob;
    const ticks = durationMs * 1000000 / scaleNs;
    if (duration) {
      const length = duration.end - duration.data;
      if (length !== 4 && length !== 8) return blob;
      const view = new DataView(bytes.buffer, duration.data, length);
      const existing = length === 4 ? view.getFloat32(0) : view.getFloat64(0);
      if (Number.isFinite(existing) && existing > 0) return blob;
      if (length === 4) view.setFloat32(0,ticks);
      else view.setFloat64(0,ticks);
      return new Blob([bytes,blob.slice(bytes.length)],{type:blob.type});
    }
    // Live MediaRecorder segments have no seek table with offsets to relocate.
    // Preserve files already finalized by another muxer.
    if (indexed || segment.end !== Infinity) return blob;
    const field = new Uint8Array(11);
    field.set([0x44,0x89,0x88]); // Duration, float64 in segment ticks.
    new DataView(field.buffer).setFloat64(3,ticks);
    const newSize = sizeBytes(info.end - info.data + field.length,info.sizeWidth);
    return new Blob([blob.slice(0,info.sizeAt),newSize,blob.slice(info.data,info.end),
      field,blob.slice(info.end)],{type:blob.type});
  }

  window.ArenaRecordingFile = Object.freeze({finalize});
})();
