// SPDX-License-Identifier: GPL-2.0-or-later
// Local VGA frame decoding and PNG output shared by the two HD builders.
import assert from 'node:assert/strict';
import { crc32, deflateSync } from 'node:zlib';

export function flex(bytes, id) {
    assert.equal(bytes.readUInt32LE(80), 0xffff1a00);
    assert(id >= 0 && id < bytes.readUInt32LE(84));
    const start = bytes.readUInt32LE(128 + id * 8);
    const size = bytes.readUInt32LE(132 + id * 8);
    assert(start && size && start + size <= bytes.length);
    return bytes.subarray(start, start + size);
}

export function gameIdentity(init) {
    for (let i=0; i<init.readUInt32LE(84); ++i) {
        if (!init.readUInt32LE(132+8*i)) continue;
        const entry=flex(init,i);
        if (entry.toString('ascii',0,9)==='identity\0')
            return entry.toString('ascii',13).split(/[\0\x1a\r\n]/)[0];
    }
    throw new Error('Missing INITGAME identity');
}

export function daylight(palettes) {
    const palette = flex(palettes, 0).map(v => Math.round(255 * v / 63));
    assert.equal(palette.length, 768);
    return palette;
}

export function fingerprint(data) {
    return data.reduce((v, b) => Math.imul(v ^ b, 16777619) >>> 0, 2166136261);
}

// Shape_frame::read accepts an even-length entry with one trailing pad byte.
// The pad is outside the encoded body used by the runtime fingerprint.
export function layout(shape) {
    const size = shape.readUInt32LE(0);
    const flat = size !== shape.length && (shape.length % 2 !== 0 || size !== shape.length - 1);
    const count = flat ? shape.length / 64 : shape.readUInt32LE(4) / 4 - 1;
    assert(Number.isInteger(count) && count > 0 && count * (flat ? 64 : 4) <= shape.length);
    return {flat, count, size};
}

export function decodeFrame(shape, n, maxWidth = 256) {
    const {flat, count, size} = layout(shape);
    assert(Number.isInteger(n) && n >= 0 && n < count);
    if (flat) {
        const data = shape.subarray(n * 64, n * 64 + 64);
        assert.equal(data.length, 64);
        return {w:8, h:8, left:8, above:8, pixels:data, data};
    }

    const start = shape.readUInt32LE(4 + n * 4);
    const end = n + 1 === count ? size : shape.readUInt32LE(8 + n * 4);
    assert(start >= (count + 1) * 4 && end >= start + 10 && end <= size);
    const header = shape.subarray(start, start + 8);
    const left = header.readInt16LE(2), above = header.readInt16LE(4);
    const w = header.readInt16LE(0) + left + 1, h = header.readInt16LE(6) + above + 1;
    assert(w > 0 && h > 0 && w <= maxWidth && h <= 256);
    const pixels = Buffer.alloc(w * h, 255);
    const data = shape.subarray(start + 8, end);
    let cursor = 0;
    for (;;) {
        const span = data.readUInt16LE(cursor);
        if (!span) break;
        const x = left + data.readInt16LE(cursor + 2);
        const y = above + data.readInt16LE(cursor + 4);
        cursor += 6;
        assert(x >= 0 && x + (span >> 1) <= w && y >= 0 && y < h);
        let dst = y * w + x, remaining = span >> 1;
        while (remaining) {
            const run = span & 1 ? data.readUInt8(cursor++) : span;
            const length = run >> 1;
            assert(length && length <= remaining);
            if (run & 1) pixels.fill(data.readUInt8(cursor++), dst, dst + length);
            else {
                assert.equal(data.copy(pixels, dst, cursor, cursor + length), length);
                cursor += length;
            }
            dst += length;
            remaining -= length;
        }
    }
    return {w, h, left, above, pixels, data};
}

function word(n) {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(n);
    return bytes;
}
function chunk(type, payload) {
    const body = Buffer.concat([Buffer.from(type), payload]);
    return Buffer.concat([word(payload.length), body, word(crc32(body))]);
}
export function indexedPng(width, height, pixels, colors) {
    const rows = Buffer.alloc((width + 1) * height);
    for (let y = 0; y < height; ++y)
        pixels.copy(rows, y * (width + 1) + 1, y * width, (y + 1) * width);
    const alpha = Buffer.alloc(256, 255);
    alpha[255] = 0;
    return Buffer.concat([
        Buffer.from('89504e470d0a1a0a', 'hex'),
        chunk('IHDR', Buffer.concat([word(width), word(height), Buffer.from([8,3,0,0,0])])),
        chunk('PLTE', colors), chunk('tRNS', alpha), chunk('IDAT', deflateSync(rows)),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

export function colorPng(width,height,pixels) {
    const stride=width*4+1;
    const rows=Buffer.alloc(stride*height);
    for(let y=0;y<height;++y) pixels.copy(rows,y*stride+1,y*width*4,(y+1)*width*4);
    return Buffer.concat([
        Buffer.from('89504e470d0a1a0a','hex'),
        chunk('IHDR',Buffer.concat([word(width),word(height),Buffer.from([8,6,0,0,0])])),
        chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0)),
    ]);
}

// A small RGB lookup table gives every new stroke an ordinary palette
// fallback for indexed transforms. Exclude palette cycling and effect slots.
export function nearestPalette(palette) {
    const nearest = new Int16Array(64**3).fill(-1);
    return function fallback(r,g,b) {
        const key=(r>>2)*4096+(g>>2)*64+(b>>2);
        if(nearest[key]>=0) return nearest[key];
        let best=Infinity, index=0;
        for (let i=0; i<224; ++i) {
            const dr=((r&252)+2)-palette[3*i], dg=((g&252)+2)-palette[3*i+1], db=((b&252)+2)-palette[3*i+2];
            const score=2*dr*dr+3*dg*dg+db*db;
            if (score<best) { best=score; index=i; }
        }
        return nearest[key]=index;
    };
}

// Sample indexed tiles at 4x or a full-color frame at 8x with an indexed
// partner. Live inks retain their palette index even in RGB artwork.
export function render(source, sample, tiles, sampling, tint, fallback, allowHighColors = false) {
    const {w,h,pixels} = source;
    const scale = 4 * sampling;
    const width = w * scale * tiles, height = h * scale * tiles;
    const result = Buffer.alloc(width * height, 255);
    const colors = sampling===2 ? Buffer.alloc(result.length*4) : null;
    let cycle=false,allColors=false;
    for (let y = 0; y < height; ++y) {
        for (let x = 0; x < width; ++x) {
            const index = pixels[(Math.floor(y / scale) % h) * w + (Math.floor(x / scale) % w)];
            if (index === 255 && sampling === 1) continue;
            let ink = sample(x, y, index);
            if (colors) {
                if (ink===-1) continue;
                // A brush can opt individual samples into Exult's live
                // palette. The color companion still holds a daylight view.
                const slot=typeof ink==='object' ? ink.slot : null;
                if (slot!==null) {
                    assert(Number.isInteger(slot) && slot>=224 && slot<255);
                    if(slot>=240) {
                        assert(allowHighColors);
                        allColors=true;
                    }
                    cycle=true;
                    ink=ink.color;
                }
                assert(Number.isInteger(ink) && ink>=0 && ink<=0xffffff);
                const p=(y*width+x)*4;
                colors.writeUInt32BE(ink*256+255,p);
                ink=slot ?? fallback(colors[p],colors[p+1],colors[p+2]);
            }
            // Indexed sky tiles can carry live palette slots directly.
            const limit=allColors||(!colors&&allowHighColors)?255:cycle?240:tint?232:224;
            assert(Number.isInteger(ink) && ink >= 0 && (ink < limit || ink === 255));
            assert(ink !== 255 || sampling === 2 || tiles === 1);
            result[y * width + x] = ink;
        }
    }
    return {width, height, indexed:result, colors, cycle, allColors};
}
