// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {islands} from './islands.mjs';
import {entries,image,read} from './pack-test-utils.mjs';
import {checkSprite,features} from './civilian-test-utils.mjs';

const roster=[
    [129,451],[130,455],[131,456],[132,265],[133,452],[134,451],[135,458],
    [136,462],[137,265],[150,446],[153,446],[152,448],[159,448],[248,318],
    [249,318],[118,454],[160,265],[161,462],[162,445],[163,455],[164,462],[165,477]
];
assert.deepEqual([...islands],roster);
const rows=new Map();
for(const line of read('npcs.txt').toString().trim().split(/\r?\n/).slice(2)){
    const [npc,id,n]=line.split(' ').map(Number),key='npc'+npc+'_'+id+'_'+n;
    assert(!rows.has(key),key+' duplicate');
    if(islands.has(npc)){
        assert.equal(islands.get(npc),id,key);
        assert(n>=0&&n<32,key);
    }
    rows.set(key,line.slice(line.indexOf(' ')+1));
}
const peers=new Map([[318,16],[448,81],[445,17],[462,7]]);
// Pin the original mage and sailor frames independently of the shared art.
const anchors=new Map([['446_0','31 25 51de60bf'],['446_16','28 24 81ec1599'],
    ['458_0','28 24 1384d3de'],['458_16','26 24 524c964d']]);
const fox=new Set([0,1,2,7,8,9,12,13,16,17,18,20,23,24,25,29]);
const profiles=new Set(),variants=new Map();
let poses=0,empty=0,aligned=0;
for(const [npc,id] of roster){
    const root='npc'+npc+'_'+id+'_';
    const heads=id===477?[]:[0,16].map(n=>features(image(root+n),id,n));
    if(id!==477)profiles.add(heads[1].join());
    for(let n=0;n<32;n++){
        const p=n%16,k=root+n,src=id+'_'+n;
        const blank=id===477?!fox.has(n):
            p>=4&&p<=6&&id!==458&&id!==462||p>=14&&![318,445,446,448,455].includes(id);
        assert.equal(rows.has(k),!blank,k+' occupancy');
        if(blank){empty++;continue}
        const row=rows.get(k),data=read('color/'+k+'.png');
        assert(row.endsWith(' 1 2 rgb'),k+' mode');
        if(id===446||id===458){
            assert.equal(row,entries.get(src),src+' registration');
            if(anchors.has(src))assert.equal(row.split(' ').slice(2,5).join(' '),anchors.get(src),k);
            if(npc===153)assert.equal(row,rows.get('npc150_'+src),k);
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
        if(id===477){
            // The original wildlife renderer carries fur through the outer
            // samples. Require an identical mask right out to those tips.
            const orig=image(src);
            assert.deepEqual([pic.w,pic.h],[orig.w,orig.h]);
            for(let y=0;y<pic.h;y++)for(let x=0;x<pic.w;x++)
                assert.equal(pic.pixel(x,y)&255,orig.pixel(x,y)&255,k+' silhouette');
        }else{
            checkSprite(pic,k);
            if(p<=10||p>=14){
                assert.deepEqual(features(pic,id,n),heads[+(n>=16)],k+' moving head');
                aligned++;
            }
        }
        poses++;
    }
}
assert.deepEqual([poses,aligned,empty,profiles.size],[538,396,166,21]);
console.log('New Magincia and Moonglow passed. 538 personal frames, 396 aligned heads, 16 fox poses and 166 unused slots.');
