// SPDX-License-Identifier: GPL-2.0-or-later
// Original SI spell order. Columns are slot, row is circle minus one.
// Bind the art to the retail GUMPS.VGA fingerprints. Keys describe the
// printed runes, which can differ from the spoken incantations. Keep
// those differences (see content/sifixes/Readme.txt). Numeric miniature
// IDs refer to the BG manuscript masters. Named motifs are drawn here.
import {join} from 'node:path';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
export const spells=[
    // Circle 1
    ["Create Food","IMY","g",7,'4dd64caa'],
    ["Cure","AN","b",8,'bb9d5faa'],
    ["Detect Trap","WJ","g",9,'e84a89d7'],
    ["Great Douse","VAF","k",10,'e5d1d792'],
    ["Great Ignite","VIF","o",11,'3d754d6c'],
    ["Light","IL","k",12,'8b443744'],
    ["Locate","IW","k",13,'baae0627'],
    ["Telekinesis","OPY","p",21,'c71137bd'],
    // Circle 2
    ["Awaken","AZ","o",48,'7bdfe321'],
    ["Destroy Trap","AJ","g",15,'c029fc82'],
    ["False Coin","RY","o","falseCoin",'f58e9243'],
    ["Cold Blast","VF","b","iceBlast",'1bca9ccb'],
    ["Great Light","VL","k",18,'21d68d65'],
    ["Heal","M","k",24,'8f45d618'],
    ["Mass Cure","VAN","r",19,'6056127f'],
    ["Protection","US","o",20,'18ed407f'],
    // Circle 3
    ["Chill","RFM","b","flake",'4c4a35f7'],
    ["Curse","DS","r",23,'2708e9a5'],
    ["Enchant Missiles","OY","g",16,'f7b85753'],
    ["Columna's Intuition","WJN","r","insight",'a6173635'],
    ["Protect All","VUS","o",26,'f05fbd85'],
    ["Paralyze","VP","p",27,'615bc94a'],
    ["Sleep","IZ","b",30,'3e2c256e'],
    ["Translation","RW","o","scroll",'d67bf32d'],
    // Circle 4
    ["Blink","RP","k","blink",'3ca195a6'],
    ["Deter","AXJ","k","cat",'8aa72575'],
    ["Flash","IVL","b","flash",'dbffce5'],
    ["Create Soul Prism","AME","b","prism",'f344f797'],
    ["Mass Curse","VDS","r",34,'f7e79859'],
    ["Reveal","WQ","k",35,'f6dc8096'],
    ["Transcribe","ROW","p","quill",'98a6c316'],
    ["Unlock Magic","EP","r",36,'24bddc8'],
    // Circle 5
    ["Conjure","KX","p",31,'f228b265'],
    ["Dispel Field","AG","g",39,'55d2bed9'],
    ["Explosion","VFP","r",51,'4dc4710c'],
    ["Great Heal","VM","k",52,'287fe28c'],
    ["Invisibility","SL","u",53,'2f17726e'],
    ["Mass Sleep","VZ","b",54,'c2367ec9'],
    ["Summon Shade","KWC","p","shade",'28c0f6f0'],
    ["Erstam's Surprise","UVG","k","surprise",'ce8332da'],
    // Circle 6
    ["Betray","AXE","r","daggers",'9bd0261'],
    ["Dispel Illusion","AQ","k","mask",'5511b2b2'],
    ["Cause Fear","QW","g",41,'3f1d5d69'],
    ["Fire Field","IFG","r",40,'3ca07498'],
    ["Fire Ring","KFG","r",42,'edfa870a'],
    ["Cold Strike","VIFG","b","frostBolt",'55303c25'],
    ["Create Ammo","IHS","k","arrows",'2369c816'],
    ["Create Automaton","IOX","b","automaton",'4bcfb181'],
    // Circle 7
    ["Energy Field","ISG","b",61,'3fa7c63f'],
    ["Energy Mist","IHGY","b",62,'827b7409'],
    ["Mass Awaken","VAZ","o",14,'953345e6'],
    ["Mass Might","IVP","r",64,'fe63a0de'],
    ["Poison Mist","IHN","g","vapor",'bf4edb68'],
    ["Restoration","VM","o",65,'5f2f926c'],
    ["Vibrate","AUM","r","tremor",'7efa645b'],
    ["Lightning","OG","b",32,'104522b8'],
    // Circle 8
    ["Create Ice","IF","b","ice",'655aa0c3'],
    ["Mind Blast","CP","r","mind",'d5172ca3'],
    ["Delayed Blast","TVF","g",60,'56907a93'],
    ["Fetch","PN","o","claw",'bbe3b80e'],
    ["Invoke Snow Serpent","KFX","b","snowSerpent",'bd61146f'],
    ["Serpent Bond","KFXE","k","bond",'a667adef'],
    ["Fire Snake","KS","r","fireSnake",'c2f9a8e8'],
    ["Swordstrike","ILPN","k",70,'6a0fc2a4'],
    // Circle 9
    ["Death Vortex","VCH","p",67,'f545f0cc'],
    ["Mass Death","VC","p",68,'8a77749f'],
    ["Invisible All","VSL","u",69,'ade97d51'],
    ["Spiral Missile","UVJN","g","spiral",'e0550cbe'],
    ["Stop Storm","AH","b","calm",'c02d8437'],
    ["Summon","KVX","r",47,'4dbb4ead'],
    ["Time Stop","AT","k",71,'db814094'],
    ["Imbalance","KVAG","r","imbalance",'47935c1c'],
];

// Match the scale, pigment and quill alphabet of import-spellbook.mjs.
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
    const w=x-2.6,scale=Math.min(6.8,87/w);
    return '<g transform="translate('+(145-scale*w/2)+' 67) scale('+scale+' 7.3)" '+
        'stroke="'+ink[color]+'" stroke-width=".91" stroke-linejoin="miter" stroke-linecap="square" fill="none">'+paths+'</g>';
}

async function title(name){
    const text='<svg width="860" height="94"><text x="6" y="72" font-family="Georgia" '+
        'font-weight="bold" font-size="65" fill="#301c12"><tspan fill="#942517" font-size="77">'+
        name[0]+'</tspan>'+name.slice(1)+'</text></svg>';
    const img=await sharp(Buffer.from(text)).trim({threshold:4}).png().toBuffer();
    const {width,height}=await sharp(img).metadata();
    const w=Math.min(342,Math.round(width*.73)),h=Math.min(52,Math.round(height*.73));
    return {input:await sharp(img).resize(w,h,{fit:'fill'}).png().toBuffer(),left:6,top:4};
}
function penwork(i,letters,color){
    // Fine strokes stand in for the tiny lines of writing on the VGA spells.
    // Keep x=25..43 free from y=10 for the in-game counters.
    let lines='';
    for(let x=204;x<337;x+=7){
        const v=(x*17+i*23)%13;
        if(v>1)lines+='M'+x+' '+(69-v%2)+'l3 -'+(v%6+3)+' -1 '+(v%6+2)+' 5 -2';
    }
    return Buffer.from('<svg width="352" height="128"><path d="M3 125H195" stroke="#ab7035" stroke-width="1.8" opacity=".52"/>'+
        '<path d="'+lines+'" stroke="#875836" opacity=".78" stroke-width="1.9" fill="none"/>'+
        (letters?runes(letters,color):'')+'</svg>');
}


// SI-specific miniatures on a 96 x 80 manuscript grid. The pigments
// have illuminated raised edges and a darker pen stroke at the fold.
const pen='#482817';
const paint=(d,c='none',line=pen,lw=2.3)=>
    '<path d="'+d+'" fill="'+c+'" stroke="'+line+'" stroke-width="'+lw+'"/>';
const ring=(x,y,r,c,line=pen,lw=2.3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+
    '" fill="'+c+'" stroke="'+line+'" stroke-width="'+lw+'"/>';
const turn=(angle,s,x=48,y=40)=>'<g transform="rotate('+angle+' '+x+' '+y+')">'+s+'</g>';
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const star=(x,y,r,c)=>paint('M'+x+' '+(y-r)+'l'+r*.22+' '+r*.8+' '+r*.78+' '+r*.2+' -'+r*.78+' '+r*.2+
    ' -'+r*.22+' '+r*.8+' -'+r*.22+' -'+r*.8+' -'+r*.78+' -'+r*.2+' '+r*.78+' -'+r*.2+'Z',c,pen,1.3);
const gold='url(#gold)',ice='url(#ice)',violet='url(#violet)',fire='url(#fire)',metal='url(#metal)',green='url(#green)';
const gradient=(id,stops)=>'<linearGradient id="'+id+'" x1=".2" y1="0" x2=".75" y2="1">'+
    stops.split(' ').map((v,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+v+'"/>').join('')+'</linearGradient>';
const defs='<defs>'+gradient('gold','774112 f7b326 fff4ae e59919 833c0a')+
    gradient('ice','173160 379de0 d9ffff 83b1f6 243690')+gradient('metal','35262b 868490 e1d9cc 888595 41333c')+
    gradient('violet','34185b 8660be f5d4ff 9341ad 471b54')+gradient('fire','a12214 ff8917 fffe87 ee5c13 a91409')+
    gradient('green','254c17 77a52d def48a 839e45 313911')+'</defs>';
function motif(name) {
    const sun=repeat(12,i=>turn(30*i,paint('M48 5L51 21H45Z',gold,pen,1.35)));
    const eye=paint('M9 40Q48 3 87 40Q48 77 9 40Z','#fff8d2')+
        ring(48,40,15,ice)+ring(48,40,8,'#26191c')+ring(43,34,3,'#fff','none');
    const snow=repeat(6,i=>turn(i*60,paint('M48 6V39M38 11L48 20L58 11M39 24L48 33L57 24','none','#19396b',6)+
        paint('M48 6V39M38 11L48 20L58 11M39 24L48 33L57 24','none','#adfaff',3)))+ring(48,40,8,ice);
    const bolt=paint('M54 5L22 46L45 41L32 74L77 25L54 30L72 4Z',ice,'#20335b',3);
    const mask=paint('M19 11Q48 28 78 11L72 50Q62 72 48 74Q32 70 24 50Z',gold)+
        paint('M28 30Q38 29 43 39Q31 42 28 30M68 30Q58 29 53 39Q65 42 68 30M33 48Q48 64 63 48Q48 75 33 48','#411e19');
    const dagger=paint('M44 45L41 13L48 2L55 13L52 45Z',metal)+paint('M48 5L47 42','none','#fff6ce')+
        paint('M34 42H62L66 48H52V67L56 72H40L44 67V48H30Z',gold);
    const serpent=c=>paint('M18 65C78 76 80 60 48 50C10 38 24 7 57 9L70 5L87 22L70 25L56 18C38 19 36 33 61 39C103 51 88 88 18 65Z',c)+
        paint('M29 65Q90 70 55 51C14 35 35 7 58 14','none','#fff4b6',2)+
        paint('M69 45L60 53M76 50L68 58M78 59L70 62M32 24L42 27M33 34L41 32M36 17L45 22M86 22L92 28L92 24','none',pen,1.7)+
        ring(73,15,2.6,'#1b1223','none');
    const pages=paint('M18 10H71Q83 10 81 22H69V62Q69 72 56 71H19Q9 71 10 57H19Z','#fff0bf')+
        paint('M10 57H56Q54 69 65 70H19Q10 70 10 57M69 22Q68 9 75 11Q83 13 81 22Z',gold)+
        paint('M26 23H59M26 30H50M26 37H58M26 45H45','none','#915c30',2.5);
    switch(name) {
    case 'falseCoin':return ring(46,41,32,gold)+ring(46,41,25,'none','#884415')+
        paint('M32 57L46 19L61 57L45 48Z',gold)+paint('M45 10L41 22L52 32L43 40L53 52L46 72','none',pen,3.6)+star(72,20,11,'#fffdd3');
    case 'iceBlast':return paint('M3 45L74 12L57 31L88 33L43 45L53 52L15 59Z',ice)+star(67,46,20,ice)+star(38,21,11,ice);
    case 'flake':return snow;
    case 'insight':return sun+eye;
    case 'scroll':return pages+paint('M29 49V22L39 36L49 22V49','none','#ac3118',4);
    case 'blink':return eye+paint('M54 7L33 37L48 38L34 70L68 30L52 31L66 7Z',violet);
    case 'cat':return paint('M11 46L8 24L22 32Q37 15 62 26C87 38 73 3 52 10C83 -9 102 46 69 41L77 60L89 61L85 68H67L55 46L34 52L24 68L12 67L26 46L11 52Z','#352b38')+
        paint('M23 33Q46 18 62 30M33 37L41 32M41 39L49 34M52 37L57 34','none','#81708b')+ring(17,39,2.6,'#ffeb4f','none');
    case 'flash':return sun+star(48,40,32,'#fff6be')+star(48,40,15,gold);
    case 'prism':return paint('M10 65L44 4L85 57L59 73Z',ice)+paint('M10 65L52 50L85 57M44 4L52 50L59 73','none','#362780')+star(43,34,13,'#fffee0');
    case 'quill':return pages+paint('M35 58Q41 23 89 4Q86 45 35 58Z',violet)+paint('M26 70L78 17M53 42L74 37M59 36L60 23','none',pen,2);
    case 'shade':return paint('M14 70Q26 51 20 40C17 -7 74 -8 72 35Q69 56 85 66L62 60L72 76L40 64L30 73L33 62Z',violet)+
        paint('M30 38Q43 -7 62 37Q49 63 30 38Z','#261433')+paint('M36 33L43 36M55 33L49 36','none','#fff4ab',3);
    case 'surprise':return paint('M37 6H59V14H54V33C100 64 59 77 47 74C4 74 16 43 41 33V14H37Z',fire)+
        paint('M40 15H56M28 43Q46 34 70 44','none',pen)+ring(34,50,5,'#fff7ac','none')+star(74,20,13,gold)+star(21,27,8,fire);
    case 'daggers':return turn(47,dagger)+turn(-47,dagger)+ring(48,42,5,fire);
    case 'mask':return mask+paint('M45 20L50 30L42 42L51 49L48 73','none','#f4ebc9',4);
    case 'frostBolt':return bolt+star(16,20,10,ice)+star(71,57,14,ice);
    case 'arrows':return repeat(3,i=>'<g transform="translate(0 '+(i*20)+')">'+paint('M10 8L26 9L36 17H65L65 11L87 19L65 27V21H36L26 29L10 30L19 19Z',gold)+'</g>');
    case 'automaton':return paint('M17 53V19Q46 -7 77 17V55L60 71H34Z',metal)+
        paint('M12 22H84V30H12ZM26 32H69L62 43H53L48 37L43 43H34Z',gold)+ring(36,36,3,'#399bff')+ring(59,36,3,'#399bff')+
        paint('M48 7V30M31 54H63M36 51V61M44 51V61M52 51V61M60 51V61','none',pen,3);
    case 'vapor':return paint('M4 59Q-1 37 26 40Q11 14 43 18Q61 -3 75 27Q97 25 86 53Q60 73 4 59Z',green)+
        paint('M16 52Q55 58 51 34Q46 18 34 32Q27 42 42 41M54 56Q91 47 67 33Q53 28 61 43','none','#f8edb2',3);
    case 'tremor':return paint('M27 19L61 13L72 55L38 68Z',metal)+paint('M6 13L17 21L9 30L16 46L12 58M82 13L76 27L86 41L82 54','none','#a72f19',5);
    case 'ice':return paint('M12 28L42 8L82 19L78 57L49 73L12 64Z',ice)+paint('M12 28L48 38L82 19M48 38L49 72M21 39L34 56M58 44L73 32','none','#fcffef',2.5)+star(22,24,13,'#e5ffff');
    case 'mind':return eye+repeat(4,i=>turn(90*i+12,paint('M48 4L42 17L54 17L49 26','none','#ad261c',4)));
    case 'claw':return paint('M6 26Q40 25 48 9L89 11L66 25L88 32L75 41L62 37L78 53L65 62L55 51L57 68L41 70L36 50L14 60Z',gold)+
        paint('M12 35Q35 37 48 22M23 48Q44 43 48 27M69 28L51 27','none',pen);
    case 'snowSerpent':return serpent(ice)+star(15,37,12,ice);
    case 'fireSnake':return serpent(fire)+star(12,27,11,fire);
    case 'bond':return turn(27,ring(34,40,23,'none',pen,9)+ring(34,40,23,'none',gold,5)+ring(61,40,23,'none',pen,9)+ring(61,40,23,'none',green,5)+paint('M54 29Q60 39 54 51','none',gold,5));
    case 'spiral':return paint('M8 68Q29 37 26 27C18 -8 85 4 85 34C86 74 32 78 34 40C35 13 73 19 69 38C64 54 42 46 52 31Q45 43 56 43C76 35 42 23 42 39C42 63 80 61 78 33C77 14 36 8 35 28Q34 55 8 68Z',green);
    case 'calm':return paint('M11 43Q0 17 28 18Q43 -6 60 15Q88 8 89 40Z',ice)+bolt+paint('M17 68L79 9','none','#a92818',7);
    case 'imbalance':return paint('M44 62L49 13L54 62L74 72H22Z',gold)+turn(-18,paint('M7 20H89M22 20L10 44H34ZM73 20L61 44H85Z','none',pen,2.8)+paint('M8 44H36Q20 65 8 44M59 44H87Q73 65 59 44Z',gold))+ring(48,20,5,fire);
    default:throw Error('Unknown SI miniature '+name);
    }
}
async function miniature(index){
    if(typeof index==='string'){
        const svg='<svg width="384" height="320" viewBox="0 0 96 80" xmlns="http://www.w3.org/2000/svg">'+
            defs+'<g stroke-linecap="round" stroke-linejoin="round">'+motif(index)+'</g></svg>';
        return sharp(Buffer.from(svg)).resize(91,76,{fit:'fill'}).png().toBuffer();
    }
    const group=Math.min(3,index>>4),pos=index-group*16,size=group===3?256:313.5;
    const left=Math.round(pos%4*size),top=Math.round(Math.floor(pos/4)*size);
    const box={left,top,width:Math.floor(size),height:Math.floor(size)};
    const data=await sharp(join('.hd-work/spellbook/masters','ink'+group+'.png')).ensureAlpha().extract(box).raw().toBuffer();
    for(let i=3;i<data.length;i+=4)if(data[i]<60)data[i]=0;
    // A tip of the neighbouring dragon touches the ankh's atlas cell.
    if(index===46)for(let y=0;y<box.height;y++)data.fill(0,4*(y*box.width+282),4*(y+1)*box.width);
    return sharp(data,{raw:{width:box.width,height:box.height,channels:4}})
        .resize(91,76,{fit:'contain',background:'#00000000'}).png().toBuffer();
}

export function pageSlot(i) {
    const offset=i===50?8:0;
    return {left:(i%8<4?37:93)*8,top:(28+16*(i%4))*8+offset,width:352,height:128-offset};
}
export async function spellArt(i,book) {
    const [name,letters,color,index]=spells[i];
    // Create Soul Prism carries the only animated runes on any of
    // the 72 buttons. Keep them over their original source cells.
    const prism=index==='prism';
    const layers=[{input:penwork(i,prism?'':letters,color),left:0,top:0},
        {input:await miniature(index),left:prism?140:0,top:49},await title(name)];
    if(prism){
        layers[1].input=await sharp(layers[1].input).resize(64).png().toBuffer();
        layers[1].left=135;
        layers[1].top=60;
    }
    const slot=pageSlot(i);
    if(i===50){
        // Draw into the short frame, preserving the exact paper under it.
        layers[0].input=await sharp(layers[0].input).resize(352,120,{fit:'fill'}).png().toBuffer();
        layers[1].input=await sharp(layers[1].input).resize(85,70,{fit:'fill'}).png().toBuffer();
        layers[1].top=49;
    }
    return sharp(book).extract(slot).composite(layers).ensureAlpha().raw().toBuffer();
}

// The A, M and E strokes occupy a 15 x 6 cell area. SI cycles both
// sides of the M at different phases. Preserve every live cell center.
export function prismInks(indexed,rgba) {
    const lines=[[1,9,1,14],[1,9,3,11],[1,12,3,14],
        [5,9,5,14],[9,9,9,14],[5,9,9,13],[5,13,9,9],
        [11,9,11,14],[15,9,15,14],[11,9,13,11],[13,11,15,9]];
    for(let y=66;y<126;y++)for(let x=3;x<134;x++){
        const a=(x-3.5)/8,b=(y-3.5)/8;
        let distance=Infinity,slot;
        for(const [u,v,r,s] of lines){
            const dx=r-u,dy=s-v;
            const t=Math.max(0,Math.min(1,((a-u)*dx+(b-v)*dy)/(dx*dx+dy*dy)));
            const d=Math.hypot(a-u-dx*t,b-v-dy*t);
            if(d>=distance)continue;
            distance=d;
            slot=224+Math.round(u+dx*t-(u>=11?11:u>=5?2:1));
        }
        if(distance>.48)continue;
        const k=y*352+x;
        indexed[k]=slot;
        // Visible cobalt lettering also works in players which do
        // not yet restore palette rotation for gump 31, frame 3.
        rgba.writeUInt32BE(distance>.36?0x172d68ff:0x1d5597ff,k*4);
    }
}
