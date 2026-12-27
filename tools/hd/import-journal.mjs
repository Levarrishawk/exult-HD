// SPDX-License-Identifier: GPL-2.0-or-later
// Import the notebook separately from the Black Gate's readable book.
// The shared inventory builder emits the indexed and true-colour PNGs.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {sharp} from './import-plates.mjs';
import {flex,decodeFrame,fingerprint} from './pack-io.mjs';

const [archive,master,out]=process.argv.slice(2);
assert(archive&&master&&out,'Expected exult.flx, open-journal.png and the journal art directory');
const id=16,n=0,k=8;
const {w,h,left,above,data}=decodeFrame(flex(readFileSync(archive),id),n,320);
const hash=fingerprint(data).toString(16);
assert.deepEqual([w,h,left,above,hash],[310,150,-1,-1,'6c33e6ad']);
const meta=await sharp(master).metadata();
assert.deepEqual([meta.width,meta.height,meta.hasAlpha],[1733,908,true]);

// The brass and leather tab belongs below the leaves, outside the writing
// area. The checkmark is a live button painted independently in both modes.
const tab=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="272" viewBox="0 0 30 34">
<defs>
 <linearGradient id="rim" x2=".35" y2="1">
  <stop stop-color="#ffffc6"/><stop offset=".18" stop-color="#c18841"/>
  <stop offset=".48" stop-color="#795030"/><stop offset=".72" stop-color="#edc77c"/><stop offset="1" stop-color="#875525"/>
 </linearGradient>
 <linearGradient id="hide" x2=".4" y2="1">
  <stop stop-color="#508458"/><stop offset=".27" stop-color="#315b38"/>
  <stop offset=".84" stop-color="#24432b"/><stop offset="1" stop-color="#142818"/>
 </linearGradient>
 <linearGradient id="shadow"><stop stop-color="#110400" stop-opacity="0"/><stop offset="1" stop-color="#110400" stop-opacity=".87"/></linearGradient>
 <radialGradient id="stud" cx=".3" cy=".24" r=".7">
  <stop stop-color="#fff8db"/><stop offset=".27" stop-color="#eac47a"/><stop offset=".8" stop-color="#906136"/><stop offset="1" stop-color="#492510"/>
 </radialGradient>
</defs>
<rect x=".45" y=".55" width="29" height="33" rx="3" fill="url(#rim)" stroke="#231709" stroke-width=".9"/>
<rect x="1.7" y="1.9" width="27" height="30.2" rx="2" stroke="#64391f" stroke-width=".54" fill="url(#hide)"/>
<rect x="3.05" y="3.2" width="25" height="27.5" rx="1.8" stroke="#c2ac71" stroke-width=".36" stroke-dasharray="1.05 .66" fill="none"/>
<path d="M6 7 Q13 2 21 7 M6 27 Q13 32 21 27" fill="none" stroke="#132813" stroke-width=".4"/>
<circle cx="4.6" cy="4.5" r="1.4" fill="url(#stud)"/><circle cx="4.6" cy="29.2" r="1.4" fill="url(#stud)"/>
<rect x="20" y="1.5" width="7" height="31.4" fill="url(#shadow)"/>
</svg>`);
// Register the fold at the original 166-pixel centre line, with the
// cover between x=24 and 309. Ignore stray alpha outside the silhouette.
const book=await sharp(master).extract({left:25,top:20,width:1684,height:868})
    .resize(286*k,149*k,{fit:'fill'}).png().toBuffer();
const plate=await sharp({create:{width:w*k,height:h*k,channels:4,background:'#0000'}})
    .composite([{input:tab,left:0,top:0},{input:book,left:24*k,top:0}]).raw().toBuffer();
for(const x of [36,157,174,295])for(let y=9;y<140;y++){
    const p=(y*k*w*k+x*k)*4;
    assert(plate[p+3]>247 && plate[p]>138,'writing area at '+x+','+y);
}
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'journal16_0-'+hash+'.rgba'),plate);
writeFileSync(join(out,'journal.json'),JSON.stringify({id,n,w,h,left,above,hash})+'\n');
console.log('Registered notebook artwork and close tab at 8 samples per axis.');
