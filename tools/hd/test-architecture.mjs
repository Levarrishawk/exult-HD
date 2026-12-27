// SPDX-License-Identifier: GPL-2.0-or-later
// Run against the locally generated pack. No game data is embedded here.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {lightingSurface,lightManifest} from './architecture.mjs';
import {roadsideFrames} from './roadside.mjs';

const pack=process.argv[2] ?? '.hd-work/Trinsic/pack';
const read=file=>readFileSync(join(pack,file));
const rows=read('frames.txt').toString().trimEnd().split(/\r?\n/).slice(2);
const seen=new Set();
const counts={roof:0,solid:0,lit:0,glass:0,clear:0,spirit:0};
const lights=read('lights.txt').toString();
assert.equal(lights,lightManifest(rows));
const assignments=lights.trimEnd().split('\n').slice(2).map(line=>line.split(' '));
for(const [role,count] of Object.entries({wall:312,lamp:14,candle:18,sconce:2,torch:5,hearth:17})) {
    assert.equal(assignments.filter(row=>row[3]===role).length,count,role);
}
assert(!assignments.some(([id])=>['889','481','535','595','336','997'].includes(id)),'Unlit or spent source');

// The builder emits one IDAT with 8-bit, filter-zero rows.
function pixels(name,channels) {
    const file=read(name);
    const w=file.readUInt32BE(16), h=file.readUInt32BE(20);
    assert.equal(file[25],channels===1 ? 3 : 6,name);
    const stride=w*channels+1;
    for(let p=8; p<file.length;) {
        const size=file.readUInt32BE(p);
        if(file.toString('ascii',p+4,p+8)==='IDAT') {
            const data=inflateSync(file.subarray(p+8,p+8+size));
            assert.equal(data.length,h*stride);
            for(let y=0;y<h;y++) assert.equal(data[y*stride],0);
            return {w,h,data,stride};
        }
        p+=size+12;
    }
    assert.fail('No IDAT in '+name);
}

for(const row of rows) {
    const [id,n,left,above,,tiles,sampling,mode,role,animation]=row.split(' ');
    const file=id+'_'+n+'.png';
    assert(!seen.has(file),file);
    seen.add(file);
    assert.equal(role,lightingSurface(+id,+n),file);
    // The filled vials have an animated liquid over translucent glass.
    // Their clear portions still use transform ink in the original shape.
    if(id==='754') {
        assert.equal(role,'glass',file);
        assert.equal(animation,+n===0?undefined:'cycle',file);
    } else {
        assert(!animation || (['cycle','cycle-all'].includes(animation) && ['lit','solid'].includes(role)),file);
    }
    const roadside=roadsideFrames.get(+id)?.includes(+n);
    if(!role && !roadside) continue;
    if(role) counts[role]++;
    assert.equal(tiles+' '+sampling+' '+mode,'1 2 rgb');
    const src=pixels(file,1), rgba=pixels('color/'+file,4);
    assert.equal(src.w,rgba.w);
    assert.equal(src.h,rgba.h);
    let covered=0,pane=0,bright=0;
    for(let y=0;y<src.h;y++) for(let x=0;x<src.w;x++) {
        const c=src.data[y*src.stride+x+1];
        const p=y*rgba.stride+x*4+1;
        if((c!==255 && c>=(animation==='cycle-all'?255:animation==='cycle'?240:224)) || rgba.data[p+3] !== (c===255?0:255))
            assert.fail('Invalid alpha or effect slot in '+file);
        if(c!==255) covered++;
        if(rgba.data[p]>197 && rgba.data[p+1]>116) bright++;
        // A roof section covers its entire interior. Only a full two
        // source pixels beyond a side indicate an exposed overhang.
        // Broken sections and the two wagon pieces have irregular masks.
        if(role==='roof' && id!=='223' && id!=='979') {
            const i=x-(left-31)*8, j=y-(above-31)*8;
            const outside=i<0 || j<0 || i>=256 || j>=256;
            if(!outside && c===255) assert.fail('Gap in '+file);
            if(c!==255 && ((i<0 && +left<33) || (j<0 && +above<33) ||
                (i>=256 && src.w/8-left<3) || (j>=256 && src.h/8-above<3)))
                assert.fail('Internal overlap in '+file);
        }
        if(role==='glass' && c===255) {
            const u=id==='438'?x-y:y-x, v=id==='438'?y:x;
            if(v>=48 && v<88 && u>=24 && u<72) pane++;
        }
    }
    assert.ok(covered>0,file);
    if(roadside) {
        assert(covered<src.w*src.h,'Missing transparency in '+file);
        if([314,922,673].includes(+id) || (id==='306' && n==='3')) {
            // The narrowest leaf and twig tips meet diagonally at 8×.
            const mask=new Uint8Array(src.w*src.h);
            for(let y=0;y<src.h;y++) for(let x=0;x<src.w;x++)
                mask[y*src.w+x]=src.data[y*src.stride+1+x]!==255;
            checkConnected(mask,src.w,mask.indexOf(1),'Detached stem in '+file,true);
        }
    }
    if((id==='438'||id==='732') && [0,1,3].includes(+n))
        assert(pane>900,'Window transform hidden by opaque glass in '+file);
    if(file==='526_0.png') assert(bright>1000,'Unlit lantern glass');
}
for(const file of ['170_0','349_0','191_2','376_9','361_7','435_0','819_1','301_0','652_1','202_0','526_0','438_0'])
    assert.ok(seen.has(file+'.png'),file);
assert.equal(counts.roof,218);
for(const [id,frames] of roadsideFrames) for(const n of frames)
    assert(seen.has(id+'_'+n+'.png'),'Missing roadside frame '+id+' / '+n);
// A branch on grass and its mud variant must leave the underlying terrain
// visible through identical gaps. Only the source checksums can differ.
for(const [a,b] of [[2,22],[3,15],[3,17],[4,12],[4,20],[5,13],[5,21],[6,14],[6,18],[7,16],[7,19]])
    assert(read('color/922_'+a+'.png').equals(read('color/922_'+b+'.png')),'Mismatched brush '+a+' / '+b);
// In both projections the latch can change without shifting the leaf.
// Check the full-color frames so palette quantization cannot hide movement.
for(const id of [270,376]) for(const group of [0,8]) {
    const states=[0,1,2].map(n=>pixels('color/'+id+'_'+(group+n)+'.png',4));
    const {w,h,stride}=states[0];
    const changes=[0,0,0];
    for(const state of states) assert(state.w===w && state.h===h);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const p=y*stride+x*4+1;
        const u=(id===376?y-x:x-y)/2, v=(id===376?x:y)/2;
        const a=states[0].data.readUInt32BE(p);
        const b=states[1].data.readUInt32BE(p);
        const c=states[2].data.readUInt32BE(p);
        if(a===b && b===c) continue;
        assert((a&255)===255 && (b&255)===255 && (c&255)===255,'Door outline changed');
        assert(Math.abs(u)<25 && v>46 && v<76,'Door moved outside the latch');
        changes[0]+=a!==b;
        changes[1]+=a!==c;
        changes[2]+=b!==c;
    }
    assert(changes.every(n=>n>120),'Missing latch state on door '+id+' group '+group);
}
// Read a registration point in the coordinate system of the curb.
// The moving frames have different bounds. The two post joints must
// overlap in every frame, including the two high crank positions.
function wellFrame(id,n) {
    const file=id+'_'+n+'.png';
    const row=rows.find(r=>r.startsWith(id+' '+n+' '));
    assert(row,'Missing '+file);
    const [, ,left,above]=row.split(' ').map(Number);
    const {w,h,stride,data}=pixels('color/'+file,4);
    const dx=(left-37)*8,dy=(above-(id===470?35:19))*8;
    return (x,y)=>{
        const i=2*x+dx,j=2*y+dy;
        if(i<0 || i>=w || j<0 || j>=h) return 0;
        return data.readUInt32BE(j*stride+4*i+1);
    };
}
for(const style of [0,1]) {
    const base=wellFrame(470,style);
    const frames=Array.from({length:12},(_,i)=>wellFrame(740,12*style+i));
    const grip=new Set();
    for(const f of frames) {
        for(const [x,y] of [[5,66],[138,69]]) {
            assert(base(x,y)!==0,'Missing socket');
            assert.equal(f(x,y),base(x,y),'Post shifted at the rim');
        }
        assert.equal(f(93,26),frames[0](93,26),'Bearing shifted');
        assert(f(93,26),'Missing bearing');
        grip.add([[-29,61],[-78,69],[-78,6],[-40,-18]].map(([x,y])=>Number(!!f(x,y))).join(''));
    }
    assert.deepEqual(grip,new Set(['1000','0100','0010','0001']));
    for(const [down,up,x,y] of [[1,11,59,59],[2,10,79,79]]) {
        const a=frames[down](x,y),b=frames[up](x,y);
        assert(a && b && a!==b,'Bucket must return full');
    }
    for(const f of frames.slice(3,10)) {
        assert(f(80,76),'Missing rope');
        assert(!f(59,72),'Bucket visible through the shaft');
    }
}

// The thin hangers, scrolls and rays of the emblems have to survive
// sampling. Do not join the end of a scanline to the next row.
function checkConnected(mask,w,start,message,diagonal=false) {
    assert(start>=0 && mask[start],message);
    const stack=[start];
    const neighbors=diagonal ? [-1,1,-w,w,-w-1,-w+1,w-1,w+1] : [-1,1,-w,w];
    mask[start]=0;
    while(stack.length) {
        const k=stack.pop();
        for(const offset of neighbors) {
            const p=k+offset;
            if(!mask[p] || Math.abs(p%w-k%w)>1) continue;
            mask[p]=0;
            stack.push(p);
        }
    }
    assert(!mask.includes(1),message);
}

// Check the two gate projections at the same subpixel positions. Shape
// 272 has one extra source pixel of clear space before the chain.
function fittingMask(id,n) {
    const name=id+'_'+n+'.png';
    const {w,h,data,stride}=pixels(name,1);
    const mask=new Uint8Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)
        if(data[1+y*stride+x]!==255)mask[y*w+x]=1;
    checkConnected(mask.slice(),w,mask.indexOf(1),'Detached fitting '+name);
    return {w,h,mask};
}

for(const [a,b,count] of [[271,272,1],[276,277,4],[949,950,3],
        [385,426,1],[386,427,1],[387,428,1],[973,429,1],[974,430,1]]) {
    const frames=[];
    for(let n=0;n<count;n++) {
        const {w,h,mask}=fittingMask(a,n),other=fittingMask(b,n);
        const offset=a===271?8:0;
        assert.equal(w+offset,other.h);
        assert.equal(h,other.w);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++)
            if(mask[y*w+x]!==other.mask[(x+offset)*h+y])
                assert.fail('Fitting projections differ '+a+' / '+b);
        if(a===276) {
            // Original anchors place the top link at (60,135) on this
            // housing. Remove the intervening pillars to expose any gap.
            const gate=fittingMask(271,0),stride=w+gate.w;
            const both=new Uint8Array(stride*(256+gate.h));
            for(let y=0;y<h;y++)both.set(mask.subarray(y*w,(y+1)*w),y*stride);
            for(let y=0;y<gate.h;y++)
                both.set(gate.mask.subarray(y*gate.w,(y+1)*gate.w),(256+y)*stride+w);
            checkConnected(both,stride,both.indexOf(1),'Broken lift chain '+n);
        }
        if(count===1)continue;
        const frame=pixels('color/'+a+'_'+n+'.png',4);
        for(const other of frames) {
            assert.deepEqual(other.mask,mask,'Outline shifted '+a+'_'+n);
            assert(!frame.data.equals(other.data),'Duplicate rotation '+a+'_'+n);
        }
        frames.push({mask,data:frame.data});
    }
}

// The staff stays fixed when the pennant changes frame height or origin.
for(let n=0;n<12;n++) {
    const {w,h,mask}=fittingMask(232,n);
    const [,,left,above]=rows.find(r=>r.startsWith('232 '+n+' ')).split(' ').map(Number);
    const cx=left*8-486,cy=above*8-480;
    for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)
        assert(mask[(cy+y)*w+cx+x],'Pennant slipped off staff '+n);
    for(let x=0;x<w;x++)assert(!mask[x] && !mask[(h-1)*w+x],'Clipped pennant '+n);
    for(let y=0;y<h;y++)assert(!mask[y*w] && !mask[(y+1)*w-1],'Clipped pennant '+n);
}

// Reconstruct a span relative to its original map anchor, in half-pixel
// samples. Normalize north/south walls to the same axes as east/west ones.
function wallSpan(id,n,length,width,lift,vertical,offset) {
    const name=id+'_'+n+'.png';
    const record=rows.find(r=>r.startsWith(id+' '+n+' '));
    assert(record,name);
    const [,,left,above]=record.split(' ').map(Number);
    const {w,h,stride,data}=pixels(name,1);
    const dx=2*((vertical?above:left)*4-length-lift+offset);
    const dy=2*((vertical?left:above)*4-width-lift+offset);
    return (u,v)=>{
        const i=vertical?v+dy:u+dx, j=vertical?u+dx:v+dy;
        return i>=0 && j>=0 && i<w && j<h && data[j*stride+i+1]!==255;
    };
}

// Follow each course from end to end. Check the walk above it and the
// transparent space below the projected foot of the wall.
for(const [id,n,len,width,lift,vertical] of [
    [192,0,128,128,80,false],[192,1,128,128,80,true],
    [260,0,64,128,80,false],[263,2,64,128,80,true],
    [253,0,128,32,80,false],[348,0,128,32,80,true],
    [308,0,96,32,80,false],[273,0,96,32,80,true],
    [344,0,64,32,80,false],[362,0,64,32,80,true],
    [346,0,128,32,32,false],[359,0,128,32,32,true],
    [378,3,64,32,32,false],[538,3,64,32,32,true]
]) {
    const covered=wallSpan(id,n,len,width,lift,vertical,width===32?4:0);
    for(let v=0;v<2*(width+lift);v++) {
        const shift=Math.max(0,v-2*width);
        for(let u=0;u<2*len;u++)
            if(!covered(u+shift,v))assert.fail('Wall gap '+id+'_'+n+' at '+u+','+v);
    }
    assert(!covered(len+lift*2,2*(width+lift)),'Extended wall foot '+id);
}

// Both projections have a low, high, low, high profile. The inverted
// sections start high, and the opening over the gate has one broad cap.
for(const [id,len] of [[852,128],[896,128],[878,192],[903,192]]) {
    for(let n=0;n<(len===128?5:2);n++) {
        const covered=wallSpan(id,n,len,32,48,id===852||id===903,4);
        for(let i=0;i<len/32;i++) {
            const raised=len===192?i%2===1:n===2?i===1||i===2:
                (n===1||n===4)?i%2===0:i%2===1;
            assert.equal(covered(64*i+32,4),raised,'Battlement profile '+id+'_'+n);
        }
        for(let z=24;z<96;z++)for(let u=0;u<len*2;u++)
            if(!covered(u+z,64+z))assert.fail('Open parapet joint '+id+'_'+n);
    }
}

// Assemble the post and span masks at their original Exult anchor offsets.
// Normalize the vertical projection before checking the joints. A lone
// connected component is insufficient if one rail stops short at one end.
for(const [id,span] of [[421,160],[422,160],[378,96],[538,96]]) {
    const vertical=id===422 || id===538;
    for(const n of span===96?[0,1,2,4,5,6,7]:[0,1,2,3]) {
        const rope=n>=4 && n<=6;
        const post=rope?n+4:n>=3?11:n+5;
        const extent=rope?13:16;
        const w=(span+64)*2;
        const mask=new Uint8Array(w*128);
        function place(shape,frame,anchor) {
            const file=shape+'_'+frame+'.png';
            const record=rows.find(r=>r.startsWith(shape+' '+frame+' '));
            assert(record,file);
            const [,,left,above]=record.split(' ').map(Number);
            const {w:width,h,data,stride}=pixels(file,1);
            const dx=8*(extent-(vertical?above:left))+2*anchor;
            const dy=8*(extent-(vertical?left:above));
            for(let y=0;y<h;y++)for(let x=0;x<width;x++) {
                if(data[y*stride+x+1]===255)continue;
                const i=dx+(vertical?y:x), j=dy+(vertical?x:y);
                assert(i>=0 && j>=0 && i<w && j<128,file);
                mask[j*w+i]=1;
            }
        }
        place(420,post,0);
        place(id,n,span-32);
        place(420,post,span);
        const name='Fence '+id+'_'+n;
        if(!rope) {
            for(const y of [18,42])for(let x=y;x<=y+span;x++)
                assert(mask[2*(y*w+x)],name+' gap at '+x+','+y);
            for(let y=29;y<=31;y++)
                assert(!mask[2*(y*w+32)+span],name+' closed space between rails');
        }
        checkConnected(mask,w,mask.indexOf(1),name+' detached span');
    }
}

// The sawn ends and vine tips must fit inside the original post frames.
for(const id of [420,713])for(let i=0;i<7;i++) {
    const name=id+'_'+(id===420?i+5:i)+'.png';
    const {w,h,stride,data}=pixels(name,1), mask=new Uint8Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
        if(data[y*stride+x+1]===255)continue;
        assert(x>0 && y>0 && x<w-1 && y<h-1,'Clipped post '+name);
        mask[y*w+x]=1;
    }
    checkConnected(mask,w,mask.indexOf(1),'Detached post detail '+name);
}

// Each damaged rail must still have daylight through its original break.
for(const [id,n,x,y] of [[421,4,90,34],[421,5,86,10],[421,6,64,10],
        [421,7,105,34],[421,8,70,10],[422,4,10,70],[422,5,10,69],[422,6,34,90]]) {
    const {data,stride}=pixels(id+'_'+n+'.png',1);
    for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++)
        assert.equal(data[j*2*stride+i*2+1],255,'Closed break '+id+'_'+n);
}

// The axle stays put as the four wheel frames cycle. The lidded and
// open barrels share their entire exterior, including the hoops.
for(const [id,count] of [[774,4],[819,2]]) {
    const frames=Array.from({length:count},(_,n)=>pixels('color/'+id+'_'+n+'.png',4));
    const {w,h,stride}=frames[0];
    for(const f of frames)assert(f.w===w && f.h===h);
    const mask=new Uint8Array(w*h);
    const changes=Array(count).fill(0);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
        const p=j*stride+i*4+1;
        if(frames[0].data[p+3]){
            assert(i>0 && i<w-1 && j>0 && j<h-1,'Clipped round prop '+id);
            mask[j*w+i]=1;
        }
        for(let n=0;n<count;n++) {
            const a=frames[n].data.readUInt32BE(p);
            const b=frames[(n+1)%count].data.readUInt32BE(p);
            assert.equal(a&255,b&255,'Outline changed on '+id);
            if(a===b)continue;
            changes[n]++;
            if(id===819)assert(Math.hypot(i/2-26,j/2-25)<18.2,'Staves changed with lid');
            else assert(Math.hypot(i/2-53,j/2-74)>5,'Wheel hub moved');
        }
    }
    assert(changes.every(n=>n>2000),'Missing prop variation '+id);
    checkConnected(mask,w,mask.indexOf(1),'Detached prop parts '+id);
}

// The bed is drawn from four overlapping regions. Check shared pixels
// on both axes using their offsets in samples in the assembled bed.
for(const [a,b,dx,dy] of [[7,4,200,0],[2,1,200,0],[7,2,0,256],[4,1,0,256]]) {
    const l=pixels('color/652_'+a+'.png',4), r=pixels('color/652_'+b+'.png',4);
    let overlap=0;
    for(let y=dy;y<l.h;y++)for(let x=dx;x<l.w;x++) {
        const one=l.data.readUInt32BE(1+y*l.stride+x*4);
        const two=r.data.readUInt32BE(1+(y-dy)*r.stride+(x-dx)*4);
        if(!one || !two)continue;
        assert.equal(one,two,'Cart plank mismatch '+a+' / '+b);
        overlap++;
    }
    assert(overlap>2000,'Missing bed overlap');
}

for(let n=0;n<13;n++) {
    const pair=[360,361].map(id=>pixels(id+'_'+n+'.png',1));
    for(const [i,{w,h,stride,data}] of pair.entries()) {
        const mask=new Uint8Array(w*h);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
            if(data[y*stride+x+1]===255)continue;
            mask[y*w+x]=1;
            if(n>=7 && n<=10)
                assert(i?y<h-1:x<w-1,'Clipped hanging sign '+n);
        }
        assert(mask.includes(0),'Opaque sign background');
        checkConnected(mask,w,mask.indexOf(1),'Detached shop sign '+(360+i)+'_'+n);
    }
    // The tankard has different source widths in the two orientations.
    if(n===1)continue;
    const [a,b]=pair;
    assert(a.w===b.h && a.h===b.w);
    for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++)
        if(a.data[y*a.stride+x+1]!==b.data[x*b.stride+y+1])
            assert.fail('Mismatched shop sign orientations '+n);
}

// A lit street lamp swaps shape numbers in place. Check that neither
// the glass nor the vines jump, clip or break away.
for(let n=0;n<14;n++) {
    const unlit=pixels('889_'+n+'.png',1),lit=pixels('526_'+n+'.png',1);
    const {w,h,stride}=unlit;
    assert.equal(w,n<2?328:n<6?320:312);
    assert.equal(h,n<2?328:312);
    assert.equal(lit.w,w);
    assert.equal(lit.h,h);
    for(const id of [526,889])
        assert(rows.some(r=>r.startsWith([id,n,w/8-1,h/8-1,''].join(' '))),'Lamp anchor changed');
    const mask=new Uint8Array(w*h);
    let changed=0;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
        const offset=j*stride+1+i;
        const a=unlit.data[offset],b=lit.data[offset];
        assert.equal(a===255,b===255,'Lamp outline changed');
        if(a===255) continue;
        assert(i>0 && j>0 && i<w-1 && j<h-1,'Clipped lamp');
        mask[j*w+i]=1;
        if(a!==b && i+j<280) changed++;
    }
    assert(changed>1500,'Lamp failed to light');
    const foot=300*w+300;
    assert(mask[foot],'Missing foot');
    if(n<2) {
        // Measure along the post axis, on the side clear of the crossbar.
        // A flat rim or an early taper into the socket loses the outer arc.
        function lowerEdge(offset) {
            const b=n===0?offset:-offset;
            for(let z=99;z>=74;z-=0.25) {
                const x=Math.floor((z+b)*Math.SQRT2),y=Math.floor((z-b)*Math.SQRT2);
                if(mask[y*w+x])return z;
            }
            assert.fail('Missing curved lantern base');
        }
        const inner=lowerEdge(10),middle=lowerEdge(16),outer=lowerEdge(20);
        assert(inner>=90 && inner<=93 && outer>=81 && outer<=85,'City lamp projection');
        assert(inner-middle>=2 && middle-outer>inner-middle,'City lamp rim lost its curve');
    }
    checkConnected(mask,w,foot,'Detached lamp parts');
}
console.log('Checked unique records, roof joins, door states, well cycles, shop signs, carts, barrels, fence joins, masonry, gate fittings, pennants, stairs, glass, lights, roadside sprites and matched PNG pairs',counts);
