// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate + Forge of Virtue. Use the archive slot selected by USECODE,
// not NPC.DAT's name at the same index. No game or pack writes.
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [game,pack,out]=process.argv.slice(2);
assert(game&&pack&&out,'Usage: node tools/hd/audit-portraits.mjs GAME_DIRECTORY PACK_DIRECTORY REPORT_DIRECTORY');
const read=file=>readFileSync(join(game,'STATIC',file));
const source=file=>readFileSync(new URL('../../data/bg/'+file,import.meta.url));
const hex=n=>'0x'+n.toString(16).padStart(4,'0');
const slots=new Map();
function addShape(id,bytes){
    assert.equal(bytes.readUInt32LE(0),bytes.length);
    const count=bytes.readUInt32LE(4)/4-1;
    assert(Number.isInteger(count)&&count>0&&count<=32);
    for(let n=0;n<count;n++){
        const start=bytes.readUInt32LE(4+4*n);
        const end=n+1===count?bytes.length:bytes.readUInt32LE(8+4*n);
        assert(start>=4+4*count&&end>=start+10&&end<=bytes.length);
        const frame=bytes.subarray(start,end);
        const left=frame.readInt16LE(2),above=frame.readInt16LE(4);
        const w=left+frame.readInt16LE(0)+1,h=above+frame.readInt16LE(6)+1;
        const hash=frame.subarray(8).reduce((v,c)=>Math.imul(v^c,16777619)>>>0,2166136261).toString(16);
        const key=id+'.'+n;
        assert(w>0&&h>0&&!slots.has(key));
        slots.set(key,{key,id,n,w,h,left,above,hash,frame,installed:false,calls:[]});
    }
}
function entry(file,id){
    assert.equal(file.readUInt32LE(80),0xffff1a00);
    assert(id<file.readUInt32LE(84));
    const pos=file.readUInt32LE(128+id*8),size=file.readUInt32LE(132+id*8);
    if(!size)return;
    assert(pos>0&&pos+size<=file.length);
    return file.subarray(pos,pos+size);
}
const archive=read('FACES.VGA');
for(let id=0;id<archive.readUInt32LE(84);id++){
    const bytes=entry(archive,id);
    if(bytes)addShape(id,bytes);
}
const original=slots.size;
const extra=source('mr_faces.shp');
assert(extra.equals(entry(source('bg_mr_faces.vga'),5000)));
addShape(5000,extra);

const lines=readFileSync(join(pack,'faces.txt'),'utf8').trim().split(/\r?\n/);
assert.equal(lines.shift(),'exult-bg-faces-4x-v1');
for(const line of lines){
    if(!line.trim()||line.startsWith('#'))continue;
    const [id,n,x,y,hash,...sampling]=line.trim().split(/\s+/);
    const slot=slots.get(id+'.'+n);
    assert(slot&&!slot.installed,'Unknown or repeated portrait '+line);
    const expected=[slot.left,slot.above,slot.hash,'1','2','rgb'];
    if(slot.id===277&&sampling.at(-1)==='lit')expected.push('lit');
    assert.deepEqual([+x,+y,hash,...sampling],expected,line);
    for(const [dir,type] of [['',3],['color',6]]){
        const png=readFileSync(join(pack,dir,'face'+id+'_'+n+'.png'));
        assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
        assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[24],png[25]],
            [slot.w*8,slot.h*8,8,type],line);
    }
    slot.installed=true;
}

// BG stores short function headers, a string pool and an extern table.
// Only count a call if it consumes two adjacent literal pushes. Keep
// variable speakers separate, including party interjections and barks.
const descriptors=readFileSync(new URL('../uctools.h',import.meta.url),'utf8');
const sizes=new Map([...descriptors.matchAll(/opcode_desc\{\s*"[^"]+",\s*(\d+),.+?\/\/ ([\da-f]{2})\b/gi)]
    .map(m=>[parseInt(m[2],16),+m[1]]));
const data=read('USECODE');
let functions=0,literal=0;
const dynamic=[],unresolved=[];
for(let p=0;p<data.length;){
    const fn=hex(data.readUInt16LE(p)),end=p+4+data.readUInt16LE(p+2);
    const header=p+6+data.readUInt16LE(p+4),start=header+6+2*data.readUInt16LE(header+4);
    assert(start<=end&&end<=data.length);
    let speaker,pose;
    for(let q=start;q<end;){
        const op=data[q],len=sizes.get(op);
        assert(len!==undefined&&q+len+1<=end,'Unknown BG instruction in '+fn);
        if((op===0x38||op===0x39)&&[0x03,0xc1,0xc2].includes(data.readUInt16LE(q+1))){
            assert.equal(data[q+3],2);
            const site={fn,offset:hex(q-start)};
            if(speaker===undefined||pose===undefined)dynamic.push({...site,speaker,pose});
            else{
                literal++;
                // Shape 356 maps to the Avatar. The engine picks the active
                // skin at runtime, so this is a source reference only.
                const key=(Math.abs(speaker)===356?0:Math.abs(speaker))+'.'+pose;
                if(slots.has(key))slots.get(key).calls.push(site);
                else unresolved.push({...site,key});
            }
        }
        pose=speaker;
        speaker=op===0x1f?data.readInt16LE(q+1):op===0x44?data[q+1]:undefined;
        q+=len+1;
    }
    functions++;
    p=end;
}

// Names checked against the dialogue at the listed call sites. These labels
// apply to this English BG/FoV archive. Match duplicates by the whole frame,
// including dimensions, offsets, spans and indices, never by hash alone.
const names=new Map([
    ['258.0','Guard'],['259.0','Trinsic gate guard'],
    ['273.0','Hook'],['274.0','Forskis'],['275.0','Abraham'],['276.0','Elizabeth'],
    ['277.0','The Guardian'],['280.0','Shandu · left'],['281.0','Shanda · middle'],
    ['282.0','Shando · right'],['283.0','Emp · shared'],['284.0','Time Lord'],
    ['286.0','Erethian · greeting'],['286.1','Erethian · speaking'],
    ['286.2','Erethian · dragon'],['286.3','Erethian · gargoyle'],
    ['287.0','Keeper of Truth'],['287.1','Keeper of Love'],['287.2','Keeper of Courage'],
    ['288.0','Adjhar'],['289.0','Bollux'],['289.1','Bollux · reunion'],
    ['290.0','Arcadion · mirror'],['290.1','Arcadion · close-up'],
    ['291.0','Arcadion · gem'],['292.0','Black Sword'],['293.0','Dracothraxus']
]);
const all=[...slots.values()],missing=all.filter(f=>!f.installed);
const groups=[];
for(const f of all){
    let group=groups.find(g=>g[0].frame.equals(f.frame));
    if(!group)groups.push(group=[]);
    group.push(f);
}
for(const group of groups){
    // Label aliases from the spoken frame. Both a golem and Arcadion
    // request the same picture, so keep both roles even in one group.
    const art=group.find(f=>f.installed)??group.find(f=>f.key==='290.1')??
        group.find(f=>f.calls.length)??group[0];
    for(const f of group){
        f.name=names.get(f.key)??names.get(group.find(t=>names.has(t.key))?.key)??'';
        f.same=group.filter(t=>t!==f).map(t=>t.key);
        f.action=f.installed?'installed':art.installed?'reuse installed':f!==art?'share':
            f.key==='277.0'?'translucent overlay':'paint';
        f.master=art.key;
    }
}
const summary={
    original,alternate:slots.size-original,installed:slots.size-missing.length,remaining:missing.length,
    shapes:new Set(missing.map(f=>f.id)).size,direct:missing.filter(f=>f.calls.length).length,
    distinctMissing:groups.filter(g=>g.every(f=>!f.installed)).length,
    functions,literal,dynamic:dynamic.length,unresolved:unresolved.length
};
mkdirSync(out,{recursive:true});
const csvField=v=>'"'+String(v).replaceAll('"','""')+'"';
const columns=['key','name','action','master','same','w','h','left','above','hash','calls','functions'];
const csv=missing.map(f=>{
    const record={...f,same:f.same.join(' '),calls:f.calls.length,
        functions:[...new Set(f.calls.map(c=>c.fn))].join(' ')};
    return columns.map(k=>csvField(record[k])).join(',');
});
writeFileSync(join(out,'remaining.csv'),[columns.join(','),...csv,''].join('\n'));
const report={summary,dynamic,unresolved,frames:all.map(({frame,...record})=>record)};
writeFileSync(join(out,'portraits.json'),JSON.stringify(report,null,2)+'\n');
console.log(summary);
