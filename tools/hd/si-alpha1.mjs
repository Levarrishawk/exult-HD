// SPDX-License-Identifier: GPL-2.0-or-later
// Generate only SI artwork candidates. Never modify a player directory.
import {createRequire} from 'node:module';
import {panels,panelArt} from './si-alpha-panels.mjs';
import {spells,spellArt,pageSlot,prismInks} from './si-spellbook.mjs';
import {join,resolve} from 'node:path';
import {existsSync,readFileSync,writeFileSync,mkdirSync,readdirSync,realpathSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {daylight,flex,layout,decodeFrame,fingerprint,indexedPng,colorPng,nearestPalette} from './pack-io.mjs';

const sharp=createRequire(import.meta.url)('sharp');
sharp.concurrency(1);
const [game,operation='audit']=process.argv.slice(2);
assert(game&&['audit','paint','test'].includes(operation),'Expected SI_DIRECTORY [audit|paint|test]');
const work=resolve('.hd-work/si-alpha1'),out=join(work,'candidate'),masters=join(work,'sources');
const packs=resolve('.hd-work/Ultima-VII-HD/packs');
const ref=join(packs,'serpent-isle'),bg=join(packs,'black-gate');
const read=(dir,name)=>readFileSync(join(dir,name));
const data=name=>read(join(game,'STATIC'),name);
const palette=daylight(data('PALETTES.FLX')),fallback=nearestPalette(palette);
const faces=data('FACES.VGA'),gumps=data('GUMPS.VGA'),paper=data('PAPERDOL.VGA');
const pointers=data('POINTERS.SHP'),bar=read('data','shortcutbar.vga');
const engine=read(join(packs,'..','data'),'exult.flx');
const hex=buf=>fingerprint(buf).toString(16);
const loadRows=(dir,file)=>{
    const lines=read(dir,file+'.txt').toString().trimEnd().split(/\r?\n/);
    assert.equal(lines[0],'exult-'+(dir===ref?'si':'bg')+'-'+file+'-4x-v1');
    return lines.slice(2).map(line=>line.split(/\s+/));
};
const frames=loadRows(ref,'faces'),controls=loadRows(ref,'controls'),jaw=loadRows(ref,'gumps');
const table=new Map([...frames.map(a=>['face',...a]),...controls,...jaw].map(
    ([kind,id,n,x,y,h])=>[kind+id+'_'+n,[+x,+y,h]]));
const companions=[
    [1,'655d58d1','Dupre'],[2,'e837343d','Shamino'],[3,'9dbc43d0','Iolo'],
    [149,'fc9832','Gwenno'],[207,'f50b3874','Karnax'],[211,'c0acd7dc','Thoxa']
];
function get(kind,id,n) {
    const src=kind==='face'?faces:kind==='doll'||kind==='paper'?paper:kind==='shortcut'?bar:
        ['exui','browser','badge','journal'].includes(kind)?engine:gumps;
    const f=decodeFrame(kind==='pointer'?pointers:flex(src,id),n,354),key=kind+id+'_'+n;
    assert.deepEqual(table.get(key),[f.left,f.above,hex(f.data)],key);
    return f;
}
function plane(png,channels=1){
    const i=png.indexOf('IDAT',33),stride=channels*png.readUInt32BE(16),height=png.readUInt32BE(20);
    const raw=inflateSync(png.subarray(i+4,i+4+png.readUInt32BE(i-4)));
    assert.equal(raw.length,(stride+1)*height);
    const pixels=Buffer.alloc(stride*height);
    for(let j=0;j<height;j++) {
        const off=j*(stride+1);
        assert.equal(raw[off],0);
        raw.copy(pixels,j*stride,off+1,off+1+stride);
    }
    return pixels;
}

// Review the original files in place. Avoid a second copy of the shared
// installation. Only the unregistered frames need their own thumbnails.
function review(portraits,ui,gaps,shapes){
    const folder=join(work,'proof');
    mkdirSync(folder,{recursive:true});
    const asset=key=>'../../Ultima-VII-HD/packs/serpent-isle/color/'+key+'.png';
    const tile=(url,label,detail,tag='')=>'<figure class="'+tag+'"><a href="'+url+'">'+
        '<img loading="lazy" src="'+url+'" alt="'+label+'"></a><figcaption>'+label+
        '<small>'+detail+'</small></figcaption></figure>';
    const regular=portraits.filter(p=>p[5]==='regular').map(([key,name,,,,,inks,repeat,candidate])=>
        tile(asset(key),name.replaceAll('_',' ')+' &middot; '+key.slice(4),
            [candidate,repeat&&'Matches '+repeat,inks&&'Palette '+inks].filter(Boolean).join(' / '),
            candidate?'paint':inks?'live':''));
    const unique=ui.filter(r=>r[5]==='SI').map(([key,,w,h,role])=>
        tile(asset(key),key,role+' &middot; '+w+' &times; '+h));
    const check=gaps.filter(r=>['single ink','high slots only','review in context'].includes(r[3])).map(
        ([,id,n,reason])=>{
            const f=decodeFrame(flex(shapes,id),n,354);
            const url='data:image/png;base64,'+indexedPng(f.w,f.h,f.pixels,palette).toString('base64');
            return tile(url,'shape'+id+'_'+n,reason,reason==='review in context'?'':'live');
        });
    const section=(anchor,title,subtitle,items)=>'<h2 id="'+anchor+'">'+title+' &middot; '+items.length+
        '</h2><p>'+subtitle+'</p><section>'+items.join('\n')+'</section>';
    writeFileSync(join(folder,'audit.html'),`<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Serpent Isle | Source review</title>
<style>
body{font:16px/1.5 system-ui,sans-serif;max-width:1350px;background:#14161c;color:#e4e9f4;margin:auto;padding:24px}
a,h1,h2{color:#ecc47a}h1,h2{font:normal 32px Georgia,serif;margin-top:1.5em}
nav{position:sticky;top:0;background:#14161cf7;padding:16px 0}nav a{margin-right:20px}
section{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
figure{margin:0;background:#21232c;border-bottom:3px solid #414755;text-align:center;padding:6px;font-size:13px}
small{display:block;color:#c0c6d2}.paint{border-color:#84bf8e}.live{border-color:#d1a254}
img{width:100%;height:150px;object-fit:contain}h2{scroll-margin-top:88px}#uncertain+p+section img{image-rendering:pixelated}
</style>
<nav><a href="index.html">Candidate</a><a href="#people">Faces</a><a href="#controls">Interface</a><a href="#uncertain">Unregistered</a></nav>
<h1>Source review &nbsp; / &nbsp; Serpent Isle</h1>
${section('people','Unified portraits','Green marks the six paintings in this pass. Amber marks frames using slots 224 to 254. Select a portrait to inspect the original unified PNG.',regular)}
${section('controls','SI interface','These registered assets have no exact match in the Black Gate pack. Conjure shares a frame with Black Gate and appears in the comparison gallery.',unique)}
${section('uncertain','Unregistered shapes','Raw indices shown in the daylight palette. Amber marks single-ink or high-slot frames. Check the game context before interpreting any of these as visible objects.',check)}`);
}

function audit() {
    const names=new Map([...read('content/sifixes/src/header/si','si_faces.uc').toString()
        .matchAll(/^\s*FACE_(\w+)\s*=\s*(\d+)/gm)].map(m=>[+m[2],m[1]]));
    const bgFrames=loadRows(bg,'faces'),shared=new Set(bgFrames.map(r=>r[4]));
    const seen=new Map(),summary={},portraitRows=[];
    const count=key=>summary[key]=(summary[key]??0)+1;
    for(let id=0;id<faces.readUInt32LE(84);id++) {
        if(!faces.readUInt32LE(132+8*id))continue;
        const shape=flex(faces,id);
        for(let n=0;n<layout(shape).count;n++) {
            const f=decodeFrame(shape,n,320);
            if(f.pixels.every(c=>c===255))continue;
            const key='face'+id+'_'+n,hash=hex(f.data);
            const live=[...new Set(f.pixels)].filter(c=>c>=224&&c<255).sort();
            const full=f.w===320,registered=table.has(key);
            const kind=full?(registered?'HD scene':'Classic scene'):'regular';
            count(kind);
            if(!full){
                assert(registered,key);
                if(live.length)count('regular with live ink');
                if(shared.has(hash))count('same BG fingerprint');
                if(seen.has(hash))count('repeat regular');
            }
            if(registered){
                get('face',id,n);
                const png=read(ref,key+'.png');
                assert.equal(png.readUInt32BE(16),f.w*8);
                assert.equal(png.readUInt32BE(20),f.h*8);
                if(!full) {
                    const indexed=plane(png),inks=new Set(f.pixels);
                    assert(indexed.every(c=>c===255||inks.has(c)),key+' new fallback colors');
                    const pixels=plane(read(join(ref,'color'),key+'.png'),4);
                    for(let j=0;j<indexed.length;j++)
                        assert.equal(pixels[j*4+3],indexed[j]===255?0:255,key);
                }
            }
            portraitRows.push([key,names.get(id)??'',hash,f.w,f.h,kind,live.join(','),seen.get(hash)??'',
                companions.some(c=>c[0]===id)&&n===0?'Alpha 1':'']);
            seen.set(hash,key);
        }
    }
    // Compare both the source fingerprint and the final registered sample
    // planes. An identical picture may have moved to a different SI slot.
    const assets=new Map();
    for(const [kind,id,n,,,hash] of [...loadRows(bg,'gumps'),...loadRows(bg,'controls')]){
        const key=kind+id+'_'+n;
        if(!assets.has(hash))assets.set(hash,[]);
        assets.get(hash).push(key);
    }
    const uiRows=[];
    for(const [kind,id,n,,,hash] of [...controls,...jaw]){
        const key=kind+id+'_'+n,file=key+'.png';
        const png=read(ref,file),color=read(join(ref,'color'),file);
        const match=assets.get(hash)?.find(k=>read(bg,k+'.png').equals(png)&&read(join(bg,'color'),k+'.png').equals(color));
        const role=kind==='gump'&&+id>=28&&+id<=35?'spell':
            kind==='gump'&&[56,57].includes(+id)?'Jawbone':kind;
        const how=match?'shared':'SI';
        const f=get(kind,+id,+n);
        for(const image of [png,color])assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[8*f.w,8*f.h],file);
        count(role+' '+how);
        uiRows.push([key,hash,png.readUInt32BE(16)/8,png.readUInt32BE(20)/8,role,how,match??'']);
    }
    assert.equal(summary.regular,175);
    assert.equal(summary['regular with live ink'],29);
    assert.equal(summary['repeat regular'],9);
    assert.equal(summary['HD scene'],4);
    assert.equal(summary['Classic scene'],2);
    assert.equal(uiRows.filter(r=>r[5]==='SI').length,268);
    assert.equal(controls.length,692);
    assert.equal(jaw.length,21);
    const report=(file,header,rows)=>writeFileSync(join(work,file+'.tsv'),
        header.split(' ').join('\t')+'\n'+rows.map(r=>r.join('\t')).join('\n')+'\n');
    report('faces','key identity hash w h kind live_inks repeats candidate',portraitRows);
    report('interface','key hash w h role source exact_BG_asset',uiRows);
    const gaps=read(ref,'gaps.tsv').toString().trimEnd().split(/\r?\n/).slice(1);
    const reasons=new Map([[159,'registration'],[198,'light mask'],[275,'trigger'],[399,'effect marker'],
        [621,'effect marker'],[639,'effect marker'],[486,'script container'],[607,'path marker']]);
    const shapes=data('SHAPES.VGA');
    const classified=gaps.map(line=>{
        const [archive,i,j,,,,,,tag]=line.split('\t'),id=+i,n=+j;
        let kind=archive==='FACES'?'fullscreen composite':archive==='SPRITES'&&id===35?'retail fragments':
            tag.startsWith('solid fill')?'solid fill':reasons.get(id);
        if(!kind&&[380,473,475,615].includes(id)&&n===0)kind='wall transform';
        if(!kind&&['905_3','531_7','279_2','390_7','928_2','924_3','905_10'].includes(i+'_'+j))kind='terrain cutaway';
        if(!kind&&archive==='SHAPES'){
            const slots=new Set(decodeFrame(flex(shapes,id),n,354).pixels);
            slots.delete(255);
            if([...slots].every(c=>c>=240))kind='high slots only';
            else if(slots.size===1)kind='single ink';
        }
        return [archive,id,n,kind??'review in context'];
    });
    assert.equal(classified.length,445);
    report('gaps','archive id frame classification',classified);
    review(portraitRows,uiRows,classified,shapes);
    console.log(summary);
    console.log('Gaps',classified.length,'for contextual review',classified.filter(r=>r[3]==='review in context').length);
}
mkdirSync(work,{recursive:true});
assert.equal(realpathSync(work),resolve(work));
if(operation==='audit')audit();

// For these six faces the alpha mask is the original SI oval. The
// registered SI samples pin every corner to the same position. Keep
// live or transformed portraits out of this opaque paint pipeline.
function register(key,f,rgba) {
    const width=f.w*8,height=f.h*8;
    assert.equal(rgba.length,width*height*4);
    const prism=key==='gump31_3';
    assert(prism||f.pixels.every(c=>c===255||c<224),key+' needs animated ink');
    const mask=plane(read(ref,key+'.png'));
    const indexed=Buffer.alloc(width*height,255);
    for(let k=0;k<indexed.length;k++) {
        const at=k*4;
        if(mask[k]===255)rgba.fill(0,at,at+4);
        else {
            assert.equal(rgba[at+3],255,key+' unpainted pixel');
            indexed[k]=fallback(rgba[at],rgba[at+1],rgba[at+2]);
        }
    }
    if(prism)prismInks(indexed,rgba);
    writeFileSync(join(out,key+'.png'),indexedPng(width,height,indexed,palette));
    writeFileSync(join(out,'color',key+'.png'),colorPng(width,height,rgba));
}
async function paint() {
    mkdirSync(join(out,'color'),{recursive:true});
    assert.equal(realpathSync(join(out,'color')),join(out,'color'));
    for(const [id,hash] of companions){
        const key='face'+id+'_0',f=get('face',id,0);
        assert.equal(hex(f.data),hash,key);
        assert.deepEqual([f.w,f.h],[67,75]);
        const painting=sharp(join(masters,key+'.png'));
        const {width,height}=await painting.metadata();
        assert(Math.abs(width/height-f.w/f.h)<.04,key+' wrong proportions');
        const rgba=await painting.resize(f.w*8,f.h*8,{fit:'fill'}).ensureAlpha().raw().toBuffer();
        register(key,f,rgba);
    }
    const book=read(join(ref,'color'),'gump38_0.png');
    assert.equal(hex(get('gump',38,0).data),'ce7b3ab5');
    for(const [i,entry] of spells.entries()){
        const id=28+i%8,n=i>>3,key='gump'+id+'_'+n;
        const f=get('gump',id,n);
        const h=i===50?15:16; // Mass Awaken starts one row below the usual origin.
        assert.deepEqual([f.w,f.h,f.left,f.above,hex(f.data)],[44,h,43,h-1,entry[4]],entry[0]);
        register(key,f,await spellArt(i,book));
    }
    for(const entry of panels){
        const [kind,id,n,hash,name,w,h]=entry;
        const f=get(kind,id,n);
        assert.deepEqual([f.w,f.h,hex(f.data)],[w,h,hash],name);
        register(kind+id+'_'+n,f,await panelArt(entry));
    }
    console.log(companions.length+' portraits, '+spells.length+' spells and '+panels.length+' controls built in '+out);
}
if(operation==='paint')await paint();

async function verify(){
    const records=[],files=new Set();
    const background=read(join(ref,'color'),'gump38_0.png');
    const paper=plane(background,4);
    let live=0;
    function inspect(kind,id,n,hash,description,slot){
        const key=kind+id+'_'+n,file=key+'.png';
        const f=get(kind,id,n);
        assert.equal(hex(f.data),hash,key);
        const a=read(out,file),b=read(join(out,'color'),file);
        const base=plane(read(ref,file));
        const ink=plane(a),rgba=plane(b,4),w=8*f.w,h=8*f.h;
        for(const [buf,format] of [[a,3],[b,6]])
            assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20),buf[25]],[w,h,format]);
        assert(!files.has(file));files.add(file);
        assert(!read(join(ref,'color'),file).equals(b),key+' unchanged');
        const colors=new Set();
        for(let k=0;k<w*h;k++){
            assert.equal(ink[k]===255,base[k]===255,key+' indexed mask');
            assert.equal(rgba[4*k+3],base[k]===255?0:255,key+' opacity');
            if(ink[k]===255)continue;
            if(ink[k]>=224)assert(key==='gump31_3'&&ink[k]<232,key+' stray cycle slot');
            else assert.equal(ink[k],fallback(rgba[4*k],rgba[4*k+1],rgba[4*k+2]),key+' indexed fallback');
            colors.add(rgba.readUInt32BE(k*4));
        }
        assert(colors.size>(kind==='face'?5000:kind==='pointer'?32:1000),key+' limited detail, '+colors.size);
        if(key==='gump48_0'){
            // Neither socket should inherit the two BG cycle lights.
            for(const [x,y] of [[64,24],[80,24]])for(let v=-12;v<12;v++)for(let u=-10;u<10;u++){
                const at=((8*y+v)*w+8*x+u)*4;
                assert(rgba[at]<100&&rgba[at+1]<100,key+' lit skull');
            }
        }
        if(slot){
            assert.deepEqual([slot.width,slot.height],[w,h]);
            // Leave enough untouched vellum for three five-pixel
            // digits, inter-character spacing, or the SI infinity glyph.
            for(let y=h-48;y<h;y++)for(let x=200;x<w;x++) {
                const dest=((slot.top+y)*1280+slot.left+x)*4;
                assert.equal(rgba.readUInt32BE((y*w+x)*4),paper.readUInt32BE(dest),key+' live count space');
            }
        }
        for(const [k,c] of f.pixels.entries())if(c>=224&&c!==255){
            const loc=(8*Math.floor(k/f.w)+4)*w+8*(k%f.w)+4;
            assert.equal(ink[loc],c,key+' live rune '+k);
            live++;
        }
        records.push([key,hash,description,w,h,hex(a),hex(b)].join('\t'));
    }
    for(const [id,hash,name] of companions)inspect('face',id,0,hash,name);
    for(const [i,entry] of spells.entries())inspect('gump',28+i%8,i>>3,entry[4],entry[0],pageSlot(i));
    for(const [kind,id,n,hash,name] of panels)inspect(kind,id,n,hash,name);
    assert.equal(live,42);
    assert.equal(files.size,84);
    for(const dir of [out,join(out,'color')])assert.deepEqual(new Set(readdirSync(dir).filter(n=>n.endsWith('.png'))),files);
    writeFileSync(join(work,'candidate.tsv'),'key\tsource\tname\twidth\theight\tindexed_fnv\tcolor_fnv\n'+records.join('\n')+'\n');
    console.log('Verified 84 registrations, 168 PNGs, exact masks and counters and '+live+' live rune centers.');
}
const canvas=(width,height)=>sharp({create:{width,height,channels:4,background:'#14161c'}});
async function proofs(){
    const preview=join(work,'proof');
    mkdirSync(preview,{recursive:true});
    const layers=[];
    for(const [i,[id]] of companions.entries()){
        const file='face'+id+'_0.png';
        for(const [row,folder] of [ref,out].entries()){
            const input=await sharp(join(folder,'color',file)).resize(268,300).png().toBuffer();
            layers.push({input,left:16+(i%3)*284,top:16+Math.floor(i/3)*636+row*308});
        }
    }
    await canvas(868,1268).composite(layers).png().toFile(join(preview,'portraits.png'));
    for(let n=0;n<9;n++){
        const compare=[];
        for(const [col,folder] of [ref,out].entries()){
            const plates=[];
            for(let j=0;j<8;j++){
                const {left,top}=pageSlot(n*8+j);
                plates.push({left,top,input:join(folder,'color','gump'+(28+j)+'_'+n+'.png')});
            }
            const book=await sharp(join(ref,'color','gump38_0.png')).composite(plates).png().toBuffer();
            compare.push({input:await sharp(book).resize(640).png().toBuffer(),left:col*640,top:0});
        }
        await canvas(1280,420).composite(compare).png().toFile(join(preview,'circle-'+(n+1)+'.png'));
    }
    const controls=[];
    for(const [i,[kind,id,n]] of panels.entries()){
        const file=kind+id+'_'+n+'.png';
        const small=i>=3;
        for(const [col,folder] of [ref,out].entries()){
            const input=await sharp(join(folder,'color',file)).resize(small?168:600,small?176:[290,215,335][i],
                {fit:'contain',background:'#14161c'}).png().toBuffer();
            const top=small?900:[0,310,545][i];
            const left=640*col+(small?40+190*(i-3):20);
            controls.push({input,left,top});
        }
    }
    await canvas(1280,1090).composite(controls).png().toFile(join(preview,'controls.png'));
    const hasScreens=['title','creation','loading','credits'].every(k=>existsSync(join(preview,k+'.png')));
    const front=hasScreens?`<h1 id="menu">Silver Seed</h1>
<p>Offline mockups for integration. The menu shows every unlockable entry. The Avatar is the current unified portrait.</p>
<img loading="lazy" src="title.png" alt="SI title and game options">
<img loading="lazy" src="creation.png" alt="Name and portrait options">
<h2>Loading</h2><p>The same blue vortex at steps 0, 24, 48 and 72. Progress is drawn separately at runtime.</p>
<img loading="lazy" src="loading.png" alt="Loading field in four palette phases">
<h2>Credit plates</h2><p>Artwork in the order requested by SI. The game supplies the scrolling text.</p>
<img loading="lazy" src="credits.png" alt="The four original credit illustrations in SI order">`:'';
    const auditLink=existsSync(join(preview,'audit.html'))?'<a href="audit.html">Source review</a>':'';
    const views=Array.from({length:9},(_,i)=>'<h2>Circle '+(i+1)+'</h2><img src="circle-'+(i+1)+'.png" alt="Circle '+(i+1)+' spell comparison">').join('\n');
    writeFileSync(join(preview,'index.html'),`<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Serpent Isle | Alpha 1</title><style>body{color:#ecd7ab;background:#14161c;margin:3em auto;padding:0 3vw;max-width:1280px;text-align:center;font:18px/1.6 Georgia,serif}
h1,h2{font-weight:normal}h2{margin-top:2em}img{max-width:100%;height:auto}p{color:#e4e9f4}a{color:#ecc47a}</style>
<h1>Serpent Isle &nbsp; / &nbsp; Alpha 1</h1>
<nav><a href="#panels">Interface</a> &nbsp; <a href="#book">Spellbook</a> &nbsp; ${hasScreens?'<a href="#menu">Silver Seed</a> &nbsp; ':''}${auditLink}</nav>
<p>Unified portraits above, new paintings below each group.</p>
<img src="portraits.png" alt="Dupre, Shamino, Iolo, Gwenno, Karnax and Thoxa">
<h1 id="panels">Reading, inventory and combat</h1>
<p>Unified on the left, candidate on the right. The book, brass plaque and body retain the original areas for text and items.</p>
<img loading="lazy" src="controls.png" alt="Reading panels, container, peace and combat buttons and cursor">
<h1 id="book">Nine circles</h1>
<p>Unified on the left, candidate on the right. These are offline composites. The game supplies the counters, bookmarks and page controls.</p>
${views}
${front}`);
}
if(operation==='test'){
    await verify();
    await proofs();
}
