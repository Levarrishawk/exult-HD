// SPDX-License-Identifier: GPL-2.0-or-later
// Import the local manuscript paintings and register each spell as its
// original button. Learned spells, circles and quantities are live in Exult.
import {sharp,sheets,fit} from './import-plates.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeFrame,flex,fingerprint} from './pack-io.mjs';

const [dir,dest,game]=process.argv.slice(2);
assert(dir&&dest&&game,'Expected MASTERS SAMPLES BG_DIRECTORY');
mkdirSync(dest,{recursive:true});
const sheet=sheets(dir);
const gumps=readFileSync(join(game,'STATIC','GUMPS.VGA'));
const frame=(id,n=0)=>decodeFrame(flex(gumps,id),n);
function save(id,n,rgba){
    const f=frame(id,n);
    assert.equal(rgba.length,4*f.w*f.h*64);
    const key='gump'+id+'_'+n+'-'+fingerprint(f.data).toString(16);
    writeFileSync(join(dest,key+'.rgba'),rgba);
}
const blank=(width,height)=>sharp({create:{width,height,channels:4,background:'#00000000'}});
const crop=(left,top,width,height)=>({left,top,width,height});

// The endpapers extend under the checkmark and the two brass fastenings
// sit beyond the fore edges. Keep the central fold between x=81 and x=93.
// Extend the velvet hem beneath both bookmark tabs, including the two
// logical rows where the original ribbon projects above the binding.
const book=await fit(await sheet('book',1548,1016),
    [[10,0],[255,27],[360,35],[817,83],[845,87],[874,91],[1326,139],[1434,148],[1547,160]],
    [[0,0],[145,13],[197,18],[452,50],[531,53],[883,94],[988,105]]);
save(43,0,await book.clone().raw().toBuffer());
const page=await sheet('turn',1280,1229);
const turns=[
    [4,14,327,594,1,3,50,89],[783,9,165,601,25,2,26,89],
    [223,608,215,613,37,1,30,90],[903,631,364,585,45,6,50,86]
];
for(const [i,[x,y,w,h,l,t,dw,dh]] of turns.entries()){
    const input=await page.clone().extract(crop(x,y,w,h)).resize(dw*8,dh*8,{fit:'fill'}).png().toBuffer();
    const layer=blank(96*8,92*8).composite([{input,left:l*8,top:t*8}]);
    save(41,i,await layer.raw().toBuffer());
}
const ribbon=await sheet('silk',1133,1388);
// One continuous piece of silk. The ruby stays aligned with the selected
// row and the short tab means the bookmark is on a different spread.
for(let n=0;n<5;n++){
    const layers=[];
    if(n){
        const len=15+16*(n-1);
        const body=await ribbon.clone().extract(crop(724,6,139,1088)).resize(34,63*8,{fit:'fill'}).png().toBuffer();
        layers.push({input:await sharp(body).extract(crop(0,0,34,len*8)).png().toBuffer(),left:16,top:0});
        const input=await ribbon.clone().extract(crop(719,1093,150,282)).resize(39,16*8,{fit:'fill'}).png().toBuffer();
        layers.push({input,left:15,top:len*8});
    }else{
        const input=await ribbon.clone().extract(crop(19,4,116,74)).resize(54,32,{fit:'fill'}).png().toBuffer();
        layers.push({input,left:5,top:0});
    }
    save(42,n,await blank(64,632).composite(layers).raw().toBuffer());
}
// Two turned corners over the printed border, left and right.
for(const side of [0,1]){
    const svg='<svg width="56" height="56" xmlns="http://www.w3.org/2000/svg"><defs>'+
        '<linearGradient id="fold" x2=".6" y2=".6"><stop stop-color="#5b2712"/>'+
        '<stop offset=".57" stop-color="#ab6228"/><stop offset=".7" stop-color="#ffe5a2"/>'+
        '<stop offset=".85" stop-color="#fff6d6"/><stop offset="1" stop-color="#a65c20"/></linearGradient></defs>'+
        '<path d="M0 54Q9 13 0 0H55Q26 34 0 54" fill="#593515"/>'+
        '<path d="M1 51Q25 38 53 1Q43 7 1 1Z" fill="url(#fold)" stroke="#84471e" stroke-width="2"/></svg>';
    const corner=sharp(Buffer.from(svg));
    if(side)corner.flop();
    save(44+side,0,await corner.raw().toBuffer());
}

// Indices are in engine order, four spells on the left then four on the
// right. The letter keys below identify strokes on the original plates,
// not a second string of English text. Some plates have no runic caption.
const spells=[
    ['Awaken','AZ','o',48],
    ['Weather','RH','b',0],
    ['Douse','AF','b',1],
    ['Fireworks','BO','r',2],
    ['Glimmer','BL','u',3],
    ['Help','KH','g',4],
    ['Ignite','IF','k',5],
    ['Thunder','VK','b',6],
    ['Create Food','IMY','g',7],
    ['Cure','AN','b',8],
    ['Detect Trap','WJ','g',9],
    ['Great Douse','VAF','k',10],
    ['Great Ignite','VIF','o',11],
    ['Light','IL','k',12],
    ['Locate','IW','k',13],
    ['Awaken All','VAZ','o',14],
    ['Destroy Trap','AJ','g',15],
    ['Enchant','OY','g',16],
    ['Fire Blast','VF','r',17],
    ['Great Light','VL','k',18],
    ['Mass Cure','VAN','r',19],
    ['Protection','US','o',20],
    ['Telekinesis','OPY','p',21],
    ['Wizard Eye','POW','b',22],
    ['Curse','DS','r',23],
    ['Heal','M','k',24],
    ['Swarm','KBX','g',25],
    ['Protect All','VUS','o',26],
    ['Paralyze','AP','p',27],
    ['Peer','VW','k',28],
    ['Poison','IN','g',29],
    ['Sleep','IZ','b',30],
    ['Conjure','KX','p',31],
    ['Lightning','OG','b',32],
    ['Mark','KPY','p',33],
    ['Mass Curse','ADS','r',34],
    ['Recall','KWC','k',49],
    ['Reveal','EP','k',35],
    ['Seance','KWK','b',50],
    ['Unlock Magic','WO','r',36],
    ['Charm','AXE','b',37],
    ['Dance','PX','p',38],
    ['Dispel Field','AG','g',39],
    ['Explosion','VFH','r',51],
    ['Great Heal','VM','k',52],
    ['Invisibility','SL','u',53],
    ['Fire Field','IFG','r',40],
    ['Mass Sleep','VZ','b',54],
    ['Cause Fear','QW','g',41],
    ['Clone','IQX','r',55],
    ['Fire Ring','KFG','r',42],
    ['Flame Strike','VFG','r',56],
    ['Magic Storm','VOH','p',43],
    ['Poison Field','ING','g',57],
    ['Sleep Field','IZG','b',58],
    ['Tremor','VPY','k',59],
    ['Create Gold','RY','o',44],
    ['Death Bolt','CP','p',45],
    ['Delayed Blast','TVF','g',60],
    ['Energy Field','ISG','b',61],
    ['Energy Mist','IHGY','b',62],
    ['Mass Charm','VAXE','o',63],
    ['Mass Might','IVP','r',64],
    ['Restoration','VM','o',65],
    ['Armageddon','--','k',66],
    ['Death Vortex','VCH','p',67],
    ['Mass Death','VC','p',68],
    ['Invisible All','VSL','u',69],
    ['Resurrect','IMC','k',46],
    ['Summon','--','r',47],
    ['Swordstrike','IJPY','b',70],
    ['Time Stop','AT','b',71]
];
const ink={k:'#472912',o:'#bd510d',p:'#7e236e',r:'#b71f1e',b:'#244199',g:'#386220',u:'#826c61'};
// Quill paths transcribed from the angular spell glyphs. Keep their
// distinctive forked arms, sloping crossbars and unequal stem widths.
const strokes={
    A:'M0 6V0L3 2M0 3L3 5',B:'M0 6V0L3 1.5L0 3L3 4.5L0 6',
    C:'M0 0V6M0 3L4 6',D:'M0 6V0L4 4V0L0 4',E:'M0 0V6M4 0V6M0 0L2 2L4 0',
    F:'M0 6V0M0 2L3 0M0 4L4 1',G:'M0 0L4 6M4 0L0 6',H:'M0 6V0L3 2L0 4',
    I:'M0 0V6',J:'M2 0V6M2 1L4 3L2 5L0 3Z',K:'M0 0V6M0 3H2L4 6',
    L:'M0 6V0L3 2',M:'M0 6V0L4 3V0L0 3M4 0V6',
    N:'M2 0V6M0 2L4 4',O:'M0 0V6L4 2M0 3L3 0',P:'M0 0V6M0 3L4 0M0 3L4 6',
    Q:'M0 6L2 0L4 6',R:'M0 6V0L3 2L0 3L4 6',S:'M0 0V6M0 4L4 1V6',
    T:'M2 6V0M0 2L2 0L4 2',U:'M0 6V0L4 2V6',V:'M0 6L2 0L4 6',
    W:'M0 6V0L4 2V0M0 3L4 5V6M4 2V5',X:'M0 0L4 6M0 6L4 0',
    Y:'M0 6V0L4 2V6M0 3L2 4V6M0 3L4 2',Z:'M2 6V0M0 0L2 3L4 0'
};
function runes(letters,color){
    let paths='',x=0;
    for(const ch of letters){
        const width=ch==='I'?0:ch==='L'||ch==='A'||ch==='B'?3:4;
        paths+='<path transform="translate('+x+' 0)" d="'+strokes[ch]+'"/>';
        x+=width+2.6;
    }
    const w=x-2.6,scale=Math.min(6.8,125/w);
    return '<g transform="translate('+(158-scale*w/2)+' 67) scale('+scale+' 7.3)" '+
        'stroke="'+ink[color]+'" stroke-width=".91" stroke-linejoin="miter" stroke-linecap="square" fill="none">'+paths+'</g>';
}
// The individual miniature is transparent. Remove the faint colored wash
// in the gutters before downsampling the pigment onto the paper.
const paintings=await Promise.all([0,1,2,3].map(i=>sheet('ink'+i,i===3?1024:1254,i===3?1536:1254)));
async function miniature(index){
    const group=Math.min(3,index>>4),pos=index-group*16,size=group===3?256:313.5;
    const left=Math.round(pos%4*size),top=Math.round(Math.floor(pos/4)*size);
    const box=crop(left,top,Math.floor(size),Math.floor(size));
    const data=await paintings[group].clone().extract(box).raw().toBuffer();
    for(let i=3;i<data.length;i+=4)if(data[i]<60)data[i]=0;
    // A tip of the neighbouring dragon touches the ankh's atlas cell.
    if(index===46)for(let y=0;y<box.height;y++)data.fill(0,4*(y*box.width+282),4*(y+1)*box.width);
    return sharp(data,{raw:{width:box.width,height:box.height,channels:4}})
        .resize(91,76,{fit:'contain',background:'#00000000'}).png().toBuffer();
}
async function title(name){
    const text='<svg width="860" height="94"><text x="6" y="72" font-family="Georgia" '+
        'font-weight="bold" font-size="65" fill="#301c12"><tspan fill="#942517" font-size="77">'+
        name[0]+'</tspan>'+name.slice(1)+'</text></svg>';
    const img=await sharp(Buffer.from(text)).trim({threshold:4}).png().toBuffer();
    const {width,height}=await sharp(img).metadata();
    const w=Math.min(342,Math.round(width*.73)),h=Math.round(height*.73);
    return {input:await sharp(img).resize(w,h,{fit:'fill'}).png().toBuffer(),left:6,top:4};
}
function penwork(i,letters,color){
    // Fine strokes stand in for the tiny lines of writing on the VGA spells.
    // Keep x=32..43 free below y=11 for the in-game counters.
    let lines='';
    for(let n=0;n<3;n++){
        const y=69+15*n,end=n<1?337:247;
        for(let x=letters==='--'?94:231;x<end;x+=7){
            const v=(x*17+n*31+i*23+x*n)%13;
            if(v>1)lines+='M'+x+' '+(y-v%2)+'l3 -'+(v%6+3)+' -1 '+(v%6+2)+' 5 -2';
        }
    }
    return Buffer.from('<svg width="352" height="128"><path d="M3 125H346" stroke="#ab7035" stroke-width="1.8" opacity=".52"/>'+
        '<path d="'+lines+'" stroke="#875836" opacity=".78" stroke-width="1.9" fill="none"/>'+
        (letters==='--'?'':runes(letters,color))+'</svg>');
}
assert.equal(new Set(spells.map(s=>s[3])).size,72);
for(const [i,[name,letters,color,index]] of spells.entries()){
    const x=i%8<4?37:93,y=28+16*(i%4);
    const paper=book.clone().extract(crop(x*8,y*8,352,128));
    const layers=[{input:penwork(i,letters,color),left:0,top:0},
        {input:await miniature(index),left:0,top:49},await title(name)];
    save(33+i%8,Math.floor(i/8),await paper.composite(layers).raw().toBuffer());
}

// The game measures and paints the current circle and reagent counts
// with font 5. Match its original advance, baseline and RLE checksum.
const font=flex(readFileSync(new URL('../../data/fonts_original.vga',import.meta.url)),5);
const rows=['exult-bg-spell-font-4x-v1'];
for(const ch of '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'){
    const code=ch.charCodeAt(0),src=decodeFrame(font,code);
    assert.deepEqual([src.left,src.above,src.h],[0,4,6],ch);
    const svg='<svg width="128" height="100"><text x="5" y="75" font-family="Cambria" font-weight="bold" font-size="80">'+ch+'</text></svg>';
    const glyph=await sharp(Buffer.from(svg)).trim({threshold:4}).png().toBuffer();
    const low=ch>='a'&&ch<='z'&&!'bdfhijklt'.includes(ch);
    const drop='gjpqy'.includes(ch);
    const height=(low?26:35)+(drop?7:0),width=src.w*8-5;
    const coverage=await sharp(glyph).resize(width,height,{fit:'fill'}).extractChannel(3).raw().toBuffer();
    const bits=Buffer.alloc(src.w*48);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        if(coverage[y*width+x]>=100)bits[(y+(low?13:4))*src.w+((x+2)>>3)]|=128>>((x+2)%8);
    }
    assert(bits.some(Boolean),ch);
    rows.push([code,src.w,fingerprint(src.data).toString(16),bits.toString('hex')].join(' '));
}
writeFileSync(join(dest,'spell-font.txt'),rows.join('\n')+'\n');
console.log('Registered 84 spellbook frames and',rows.length-1,'live glyphs.');

