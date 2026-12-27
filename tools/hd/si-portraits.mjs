// SPDX-License-Identifier: GPL-2.0-or-later
// SI Alpha 1 portrait overlay. Keep the first six paintings and the live
// installation read-only. Integration regenerates its cache after combining both overlays.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,readdirSync,realpathSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {inflateSync} from 'node:zlib';
import {colorPng,daylight,decodeFrame,fingerprint,flex,indexedPng,nearestPalette} from './pack-io.mjs';

const sharp=createRequire(import.meta.url)('sharp');
sharp.concurrency(1);
const [game,mode]=process.argv.slice(2);
assert(game&&['build','test','avatars'].includes(mode),'Expected SI_DIRECTORY [build|test|avatars]');
const first=resolve('.hd-work/si-alpha1'),work=join(first,'portraits');
const ref=resolve('.hd-work/Ultima-VII-HD/packs/serpent-isle');
const source=join(work,'masters'),proof=join(work,'proof');
const out=join(work,mode==='avatars'?'avatar-check':'candidate');
const read=(...parts)=>readFileSync(join(...parts));
const lines=(...parts)=>read(...parts).toString('utf8').trimEnd().split(/\r?\n/);
const hex=b=>fingerprint(b).toString(16);
const archive=read(game,'STATIC','FACES.VGA');
const palette=daylight(read(game,'STATIC','PALETTES.FLX')),near=nearestPalette(palette);
const keys=lines(ref,'faces.txt');
assert.equal(keys[0],'exult-si-faces-4x-v1');
const manifest=new Map(keys.slice(2).map(line=>{
    const [id,n,...registration]=line.split(/\s+/);
    return ['face'+id+'_'+n,registration.join(' ')];
}));
const all=lines(first,'faces.tsv').slice(1).map(row=>{
    const [key,name,hash,w,h,kind,live,duplicate,previous]=row.split('\t');
    return {key,name,hash,w:+w,h:+h,kind,live,duplicate,previous};
}).filter(f=>f.kind==='regular');
const records=new Map(all.map(r=>[r.key,r]));
const todo=all.filter(r=>!r.previous&&(mode!=='avatars'||r.key.startsWith('face0_')));
assert.equal(all.length,175);
assert.equal(todo.length,mode==='avatars'?6:169);
for(const dir of [work,out,join(out,'color'),proof]){
    mkdirSync(dir,{recursive:true});
    assert.equal(realpathSync(dir),dir);
}

// The SI pack writer emits one IDAT with unfiltered rows. Decode the
// indexed samples without expanding away the live palette addresses.
function plane(file,w,h,type){
    const channels=type===6?4:1;
    assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20),file[24],file[25]],[w,h,8,type]);
    let p=8;
    while(file.toString('ascii',p+4,p+8)!=='IDAT')p+=12+file.readUInt32BE(p);
    const rows=inflateSync(file.subarray(p+8,p+8+file.readUInt32BE(p)));
    const stride=w*channels;
    assert.equal(rows.length,(stride+1)*h);
    const decoded=Buffer.alloc(stride*h);
    for(let y=0;y<h;y++){
        const start=(stride+1)*y;
        assert.equal(rows[start],0);
        rows.copy(decoded,y*stride,start+1,start+1+stride);
    }
    return decoded;
}
function original(r){
    const [id,n]=r.key.slice(4).split('_').map(Number);
    const f=decodeFrame(flex(archive,id),n,320);
    assert.deepEqual([f.w,f.h,hex(f.data)],[r.w,r.h,r.hash],r.key);
    assert.equal(manifest.get(r.key),[f.left,f.above,r.hash,1,2,'rgb'].join(' '),r.key);
    const w=r.w*8,h=r.h*8;
    return {f,w,h,mask:plane(read(ref,r.key+'.png'),w,h,3)};
}

// Ordinary opaque ink uses fresh nearest colors. The face loader
// restores 224..254, including the high game-specific conversation inks.
// Always leave a nonzero RGB component on a live slot so it remains tagged
// as a color until hd_pack restores the low byte.
function encode(r,{w,h,mask},rgba,live){
    const indexed=Buffer.alloc(w*h,255);
    for(let i=0;i<indexed.length;i++){
        const p=i*4;
        if(mask[i]===255){rgba.fill(0,p,p+4);continue;}
        const c=live?.[i];
        if(c>=224&&c<255){
            indexed[i]=c;
            if(!(rgba[p]|rgba[p+1]|rgba[p+2]))rgba[p]=1;
        }else indexed[i]=near(rgba[p],rgba[p+1],rgba[p+2]);
        rgba[p+3]=255;
    }
    writeFileSync(join(out,r.key+'.png'),indexedPng(w,h,indexed,palette));
    writeFileSync(join(out,'color',r.key+'.png'),colorPng(w,h,rgba));
}
async function portrait(key,w,h){
    const image=sharp(join(source,key+'.png'));
    const info=await image.metadata();
    assert(info.width>=w&&info.height>=h,key+' master resolution');
    return image.resize(w,h,{fit:'fill'}).flatten({background:'#070402'}).ensureAlpha().raw().toBuffer();
}
const background='#15161b';
async function compare(keys,cols,name,size){
    const layers=[];
    const sw=Math.round(size*67/75);
    for(const [j,key] of keys.entries()){
        for(const [side,dir] of [ref,out].entries()){
            const input=await sharp(join(dir,'color',key+'.png')).resize(sw,size,{fit:'contain',background}).png().toBuffer();
            const left=12+j%cols*(sw+12),top=12+(Math.floor(j/cols)*2+side)*(size+10);
            layers.push({input,left,top});
        }
    }
    const width=12+cols*(sw+12),height=12+2*Math.ceil(keys.length/cols)*(size+10);
    await sharp({create:{width,height,channels:3,background}}).composite(layers).png().toFile(join(proof,name+'.png'));
}

// Variant art stays on top of one painting per identity. The markings
// use separate paths instead of asking a painter to guess the brand.
const automata=new Map([
    [94,'M-2 -1V-3Q-1 -5 0 -3V3Q1 5 2 3V1'],
    [95,'M-4 -1V-3Q-3 -5 -2 -3V3Q-1 5 0 3V1M4 -1V-3Q3 -5 2 -3V3Q1 5 0 3'],
    [96,'M-4 1V3Q-3 5 -2 3V-3Q-1 -5 0 -3V-1M4 1V3Q3 5 2 3V-3Q1 -5 0 -3'],
    [97,'M2 -1V-3Q1 -5 0 -3V3Q-1 5 -2 3V1'],
    [98,'M-2 -2H-3Q-5 -1 -3 0H3Q5 1 3 2H2'],
    [99,'M-1 -4H-2Q-4 -3 -2 -2H3Q5 -1 3 0H2M3 0Q5 1 3 2H-2Q-4 3 -2 4H-1'],
    [184,'M1 -4H2Q4 -3 2 -2H-3Q-5 -1 -3 0H-2M-3 0Q-5 1 -3 2H2Q4 3 2 4H1']
]);
const masters=new Map([[271,271],[275,271],[278,271],[292,288],[311,262]]);
function artKey(r){
    const [id,n]=r.key.slice(4).split('_').map(Number);
    if(automata.has(id))return 'face298_0';
    if(id===299)return 'face0_'+n;
    if(id===257)return 'face'+id+'_0';
    if(id===259)return 'wisp';
    if(id===72)return 'lydia';
    return masters.has(id)?'face'+masters.get(id)+'_0':r.key;
}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const svg=(w,h,body)=>Buffer.from('<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w/8+' '+h/8+'">'+body+'</svg>');
function drawStroke(d,color,width){
    return '<path fill="none" stroke="'+color+'" stroke-width="'+width+
        '" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/>';
}
function sigil(x,y,angle,mark){
    return '<g transform="translate('+x+' '+y+') rotate('+angle+')">'+mark+'</g>';
}
const tattoo='M0 -2.4L2.25 0 0 2.4 -2.25 0Z';
function markings(id,n){
    if(automata.has(id)){
        const d=automata.get(id);
        return sigil(33.5,20,0,'<g transform="translate(.11 .18)">'+drawStroke(d,'#d0d5da',1.12)+
            '</g>'+drawStroke(d,'#0c0b11',1.04)+drawStroke(d,'#292333',.34));
    }
    if(id===299){
        const [x,y,a]=[[22.5,36,0],[27.5,36,9],[23,35,-8],[26,37,4],[21.4,39.3,6],[29.1,35,10]][n];
        return sigil(x,y,a,'<g opacity=".82">'+drawStroke(tattoo,'#33282c',1.2)+
            drawStroke('M-1.6 -.62L-.66 -1.72M.65 1.7L1.57 .69','#715f5a',.32)+'</g>');
    }
    const bear='M-2.35 1.4L-1.77 -.65 -.86 -1.2 .72 -1.2 1.76 -.62 2.28 1.4 1.65 1.4 1 .34 -1 .34 -1.66 1.4Z';
    const cat='M-2 -1.64L-.65 -.73 .63 -.73 2 -1.64 1.64 .38 0 1.75 -1.64 .38Z';
    if(id===271||id===275||id===278){
        return sigil(id===275?22.4:44.6,32.4,id===275?-7:7,id===275?drawStroke(tattoo,'#362931',.84):
            '<path fill="#39282b" fill-opacity=".88" d="'+(id===271?bear:cat)+'"/>');
    }
    return '';
}

// Wisp 259 and 260 have the same source. Fit the light to the original
// concentric rings and the white central star, in logical coordinates.
const sq=x=>x*x;
const fall=x=>Math.exp(-x*x);
const byte=v=>clamp(Math.round(v),0,255);
function wisp(w,h){
    const rgba=Buffer.alloc(w*h*4,255);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const dx=(x+.5)/8-33.5,dy=(y+.5)/8-38.5;
        const d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
        const r=Math.hypot(dx,dy*.91);
        const corona=fall((d-10)/4)*(.82+.1*Math.cos(a*38)+.08*Math.sin(a*61-d*.73));
        const core=fall(d/3.3);
        const star=(fall(dx/.2)+fall(dy/.2))*fall(d/30);
        const cross=(fall(dx/.94)+fall(dy/.94))*fall(d/19);
        const bloom=fall(d/18);
        let arc=0;
        for(const radius of [7,10,13,16,19.5,23.5,29.3,33]){
            const s=(r-radius);
            arc+=fall(s/.22)*.8+fall(s/1.1)*.24;
        }
        const filament=fall((d-5)/.7)*(.38+.62*sq(Math.sin(6*a)));
        const white=core+star+corona*.62+filament;
        const p=4*(y*w+x);
        rgba[p]=byte(255*white+70*arc+37*cross+29*bloom);
        rgba[p+1]=byte(250*white+156*arc+148*cross+58*bloom);
        rgba[p+2]=byte(245*white+220*arc+198*cross+145*bloom);
    }
    return rgba;
}

// Register all four Black Sword gems on the *same* guard. The game
// phases are blue, ember, flames and white-hot sparks.
function jewel(rgba,w,n){
    const colors=[[23,139,240],[253,137,23],[211,55,10],[255,192,104]][n];
    for(let y=40*8;y<55*8;y++)for(let x=26*8;x<41*8;x++){
        const p=4*(y*w+x);
        const u=(x+.5)/8-33.5,v=(y+.5)/8-47.5,d=Math.hypot(u,v);
        if(d>6.7)continue;
        const t=Math.atan2(v,u),facet=.06*Math.sin(12*t+Math.cos(26*t));
        const rim=fall((d-5.93)/.31)*(1.04+.37*Math.cos(t+2))*(1+facet);
        const glint=fall((u+1.86)/1.24)*fall((v+2.37)/.71)+.42*fall((d-4.57)/.37);
        const energy=n===2?.62+.27*Math.cos(3*v+Math.sin(u*2))+.24*Math.sin(u*4+v*3):
            .43+.47*fall(d/4.1)+.28*fall((d-4)/.86);
        for(let c=0;c<3;c++){
            const value=d>5.52?[200,140,60][c]*(.23+rim):
                colors[c]*(energy+facet)+255*glint+fall(d/1.95)*(n===3?230:111);
            const weight=clamp((6.7-d)*2,0,1);
            rgba[p+c]=byte(rgba[p+c]*(1-weight)+weight*value);
        }
    }
}

// Every original palette cell retains its exact slot and center. Reserve
// a fraction of the subpixels for brushwork, so cycling flames have texture
// and isolated glints don't turn into conspicuous 8x8 blocks of flat color.
function light(r,{w,mask},rgba){
    if(!r.live)return;
    const live=Buffer.alloc(mask.length);
    const flame=r.key==='face272_0'||r.key==='face284_0';
    const halo=r.key==='face268_0'||r.key==='face259_0';
    const gem=r.key.startsWith('face257_');
    for(let j=0;j<mask.length;j++){
        const c=mask[j];
        if(c<224||c===255)continue;
        const x=j%w,y=j/w|0,u=x%8,v=y%8;
        const center=u===4&&v===4;
        const dist=sq(u-3.5)+sq(v-3.5);
        const ray=((x^y)&1)===0;
        if(center){live[j]=c;continue;}
        if(!ray)continue;
        const p=4*j,red=rgba[p],green=rgba[p+1],blue=rgba[p+2];
        // Keep the original active cells. Gate additional samples on the
        // luminous strands in this painting, never the whole square cell.
        // The fixed screen pattern produces a stable blend at 4x.
        const screen=((3*x+5*y+(x%4)*7)&15)/16;
        if(halo){
            const glow=clamp((blue-red-25)/90,0,1)*clamp((blue-76)/150,0,1);
            if(screen<.48*glow)live[j]=c;
        }else if(flame){
            const glow=clamp((red-128)/112,0,1)*clamp((green-blue-12)/94,0,1);
            if(screen<.47*glow)live[j]=c;
        }else if(gem){
            const radius=Math.hypot((x+.5)/8-33.5,(y+.5)/8-47.5);
            if(radius<5.3&&screen<.32)live[j]=c;
        }else if(c>=240){
            if(dist<3&&red+green+blue>380)live[j]=c;
        }else if(dist<6)live[j]=c;
    }
    return live;
}

// Match the six rotations in gamewin.cc. This is a daylight proof of
// the live sample planes, before the player's world and dialogue layers.
function cycle(slot,step){
    const n=slot<240?8:slot<252?4:3;
    const start=slot>=252?252:slot-slot%n;
    return start+((slot-start-step)%n+n)%n;
}
function testPhase(key,decoded){
    const count=new Set();
    const slots=[...new Set(decoded)].filter(c=>c>=224&&c!==255);
    for(const c of slots)assert.equal(cycle(c,24),c);
    for(let step=0;step<24;step++){
        count.add(slots.map(c=>palette.readUIntBE(3*cycle(c,step),3)).join(','));
    }
    assert(count.size>1,key+' static ink');
}
async function paletteProof(){
    const layers=[];
    const phaseKeys=['face257_0','face259_0','face268_0','face272_0','face284_0','face302_0'];
    for(const [i,key] of phaseKeys.entries()){
        const {w,h}=original(records.get(key));
        const slots=plane(read(out,key+'.png'),w,h,3);
        const data=plane(read(out,'color',key+'.png'),w,h,6);
        for(const [column,step] of [0,2,4,6].entries()){
            for(let j=0;j<slots.length;j++){
                const c=slots[j];
                if(c<224||c===255)continue;
                const pos=3*cycle(c,step);
                palette.copy(data,j*4,pos,pos+3);
            }
            const input=await sharp(data,{raw:{width:w,height:h,channels:4}})
                .resize(240,270,{fit:'contain',background}).png().toBuffer();
            layers.push({input,left:12+252*column,top:12+282*i});
        }
    }
    await sharp({create:{width:1020,height:1704,channels:3,background}})
        .composite(layers).png().toFile(join(proof,'effects.png'));
}

function reused(r){
    const parent=records.get(r.duplicate);
    assert(parent&&parent.hash===r.hash&&!parent.duplicate,r.key+' invalid duplicate');
    return {dir:parent.previous?join(first,'candidate'):out,name:parent.key+'.png'};
}
async function build(r){
    const o=original(r),{w,h}=o;
    if(r.duplicate){
        const {dir,name}=reused(r);
        for(const sub of ['','color'])writeFileSync(join(out,sub,r.key+'.png'),read(dir,sub,name));
        return;
    }
    const [id,n]=r.key.slice(4).split('_').map(Number);
    const key=artKey(r);
    let rgba=key==='wisp'?wisp(w,h):await portrait(key,w,h);
    let strokes=markings(id,n);
    if(id===257)jewel(rgba,w,n);
    // Only the clothing changes in these frames. Keep the original
    // painted heads pixel-identical across the wardrobe swap.
    if((id===287&&n===1)||(id===20&&n===2)){
        const base=await portrait('face'+id+'_0',w,h);
        for(let j=0;j<w*h;j++){
            const x=j%w/8,y=Math.floor(j/w)/8;
            const edge=id===287?Math.max(51,63-.62*Math.abs(x-34)):Math.max(42,36+.65*x);
            const t=clamp((y-edge+2)/3.9,0,1);
            for(let c=0;c<3;c++){
                const p=j*4+c;
                rgba[p]=byte(rgba[p]*t+base[p]*(1-t));
            }
        }
    }
    // The second anti-Iolo frame changes one sample of the iris.
    if(id===292)strokes+='<circle cx="45.35" cy="32.6" r=".33" fill="#fff0c6"/>';
    if(strokes){
        rgba=await sharp(rgba,{raw:{width:w,height:h,channels:4}})
            .composite([{input:svg(w,h,strokes)}]).raw().toBuffer();
    }
    encode(r,o,rgba,light(r,o,rgba));
}
const report=[],prompts=new Map(),unique=new Map();
let liveFrames=0,liveCells=0,duplicates=0;
function check(r){
    const {f,w,h,mask}=original(r),key=r.key,file=key+'.png';
    const indexed=read(out,file),color=read(out,'color',file);
    const decoded=plane(indexed,w,h,3),rgba=plane(color,w,h,6);
    const seen=new Set();
    let live=0;
    for(let p=0;p<decoded.length;p++){
        const c=decoded[p],q=p*4;
        assert.equal(c===255,mask[p]===255,key+' coverage');
        assert.equal(rgba[q+3],c===255?0:255,key+' alpha');
        if(c===255)continue;
        if(c>=224)assert.equal(c,mask[p],key+' displaced effect');
        else assert.equal(c,near(rgba[q],rgba[q+1],rgba[q+2]),key+' indexed fallback');
        if(seen.size<=5000)seen.add(rgba.readUInt32BE(q));
    }
    assert(seen.size>2000,key+' insufficient detail');
    for(let j=0;j<f.pixels.length;j++){
        const c=f.pixels[j];
        if(c>=224&&c<255){
            const pos=(8*(j/f.w|0)+4)*w+8*(j%f.w)+4;
            assert.equal(decoded[pos],c,key+' lost effect '+j);
            live++;
        }
    }
    if(live){
        testPhase(key,decoded);
        liveFrames++;
    }
    liveCells+=live;
    assert.equal(live>0,!!r.live,key+' ink count');
    let master;
    if(r.duplicate){
        const {dir,name}=reused(r);
        assert(indexed.equals(read(dir,name))&&color.equals(read(dir,'color',name)),key+' clone mismatch');
        master='copy '+r.duplicate;
        duplicates++;
    }else{
        master=artKey(r);
        if(master!=='wisp'&&!prompts.has(master)){
            const record=JSON.parse(read(source,master+'.json'));
            assert.equal(record.name,master);
            assert(record.prompt.length>120&&record.sources.length>=2,master);
            prompts.set(master,record);
        }
        const digest=hex(color);
        assert(!unique.has(digest),key+' identical to '+unique.get(digest));
        unique.set(digest,key);
    }
    report.push([r.key,r.name,r.hash,w,h,master,live,hex(indexed),hex(color)].join('\t'));
}
function validate(){
    const filenames=todo.map(r=>r.key+'.png').sort();
    for(const dir of [out,join(out,'color')])assert.deepEqual(readdirSync(dir).filter(n=>n.endsWith('.png')).sort(),filenames);
    for(const r of todo)check(r);
    if(mode!=='avatars'){
        assert.equal(duplicates,9);
        assert.equal(liveFrames,29);
        assert.equal(unique.size,160);
        assert.equal(liveCells,6669);
        assert.equal(prompts.size,139);
        const rows='key\tname\tsource_fnv\twidth\theight\tmaster\tlive_cells\tindexed_fnv\tcolor_fnv\n'+report.join('\n')+'\n';
        const log=JSON.stringify({tool:'Built-in ImageGen',masters:[...prompts.values()]},null,2)+'\n';
        for(const [file,data] of [['candidate.tsv',rows],['prompts.json',log]]){
            if(mode==='test')assert(read(work,file).equals(Buffer.from(data)),file+' differs from build');
            else writeFileSync(join(work,file),data);
        }
    }
    console.log({frames:report.length,pairedPNGs:report.length*2,paintings:prompts.size,duplicates,liveFrames,liveCells});
}

async function detail(key,name,gameOriginal=false){
    const {f,w,h}=original(records.get(key)),file=key+'.png';
    const inputs=[read(ref,'color',file),read(out,'color',file)];
    if(gameOriginal){
        const raw=indexedPng(f.w,f.h,f.pixels,palette);
        inputs.unshift(await sharp(raw).resize(w,h,{kernel:'nearest'}).png().toBuffer());
    }
    const width=(w+12)*inputs.length+12;
    await sharp({create:{width,height:h+24,channels:3,background}})
        .composite(inputs.map((input,j)=>({input,left:12+j*(w+12),top:12})))
        .png().toFile(join(proof,name+'.png'));
}
async function gallery(){
    const avatars=todo.slice(0,6).map(r=>r.key);
    await compare(avatars,3,'avatars',270);
    if(mode==='avatars')return;
    await detail('face64_0','cantra',true);
    await detail('face72_0','lydia');
    await compare(avatars.map(k=>k.replace('face0','face299')),3,'tattoos',250);
    await compare(['face298_0',...[...automata.keys()].map(id=>'face'+id+'_0')],4,'runes',200);
    await paletteProof();
    const cards=[];
    const photo=join(proof,'images');
    mkdirSync(photo,{recursive:true});
    for(const r of all){
        const dir=r.previous?join(first,'candidate'):out;
        const file=r.key+'.png';
        const [old,now]=[ref,dir].map(folder=>join(folder,'color',file));
        const height=240,width=220;
        const pair=[];
        for(const [i,path] of [old,now].entries()){
            const input=await sharp(path).resize(width,height,{fit:'contain',background}).png().toBuffer();
            pair.push({input,left:width*i,top:0});
        }
        await sharp({create:{width:width*2,height,channels:3,background}})
            .composite(pair).webp({quality:90}).toFile(join(photo,r.key+'.webp'));
        const id=r.key.slice(4).replace('_','.');
        const label=r.name.toLowerCase().replaceAll('_',' ').replace(/\b[a-z]/g,c=>c.toUpperCase());
        const group=r.previous?'First pass':r.duplicate?'Match':r.key.startsWith('face299_')?'Tattoo':
            r.live?'Palette':Number.parseInt(id)>=305?'Silver Seed':'Painting';
        const flags=[r.live?'live':'',r.previous?'prior':'new',Number.parseInt(id)>=305?'silver':'',
            r.name.startsWith('AVATAR')?'avatar':'',r.duplicate?'copy':''].join(' ');
        const link=r.previous?'../../candidate/color/':'../candidate/color/';
        cards.push(`<article data-flags="${flags}">
<h2>${label} <small>${id}</small></h2>
<a href="${link+file}" title="Open painted frame"><img loading="lazy" width="440" height="240" src="images/${r.key}.webp" alt="${label} — unified and painted"></a>
<footer><a href="../../../Ultima-VII-HD/packs/serpent-isle/color/${file}">Unified</a><span>${group}</span><a href="${link+file}">Painted</a></footer></article>`);
    }
    writeFileSync(join(proof,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Serpent Isle · Portraits</title>
<style>
*{box-sizing:border-box}body{background:#101015;color:#e9e5d8;margin:0 auto;max-width:1510px;padding:4vw 2vw;font:16px/1.5 system-ui}
header{text-align:center}h1,h2{font-family:Georgia,serif;color:#e7bc72;font-weight:normal}h1{font-size:clamp(30px,4vw,53px);margin:0}
h2{font-size:22px;margin:8px 0}small,footer,span{font:14px/1.5 system-ui;color:#afb6c6}small{float:right}
a{color:#ecc889;text-underline-offset:4px}header a{padding:4px 10px;display:inline-block}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(415px,100%),1fr));gap:18px}
article{background:#15161b;border-top:1px solid #524836;padding:8px 12px 16px}img{width:100%;height:auto}
nav{padding:14px;position:sticky;top:0;background:#101015f7;margin:20px 0;text-align:center}
input,select{max-width:100%;font:inherit;margin:3px 6px;padding:7px 10px;background:#242534;color:#eee;border:1px solid #5d5c6a;border-radius:5px}
footer{display:flex;justify-content:space-between}
</style><header><h1>Serpent Isle &nbsp; · &nbsp; Portraits</h1>
<p>The unified reference is on the left and the new painting on the right. Open either image at its full game resolution.</p>
<a href="avatars.png">Avatar</a><a href="tattoos.png">Tattooed Avatar</a><a href="cantra.png">Cantra · original, unified and painted</a>
<a href="lydia.png">Lydia</a><a href="runes.png">Automaton markings</a><a href="effects.png">Palette phases</a><a href="../candidate.tsv">Frame report</a>
</header><nav><input type="search" placeholder="Find name or frame" aria-label="Find name or frame">
<select aria-label="Filter portraits"><option value="">All portraits</option><option value="new">This pass</option>
<option value="avatar">Avatar forms</option><option value="silver">Silver Seed</option><option value="live">Palette effects</option>
<option value="copy">Repeated frames</option><option value="prior">First pass</option></select><span aria-live="polite"></span></nav>
<main>${cards.join('\n')}</main>
<script>
const search=document.querySelector('input'),filter=document.querySelector('select'),statusText=document.querySelector('nav span');
function update(){
    let count=0;
    for(const card of document.querySelectorAll('article')){
        const text=card.querySelector('h2').textContent.toLowerCase();
        card.hidden=!text.includes(search.value.trim().toLowerCase())||!card.dataset.flags.includes(filter.value);
        if(!card.hidden)count++;
    }
    statusText.textContent=count+' of 175';
}
search.addEventListener('input',update);
filter.addEventListener('change',update);
update();
</script></html>\n`);
}
if(mode!=='test')for(const r of todo)await build(r);
validate();
if(mode!=='test')await gallery();
