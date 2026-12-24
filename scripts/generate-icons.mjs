import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const combined = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(width, height, rgbaData) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // no filter
    rgbaData.copy(raw, rowStart + 1, y * stride, y * stride + stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function hex(str) {
  const s = str.replace('#', '');
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
  ];
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const alpha = Math.min(1, a);
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = 255;
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return outside + inside - r;
}

function sdCircle(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

function coverage(sd, aa = 0.004) {
  if (sd <= -aa) return 1;
  if (sd >= aa) return 0;
  return 0.5 - sd / (2 * aa);
}

function renderIcon(size, { maskable = false, opaqueRound = false } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const bg = hex('#F5ECD7');
  const bgInner = hex('#EADBC0');
  const stitch = hex('#C4A578');
  const leatherDark = hex('#5A371C');
  const leather = hex('#8C5A32');
  const leatherLight = hex('#A87043');
  const leatherStitch = hex('#E9CFA4');
  const brass = hex('#D9A74A');
  const brassDark = hex('#7A5618');
  const cream = hex('#FFF8EA');
  const red = hex('#D14334');
  const green = hex('#3C8D5B');
  const greenDark = hex('#245C39');
  const blue = hex('#2E7AB3');
  const blueDark = hex('#1B4D73');

  const scale = maskable ? 0.72 : 0.9;
  const aa = 1.6 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Full opaque warm kraft background
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;

      // Subtle warm paper radial gradient
      const distCenter = Math.hypot(u - 0.5, v - 0.45);
      const shade = Math.max(0, 1 - distCenter * 0.14);
      buf[idx] = Math.min(255, Math.round(bg[0] * shade + (bg[0] * 0.02)));
      buf[idx + 1] = Math.min(255, Math.round(bg[1] * shade + (bg[1] * 0.015)));
      buf[idx + 2] = Math.min(255, Math.round(bg[2] * shade));
      buf[idx + 3] = 255;

      // Optional inner felt patch for non-maskable square icon
      if (opaqueRound) {
        const feltSd = sdRoundedBox(u, v, 0.5, 0.5, 0.44, 0.44, 0.12);
        blendPixel(buf, idx, ...bgInner, coverage(feltSd, aa) * 0.7);
        if (Math.abs(feltSd + 0.012) < 0.006) {
          const angle = Math.atan2(v - 0.5, u - 0.5);
          const dash = Math.sin((u + v) * 90 + angle * 12) > 0;
          if (dash) blendPixel(buf, idx, ...stitch, 0.55);
        }
      } else {
        const feltSd = sdRoundedBox(u, v, 0.5, 0.5, 0.43, 0.43, 0.11);
        blendPixel(buf, idx, ...bgInner, coverage(feltSd, aa) * 0.65);
      }

      // Transform into icon local space (centered at 0.5, 0.5)
      const lx = (u - 0.5) / scale + 0.5;
      const ly = (v - 0.5) / scale + 0.5;

      // Handle outer arch
      const handleOuter = sdRoundedBox(lx, ly, 0.5, 0.30, 0.165, 0.11, 0.065);
      const handleInner = sdRoundedBox(lx, ly, 0.5, 0.315, 0.105, 0.068, 0.04);
      const handleSd = Math.max(handleOuter, -handleInner);
      if (ly < 0.37) {
        blendPixel(buf, idx, ...leatherDark, coverage(handleSd, aa));
        const handleHighlight = Math.max(
          sdRoundedBox(lx, ly, 0.5, 0.295, 0.15, 0.098, 0.055),
          -sdRoundedBox(lx, ly, 0.5, 0.31, 0.122, 0.08, 0.045)
        );
        blendPixel(buf, idx, ...leatherLight, coverage(handleHighlight, aa) * 0.8);
      }

      // Suitcase drop shadow
      const shSd = sdRoundedBox(lx, ly, 0.5, 0.60, 0.36, 0.245, 0.085);
      blendPixel(buf, idx, ...leatherDark, coverage(shSd, aa * 5) * 0.26);

      // Suitcase body outline
      const bodyOuter = sdRoundedBox(lx, ly, 0.5, 0.57, 0.36, 0.245, 0.085);
      blendPixel(buf, idx, ...leatherDark, coverage(bodyOuter, aa));

      // Suitcase body fill
      const bodyFill = sdRoundedBox(lx, ly, 0.5, 0.57, 0.338, 0.223, 0.072);
      blendPixel(buf, idx, ...leather, coverage(bodyFill, aa));

      // Inner leather flap
      const flapSd = sdRoundedBox(lx, ly, 0.5, 0.57, 0.30, 0.185, 0.052);
      blendPixel(buf, idx, ...leatherLight, coverage(flapSd, aa));

      // Dashed stitching along flap
      if (Math.abs(flapSd + 0.015) < 0.0055) {
        const p = Math.sin((lx + ly) * 110) * Math.sin((lx - ly) * 110);
        if (Math.abs(p) < 0.38 || Math.sin(lx * 130 + ly * 130) > 0.2) {
          blendPixel(buf, idx, ...leatherStitch, 0.88);
        }
      }

      // Brass corner rivets
      const rivets = [
        [0.24, 0.425],
        [0.76, 0.425],
        [0.24, 0.715],
        [0.76, 0.715],
      ];
      for (const [rx, ry] of rivets) {
        blendPixel(buf, idx, ...brassDark, coverage(sdCircle(lx, ly, rx, ry, 0.025), aa));
        blendPixel(buf, idx, ...brass, coverage(sdCircle(lx, ly, rx, ry, 0.018), aa));
      }

      // Two decorative sewing buttons flanking the badge
      const buttons = [
        [0.285, 0.57, green, greenDark],
        [0.715, 0.57, blue, blueDark],
      ];
      for (const [bx, by, col, colD] of buttons) {
        blendPixel(buf, idx, ...colD, coverage(sdCircle(lx, ly, bx, by, 0.055), aa));
        blendPixel(buf, idx, ...col, coverage(sdCircle(lx, ly, bx, by, 0.044), aa));
        for (const [hx, hy] of [
          [-0.014, -0.014],
          [0.014, -0.014],
          [-0.014, 0.014],
          [0.014, 0.014],
        ]) {
          blendPixel(buf, idx, ...cream, coverage(sdCircle(lx, ly, bx + hx, by + hy, 0.007), aa));
        }
      }

      // Cream central badge
      blendPixel(buf, idx, ...leatherDark, coverage(sdCircle(lx, ly, 0.5, 0.57, 0.165), aa));
      blendPixel(buf, idx, ...cream, coverage(sdCircle(lx, ly, 0.5, 0.57, 0.151), aa));

      // Red cross inside badge
      const crossV = sdRoundedBox(lx, ly, 0.5, 0.57, 0.043, 0.102, 0.02);
      const crossH = sdRoundedBox(lx, ly, 0.5, 0.57, 0.102, 0.043, 0.02);
      const crossSd = Math.min(crossV, crossH);
      blendPixel(buf, idx, ...red, coverage(crossSd, aa));

      // Cute animal paw accent below suitcase
      const pawPad = sdCircle(lx, ly, 0.5, 0.875, 0.026);
      blendPixel(buf, idx, ...red, coverage(pawPad, aa));
      for (const [tx, ty] of [
        [0.458, 0.848],
        [0.5, 0.833],
        [0.542, 0.848],
      ]) {
        blendPixel(buf, idx, ...leatherDark, coverage(sdCircle(lx, ly, tx, ty, 0.014), aa));
      }
    }
  }
  return encodePNG(size, size, buf);
}

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), renderIcon(192));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), renderIcon(512));
fs.writeFileSync(
  path.join(outDir, 'pwa-maskable-512x512.png'),
  renderIcon(512, { maskable: true })
);
fs.writeFileSync(
  path.join(outDir, 'apple-touch-icon.png'),
  renderIcon(180, { opaqueRound: true })
);

console.log('Generated PWA PNG icons in public/');
