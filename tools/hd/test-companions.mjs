// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {components,entries,image,read} from './pack-test-utils.mjs';
import {crown} from './companions.mjs';

// Measure a patch inside the crown and the near eye, in display space.
// Every stride and arm pose should reproduce those landmarks exactly.
function marks(pic,id,n) {
    const [dx,dy]=crown(id,n);
    const scale=id===489?0.79:1;
    const sample=[];
    for(let j=0;j<64;j++) for(let i=0;i<64;i++) {
        const u=(i-j)*Math.SQRT1_2/(2*scale);
        const v=(i+j-1)*Math.SQRT1_2/(2*scale);
        if(u < -9 || u>1 || v<18 || v>33) continue;
        sample.push(pic.pixel(i+2*dx,j+2*dy));
    }
    assert(sample.every(c=>(c&255)===255),id+'_'+n+' missing crown');
    assert(new Set(sample).size>150,id+'_'+n+' flat profile');
    return sample;
}

const faces=new Set();
// The red scarf must survive the six tilted poses too. Check the bare
// chin below the small moustache against the surrounding skin tones.
function checkRanger(pic,n,key) {
    let scarlet=0;
    for(let y=0;y<pic.h;y++) for(let x=0;x<pic.w;x++) {
        const c=pic.pixel(x,y);
        if((c>>>24)>125 && (c>>>16&255)<54 && (c>>>8&255)<52) scarlet++;
    }
    assert(scarlet>500,key+' missing kerchief');
    if(n<16 || n>26)return;
    const [dx,dy]=crown(487,n);
    for(const u of [-8,-7,-6]) {
        const x=Math.round(0.5+(39+u)*Math.SQRT2);
        const y=Math.round(0.5+(39-u)*Math.SQRT2);
        const c=pic.pixel(x+2*dx,y+2*dy);
        assert((c>>>24)>128 && (c>>>24)-(c>>>16&255)>40,key+' shaded chin');
    }
}

// Check distinguishing features in the actor's own coordinates across
// front poses. Exult also uses these samples for the reflected view.
function checkPortrait(pic,id,n,key) {
    const anchor=crown(id,n);
    if(!anchor || n<16)return;
    const scale=Math.SQRT2*(id===489?0.79:1);
    function rgb(u,v) {
        const x=2*anchor[0]+Math.round(0.5+(v+u)*scale);
        const y=2*anchor[1]+Math.round(0.5+(v-u)*scale);
        const c=pic.pixel(x,y);
        return [c>>>24,(c>>>16)&255,(c>>>8)&255];
    }
    if(id===465) {
        assert(Math.min(...rgb(-8,43))>150,key+' white beard');
    } else if(id===488) {
        const [lip]=rgb(-7,36),[chin,g]=rgb(-7,39);
        assert(chin-lip>65 && chin>g+30,key+' moustache over bare chin');
        const [red,green]=rgb(0,19);
        assert(red>green*1.7 && green<120,key+' chestnut fringe');
    } else if(id===462) {
        assert(Math.min(...rgb(-5,17))>209,key+' steel helmet');
        assert(Math.max(...rgb(-7,31))<68,key+' eye under the rim');
    } else if(id===454) {
        const [r,g,b]=rgb(0,19);
        assert(r>200 && g>110 && b<100,key+' copper hair');
        assert(rgb(-7,31)[2]>100,key+' blue eye');
    } else if(id===452) {
        const [r,g,b]=rgb(-8,37);
        assert(rgb(-7,25)[0]>180 && rgb(-5,17)[0]<130,key+' high chestnut hairline');
        assert(r>g+80 && b<70,key+' lip color');
    } else if(id===460) {
        const [r,g,b]=rgb(0,19);
        assert(g>r && r>b && rgb(10,6)[0]>180,key+' olive cap and feather');
    } else if(id===490 || id===489) {
        const [r,,b]=rgb(-7,31);
        assert(b>r+24,key+' blue eye');
        if(id===490)assert(rgb(5,30)[0]>180,key+' hair inside hood');
    } else if(id===989) {
        const [r,g,b]=rgb(-7,26);
        assert(r>180 && g>110 && g>b+60,key+' gold circlet');
    }
}

const owners=new Map([[462,7],[454,8],[452,9],[460,10]]);
const [version,,...rows]=read('npcs.txt').toString().trim().split(/\r?\n/);
assert.equal(version,'exult-bg-npc-4x-v1');
const overrides=new Map();
for(const row of rows) {
    const [npc,id,n]=row.split(' ').map(Number);
    if(npc===6||npc>10)continue; // Trellek is an emp with a low NPC number.
    assert.equal(owners.get(id),npc,row);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!overrides.has(key),key+' duplicate');
    overrides.set(key,row);
}
assert.equal(overrides.size,100);
let drawn=0,masked=0,checked=0;
for(const id of [721,989,465,487,488,489,490,...owners.keys()]) {
    const avatar=id===721||id===989, allArms=avatar||[487,488,462,460].includes(id);
    const prefix=owners.has(id)?'npc'+owners.get(id)+'_':'';
    const reference=[image(prefix+id+'_0'),image(prefix+id+'_16')];
    const front=marks(reference[1],id,16),rear=marks(reference[0],id,0);
    faces.add(front.join());
    assert.notDeepEqual(rear,front);
    for(let n=0;n<32;n++) {
        const key=prefix+id+'_'+n, record=(prefix?overrides:entries).get(key);
        if(prefix)assert.equal(record?.slice(record.indexOf(' ')+1),entries.get(id+'_'+n),key+' registration');
        const pose=n%16;
        if((!avatar&&pose>13)||(!allArms&&pose>=4&&pose<=6)) {
            assert.equal(record,undefined,key+' blank pose');
            masked++;
            continue;
        }
        assert(record?.endsWith(id===489?' 1 2 rgb spirit':' 1 2 rgb'),key+' mode');
        const pic=image(key),{w,h,pixel}=pic;
        if(id===487)checkRanger(pic,n,key);
        checkPortrait(pic,id,n,key);
        assert.equal(components(pic).length,1,key+' disconnected silhouette');
        if(pose<=10||pose>=14){
            assert.deepEqual(marks(pic,id,n),n<16?rear:front,key+' face moved');
            checked++;
        }
        const file=read(key+'.png');
        assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20),file[25]],[w,h,3]);
        const p=file.indexOf('IDAT',33);
        const indices=inflateSync(file.subarray(p+4,p+4+file.readUInt32BE(p-4)));
        assert.equal(indices.length,h*(w+1));
        let partial=0,hood=0;
        for(let y=0;y<h;y++) {
            assert.equal(indices[y*(w+1)],0);
            for(let x=0;x<w;x++){
                const c=indices[y*(w+1)+1+x],alpha=pixel(x,y)&255;
                if(id===490 && alpha) {
                    const ink=pixel(x,y),r=ink>>>24,g=ink>>>16&255,b=ink>>>8&255;
                    if(r>=80 && r>2*g && b>g && b>20)hood++;
                }
                if(c>=224&&c!==255)assert.fail(key+' reserved index '+c);
                if(alpha!==(c===255?0:255))assert.fail(key+' coverage mismatch');
                if(!(x%2||y%2)) {
                    const coverage=alpha+(pixel(x+1,y)&255)+(pixel(x,y+1)&255)+(pixel(x+1,y+1)&255);
                    if(coverage>0&&coverage<1020)partial++;
                }
            }
        }
        assert(partial>50,key+' hard edges');
        if(id===490)assert(hood>900,key+' missing red hood');
        drawn++;
    }
}
assert.equal(faces.size,11);
assert.deepEqual([drawn,masked,checked],[286,66,220]);
console.log('Party artwork passed. 286 silhouettes, 66 unused slots, 220 head positions and 11 distinct profiles.');
