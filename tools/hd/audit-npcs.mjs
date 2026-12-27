// SPDX-License-Identifier: GPL-2.0-or-later
// Called by audit-world.mjs --npcs after checking both world manifests.
// Read the original BG/FoV layout, not a later Exult save file.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, existsSync, copyFileSync} from 'node:fs';
import {join,relative,sep} from 'node:path';

function roster(data,tfa,inventory) {
    const total = data.readUInt16LE(0)+data.readUInt16LE(2);
    let pos = 4;
    // The 117-byte actor records are interleaved with variable-length
    // inventory lists, which in turn can contain nested containers.
    function contents() {
        for (;;) {
            const len = data.readUInt8(pos++);
            if (len < 2) return;
            assert([2,6,12,18].includes(len) && pos+len <= data.length, 'Invalid NPC inventory at '+pos);
            if (len !== 2) {
                const value = data.readUInt16LE(pos+2), id = value&1023;
                inventory.push({id,n:(value>>10)&31});
                const cls = tfa[3*id+1]&15;
                if (len === 12 && cls !== 7 && cls !== 11 && data.readUInt16LE(pos+4)) {
                    pos += len;
                    contents();
                    continue;
                }
            }
            pos += len;
        }
    }
    const list = [];
    for (let i=0; i<total; ++i) {
        const value = data.readUInt16LE(pos+2), region = data[pos+6];
        const unused = data.readUInt16LE(pos+14) === 0;
        const name = data.toString('latin1',pos+101,pos+117).split('\0')[0].replaceAll('_',' ');
        list.push({npc:i,id:value&1023,pose:value>>10,unused,name,
            x:(region%12)*256+data[pos],y:Math.floor(region/12)*256+data[pos+1]});
        const hasItems = !unused && data.readUInt16LE(pos+4);
        pos += 117;
        if (hasItems) contents();
    }
    assert.equal(pos,data.length);
    return list;
}

// Inspect instruction boundaries, skipping text and extern tables. Only
// treat a literal pushed immediately before a creation call as a direct
// target. Computed arguments and a clone's actual target remain unknown.
function scriptCalls(data,ids) {
    const table = readFileSync(new URL('../uctools.h',import.meta.url),'utf8');
    const sizes = new Map([...table.matchAll(/opcode_desc\{\s*"[^"]+",\s*(\d+),.+?\/\/ ([\da-f]{2})\b/gi)]
        .map(m=>[parseInt(m[2],16),+m[1]]));
    const result = {functions:0, direct:[], clones:[], computed:0};
    for (let p=0; p<data.length;) {
        const fn = '0x'+data.readUInt16LE(p).toString(16);
        const end = p+4+data.readUInt16LE(p+2), header = p+6+data.readUInt16LE(p+4);
        const start = header+6+2*data.readUInt16LE(header+4);
        assert(start<=end && end<=data.length);
        let last;
        for (let q=start; q<end;) {
            const op = data[q], size = sizes.get(op);
            assert(size !== undefined && q+1+size<=end, 'Unknown BG instruction in '+fn);
            if (op===0x38 || op===0x39) {
                const call = data.readUInt16LE(q+1), argc = data[q+3];
                if (call===0x4d) result.clones.push(fn);
                if (call===0x24 && argc===1) {
                    if (last === undefined) ++result.computed;
                    else if (ids.has(last)) result.direct.push({fn,offset:q-start,id:last});
                }
            }
            last = op===0x1f ? data.readInt16LE(q+1) : op===0x44 ? data[q+1] : undefined;
            q += size+1;
        }
        ++result.functions;
        p = end;
    }
    return result;
}

function rendererEvidence(dir,out,actors,expected) {
    const lines = file => readFileSync(join(dir,'proof',file),'latin1').trimEnd().split(/\r?\n/);
    const live = lines('actors.tsv');
    assert.equal(live.length,actors.length);
    for (const line of live) {
        const [i,id,,unused] = line.split('\t');
        assert.equal(actors[i].id,+id);
        assert.equal(actors[i].unused,!!+unused);
    }
    const pending = new Map(expected);
    for (const line of lines('checks.tsv')) {
        const [npc,id,n,...lookup] = line.split(' ').map(Number);
        const key = [npc,id,n].join(' '), fallback = pending.get(key);
        assert(pending.delete(key), line);
        assert.deepEqual(lookup,[1,1,fallback,fallback],line);
    }
    assert.equal(pending.size,0);
    for (const k of ['gargoyles','clones']) for (const mode of ['hd','classic']) {
        const file = k+'-'+mode+'.png';
        const proof = join(dir,'proof',file);
        copyFileSync(existsSync(proof)?proof:join(dir,'ensemble',file),join(out,file));
    }
    return true;
}

export function auditNpcs({read,init,tfa,names,actorFrames,actorSpawns,palette,pack,out}) {
    const ids = new Set(actorFrames.map(f=>f.id));
    const inventory = [];
    const all = roster(init.find(([file])=>file==='npc.dat')[1],tfa,inventory);
    const actors = all.filter(a=>ids.has(a.id));
    const calls = scriptCalls(read('USECODE'),ids);
    const expected = [], rows = [], groups = [];
    for (const id of ids) {
        const family = actorFrames.filter(f=>f.id===id);
        const name = names.get(id)?.toString('latin1').split('\0')[0] || 'Unnamed';
        const users = actors.filter(a=>a.id===id);
        const active = users.filter(a=>!a.unused);
        const direct = calls.direct.filter(c=>c.id===id);
        const spawns = actorSpawns.filter(t=>t.id===id);
        for (const a of users) {
            a.missing = family.filter(f=>!f.actors.includes(a.npc)).map(f=>f.n);
            a.total = family.length;
            a.covered = a.total-a.missing.length;
        }
        const frames = [];
        for (const {n,w,h,pixels,hash,left,above,shared,actors:overrides,placements=[]} of family) {
            const missing = active.filter(a=>!overrides.includes(a.npc)).map(a=>a.npc);
            const held = inventory.filter(v=>v.id===id && v.n===n).length;
            const extra = overrides.filter(i=>!users.some(a=>a.npc===i));
            for (const i of overrides) {
                const file = 'npc'+i+'_'+id+'_'+n+'.png';
                for (const prefix of ['','color']) assert(existsSync(join(pack,prefix,file)),file);
                expected.push([[i,id,n].join(' '),+shared]);
            }
            if (shared) for (const prefix of ['','color'])
                assert(existsSync(join(pack,prefix,id+'_'+n+'.png')),id+'.'+n);
            rows.push({shape:id,frame:n,name,left,above,fnv1a:hash.toString(16),shared:+shared,active:active.length,
                personal:overrides.join(' '),missing:missing.join(' '),other_ids:extra.join(' '),
                placements:placements.length,inventory:held,spawn_triggers:spawns.length,
                direct_creation_for_shape:direct.map(c=>c.fn).join(' ')});
            frames.push({n,w,h,shared,overrides,pixels:pixels.toString('base64')});
        }
        groups.push({id,name,frames,users,direct,spawns});
    }
    const evidenceDir = process.argv[process.argv.indexOf('--npcs')+1];
    const checked = evidenceDir ? rendererEvidence(evidenceDir,out,all,expected) : false;
    const active = actors.filter(a=>!a.unused);
    const sum = key => rows.reduce((s,r)=>s+r[key],0);
    const stats = {roster:all.length,active:active.length,unused:actors.length-active.length,
        shapes:ids.size,frames:rows.length,shared:sum('shared'),personal:expected.length,
        missing:active.reduce((n,a)=>n+a.missing.length,0),placed:sum('placements'),inventory:sum('inventory'),
        eggs:actorSpawns.length,spawnMatches:groups.flatMap(g=>g.spawns).length,calls,checked};
    const csv = (file,data) => {
        if (!data.length) return;
        const quote = v => typeof v==='number' ? v : '"'+String(v).replaceAll('"','""')+'"';
        writeFileSync(join(out,file),[Object.keys(data[0]).join(','),
            ...data.map(row=>Object.values(row).map(quote).join(','))].join('\r\n')+'\r\n');
    };
    csv('npc-frames.csv',rows);
    csv('npc-roster.csv',actors);
    writeFileSync(join(out,'npc-report.json'),JSON.stringify({stats,actors,rows},null,2)+'\n');
    const colorPath = relative(out,join(pack,'color')).split(sep).map(encodeURIComponent).join('/');
    const payload = JSON.stringify({stats,groups,colorPath,palette:palette.toString('base64')}).replaceAll('<','\\u003c');
    const template = readFileSync(new URL('./audit-npcs.html',import.meta.url),'utf8');
    writeFileSync(join(out,'npcs.html'),template.replace('/*AUDIT_DATA*/',()=>payload));
    console.log('NPC audit',stats);
}
