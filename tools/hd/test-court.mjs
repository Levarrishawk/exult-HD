// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {court} from './court.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {features,checkSprite} from './civilian-test-utils.mjs';
import {projection} from './residents.mjs';

const cast=[[23,466],[24,445],[64,464],[25,467],[65,473],[70,456],[71,473],[43,451],
    [41,456],[200,469],[67,452],[34,452],[68,265],[72,452],[73,265]];
assert.deepEqual([...court],cast);
const [version,,...rows]=read('npcs.txt').toString().trim().split(/\r?\n/);
assert.equal(version,'exult-bg-npc-4x-v1');
const records=new Map();
for(const row of rows){
    const [npc,id,n]=row.split(' ').map(Number);
    if(!court.has(npc))continue;
    assert.equal(court.get(npc),id,row);
    const key='npc'+npc+'_'+id+'_'+n;
    assert(!records.has(key),key+' duplicate');
    assert(row.endsWith(id===467?' 1 2 rgb spirit':' 1 2 rgb'),row);
    records.set(key,row.slice(row.indexOf(' ')+1));
}

// Compare the whole crown, including its points and inset stones, in
// local coordinates even when the source shifts to fit a moving hand.
function diadem(pic,n){
    const {x,y,c,s}=projection(466,n);
    const colors=[];
    let gold=0,blue=0;
    for(let i=-23;i<=23;i++)for(let j=-33;j<=-6;j++){
        const pixel=pic.pixel(2*x+Math.round(c*i+s*j-0.5),2*y+Math.round(c*j-s*i-0.5));
        const r=pixel>>>24,g=pixel>>>16&255,b=pixel>>>8&255;
        if(r>146&&g>83&&g>b*1.35)gold++;
        if(b>75&&b>r*1.5)blue++;
        colors.push(pixel);
    }
    assert(gold>110&&blue>16,'missing crown materials '+n);
    return colors;
}
const crowns=[0,16].map(n=>diadem(image('npc23_466_'+n),n));
// Read the face in crown coordinates. Both eye sockets should be darker
// than their cheeks, with the bridge of the nose between them.
function royalFace(pic,n){
    const {x,y,c,s}=projection(466,n);
    const values=[];
    function tone(u,v){
        const i=2*u,j=2*(v-26);
        const p=pic.pixel(2*x+Math.round(c*i+s*j-0.5),2*y+Math.round(c*j-s*i-0.5));
        return ((p>>>24)+2*(p>>>16&255)+(p>>>8&255))/4;
    }
    for(const u of [-7.5,1]){
        const mean=v=>(tone(u-0.5,v)+tone(u,v)+tone(u+0.5,v))/3;
        assert(mean(33.5)>mean(31)+30,'missing royal eye or cheek '+n);
        assert(tone(-4,31)>mean(31)+40,'royal nose off axis '+n);
    }
    for(let j=27;j<=46;j++)for(let i=-10;i<=3;i++)values.push(tone(i,j));
    return values;
}
const likeness=royalFace(image('npc23_466_16'),16);
// Original centers of the violet juggling ball in source pixels.
const airborne=new Map([[14,[8,2]],[15,[21,2]],[30,[2,12]]]);
const heads=new Set(),versions=new Map();
let total=0,checks=0,kings=0;
for(const [npc,id] of cast){
    const prefix='npc'+npc+'_'+id+'_';
    const refs=id===467||id===473?null:[0,16].map(n=>features(image(prefix+n),id,n));
    if(refs)heads.add(refs[1].join());
    for(let n=0;n<32;n++){
        const key=prefix+n,p=n%16,ref=id+'_'+n;
        const blank=id===473?(p>6&&p<11||p>13):
            (p>=4&&p<=6&&id!==464)||(p>13&&id!==445&&id!==467);
        assert.equal(records.has(key),!blank,key+' occupancy');
        if(blank)continue;
        const pic=image(key),ball=npc===25&&airborne.get(n);
        checkSprite(pic,key,ball?2:1);
        if(ball){
            const [x,y]=ball,ink=pic.pixel(x*8,y*8);
            assert((ink&255)&&(ink>>>24)>(ink>>>16&255)&&(ink>>>8&255)>(ink>>>16&255),key+' juggling ball');
        }
        if(refs&&(p<=10||p>=14)){
            assert.deepEqual(features(pic,id,n),refs[+(n>=16)],key+' shifted profile');
            if(npc===23){
                assert.deepEqual(diadem(pic,n),crowns[+(n>=16)],key+' crown moved');
                if(n>=16)assert.deepEqual(royalFace(pic,n),likeness,key+' face moved');
            }
            checks++;
        }
        const prev=versions.get(ref)??[],art=read('color/'+key+'.png');
        if(entries.has(ref)){
            assert.equal(records.get(key),entries.get(ref),key+' registration');
            assert.equal(art.equals(read('color/'+ref+'.png')),id===466||id===467,key+' shared art');
        }
        if(n===16||n===0)assert(!prev.some(a=>a.equals(art)),key+' duplicate');
        prev.push(art);
        versions.set(ref,prev);
        if(npc===23)kings++;
        total++;
    }
}
assert.deepEqual([total,records.size,kings,checks,heads.size],[340,340,22,202,12]);
console.log('Court passed. 340 poses, 140 blank slots, 202 registered profiles, 22 royal poses and three airborne balls.');
