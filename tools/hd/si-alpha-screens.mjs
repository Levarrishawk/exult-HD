// SPDX-License-Identifier: GPL-2.0-or-later
// SI + Silver Seed only. This builds an isolated menu/roll/loading
// candidate for integration. The shared engine owns the game gates.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint,nearestPalette,indexedPng,colorPng} from './pack-io.mjs';
import {noise} from './husbandry.mjs';
const sharp=createRequire(import.meta.url)('sharp');
sharp.concurrency(1);
const [game]=process.argv.slice(2);
assert(game,'Expected SI_DIRECTORY');
const root='.hd-work/si-alpha1',target=join(root,'screens'),proof=join(root,'proof');
const shared='.hd-work/Ultima-VII-HD/packs/black-gate';
const menu=readFileSync(join(game,'STATIC','MAINSHP.FLX')),source=id=>flex(menu,id);
const palette=source(26).map(v=>Math.round(v*255/63));
const nearest=nearestPalette(palette);
const hash=f=>fingerprint(f.data).toString(16);
const rows=['exult-si-menu-4x-v1','# kind shape frame left above fnv1a'];
const roll=['exult-si-rolls-4x-v1','# plate frame left above fnv1a'];
mkdirSync(join(target,'color'),{recursive:true});
mkdirSync(proof,{recursive:true});
function emit(kind,id,n,src,rgba){
    const {w,h,left,above,data}=src,width=w*8,height=h*8,key=kind+id+'_'+n;
    assert.equal(rgba.length,width*height*4,key);
    const pixels=Buffer.alloc(width*height);
    for(let k=0;k<pixels.length;++k){
        const p=k*4;
        if(rgba[p+3]<128){
            pixels[k]=255;
            rgba.fill(0,p,p+4);
        }else{
            rgba[p+3]=255;
            pixels[k]=nearest(rgba[p],rgba[p+1],rgba[p+2]);
        }
    }
    writeFileSync(join(target,key+'.png'),indexedPng(width,height,pixels,palette));
    writeFileSync(join(target,'color',key+'.png'),colorPng(width,height,rgba));
    if(kind==='roll')roll.push(['plate',n,left,above,hash(src)].join(' '));
    else rows.push([kind,id,n,left,above,hash(src)].join(' '));
}

const title=decodeFrame(source(2),0,320);
assert.deepEqual([title.w,title.h,title.left,title.above,hash(title)],[320,200,0,0,'f0156948']);
// All menu options are live below y=120, including unlockable entries.
const plate=await sharp(join(root,'sources/title.png')).resize(2560,872,{fit:'fill'})
    .flatten({background:'#000'}).extend({bottom:728,background:'#000'}).ensureAlpha().raw().toBuffer();
emit('menu',2,0,title,plate);
const text=new Map([
    [4,['VIEW INTRODUCTION','d5355074','502ed01']],
    [5,['START NEW GAME','8fdedeb3','942f961b']],
    [6,['VIEW CREDITS','2c1c83c9','6c8626be']],
    [7,['RETURN TO MENU','e268b7c5','e61f199e']],
    [8,['JOURNEY ONWARD','3aa84ed2','a9bd60d']],
    [12,['NAME:','5fc7457d','ae7073d7']],
    [17,['VIEW QUOTES','18fc8f50','a9d111df']],
    [18,['VIEW ENDGAME','7b01b092','be84b2c8']],
    [25,['PORTRAIT:','528a8e0d','64fc3832']]
]);
// Match the shared menu's glyph fitting with SI amber and gilt ink.
async function type(value,w,h,mode,baseline=7){
    const width=w*8,height=h*8,character=mode==='name',lit=mode==='active';
    const rgba=Buffer.alloc(width*height*4);
    const safe=[...value].map(ch=>'&#'+ch.codePointAt(0)+';').join('');
    const svg='<svg width="1550" height="140"><text x="14" y="99" font-family="Trebuchet MS" font-size="99" font-weight="bold" letter-spacing="'+
        (character?0:5)+'" fill="white">'+safe+'</text></svg>';
    const mask=await sharp(Buffer.from(svg)).trim({threshold:1}).png().toBuffer();
    let top=3,bottom=5;
    if(character){
        // Fit small letters, descenders, punctuation and the live insertion
        // mark to the baseline of each of Exult's two menu font archives.
        const lo=/[acegimnopqrsuvwxyz]/.test(value),desc=/[gjpqy,;]/.test(value);
        const ascender=value==='_'?-4:value==='.'?10:value===','?11:lo?39:54;
        const low=value==='_'?10:desc?13:/['"`^]/.test(value)?-31:/[-~]/.test(value)?-19:0;
        top=Math.max(1,baseline*8-ascender);
        bottom=Math.max(1,height-(baseline*8+low));
        if(value==='-'||value==='~')top=Math.max(1,baseline*8-29);
        if(value===':')top=Math.max(1,baseline*8-40);
        if(top+bottom>height-3){top=1;bottom=1;}
    }
    const pad=character?1:2,tw=width-2*pad,th=height-top-bottom;
    const a=await sharp(mask).resize(tw,th,{fit:'fill'}).ensureAlpha().extractChannel(3).raw().toBuffer();
    const sample=(x,y)=>x>=0&&x<tw&&y>=0&&y<th?a[y*tw+x]/255:0;
    const ramp=lit?[[255,255,241],[255,233,169],[245,164,40],[255,249,213]]:
        character?[[255,243,209],[249,197,96],[209,133,46],[244,198,114]]:
        [[255,203,112],[217,139,46],[158,74,14],[228,149,45]];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const u=x-pad,v=y-top,k=(y*width+x)*4,t=Math.max(0,Math.min(2.999,3*v/th)),j=Math.floor(t);
        const cov=sample(u,v),edge=sample(u+1,v+2)-sample(u-1,v-2);
        const lip=sample(u-1,v-2)*(1-cov);
        for(let c=0;c<3;c++){
            const tone=ramp[j][c]*(1-t+j)+ramp[j+1][c]*(t-j);
            rgba[k+c]=Math.round(Math.max(0,Math.min(255,(tone+edge*(lit?42:30))*cov+lip*[87,36,8][c])));
        }
        rgba[k+3]=255;
    }
    return rgba;
}

for(const [id,[value,...expected]] of text){
    for(const n of [0,1]){
        const f=decodeFrame(source(id),n);
        assert.equal(hash(f),expected[n],value);
        emit('menu',id,n,f,await type(value,f.w,f.h,n?'active':'idle'));
    }
}
const arrow=decodeFrame(source(19),0);
assert.deepEqual([arrow.w,arrow.h,arrow.left,arrow.above,fingerprint(arrow.data)],[14,14,1,1,0x22106617]);
const svg=`<svg width="112" height="112" viewBox="0 0 14 14">
<defs><linearGradient id="blue" x2=".6" y2="1"><stop stop-color="#d4ebff"/><stop offset=".45" stop-color="#ffb33d"/><stop offset=".78" stop-color="#813003"/><stop offset="1" stop-color="#fff189"/></linearGradient></defs>
<path d="M1.04 1.04L11.97 6.3 9.53 7.38 12.55 10.52 10.26 12.84 7.26 9.45 6.26 12.31Z" fill="url(#blue)" stroke="#020714" stroke-width=".87" stroke-linejoin="round"/>
<path d="M1.9 2L9 7 7.28 8.84 6.25 10.81Z" fill="#c5720f"/>
<path d="M1.65 1.79L10.6 6.37 9 7.1 11.88 10.48M1.9 2.3L6.18 10.98" fill="none" stroke="#fff7b2" stroke-width=".39" stroke-linejoin="round"/>
<path d="M2.32 2.49L10.68 11.7" stroke="#ffb74f" stroke-width=".33"/>
</svg>`;
emit('arrow',19,0,arrow,await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer());

// SI_Game::SI_Game selects font 17. Font 16 has matching metrics
// but the wrong signatures and ink for the SI menu.
const bundled=flex(readFileSync(join(shared,'../../data/exult.flx')),29);
const installed=flex(bundled,17);
assert(installed.equals(flex(readFileSync('data/fonts_original.vga'),17)));
for(const [kind,font] of [['letter',installed],['glyph',source(9)]]){
    for(let n=33;n<=126;n++){
        const f=decodeFrame(font,n);
        if(f.pixels.every(c=>c===255))continue;
        emit(kind,0,n,f,await type(String.fromCharCode(n),f.w,f.h,'name',f.above));
    }
}
writeFileSync(join(target,'menu.txt'),rows.join('\n')+'\n');

// SI uses all four plates in order 3, 1, 2, 0. Binding the BG order
// would lose Voodoo and put the wrong logo at the start of the credits.
const rating=Buffer.from('<svg width="544" height="240" viewBox="0 0 272 120">'+
    '<rect width="272" height="120" fill="black"/>'+
    '<g fill="none" stroke="#bd7918"><rect x="6" y="6" width="260" height="108" stroke-width="3"/>'+
    '<rect x="16" y="16" width="240" height="88" stroke-width="2"/></g>'+
    '<g text-anchor="middle" font-family="Trebuchet MS" font-weight="bold" fill="#f4a738">'+
    '<text x="137" y="41" font-size="22" letter-spacing="3">VOLUNTARILY</text>'+
    '<text x="137" y="69" font-size="25" letter-spacing="2" fill="#ffe992">RATED MP-13</text>'+
    '<text x="137" y="95" font-size="19" letter-spacing="1">(MATURE PLAYERS)</text></g></svg>');

for(const [n,name,expected] of [[3,'origin','da869adb'],[1,'fx','3032737f'],
    [2,'voodoo','546a4ba7'],[0,'rating','3e5cd43c']]){
    const f=decodeFrame(source(20),n,320);
    assert.equal(hash(f),expected);
    const master=n?join('.hd-work/rolls/masters',name+'.png'):rating;
    const art=await sharp(master).resize(f.w*8,f.h*8,{fit:'fill'}).flatten({background:'#000'})
        .ensureAlpha().raw().toBuffer();
    emit('roll',20,n,f,art);
}
const labels=readFileSync(join(shared,'rolls.txt'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('glyph '));
assert.equal(labels.length,96);
for(const line of labels){
    const [kind,c,advance,bgHash]=line.split(' ');
    const code=+c===127?141:+c;
    assert.equal(hash(decodeFrame(flex(bundled,16),code)),bgHash,'reference glyph '+c);
    assert(+advance>=4 && +advance<=88);
    const siHash=hash(decodeFrame(installed,code));
    roll.push([kind,c,advance,siHash,hash(decodeFrame(source(9),+c===127?2:+c))].join(' '));
}
copyFileSync(join(shared,'rolltype.png'),join(target,'rolltype.png'));
writeFileSync(join(target,'rolls.txt'),roll.join('\n')+'\n');

// The original field is a circular quantity. Smooth unit vectors, never
// the raw indices (111 is adjacent to 16). Leave out the black pinholes.
const original=decodeFrame(source(0),0,320);
assert.deepEqual([original.w,original.h,hash(original)],[320,200,'568d73f9']);
assert.equal(fingerprint(source(1)),0x31f9d8e4);
assert.equal(fingerprint(source(26)),0x369da30e);
assert.deepEqual(source(14).toString('latin1').match(/\\P./g),['\\P3','\\P1','\\P2','\\P0']);
const tau=2*Math.PI,period=96,base=16,width=1280,height=800;
const field=Buffer.alloc(width*height*4);
const cos=new Float32Array(320*200),sin=new Float32Array(320*200);
for(const [i,slot] of original.pixels.entries()){
    if(!slot)continue;
    assert(slot>=base && slot<base+period);
    const angle=tau*(slot-base)/period;
    cos[i]=Math.cos(angle);
    sin[i]=Math.sin(angle);
}
function blur(values){
    const row=new Float32Array(values.length);
    const filter=[1,6,15,20,15,6,1];
    for(let i=0;i<row.length;++i){
        const x=i%320;
        for(let d=-3;d<=3;d++)row[i]+=values[i+Math.min(319-x,Math.max(-x,d))]*filter[d+3]/64;
    }
    for(let i=0;i<row.length;++i){
        const y=Math.floor(i/320);
        values[i]=0;
        for(let d=-3;d<=3;d++)values[i]+=row[i+320*Math.min(199-y,Math.max(-y,d))]*filter[d+3]/64;
    }
}
blur(cos);
blur(sin);
function sample(a,i,u,v){
    return ((1-u)*a[i]+u*a[i+1])*(1-v)+((1-u)*a[i+320]+u*a[i+321])*v;
}
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const cloud=noise(x/68,y/68)-.5,detail=noise(x/17+9,y/17)-.5;
    const sx=Math.max(0,Math.min(318.999,(x-1.5)/4+1.8*cloud+.7*detail));
    const sy=Math.max(0,Math.min(198.999,(y-1.5)/4+1.4*detail-.8*cloud));
    const u=sx%1,v=sy%1,i=Math.floor(sy)*320+Math.floor(sx);
    const turn=Math.atan2(sample(sin,i,u,v),sample(cos,i,u,v))/tau;
    const grain=noise(x/5,y/5)-.5,p=(y*width+x)*4;
    field[p]=Math.round(256*turn+13*cloud+8*detail+3*grain)&255;
    field[p+1]=Math.round(191+36*cloud+24*detail+11*grain-25*((x/640-1)**2+(y/400-1)**2));
    field[p+3]=255;
}
const controls=await sharp(join(shared,'loading.png')).extract({left:0,top:height,width,height:400}).raw().toBuffer();
assert.equal(controls.length,width*400*4);
const atlas=Buffer.concat([field,controls]);
writeFileSync(join(target,'loading.png'),colorPng(width,height+400,atlas));
assert(atlas.equals(await sharp(join(target,'loading.png')).raw().toBuffer()));

// Reference the loader's 5-tap cyclic interpolation, at SI's own period.
// Never bake the progress panel, text or numbers into the phase field.
const blue=source(1).map(v=>Math.round(v*255/63));
function lookup(offset){
    const table=Buffer.alloc(256*256*3);
    for(let i=0;i<256;i++)for(let c=0;c<3;c++){
        const step=Math.floor(i*period/256),sub=i*period%256;
        const at=d=>blue[3*(base+(step+d+offset+period)%period)+c];
        const tap=d=>at(d-2)+2*at(d-1)+3*at(d)+2*at(d+1)+at(d+2);
        const sum=Math.floor((tap(0)*(256-sub)+tap(1)*sub)/9);
        for(let j=0;j<256;j++)table[(i*256+j)*3+c]=Math.min(255,Math.floor((sum*j+24576)/49152));
    }
    return table;
}
assert(lookup(0).equals(lookup(period)));
const phases=[];
for(const [i,offset] of [0,24,48,72].entries()){
    const lut=lookup(offset),preview=Buffer.alloc(width*height*3);
    for(let p=0,j=0;p<field.length;p+=4,j+=3){
        const a=(field[p]*256+field[p+1])*3;
        preview[j]=lut[a];
        preview[j+1]=lut[a+1];
        preview[j+2]=lut[a+2];
    }
    const input=await sharp(preview,{raw:{width,height,channels:3}}).resize(640).png().toBuffer();
    phases.push({input,left:i%2*640,top:Math.floor(i/2)*400});
}
assert.equal(new Set(phases.map(p=>fingerprint(p.input))).size,4);
const canvas=(w,h)=>sharp({create:{width:w,height:h,channels:3,background:'#000'}});
await canvas(width,height).composite(phases).png().toFile(join(proof,'loading.png'));

let top=120;
const layers=[];
for(const id of [4,5,8,6,17,18,7]){
    const f=decodeFrame(source(id),1);
    layers.push({input:join(target,'color','menu'+id+'_'+Number(id===8)+'.png'),left:(320-f.w)*4,top:top*8});
    top+=f.h-1-f.above+3;
}
assert(top<=200);
const full=await sharp(join(target,'color','menu2_0.png')).composite(layers).png().toBuffer();
await sharp(full).resize(1280).png().toFile(join(proof,'title.png'));
const scenes=[];
let offset=0;
for(const n of [3,1,2,0]){
    const f=decodeFrame(source(20),n,320);
    const input=await sharp(join(target,'color','roll20_'+n+'.png')).resize(3*f.w).png().toBuffer();
    scenes.push({input,left:Math.floor((960-f.w*3)/2),top:offset});
    offset+=3*f.h+20;
}
await canvas(960,offset).composite(scenes).png().toFile(join(proof,'credits.png'));

// Character creation uses the same background. Test the first portrait
// against the title's right ornament at the actual right/bottom origin.
const create=[[12,1,10,120],[25,0,10,135],[8,0,10,180],[7,0,170,180]].map(
    ([id,n,x,y])=>({input:join(target,'color','menu'+id+'_'+n+'.png'),left:x*8,top:y*8}));
const faces=flex(readFileSync(join(game,'STATIC','FACES.VGA')),0);
for(let n=0;n<6;n++){
    const f=decodeFrame(faces,n);
    assert.deepEqual([f.w,f.h,f.left,f.above],[67,75,66,74]);
    const left=(300-f.left)*8,top=(160-f.above)*8;
    for(let y=top;y<(161*8);y++)for(let x=left;x<301*8;x++){
        const i=4*(y*2560+x);
        assert(Math.max(plate[i],plate[i+1],plate[i+2])<32,'Title overlaps Avatar');
    }
    if(!n)create.push({left,top,input:join(shared,'../serpent-isle/color/face0_0.png')});
}
let x=60;
for(const ch of 'Avatar_'){
    const c=ch.charCodeAt(0),f=decodeFrame(installed,c);
    create.push({input:join(target,'color','letter0_'+c+'.png'),left:x*8,top:(127-f.above)*8});
    x+=f.w+1;
}
create.push({input:join(target,'color','arrow19_0.png'),left:55*8,top:139*8});
const creation=await sharp(join(target,'color','menu2_0.png')).composite(create).png().toBuffer();
await sharp(creation).resize(1280).png().toFile(join(proof,'creation.png'));

const sizesByType={};
const entries=new Set(),report=['key\twidth\theight\tindexed_fnv\tcolor_fnv'];
for(const line of [...rows.slice(2),...roll.slice(2,6)]){
    const [kind,...args]=line.split(' ');
    const [id,n,left,above,expected]=kind==='plate'?['20',...args]:args;
    const key=(kind==='plate'?'roll':kind)+id+'_'+n;
    assert(!entries.has(key),key);
    entries.add(key);
    const archive=kind==='letter'?installed:kind==='glyph'?source(9):source(+id);
    const frame=decodeFrame(archive,+n,320);
    assert.deepEqual([+left,+above,expected],[frame.left,frame.above,hash(frame)],key);
    const sizes=[frame.w*8,frame.h*8],digests=[];
    sizesByType[kind]=(sizesByType[kind]??0)+frame.w*frame.h;
    let mask;
    for(const dir of [target,join(target,'color')]){
        const bytes=readFileSync(join(dir,key+'.png'));
        const {width,height,isPalette}=await sharp(bytes).metadata();
        assert.equal(isPalette,dir===target,key);
        assert.deepEqual([width,height],sizes,key);
        const pixels=await sharp(bytes).ensureAlpha().raw().toBuffer();
        let coverage=0;
        if(dir===target)mask=Buffer.alloc(width*height);
        for(let p=3;p<pixels.length;p+=4){
            coverage+=pixels[p]>0;
            if(dir===target)mask[p>>2]=pixels[p];
            else assert.equal(pixels[p],mask[p>>2],key+' mismatched alpha');
        }
        assert(coverage>0 && (kind==='arrow'?coverage<width*height:coverage===width*height),key);
        digests.push(fingerprint(bytes).toString(16));
    }
    report.push([key,...sizes,...digests].join('\t'));
}
assert.equal(entries.size,212);
const {width:atlasW,height:atlasH}=await sharp(join(target,'rolltype.png')).metadata();
assert.deepEqual([atlasW,atlasH],[16*88,72*6]);
// Current player stores 22 bytes per cell and 64 32-bit color samples.
// Only the font selected by the player binds at creation time.
const bytesPerCell=22+64*4;
const menuBytes=(sizesByType.menu+sizesByType.arrow)*bytesPerCell;
const createBytes=(6*67*75+Math.max(sizesByType.glyph,sizesByType.letter))*bytesPerCell;
const rollBytes=sizesByType.plate*bytesPerCell;
assert(menuBytes<24*1048576 && rollBytes<26*1048576);
console.log({menuBytes,createBytes,rollBytes,creationMiB:Math.ceil(createBytes/1048576)});
writeFileSync(join(root,'screens.tsv'),report.join('\n')+'\n');
console.log('Verified '+entries.size+' paired frames, 96 roll glyphs, four SI cycle previews and loader controls.');
