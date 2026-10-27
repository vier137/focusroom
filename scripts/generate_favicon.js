const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Create 32x32 RGBA buffer
const width = 32;
const height = 32;
const rgba = Buffer.alloc(width * height * 4, 0);

function setPixel(x, y, r, g, b, a) {
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  const idx = (y * width + x) * 4;
  // Alpha blending
  const oldA = rgba[idx + 3] / 255;
  const newA = a / 255;
  const outA = newA + oldA * (1 - newA);
  if (outA <= 0) return;
  rgba[idx] = Math.round((r * newA + rgba[idx] * oldA * (1 - newA)) / outA);
  rgba[idx + 1] = Math.round((g * newA + rgba[idx + 1] * oldA * (1 - newA)) / outA);
  rgba[idx + 2] = Math.round((b * newA + rgba[idx + 2] * oldA * (1 - newA)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

// Distance to rounded rectangle (width=32, height=32, corner radius=7)
const r = 7;
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    let dx = 0;
    let dy = 0;
    if (x < r) dx = r - x - 0.5;
    else if (x >= width - r) dx = x - (width - r - 0.5);

    if (y < r) dy = r - y - 0.5;
    else if (y >= height - r) dy = y - (height - r - 0.5);

    const dist = Math.sqrt(dx * dx + dy * dy);
    let alpha = 1.0;
    if (dx > 0 && dy > 0) {
      if (dist > r) alpha = 0.0;
      else if (dist > r - 1) alpha = r - dist;
    }

    if (alpha > 0) {
      // FocusRoom Gradient: #4338ca (67, 56, 202) -> #6366f1 (99, 102, 241)
      const t = (x + y) / (width + height);
      const red = Math.round(67 + (99 - 67) * t);
      const green = Math.round(56 + (102 - 56) * t);
      const blue = Math.round(202 + (241 - 202) * t);
      setPixel(x, y, red, green, blue, Math.round(alpha * 255));
    }
  }
}

// Draw inner border highlight (#818cf8, 1px)
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    if ((x === 1 || x === width - 2 || y === 1 || y === height - 2) && rgba[(y * width + x) * 4 + 3] > 180) {
      setPixel(x, y, 170, 166, 255, 60); // #aaa6ff with subtle opacity
    }
  }
}

// Render crisp "FR" bitmap font onto the 32x32 canvas
// "F": 4..13 (width=10), "R": 17..27 (width=11), y: 8..23 (height=16)
const letterF = [
  "##########",
  "##########",
  "###.......",
  "###.......",
  "###.......",
  "########..",
  "########..",
  "###.......",
  "###.......",
  "###.......",
  "###.......",
  "###.......",
  "###.......",
  "###.......",
];

const letterR = [
  "#########.",
  "##########",
  "###....###",
  "###....###",
  "###....###",
  "##########",
  "#########.",
  "######....",
  "###.###...",
  "###..###..",
  "###...###.",
  "###...###.",
  "###....###",
  "###....###",
];

function drawGlyph(glyph, startX, startY) {
  for (let row = 0; row < glyph.length; row++) {
    const line = glyph[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '#') {
        const px = startX + col;
        const py = startY + row;
        // White to lavender gradient: #ffffff to #aaa6ff
        const t = (row) / glyph.length;
        const cr = Math.round(255 - (255 - 170) * t);
        const cg = Math.round(255 - (255 - 166) * t);
        const cb = 255;
        setPixel(px, py, cr, cg, cb, 255);
      }
    }
  }
}

drawGlyph(letterF, 5, 9);
drawGlyph(letterR, 17, 9);

// Encode as PNG
function createPng(w, h, data) {
  // Scanlines with filter byte 0
  const scanlines = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) {
    scanlines[y * (w * 4 + 1)] = 0; // Filter None
    data.copy(scanlines, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }

  const compressed = zlib.deflateSync(scanlines);

  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function chunk(type, payload) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(payload.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcVal = crc32(Buffer.concat([typeBuf, payload]));
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crcVal, 0);
    return Buffer.concat([len, typeBuf, payload, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // no interlace

  return Buffer.concat([
    pngSig,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// CRC32 table
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

const pngBuffer = createPng(width, height, rgba);

// Wrap PNG into ICO
function createIco(png) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type = 1 (Icon)
  header.writeUInt16LE(1, 4); // Count = 1

  const dirEntry = Buffer.alloc(16);
  dirEntry[0] = 32; // Width
  dirEntry[1] = 32; // Height
  dirEntry[2] = 0;  // Colors
  dirEntry[3] = 0;  // Reserved
  dirEntry.writeUInt16LE(1, 4); // Planes
  dirEntry.writeUInt16LE(32, 6); // Bits per pixel
  dirEntry.writeUInt32LE(png.length, 8); // Size
  dirEntry.writeUInt32LE(22, 12); // Offset (6 + 16 = 22)

  return Buffer.concat([header, dirEntry, png]);
}

const icoBuffer = createIco(pngBuffer);

// Write to public and src/app locations
const baseDir = path.resolve(__dirname, '..');
const publicDir = path.join(baseDir, 'public');
const appDir = path.join(baseDir, 'src', 'app');

if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
fs.writeFileSync(path.join(publicDir, 'icon.png'), pngBuffer);
fs.writeFileSync(path.join(appDir, 'favicon.ico'), icoBuffer);

console.log('Successfully generated favicon.ico and icon.png!');
