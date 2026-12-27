// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {pawsHold} from './paws-hold.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';
import {projection} from './residents.mjs';

const roster=[
    [166,455],[168,454],[169,452],[170,265],[171,471],[172,455],
    [173,454],[174,449],[175,450],[176,455],[178,471],[179,454],
    [195,451],[193,464],[199,464],[198,462],[194,454],[201,456],[197,274]
];
assert.deepEqual([...pawsHold],roster);
const rows=new Map();
for(const line of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=line.split(' ').map(Number),key='npc'+npc+'_'+id+'_'+n;
    assert(!rows.has(key),key+' duplicate');
    if(pawsHold.has(npc)){
        assert.equal(pawsHold.get(npc),id,key);
        assert(n>=0&&n<32,key);
    }
    rows.set(key,line.slice(line.indexOf(' ')+1));
}
const peers=new Map([[464,64],[462,7]]);
// Also check the original anchors and hashes for these four bodies.
const original=new Map([
    ['471_0','18 18 37962d62'],['471_16','18 17 9948041b'],
    ['449_0','28 26 26d0db79'],['449_16','26 24 866498cf'],
    ['450_0','21 16 7d71c1f7'],['450_16','20 21 f15e6cda'],
    ['274_0','47 39 c3dc828d'],['274_16','41 41 9d728399']
]);
function occupied(id,p){
    if(id===274)return p<=6||p>=11&&p<=13;
    if(id===450)return p!==10&&(p<4||p>6);
    if(id===464||id===462)return p<14;
    return (p<4||p>6)&&(p<14||id===455);
}

// The children's crowns are smaller. Horffe's second step lowers his
// brow by one source pixel. Test his forward-facing poses separately.
function crown(pic,id,n){
    if(id!==471&&id!==274)return features(pic,id,n);
    const {x,y}=id===274?{x:56.5,y:n===18?55.5:51.5}:projection(id,n);
    const points=[];
    for(let j=-10;j<10;j++)for(let i=-10;i<10;i++){
        if(i*i+j*j>96)continue;
        const rgba=pic.pixel(x*2+i,y*2+j);
        assert.equal(rgba&255,255,id+'_'+n+' gap');
        points.push(rgba);
    }
    assert(new Set(points).size>25,id+'_'+n+' flat profile');
    return points;
}
let poses=0,aligned=0,empty=0,winged=0;
const faces=new Set(),variants=new Map();
for(const [npc,id] of roster){
    const root='npc'+npc+'_'+id+'_';
    const front=crown(image(root+16),id,16);
    const rear=id!==274?crown(image(root+0),id,0):null;
    faces.add(front.join());
    for(let n=0;n<32;n++){
        const p=n%16,k=root+n,src=id+'_'+n;
        assert.equal(rows.has(k),occupied(id,p),k+' occupancy');
        if(!occupied(id,p)){empty++;continue}
        const row=rows.get(k),data=read('color/'+k+'.png');
        assert(row.endsWith(id===449||id===450?' 1 2 rgb spirit':' 1 2 rgb'),k+' transform mode');
        if([274,449,450,471].includes(id)){
            assert.equal(row,entries.get(src),src+' registration');
            if(original.has(src))assert.equal(row.split(' ').slice(2,5).join(' '),original.get(src),k);
            if(npc===178)assert.equal(row,rows.get('npc171_'+src),k);
        }else{
            const peer=peers.get(id),ref=peer?'npc'+peer+'_'+src:src;
            assert.equal(row,peer?rows.get(ref):entries.get(src),k+' registration');
            assert(!read('color/'+ref+'.png').equals(data),k+' unchanged');
        }
        const prev=variants.get(src)??[];
        assert(!prev.some(bytes=>bytes.equals(data)),k+' reused sprite');
        prev.push(data);
        variants.set(src,prev);
        const pic=image(k);
        checkSprite(pic,k);
        if(id===274){
            if(n>=16&&n<=22)assert.deepEqual(crown(pic,id,n),front,k+' moving eyes');
            winged++;
        }else if(p<=10||p>=14){
            assert.deepEqual(crown(pic,id,n),n<16?rear:front,k+' moving head');
            aligned++;
        }
        poses++;
    }
}
assert.deepEqual([poses,aligned,empty,faces.size,winged],[448,320,160,19,20]);
console.log("Paws and Serpent's Hold passed. 448 personal frames, 320 aligned heads, 20 winged poses and 160 unused slots.");
