// SPDX-License-Identifier: GPL-2.0-or-later
// Audit the original BG/FoV files against the three active HD manifests.
// Usage: node tools/hd/audit-world.mjs GAME_DIRECTORY PACK_DIRECTORY REPORT_DIRECTORY [--npcs]
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {sharedBodies} from './shared-actors.mjs';

const [, , game, pack, out] = process.argv;
assert(game && pack && out, 'Supply the game, pack and report directories');
const read = file => readFileSync(join(game, 'STATIC', file));
const path = file => join(out, file);
const key = (shape, frame) => shape + '.' + frame;
const uint = (data, pos) => data.readUInt32LE(pos);

function* entries(data) {
    assert.equal(uint(data, 80), 0xffff1a00);
    for (let i = 0; i < uint(data, 84); ++i) {
        const offset = uint(data, 128 + 8*i), size = uint(data, 132 + 8*i);
        if (!size) continue;
        assert(offset && offset + size <= data.length);
        yield [i, data.subarray(offset, offset + size)];
    }
}
const init = [...entries(read('INITGAME.DAT'))].map(([,data]) =>
    [data.toString('ascii', 0, 13).split('\0')[0].toLowerCase(), data.subarray(13)]);
assert(init.some(([name,data]) => name === 'identity' && /^(FORGE|ULTIMA7)/.test(data.toString('ascii', 0, 8))));
const tfa = read('TFA.DAT');
const names = new Map(entries(read('TEXT.FLX')));
const palette = entries(read('PALETTES.FLX')).next().value[1].map(v => Math.round(v*255/63));
assert.equal(palette.length, 768);

// Walk every stored slot, including zero-ink slots. Retain the encoded body
// for matching manifest fingerprints, and the index plane for inspection.
function decode(bytes, flat) {
    if (flat) return {w:8, h:8, left:8, above:8, pixels:bytes, data:bytes};
    const left = bytes.readInt16LE(2), above = bytes.readInt16LE(4);
    const w = left + bytes.readInt16LE(0) + 1, h = above + bytes.readInt16LE(6) + 1;
    assert(w > 0 && h > 0 && w <= 512 && h <= 512);
    const pixels = Buffer.alloc(w*h, 255), data = bytes.subarray(8);
    let p = 0;
    while (data.readUInt16LE(p)) {
        const span = data.readUInt16LE(p), x = left + data.readInt16LE(p+2), y = above + data.readInt16LE(p+4);
        p += 6;
        let len = span >> 1, dst = y*w + x;
        assert(len && x >= 0 && x+len <= w && y >= 0 && y < h);
        while (len) {
            const run = span & 1 ? data.readUInt8(p++) : span;
            const n = run >> 1;
            assert(n && n <= len);
            if (run & 1) pixels.fill(data.readUInt8(p++), dst, dst+n);
            else {
                assert.equal(data.copy(pixels, dst, p, p+n), n);
                p += n;
            }
            len -= n;
            dst += n;
        }
    }
    return {w, h, left, above, pixels, data};
}

function inventory(file) {
    const slots = new Map();
    for (const [id, bytes] of entries(read(file))) {
        const flat = uint(bytes, 0) !== bytes.length;
        const count = flat ? bytes.length/64 : uint(bytes, 4)/4 - 1;
        const offset = n => flat ? 64*n : n === count ? bytes.length : uint(bytes, 4+4*n);
        assert(Number.isInteger(count) && count > 0 && count <= 32);
        for (let n = 0; n < count; ++n) {
            const k = key(id, n);
            const {w,h,left,above,pixels,data} = decode(bytes.subarray(offset(n), offset(n+1)), flat);
            const hash = data.reduce((a,b) => Math.imul(a^b, 16777619) >>> 0, 2166136261);
            const empty = !flat && pixels.every(c => c === 255);
            slots.set(k, {id, n, w, h, left, above, pixels, hash, empty, shared:false, personal:0});
        }
    }
    return slots;
}

function checkManifest(file, type, slots) {
    const lines = readFileSync(join(pack, file+'.txt'), 'utf8').trim().split(/\r?\n/);
    assert.equal(lines.shift(), 'exult-bg-'+type+'-4x-v1');
    const seen = new Set();
    for (const line of lines) {
        if (!line.trim() || line.startsWith('#')) continue;
        const parts = line.trim().split(/\s+/);
        const actor = file === 'npcs' ? Number(parts.shift()) : null;
        const [id,n,left,above,fingerprint] = parts;
        assert((actor === null || Number.isInteger(actor)) && /^[a-f0-9]{1,8}$/i.test(fingerprint), line);
        const k = key(+id,+n), record = actor + '/' + k, f = slots.get(k);
        assert(f && !f.empty && !seen.has(record), file+' invalid or duplicate '+record);
        assert.deepEqual([+left,+above,parseInt(fingerprint,16)], [f.left,f.above,f.hash], file+' '+record);
        seen.add(record);
        if (actor === null) f.shared = true;
        else {
            ++f.personal;
            (f.actors ??= []).push(actor);
        }
    }
    return seen.size;
}

const world = inventory('SHAPES.VGA'), sprites = inventory('SPRITES.VGA');
const shared = checkManifest('frames', 'indexed', world);
const npcRows = checkManifest('npcs', 'npc', world);
const effects = checkManifest('sprites', 'sprites', sprites);
const nonempty = [...world.values()].filter(f => !f.empty);
const actorOnly = nonempty.filter(f => !f.shared && f.personal);
const npcReport = process.argv.includes('--npcs');
// Keep the former personal-only poses inspectable once the pack has
// shared art. The gap counts above still reflect the actual manifests.
const actorFrames = nonempty.filter(f => f.personal && (!f.shared || sharedBodies.has(f.id)));
const actorKeys = new Map(actorFrames.map(f => [key(f.id, f.n), f]));
const actorSpawns = [];
const gaps = new Map();
for (const f of nonempty) {
    if (f.shared || f.personal) continue;
    const {id,n,w,h,left,above,pixels,hash} = f;
    const colors = {};
    for (const c of pixels) if (c !== 255) colors[c] = (colors[c] || 0)+1;
    const name = names.get(id)?.toString('latin1').split('\0')[0] || '';
    gaps.set(key(id,n), {id,n,name,w,h,left,above,hash:hash.toString(16),colors,
        pixels:pixels.toString('base64'), flags:[...tfa.subarray(3*id,3*id+3)],
        terrain:0, fixed:0, movable:0, contained:0, unlinked:0, sample:null});
}
assert.equal(nonempty.length, shared + actorOnly.length + gaps.size);
const scan = {terrain:0, fixed:0, movable:0, chunkDefinitions:0, unlinkedChunks:0, regions:0};
const invalid = new Map();
function place(type, value, x, y, z=0) {
    const k = key(value & 1023, (value >> 10) & 31);
    if (npcReport && actorKeys.has(k))
        (actorKeys.get(k).placements ??= []).push({type,x,y,z});
    ++scan[type];
    // Keep out-of-range requests separate from the stored frame census.
    if (!world.has(k)) {
        if (!invalid.has(k)) invalid.set(k, {key:k, count:0, layer:type, x0:x, x1:x, y0:y, y1:y});
        const m = invalid.get(k);
        ++m.count;
        m.x0 = Math.min(m.x0,x);
        m.y0 = Math.min(m.y0,y);
        m.x1 = Math.max(m.x1,x);
        m.y1 = Math.max(m.y1,y);
    }
    const row = gaps.get(k);
    if (!row) return;
    ++row[type];
    row.sample ??= [x,y,z];
}

// Expand the 12x12 superchunks. Count references, not unique chunk patterns.
// Chunk_terrain discards bit 15. Object frames use that bit for reflection.
const chunks = read('U7CHUNKS'), map = read('U7MAP');
assert.equal(map.length, 144*512);
assert.equal(chunks.length%512, 0);
scan.chunkDefinitions = chunks.length/512;
const used = new Uint8Array(scan.chunkDefinitions);
const baseX = s => (s%12)*256, baseY = s => Math.floor(s/12)*256;
for (let m = 0; m < map.length/2; ++m) {
    const chunk = map.readUInt16LE(2*m);
    assert(chunk < used.length);
    used[chunk] = 1;
    const x = baseX(m>>8) + (m&15)*16, y = baseY(m>>8) + ((m>>4)&15)*16;
    for (let i=0; i<256; ++i)
        place('terrain', chunks.readUInt16LE(512*chunk+2*i), x+(i&15), y+(i>>4));
}
for (const [chunk,linked] of used.entries()) if (!linked) {
    ++scan.unlinkedChunks;
    for (let i=0; i<256; ++i) {
        const value = chunks.readUInt16LE(512*chunk+2*i);
        const gap = gaps.get(key(value&1023, (value>>10)&31));
        if (gap) ++gap.unlinked;
    }
}
for (let s=0; s<144; ++s) {
    const data = read('U7IFIX'+s.toString(16).padStart(2,'0'));
    assert.equal(uint(data,84), 256);
    for (const [chunk, entries4] of entries(data)) {
        assert.equal(entries4.length%4, 0);
        const x = baseX(s)+(chunk&15)*16, y = baseY(s)+(chunk>>4)*16;
        for (let p=0; p<entries4.length; p+=4)
            place('fixed', entries4.readUInt16LE(p+2), x+(entries4[p]>>4), y+(entries4[p]&15), entries4[p+1]&15);
    }
}
// Original INITGAME records only. Container contents have inventory
// coordinates. Only report a world coordinate for top-level records.
const regions = new Set(), zeroTypeEggs = [];
scan.contained = 0;
for (const [file,data] of init) {
    if (!/^u7ireg[0-9a-f]{2}$/.test(file)) continue;
    const s = parseInt(file.slice(-2), 16);
    assert(s<144 && !regions.has(s));
    regions.add(s);
    let depth = 0;
    for (let p=0; p<data.length;) {
        const len = data[p++];
        if (len < 2) {
            if (depth) --depth;
            continue;
        }
        assert([6,12,18].includes(len) && p+len <= data.length, file+' unexpected record at '+p);
        const value = data.readUInt16LE(p+2);
        const z = data[p+(len === 6 ? 4 : 9)]>>4;
        if (!depth) place('movable', value, baseX(s)+data[p], baseY(s)+data[p+1], z);
        else {
            ++scan.contained;
            const row = gaps.get(key(value & 1023, (value >> 10) & 31));
            if (row) ++row.contained;
        }
        if ((value&1023) === 275 && !(data[p+4]&15))
            zeroTypeEggs.push({x:baseX(s)+data[p], y:baseY(s)+data[p+1], z, frame:value>>10});
        const cls = tfa[3*(value&1023)+1]&15;
        // Monster_egg reads the shape from data2 in the original BG layout.
        if (npcReport && cls === 7 && len === 12 && (data[p+4]&15) === 1)
            actorSpawns.push({id:data.readUInt16LE(p+10)&1023, x:baseX(s)+data[p],
                y:baseY(s)+data[p+1], z, probability:data[p+6], count:data[p+7]>>2});
        if (len === 12 && cls !== 7 && cls !== 11 && data.readUInt16LE(p+4)) ++depth;
        p += len;
    }
    assert.equal(depth, 0);
}
scan.regions = regions.size;
assert.equal(scan.regions,144);

// These decisions are specific to the original BG data. Keep unfamiliar
// gaps visible for review if another version of the pack is audited.
const explosionData = readFileSync(new URL('../../data/bg/shape_info.txt', import.meta.url),'utf8')
    .split('%%section explosions')[1].split('%%endsection')[0];
const explosion = new Map([...explosionData.matchAll(/^:(\d+)\/(\d+)\//gm)].map(m => [+m[1], +m[2]]));
function classify(f) {
    const {id,n,colors,w,h,flags,placed,contained} = f;
    const flat = w === 8 && h === 8;
    if (id === 48 && n < 4 && flat && colors[0] && Object.keys(colors).length > 1)
        return ['Art candidate', 'Blue stars on black. Preserve the original star positions, density and black ground.'];
    if (id === 48 && n === 4 && colors[0] === 64)
        return ['Void fill', 'Solid black between the stars and underneath scenery. Preserve the clean black.'];
    if (id === 12 && n === 0 && colors[226] === 64)
        return ['Void fill', 'Live palette index 226 in the 224–231 water cycle. Exult avoids it when filling adjacent terrain gaps.'];
    if (id === 12 && n > 0 && flat && !placed && Object.keys(colors).length === 1)
        return ['Void fill', 'Single-color alternate void tile with no starting placement.'];
    if (id === 275 && (flags[1]&15) === 7 && !(flags[0]&4))
        return ['Control marker', 'Trigger icon shown with egg display enabled. A stored reference counts even when the icon is hidden.'];
    if (id === 607 && !(flags[0]&4))
        return ['Control marker', 'Numbered path point. Exult uses the egg display switch to show it.'];
    if (id === 961 && (flags[1]&15) === 9)
        return ['Control marker', 'Barge controller outline. Vessel artwork is drawn separately.'];
    if ([399,621,639].includes(id) && w === 2 && h === 2 && colors[254] === 4 && (flags[2]&128)) {
        const sprite = explosion.get(id);
        const art = [...sprites.values()].filter(s => s.id === sprite && !s.empty);
        if (art.length && art.every(s => s.shared))
            return ['Effect marker', 'Index 254 is a blend operation. The associated explosion uses sprite '+sprite+', with all '+art.length+' nonempty frames in HD.'];
    }
    if (!placed && !contained && flat && (id === 23 && colors[0] === 64 ||
        [93,98,99,102,103,108].includes(id) && colors[93] === 64))
        return ['Spare fill', 'Uniform '+(id === 23 ? 'black dirt' : 'magenta bank')+' slot. No linked starting map occurrence.'];
    if (!placed && !contained && id === 262 && w === 72 && h === 72 && colors[250] === 5184)
        return ['Unverified use', 'One solid square of cycling index 250. No starting placement. Keep the original until a live use is identified.'];
    return ['Review', 'No matching rule. Inspect manually.'];
}
const rows = [...gaps.values()];
for (const f of rows) {
    f.placed = f.terrain + f.fixed + f.movable;
    [f.group, f.note] = classify(f);
}
const groups = {};
for (const f of rows) {
    const part = groups[f.group] ??= {frames:0, placed:0, references:0};
    ++part.frames;
    if (f.placed) ++part.placed;
    part.references += f.placed;
}
const summary = {
    slots:world.size, nonempty:nonempty.length, shared, npcRows, actorOnly:actorOnly.length,
    actorOnlyShapes:[...new Set(actorOnly.map(f => f.id))], effects,
    nonemptyEffects:[...sprites.values()].filter(f => !f.empty).length,
    missing:rows.length, shapes:new Set(rows.map(f => f.id)).size,
    referenced:rows.filter(f => f.placed).length, references:rows.reduce((total,f) => total+f.placed,0),
    groups, scan, invalid:[...invalid.values()], zeroTypeEggs
};
const report = {summary, rows, palette:palette.toString('base64')};
const columns = ['id','n','name','group','w','h','left','above','hash','placed','terrain','fixed','movable',
    'contained','unlinked','sample','colors','note'];
const csvField = v => typeof v === 'number' ? v : '"'+String(v ?? '').replaceAll('"','""')+'"';
const csv = rows.map(f => columns.map(c => csvField(c === 'colors' ? Object.entries(f.colors)
    .map(([ink,count]) => ink+' × '+count).join(' / ') : f[c])).join(','));
mkdirSync(out, {recursive:true});
writeFileSync(path('frames.csv'), [columns.join(','), ...csv].join('\r\n')+'\r\n');
writeFileSync(path('audit.json'), JSON.stringify(report,null,2)+'\n');
const template = readFileSync(new URL('./audit-world.html', import.meta.url),'utf8');
const payload = JSON.stringify(report).replaceAll('<','\\u003c');
writeFileSync(path('index.html'), template.replace('/*AUDIT_DATA*/', () => payload));
console.log(JSON.stringify(summary,null,2));
if (npcReport) {
    const {auditNpcs} = await import('./audit-npcs.mjs');
    auditNpcs({read,init,tfa,names,actorFrames,actorSpawns,palette,pack,out});
}
