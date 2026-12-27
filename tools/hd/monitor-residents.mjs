// SPDX-License-Identifier: GPL-2.0-or-later
// World figures for Monitor. The dialogue portraits supply the faces,
// while the SI poses supply the silhouettes and clothing materials.
import {figure} from './figures.mjs';
import {civilianArt} from './residents.mjs';
import {human} from './cove-minoc.mjs';
import {smith,smithTies} from './workers.mjs';
import {light,mix,steel} from './portraits.mjs';

const {abs,max,min,hypot,exp,cos,sin,SQRT1_2}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const rim=x=>27*bell(x+.85,.64)-34*bell(x,.69);
const tone=([a,b,c],v)=>v<.5?mix(a,b,2*v):mix(b,c,2*v-1);
const fair=[0x55271a,0xd89169,0xffe4c9], tan=[0x421e14,0xb06035,0xfacd98];
const dark=[0x2a100c,0x7e4028,0xe49961], green=[0x15210f,0x56743a,0xb2c685];
const gold=[0x492407,0xbe8328,0xffef99], copper=[0x481709,0xa74917,0xee9b46];
const auburn=[0x2b110c,0x803d1f,0xd17f42], chestnut=[0x20120c,0x53301e,0xa97543];
const ash=[0x21191a,0x64514a,0xb19481], black=[0x090914,0x251f24,0x62534c];
const grey=[0x201e27,0x6c6365,0xcfc1b1], silver=[0x363038,0x9b9290,0xfff3de];

// These numbers are local to Serpent Isle. Shape 725 also has a
// separate unnamed goblin version. Simon's human body is shape 265.
const people=new Map([
    [62, [809,grey,{age:true,strong:true,mark:'brow',wave:1.3,iris:0x987435}]], // Andral
    [63, [464,chestnut,{skin:tan,beard:true,width:1.1,mark:'cheek',strong:true}]], // Caladin
    [64, [299,auburn,{long:true,short:true,width:.91,height:.91,band:true}]], // Cantra
    [65, [469,copper,{wave:1.45,part:3,iris:0x47753b,mark:'star',lip:0x99332e}]], // Cellia
    [66, [725,black,{skin:[0x142310,0x507435,0xa1bc77],goblin:true,iris:0xda1931,brow:.36}]], // G_Simon
    [67, [454,auburn,{age:true,long:true,part:-4,mark:'brow',iris:0x4a7a55}]], // Harnna
    [68, [455,ash,{age:true,beard:true,wave:1.1,mark:'star'}]], // Krayg
    [69, [451,auburn,{beard:true,width:1.12,brow:.34,fringe:true,strong:true}]], // Marsten
    [70, [742,auburn,{long:true,fringe:true,lip:0xc42b41,smile:true,mark:'star'}]], // Lucilla
    [71, [816,chestnut,{width:1.12,part:4,strong:true,moustache:true,mark:'cheek'}]], // Luther
    [72, [652,gold,{long:true,part:5,wave:.71,mark:'cheek',earring:true}]], // Lydia
    [73, [468,grey,{skin:tan,age:true,beard:true,bald:true,mark:'star'}]], // Renfry
    [74, [647,auburn,{long:true,part:-3,patch:true,lip:0x8c301e}]], // Shazzana
    [75, [805,black,{skin:dark,beard:true,strong:true,mark:'star',wave:1.12}]], // Shmed
    [76, [265,silver,{age:true,beard:true,mark:'cheek',brow:.14}]], // Simon
    [77, [830,auburn,{skin:tan,cap:true,beard:true,mark:'brow'}]], // Spektor
    [78, [304,chestnut,{skin:tan,strong:true,width:1.08,part:5,mark:'cheek'}]], // Standarr
    [79, [462,chestnut,{strong:true,part:-2,iris:0x36527b,mark:'cheek'}]], // Templar
    [80, [720,ash,{helm:true,width:1.08,mark:'star',smile:true}]], // Flicken
    [150,[565,black,{helm:true,crest:true,skin:tan,moustache:true,strong:true}]] // Brendann
]);
export const monitorResidents=new Map(Array.from(people,([npc,[id]])=>[npc,id]));

// Base costumes can appear well outside the city. Keep personal details
// off the pikemen, fighters, shopkeepers and other shared bodies.
const bodies=new Map([
    [228,[black,{helm:true,skin:tan}]], [299,[chestnut,{long:true,short:true}]],
    [565,[black,{helm:true}]], [647,[black,{long:true}]], [652,[gold,{long:true}]],
    [725,[black,{goblin:true,skin:green}]], [742,[black,{long:true}]],
    [805,[black,{strong:true,skin:dark}]], [809,[chestnut,{beard:true}]],
    [816,[auburn,{beard:true}]], [830,[grey,{cap:true}]]
]);

// SI trims its own bounding boxes around moving arms. These are the
// deviations from the upright head origin in the 4x display plane.
// The towns share these registrations, including Lucilla, Delphynia and Bucia.
const offsets=new Map([
    [226,{9:[0,16],14:[32,28],15:[32,4],30:[28,20],31:[32,0]}],
    [228,{1:[0,4],2:[0,4],3:[0,4],5:[0,4],6:[0,16],8:[0,4],9:[0,20],21:[0,4],24:[0,4]}],
    [250,{3:[0,4],7:[4,0],9:[0,16],14:[36,24],15:[32,0],30:[32,20],31:[32,0]}],
    [354,{3:[0,4],9:[0,12],14:[32,20],15:[28,0],16:[4,0],26:[4,0],30:[36,0],31:[28,20]}],
    [392,{1:[0,4],9:[0,20],30:[24,16],31:[24,0]}],
    [274,{1:[0,4],9:[0,24],14:[32,24],15:[24,0],26:[-4,0],30:[28,16],31:[28,0]}],
    [299,{6:[0,8],9:[0,8],18:[0,4]}],
    [472,{9:[0,12]}],
    [560,{1:[0,4],3:[0,8],9:[0,16],14:[28,28],15:[20,0],30:[28,20],31:[28,0]}],
    [565,{3:[0,4],6:[0,16],9:[0,16]}],
    [259,{6:[0,8],9:[0,12],17:[-4,0],19:[-4,0],23:[-4,0],24:[-4,0],25:[-4,0],26:[-4,0]}],
    [401,{1:[-4,0],7:[-4,0],8:[-4,0],9:[-4,16],24:[0,4]}],
    [581,{6:[0,16],9:[0,16],10:[4,0],14:[28,40],15:[32,28],30:[36,28],31:[40,28]}],
    [588,{0:[4,0],1:[0,8],2:[4,0],9:[0,12],10:[4,0],16:[4,0],17:[4,0],
        18:[4,0],19:[4,0],23:[4,0],24:[4,0],25:[4,0],26:[4,0]}],
    [647,{1:[0,4],5:[0,8],6:[0,20],9:[0,24],20:[0,4],24:[-4,0],25:[0,4]}],
    [652,{1:[0,4],9:[0,24],14:[28,24],15:[20,0],25:[4,0],30:[32,20],31:[32,0]}],
    [658,{5:[0,8],6:[0,20],9:[0,24],14:[28,20],15:[28,0],30:[28,16],31:[28,0]}],
    [725,{1:[0,4],2:[0,4],3:[0,4],5:[0,4],6:[0,16],9:[0,20],14:[32,28],15:[28,4],
        21:[0,4],30:[32,20],31:[32,0]}],
    [742,{1:[0,4],9:[0,24],25:[4,4]}],
    [744,{1:[-4,4],2:[-4,0],9:[0,24],25:[4,4]}],
    [747,{3:[0,8],6:[0,16],9:[0,16],21:[0,4],24:[0,4]}],
    [766,{1:[0,4],9:[0,24],25:[8,0]}],
    [805,{6:[0,8],9:[0,16],21:[0,4],24:[0,4]}],
    [809,{1:[-4,8],3:[-4,0],7:[-4,0],8:[-4,0],9:[-4,12],14:[28,28],15:[28,4],30:[28,20],31:[32,0]}],
    [814,{9:[0,16],10:[4,0]}],
    [815,{2:[0,8],6:[0,16],9:[0,16],24:[0,4]}],
    [816,{6:[0,12],9:[0,16],21:[0,4],24:[0,4]}],
    [817,{1:[-4,0],2:[0,4],3:[-4,0],7:[-4,0],8:[-4,0],9:[0,16],10:[4,0],
        14:[36,24],15:[32,0],24:[0,4],30:[28,20],31:[32,0]}],
    [818,{1:[-4,0],3:[-4,0],8:[-4,0],9:[0,16],24:[0,4]}], [830,{9:[0,12]}],
    [855,{3:[0,4],5:[0,4],6:[0,12],7:[0,4],9:[0,20],19:[4,0],21:[0,4],22:[4,0],24:[0,4]}],
    [883,{1:[0,4],2:[0,4],3:[0,4],5:[0,4],6:[0,16],9:[0,20],21:[0,4],24:[0,4],26:[4,0]}],
    [888,{1:[4,4],6:[0,24]}],
    [916,{1:[-4,0],3:[-4,0],7:[-4,0],8:[-4,0],9:[-4,12]}],
    [945,{1:[0,4],2:[0,8],3:[0,8],4:[0,4],5:[0,4],6:[0,20],9:[0,20],21:[0,8],24:[0,4]}],
    [1015,{1:[0,4],9:[0,24],14:[28,24],15:[20,0],25:[4,0],30:[28,20],31:[32,0]}]
]);
const soldier=[[7,4.4],[9.3,4.4],[11,4.4],[5.5,11.6],[7.3,16.6],[8.6,27.4]];
const skirt=[[7.6,5],[8,5],[14.5,5],[6,11.6],[7.1,14.5],[6,28.6]];
const turned=new Map([
    [815,[[6.5,4.4],[7.4,4.4],[12,4.5],[5,12.3],[7.4,16.6],[9,26.5]]],
    [250,[[7,4.6],[8.5,4.8],[12,4.6],[6,11.3],[7.8,16.5],[10,26.7]]],
    [354,[[7,4.8],[8,4.8],[14.6,5],[6.3,11.6],[7,15.8],[8,28]]],
    [392,[[8,5.2],[9,5.4],[13,5],[7,11.3],[8,15],[9,29.2]]],
    [259,[[6.5,4],[7.8,4.2],[11,4.2],[5.6,11.5],[6,15],[9,26.5]]],
    [401,[[7.4,4],[8.6,4],[11,4],[5.7,11.5],[7.7,16.5],[10,29]]],
    [883,[[7,4],[8.6,4],[11,4],[5.7,11.6],[7.3,16],[10,27.5]]],
    [274,[[7.6,5],[8,5],[14,5],[5.6,11],[6,14],[8,28]]],
    [299,[[6,4.6],[6,4.6],[9,4.8],[4.9,10.8],[5.5,14.2],[9.5,26.6]]],
    [472,[[6,4.5],[7,4.5],[10,5],[5,11],[6,14],[7.8,23.5]]],
    [560,[[7.6,5],[8,5],[14.5,5],[6.3,12.5],[7,15],[7.4,26]]],
    [565,[[7,4.4],[9,4.4],[11,4.4],[5.3,11.9],[6,16.5],[10.7,28.6]]],
    [588,[[9,4.6],[9.3,4.6],[13.5,5],[5.6,11.3],[7.1,16.3],[8.7,28.3]]],
    [647,skirt],[742,skirt],[652,skirt],[658,skirt],[766,skirt],[888,skirt],
    [744,[[7,4.7],[8,4.7],[13,5],[5.6,11],[7,15],[7.5,27]]],
    [747,[[7,4.5],[8.6,4.5],[11,4.5],[5.6,11.3],[7.2,15.4],[9.1,27.6]]],
    [809,[[10,4.6],[9,4.6],[13.5,4.6],[6,12],[6.8,16.5],[9,28.3]]],
    [818,[[7.6,4.5],[8,4.5],[11,4.5],[5.7,11.3],[7.2,16],[9,28]]],
    [830,[[8,4.1],[8,4.1],[12,4.1],[5,11.5],[6,16],[8,28.8]]],
    [855,[[7.6,4.5],[8,4.5],[13,4.5],[5.7,11.3],[7.2,16],[9,27.5]]],
    [945,[[8,4.4],[9,4.4],[10.6,4.4],[5.5,14.8],[7.3,16.6],[8.6,31]]],
    [1015,skirt]
]);
export function serpentPose(id,n) {
    // Surok and Tsandar use the mage and armoured guard registrations.
    if(id===946)id=809;
    if(id===947)id=228;
    if(!offsets.has(id))return; // Unchanged Black Gate skeleton.
    const p=n%16;
    if(p>=11&&p<=13) {
        const k=p-11+(n<16?0:3);
        const [x,y]=(turned.get(id)??soldier)[k];
        const [s,c]=[[0,1],[0,1],[-.51,.86],[.75,-.66],[.26,-.97],[0,-1]][k];
        return {x:4*x,y:4*y,s,c,turned:true};
    }
    const [dx,dy]=offsets.get(id)[n]??[0,0];
    const center=id===299||id===472?16.7:id===809&&n<16?22:19;
    return {x:center+dx,y:(id===809?17.7:center)+dy,s:SQRT1_2,c:SQRT1_2,turned:false};
}

export function serpentPortrait(m,x,y,back) {
    const r=abs(x);
    if(m.helm) {
        const metal=steel(x,y,back);
        if(metal>=0) {
            const d=hypot(x+5,(y-20)*.9);
            if(m.crest&&!back&&d<3.8)
                return light(d<2.8?0x358141:0xd9b963,24*(20-y));
            return metal;
        }
    }
    if(m.cap) {
        const lip=y-24+.24*x+.013*x*x;
        if(hypot((x+2.5)/16,(y-21+.29*x)/8.7)<1 && lip<1.4)
            return light(mix(0x60101b,0xed1b38,bell(x+4,10)*bell(y-18+.26*x,4)),rim(lip)-26*bell(lip+2,1));
    }
    if(m.band) {
        const d=y-24.4+.19*x-.013*x*x;
        if(abs(d)<1.94&&r<12.8)return light(0x9da5b1,48*bell(x+6,3.8)-22*d);
    }
    if(m.goblin) {
        const ear=abs(y-30+.46*(r-11));
        if(r>10&&r<19&&ear<(19-r)*.63)return tone(green,.63-.21*ear);
        if(!back&&y>35&&y<39&&abs(abs(x+8)-4)<.35*(y-35))return 0xe1d1ab;
    }
    if(m.goblin||m.bald) {
        const dome=hypot(x,y-26.3), edge=back?26-.041*x*x:24+.023*x*x;
        if(dome<13.1&&(back||y<edge)) {
            if(m.bald&&(back?y>29-.031*x*x:r>10.3))
                return tone(m.hair,.48+.15*sin(x*2.1+.36*y));
            return tone(m.skin,.22+.71*bell(x+4,11)*bell(y-20,8)-.21*bell(dome-13,1.2));
        }
    }
    if(!back&&m.fringe&&r<11&&y>=19&&y<24.5+.9*cos(1.31*x))
        return tone(m.hair,.63+.14*sin(2.08*x)-.026*(y-19));
    // Use the common face painter without activating any BG NPC branches.
    let c=human(null,x,y,back,m);
    if(c<0||back)return c;
    if(m.patch) {
        const strap=y-30.5+.42*(x+10.5);
        if(hypot(x+10.5,y-30.5)<3.42 || abs(strap)<.78&&x>-11&&x<6)
            return light(0x1d1518,20*bell(y-29,1.1));
    }
    if(m.moustache&&abs(y-36.7-.07*(x+8)**2)<1.16&&abs(x+8)<5.6)
        c=tone(m.hair,.32+.13*sin(2.8*x));
    if(m.earring&&abs(hypot(x-4.6,.77*(y-36))-1.73)<.64)return 0xf7cc63;
    // Clan marks are only a few display pixels across, on brow or cheek.
    const u=x+(m.mark==='brow'?7:.8), v=y-(m.mark==='brow'?25:33.6);
    if(m.mark&&abs(u)<2.4&&abs(v)<2.4) {
        const d=m.mark==='star'?abs(abs(u)+abs(v)-1.7):abs(v+.78*abs(u)-.52);
        c=mix(c,0x35202a,.91*bell(d,.64));
    }
    return c;
}

const heraldry=new Set([228,299,464,565,647,720,805,816]);
function costume(id,npc,u,v,mat,c,value,back,fallen) {
    if(id===304)return smith(null,u,v,mat,c,value,back,fallen);
    const x=u+(back?0:2), r=abs(x), neck=v-50+.023*x*x;
    if(mat===178) {
        if(id===805)c=mix(c,0x542217,.36);
        return c;
    }
    if(mat===118&&heraldry.has(id)) {
        const joint=v-57+.055*(r-17)**2;
        const mail=sin(x*2.06+1.8*sin(v*1.32))*sin(v*1.43);
        c=mix(c,0x344861,.35*bell(value-126,3.15));
        c=light(c,18*bell(value-122,1)+rim(joint)*bell(r-16,6)+13*mail*bell(v-68,10));
    }
    if(npc===73&&mat===134)c=mix(c,0xb85d16,.72);
    if(fallen||v<39||v>109||r>22)return c;
    const fold=cos(.49*x+.064*v+.52*sin(v*.16));
    if(mat!==118)c=light(c,9*fold+3*sin(u*2.3)*sin(v*2.8));
    if(npc===69&&mat===74)c=mix(c,0x364596,.32);
    if(abs(neck)<2.4&&r<16) {
        const trim=id===809||id===451||id===652||id===830?0xc69138:heraldry.has(id)?0x90989f:0xd2c4ac;
        return light(trim,18*fold-17*neck+rim(abs(neck)-2));
    }
    if(!back&&(id===809||id===451||id===652||id===830||id===469)) {
        const clasp=hypot(x,(v-52)*.9);
        if(clasp<3.1)return light(clasp<2?0x963529:0xd7a044,54*bell(x+1,1.1)-18*(v-52));
        if(r<.94&&v>54&&v<70)return light(0xb99452,-42*x+18*cos(v*1.16));
    }
    if(heraldry.has(id)&&r<15) {
        const belt=v-75+.018*x*x;
        if(abs(belt)<3.3) {
            if(!back&&abs(max(.68*r,abs(belt))-2.35)<.81)return light(0xd69f49,-13*belt);
            return light(0x502915,rim(abs(belt)-2.9)-3*belt);
        }
    }
    return c;
}

export function monitorFigure(src,palette,npc) {
    const {n}=src;
    if(npc!==undefined&&monitorResidents.get(npc)!==src.id)return null;
    // The armed goblins share 725's stance. Use each body's own dyes,
    // bounds and weapon offsets, without borrowing Simon's personal art.
    const id=src.id===691||src.id===478?725:src.id;
    const spec=npc===undefined?bodies.get(id):people.get(npc).slice(1);
    if(!spec)return null;
    const [hair,traits]=spec,m={hair,skin:fair,width:1,height:1,...traits};
    const art=civilianArt(id,n,{
        npc:npc===undefined?'si-body'+id:'si-npc'+npc,
        longHair:m.long,pose:serpentPose(id,n),townPose:true,
        portrait:(x,y,back)=>serpentPortrait(m,x,y,back),
        dress:(...args)=>costume(id,npc,...args)
    });
    // Cellia's hand crosses the back of her hair in the last fall.
    if(id===469&&n===29) {
        const base=art.profile;
        art.profile=(x,y,w)=>x>41&&y>110?undefined:base(x,y,w);
    }
    // Cantra has stray black pixels outside the right pauldron. Remove
    // just the floating ink above the shoulder before filtering its rim.
    if(id===299&&n>=16&&n<=26) {
        const {pixels,w}=src;
        src={...src,pixels:pixels.map((c,i)=>{
            const x=i%w,y=Math.floor(i/w);
            if(n===23&&!c&&x<4&&y>=7&&y<=9)return 255;
            if(c||x<10||y>6)return c;
            const paint=v=>v>0&&v<255;
            return [i-w,i+w,i-1,i+1].some(q=>paint(pixels[q]))?c:255;
        })};
    }
    const draw=figure(src,id,n,palette,art);
    return id===304?smithTies(n,draw):draw;
}
