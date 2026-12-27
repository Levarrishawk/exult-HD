// SPDX-License-Identifier: GPL-2.0-or-later
// Assemble the original Black Gate inventory illustrations. These frames
// have a built-in figure, unlike the separate paperdoll background.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {sharp,sheets,fit} from './import-plates.mjs';
import {daylight,decodeFrame,flex,fingerprint} from './pack-io.mjs';

const [game,dir,dest]=process.argv.slice(2);
assert(game&&dir&&dest,'Usage: node tools/hd/import-classic-inventory.mjs GAME_DIRECTORY MASTERS SAMPLES');
const read=name=>readFileSync(join(game,'STATIC',name));
const archive=read('GUMPS.VGA'),pal=daylight(read('PALETTES.FLX'));
const master=sheets(dir);
const figures=await Promise.all([master('company0',1024,1536),master('company1',1024,1536),master('company2',1727,911)]);
// Shape, BG fingerprint, plate, inclusive crop, top and foot line.
// 64 is not an inventory. Keep Spark's shorter stature and raised feet.
const poses=[
    [57,'740d4268',0, 72,  8, 450, 762, 8,113], // Avatar
    [58,'1de12675',0,588, 20, 936, 763, 8,113], // Avatar
    [59,'f20f8634',0, 78,766, 465,1529, 8,113], // Iolo
    [60,'e4f42d20',0,614,805, 930,1529,15,105], // Spark
    [61,'aa5a93f6',1, 91, 14, 442, 770, 8,113], // Shamino
    [62,'cd0db5b9',1,568, 13, 942, 770, 8,113], // Dupre
    [63,'c60dcb86',1, 73,774, 454,1531, 7,113], // Jaana
    [65,'fc28cfb8',1,569,773, 936,1532, 7,113], // Sentri
    [66,'8baa2c19',2, 84, 16, 476, 907, 8,113], // Julia
    [67,'4e0beea2',2,641, 16,1055, 906, 8,113], // Katrina
    [68,'6619958f',2,1207, 5,1647, 906, 6,113]  // Tseramed
];
const raw={width:133*8,height:136*8,channels:4};
const frame=sheets(fileURLToPath(new URL('../../.hd-work/inventory/masters/',import.meta.url)));
const leather=await fit(await frame('panel',1205,1306),
    [[15,0],[227,25],[1165,130],[1188,133]],[[8,0],[935,96],[1233,131],[1297,136]]);
const ground=await leather.raw().toBuffer();

// Actor_gump covers the unused hand or finger lead with frame 0 or 1
// of shape 48. Even the antialiased edges have to fit inside those cells.
const covers=[55,70].map((sy,n)=>{
    const {w,pixels}=decodeFrame(flex(archive,48),n);
    let cells='';
    pixels.forEach((v,k)=>{
        if(v===255)return;
        const x=36+k%w,y=sy+Math.floor(k/w);
        cells+='M'+x+' '+y+'h1v1h-1Z';
        // The game paints a flat brown patch here. Feather the surrounding
        // leather toward that same palette color to avoid a ghost line.
        for(let j=-24;j<32;j++)for(let i=-24;i<32;i++){
            const a=Math.max(0,1-Math.hypot(i-3.5,j-3.5)/28)**2;
            const p=4*((y*8+j)*raw.width+x*8+i);
            for(let c=0;c<3;c++)ground[p+c]=Math.round(ground[p+c]*(1-a)+pal[3*v+c]*a);
        }
    });
    return cells;
}).join('');
function engraving(child){
    const path=[
        child?'M39.5 10.5H54.5L66 22':'M39.5 10.5H57.5L63 16',
        'M113.5 10.5H88L86 12.5',child?'M39.5 24.5H62L69 31.5':'M39.5 24.5H68',
        'M113.5 24.5H90','M39.5 37.5H59','M113.5 37.5H106.5L94 50',
        'M113.5 55.5H108L104 59H96','M113.5 70.5H104L101 67.5',
        'M113.5 85.5H103L97.5 83V77.5H90',
        child?'M74 97.5H65V100M79 97.5H88V100':'M74 97.5H70L65.5 102M79 97.5H83L88 102.5'
    ].join(' ');
    const dots=[10.5,24.5,37.5,55.5,70.5,85.5].flatMap(y=>
        (y>=55?[116.5]:[36.5,116.5]).map(x=>[x,y]));
    dots.push([76.5,97.5]);
    const marks=dots.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r=".92"/>').join('');
    const words='<text x="79" y="118.7">CARRYING</text><text x="79" y="132.2">STONES</text>';
    return Buffer.from('<svg width="1064" height="1088" viewBox="0 0 133 136" xmlns="http://www.w3.org/2000/svg">'+
        '<defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#ce9b53"/><stop offset=".3" stop-color="#ffe8ad"/><stop offset=".8" stop-color="#f4cf8d"/><stop offset="1" stop-color="#b47a38"/></linearGradient></defs>'+
        '<g fill="none" stroke-linejoin="round"><path d="'+path+'" stroke="#241722" stroke-width="1.42"/>'+
        '<path d="'+path+'" stroke="#5059da" stroke-width=".97"/>'+
        '<path d="'+path+'" stroke="#a1c2ff" stroke-width=".29" transform="translate(0 -.23)"/></g>'+
        '<g fill="#595de6" stroke="#e2bd70" stroke-width=".29">'+marks+'</g>'+
        '<clipPath id="offhand"><path d="'+covers+'"/></clipPath>'+
        '<g clip-path="url(#offhand)" fill="#555de5">'+
        '<path d="M36 55h14v16H36Z"/>'+
        '<path d="M39 55.2H46.6L50 58.6M39 70.2H50" fill="none" stroke="#a1c2ff" stroke-width=".33"/>'+
        '<g stroke="#f4d485" stroke-width=".18"><circle cx="36.5" cy="55.5" r=".42"/><circle cx="36.5" cy="70.5" r=".42"/></g></g>'+
        '<rect x="52.5" y="119.6" width="53" height="8.2" rx="2" fill="url(#paper)" stroke="#311704" stroke-width=".55"/>'+
        '<path d="M59 130.2L62 127.8H96L99 130.2L96 133H62Z" fill="#482002" stroke="#d39b40" stroke-width=".3"/>'+
        '<g text-anchor="middle" font-family="Georgia" font-size="5" font-weight="bold" letter-spacing=".35">'+
        '<g transform="translate(.2 .33)" fill="#1c0802" stroke="#361401" stroke-width=".55">'+words+'</g>'+
        '<g fill="#ffe2a2">'+words+'</g></g></svg>');
}

mkdirSync(dest,{recursive:true});
for(const [id,hash,i,l,t,r,b,top,feet] of poses){
    const {data,w,h,left,above,pixels}=decodeFrame(flex(archive,id),0);
    assert.deepEqual([w,h,left,above,fingerprint(data).toString(16)],[133,136,0,0,hash],'Unsupported inventory '+id);
    const panel=Buffer.from(ground);
    const tab=3*pixels[110*w+9];
    for(let p=0;p<panel.length;p+=4){
        const x=(p/4%raw.width)>>3;
        if(x>=25&&x<130)continue;
        // Keep the party member's stone color and the painted marble veins.
        const light=Math.pow((panel[p]*.3+panel[p+1]*.5+panel[p+2]*.2)/68,.75);
        for(let j=0;j<3;j++)panel[p+j]=Math.min(255,pal[tab+j]*light+Math.max(0,light-1.2)*18);
    }
    const height=8*(feet-top),width=Math.round(height*(r-l+1)/(b-t+1));
    const image=await figures[i].clone().extract({left:l,top:t,width:r-l+1,height:b-t+1})
        .resize(width,height,{fit:'fill'}).png().toBuffer();
    const shadow=await sharp(image).extend({top:20,bottom:20,left:20,right:20,background:'#00000000'})
        .linear([0,0,0,.76],[0,0,0,0]).blur(7).png().toBuffer();
    const origin=Math.round(77.5*8-width/2);
    const rgba=await sharp(panel,{raw}).composite([
        {input:engraving(id===60),left:0,top:0},
        {input:shadow,left:origin-14,top:top*8-11},
        {input:image,left:origin,top:top*8}
    ]).raw().toBuffer();
    // Match even the small cutout on the female Avatar's frame. The
    // renderer and all hit testing continue to use the original RLE.
    for(let y=0;y<raw.height;y++)for(let x=0;x<raw.width;x++){
        const p=4*(y*raw.width+x);
        if(pixels[(y>>3)*w+(x>>3)]===255)rgba.fill(0,p,p+4);
        else if(rgba[p+3]<255){
            for(let j=0;j<3;j++)rgba[p+j]=Math.round(28+(rgba[p+j]-28)*rgba[p+3]/255);
            rgba[p+3]=255;
        }
    }
    writeFileSync(join(dest,'gump'+id+'_0-'+hash+'.rgba'),rgba);
}
console.log('Imported '+poses.length+' classic party illustrations.');

