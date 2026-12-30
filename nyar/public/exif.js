/* Läser GPS ur JPEG/HEIC: letar upp Exif-blocket och följer TIFF-strukturen. */
async function gpsOf(file) {
  try {
    const u = new Uint8Array(await file.arrayBuffer());
    for (let i = 0; i < u.length - 14; i++) {
      if (u[i] !== 0x45 || u[i + 1] !== 0x78 || u[i + 2] !== 0x69 || u[i + 3] !== 0x66 || u[i + 4] || u[i + 5]) continue;
      const o = i + 6, le = u[o] === 0x49 && u[o + 1] === 0x49; if (!le && !(u[o] === 0x4d && u[o + 1] === 0x4d)) continue;
      const d = new DataView(u.buffer, u.byteOffset + o), g16 = p => d.getUint16(p, le), g32 = p => d.getUint32(p, le); if (g16(2) !== 42) continue;
      const tag = (ifd, t) => { const n = g16(ifd); for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (g16(e) === t) return e; } return 0; };
      const e = tag(g32(4), 0x8825); if (!e) return null; const G = g32(e + 8);
      const co = t => { const x = tag(G, t); if (!x) return null; const p = g32(x + 8), r = k => g32(p + k * 8) / (g32(p + k * 8 + 4) || 1); return r(0) + r(1) / 60 + r(2) / 3600; }, ref = t => { const x = tag(G, t); return x ? String.fromCharCode(d.getUint8(x + 8)) : ''; };
      let la = co(2), ln = co(4); if (la == null || ln == null || (!la && !ln)) return null; if (ref(1) === 'S') la = -la; if (ref(3) === 'W') ln = -ln; if (Math.abs(la) > 90 || Math.abs(ln) > 180) return null; return { lat: la, lng: ln };
    }
  } catch (e) { } return null;
}
