// Reads and writes plain 8-bit PNG pictures, so the build needs no image library.
import { crc32, deflateSync, inflateSync } from 'node:zlib';

export interface Picture { w: number; h: number; /** red, green, blue, alpha */ data: Uint8Array }

export function readPng(file: Uint8Array): Picture {
  const bytes = Buffer.from(file), parts: Buffer[] = [];
  let w = 0, h = 0, channels = 0;
  for (let at = 8; at < bytes.length;) {
    const size = bytes.readUInt32BE(at), type = bytes.toString('latin1', at + 4, at + 8), body = bytes.subarray(at + 8, at + 8 + size);
    if (type === 'IHDR') {
      w = body.readUInt32BE(0);
      h = body.readUInt32BE(4);
      channels = body[9] === 2 ? 3 : body[9] === 6 ? 4 : 0;
      if (!channels || body[8] !== 8 || body[12]) throw new Error('Save the drawing as an ordinary 8-bit RGB PNG');
    } else if (type === 'IDAT') parts.push(body);
    at += size + 12;
  }
  const raw = inflateSync(Buffer.concat(parts)), row = w * channels, lines = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const at = y * row + x, left = x >= channels ? lines[at - channels] : 0, up = y ? lines[at - row] : 0;
      const corner = x >= channels && y ? lines[at - row - channels] : 0, p = left + up - corner;
      const pl = Math.abs(p - left), pu = Math.abs(p - up), pc = Math.abs(p - corner);
      const guess = [0, left, up, (left + up) >> 1, pl <= pu && pl <= pc ? left : pu <= pc ? up : corner][filter];
      lines[at] = raw[y * (row + 1) + 1 + x] + guess;
    }
  }
  const data = new Uint8Array(w * h * 4).fill(255);
  for (let i = 0; i < w * h; i++) data.set(lines.subarray(i * channels, (i + 1) * channels), i * 4);
  return { w, h, data };
}

export function writePng({ w, h, data }: Picture): Uint8Array {
  const chunk = (type: string, body: Uint8Array) => {
    const out = Buffer.alloc(body.length + 12);
    out.writeUInt32BE(body.length, 0);
    out.write(type, 4, 'latin1');
    out.set(body, 8);
    out.writeUInt32BE(crc32(out.subarray(4, body.length + 8)), body.length + 8);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const raw = new Uint8Array(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) raw.set(data.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** Scale up by a whole number, keeping hard pixels, and centre it on a square of the given colour. */
export function enlarged(from: Picture, times: number, square: number, ground: [number, number, number]): Picture {
  const data = new Uint8Array(square * square * 4), x0 = Math.floor((square - from.w * times) / 2), y0 = Math.floor((square - from.h * times) / 2);
  for (let y = 0; y < square; y++) for (let x = 0; x < square; x++) {
    const sx = Math.floor((x - x0) / times), sy = Math.floor((y - y0) / times), at = (y * square + x) * 4;
    if (sx >= 0 && sy >= 0 && sx < from.w && sy < from.h) data.set(from.data.subarray((sy * from.w + sx) * 4, (sy * from.w + sx) * 4 + 4), at);
    else data.set([...ground, 255], at);
  }
  return { w: square, h: square, data };
}
