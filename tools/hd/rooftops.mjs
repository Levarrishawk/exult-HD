// SPDX-License-Identifier: GPL-2.0-or-later
// Remaining Black Gate roof sections. Geometry is in display pixels, with
// (0,0) at the top left of the four-tile square under each piece.
import {roofing} from './roofs.mjs';
import {light,mix} from './portraits.mjs';

const {abs,min,max,floor,sin,cos,exp,hypot,SQRT1_2}=Math;
const mod=(x,m)=>x-m*floor(x/m);
const clamp=x=>min(1,max(0,x));
const bell=(x,w)=>exp(-((x/w)**2));
const seq=n=>Array.from({length:n},(_,i)=>i);

// A single compass letter selects a slope. P is a flat landing. Two
// letters meet across the NW-SE diagonal. A lower-case letter selects
// one of the two halves of a projected 1:2 or 2:1 diagonal.
//
// Junctions have eight sectors, starting between west and northwest,
// continuing clockwise. Boundaries between unlike sectors are ridges.
// This also describes valleys where the same pair of slopes is reversed.
const sections=new Map([
    [164,['WNNNSEWW','NNNEEEWS','NWEEESSS','WWENSSSW','WNNNSEWW','EaN','NW','ES','WdS']],
    [165,['WWENPPWW','PPPNSSSS','NNNNSEPP','NNNNEEWS','PPPNEEEE','NWEEEEEE','E','PPPNSEPP']],
    [166,['WNNNPPWW','NNNEEEPP','WWPPSSSW','PPEEESSS','PPEEEEPP','NNNNPPPP',
        'PPPPSSSS','WWPPSEWW','NNNEEEPP','PPEEESSS','WWPPSSSW']],
    [167,['N','NbE','NaE','WcS','WdS','W','WN','NaE','WN','S','E']],
    [169,['NWENNNNN','NNNNSEPP','SSSSSEWS','NNENSSSS','WWENSEWW','EEENNEEN','WWSSSEWW','NWSSSSSS']],
    [171,['EaN','EbN','ES','ScW','SdW','NW','ES']],
    [172,['NWENSEWS','NWENSSSS','NNNNSEWS','WWENSEWW','NWEEEEWS','NWEEEEEE','NNNNSEEE','NWENSSSS']],
    [173,['E','E','E','E','E','E','E','E','S']],
    [174,['NNNEESSS','WNNNSSSW','WWEEESSW','WNNEEEWW','WWEEEEWW','NNNNSSSS']],
    [175,['WWENSSSW','NWEEESSS','NNNNSEWW','NNNEEEWS','ScW','EaN','NWSSSSSS']],
    [908,['WN','N','NbE','NaE','E','SE','S','WcS','WdS','W','S','E','S','WdS','EaN']],
    [962,[,,,,,'ScWdS','SE','S','WcS','WdS',,,,'ES','ScW','SdW','NW']],
    [963,['NWENSEWS','NNNNSEWS','NWENSSSS','NWEEEEWS','WNNEESSW',,'NNNNSSSS','NNNEESSS','WNNNSSSW','WWEEESSW']],
    [966,['WN','N','NbE','NaE','WN','WN','EbN','EaN','ES','ScW','SdW','NW','WcS','WdS','W','NaE','WcS']]
]);

export const roofFrames=new Map([
    [156,seq(21)],...[...sections].map(([id,rows])=>[id,seq(rows.length).filter(n=>rows[n])]),
    [223,seq(9)],[853,[0,1,2,4,7,8,9,10,11]],[954,seq(9)],[979,[0,1]]
]);

// Ridges hit the edges at exact multiples of half a panel. The junction
// lies one third of the way in on both axes in the game's projection.
const rays=[[-1,0],[-1,-1],[0,-1],[2,-1],[1,0],[1,1],[0,1],[-1,2]];
const faces={S:0,E:1,W:2,N:3,P:1};
function crossing(code){
    const arms=rays.filter((_,i)=>code[i]!==code[(i+7)%8])
        .map(([a,b])=>[a,b,1/hypot(a,b)]);
    return (x,y)=>{
        const u=x-128/3,v=y-128/3;
        const sector=u<0?(v<0?(v<u?1:0):(v<-2*u?7:6)):(v<0?(v<-u/2?2:3):(v<u?4:5));
        let hip=1000,along=0;
        for(const [a,b,k] of arms){
            if(a*u+b*v<0)continue;
            const d=abs(u*b-v*a)*k;
            if(d<hip){hip=d;along=abs(a)>abs(b)?x:y;}
        }
        return {face:faces[code[sector]],hip,along};
    };
}
function slope(code){
    if(code.length===8)return crossing(code);
    if(code.length===1)return ()=>({face:faces[code],hip:1000,along:0});
    if(code==='ScWdS'){
        // The short inset west slope has both a valley and a hip.
        const valley=slope('ScW'),hip=slope('WdS');
        return (x,y)=>x+y/2<96?valley(x,y):hip(x,y);
    }
    const lo=faces[code[0]],hi=faces[code.at(-1)],cut=code[1];
    const diagonal=code.length===2,steep=cut==='c'||cut==='d';
    const offset=cut==='a'||cut==='c'?64:128;
    return (x,y)=>{
        const d=diagonal?(x-y)*SQRT1_2:((steep?x+y/2:y+x/2)-offset)/Math.sqrt(1.25);
        return {face:d<0?lo:hi,hip:abs(d),along:diagonal?(x+y)/2:steep?y:x};
    };
}

// Panels with a flat top use perimeter caps instead of diagonal ridges.
const trimWood=['lt','rt','lb','rb','l','r','b','t','t'];
const trimClay=['tb','lr','trb','tlb','lrb','tlr','lr','tl','tr','rb','lb','','','','','l','r','t','b','','r'];
function margin(x,y,sides){
    const dx=min(sides.includes('l')?x:1000,sides.includes('r')?128-x:1000);
    const dy=min(sides.includes('t')?y:1000,sides.includes('b')?128-y:1000);
    return {hip:abs(min(dx,dy)-5),along:dx<dy?y:x};
}
function woodDeck(n){
    return (x,y)=>({face:n===8?0:1,...margin(x,y,trimWood[n])});
}

// Curved terracotta tiles. The rolls run downhill, and the lower rim of
// each tile overhangs the next row. A full course repeats at 128 pixels.
const fired=[0x8f3718,0xac5127,0x522312,0x702b15,0xa04621];
function pantiles(u,v,face,{hash,noise}){
    const pitch=128/5;
    const x=mod(u,128),y=mod(v,128);
    const jitter=0.4*sin(x*0.69+y*0.64)+0.32*sin(x*0.24-y*0.3);
    const roll=x+1.1*sin(y*Math.PI/64)+0.44*sin(y*Math.PI/16)+0.21*jitter;
    const col=floor(roll/16),s=mod(roll,16),ridge=(s-7.4)/7.4;
    const rowV=y+2.64*ridge*ridge+2.35*hash(mod(col,8),4)+0.58*jitter;
    const row=floor(rowV/pitch),t=mod(rowV,pitch);
    const key=mod(row,5)*8+mod(col,8)+43*face;
    const a=hash(key,54),b=hash(key,9),p=hash(key,41);
    const clay=mix(fired[face],a<0.48?0xd87a33:0x572018,0.43*abs(2*a-1));
    const toe=pitch-t;
    const curve=bell(ridge+0.23,0.68);
    const scale=face===2?0.69:face===3?0.84:1;
    const patina=noise(x/6.4,y/8);
    const pores=noise(x/1.5,y/2);
    const wear=26*(patina-0.5)+23*(pores-0.5);
    const shine=bell(s-4.53-jitter*0.35,1.22)*(0.46+0.68*noise(x/2,y/8));
    const fracture=s-5.5-4*a-jitter*0.75-toe*(b-0.5);
    const flake=clamp((p-0.65)*6)*bell(fracture,0.81)*clamp(1-toe/14);
    const nick=clamp((b-0.73)*6)*bell(s-2-10*p,1.61)*bell(toe-1.05,2.6);
    const shade=32*(b-0.5)+61*curve-32+24*shine-34*bell(s-14.9,1.32)
        -46*bell(t,3.52)+32*bell(toe-2.48,0.91)-62*bell(toe-0.6,0.98)
        -69*flake-74*nick+wear+0.36*t;
    const c=light(clay,shade*scale);
    const bloom=clamp((patina+pores*0.48-1.14)*3);
    return mix(mix(c,0xe6a463,0.22*shine),0xbc9265,0.53*bloom);
}
function clayCap(c,d,t,grit){
    if(d>11)return c;
    c=light(c,-47*bell(d-6,2.9));
    const joint=mod(t,16);
    const clay=light(0xaf5327,38*bell(d-1,1.54)-47*bell(d-5.38,1.4)
        -43*bell(joint-0.84,1.28)+24*bell(joint-2.47,0.8)+grit);
    return mix(c,clay,6.33-d);
}
function clayRoof(source,id,n,tools){
    const {left,above,w,h}=source;
    const flat=id===156;
    const shape=flat?null:slope(sections.get(id)[n]);
    const west=left>=33,north=above>=33&&!(id===908&&n===5);
    const east=w-left>=3,south=h-above>=3;
    return (i,j)=>{
        const x=i/2+0.25+(31-left)*4,y=j/2+0.25+(31-above)*4;
        if((x<0&&!west)||(x>=128&&!east)||(y<0&&!north)||(y>=128&&!south))return -1;
        const {face,hip,along}=flat?{face:n===20?2:4,...margin(x,y,trimClay[n])}:shape(x,y);
        const outer=max(west?-x:-32,north?-y:-32,east?x-128:-32,south?y-128:-32);
        const run=outer===-x||outer===x-128?y:x;
        const end=mod(run,16);
        const lip=3.7+2.2*bell(end-7.4,5.4)+0.44*sin(run*1.52);
        if(outer>lip)return -1;
        const vertical=face===0||face===3||flat&&n>=4&&n<=6;
        const u=vertical?x:y,v=vertical?y:x;
        const grit=22*(tools.hash(floor(x),floor(y))-0.5);
        let c=pantiles(u,v,face,tools);
        const stain=tools.noise(x/8,y/7)+tools.noise(x/2,y/3)*0.54;
        const wet=clamp(0.86*bell(hip-8,8)+0.72*bell(outer+3,14));
        c=mix(c,0x4c4625,wet*clamp(stain-0.53));
        c=clayCap(c,hip+0.22*sin(along*1.2),along,grit);
        if(flat&&n>=11&&n<=14){
            const a=n===11||n===14?x:128-x,b=n<=12?y:128-y;
            c=clayCap(c,hypot(a,b)-3,4,grit);
        }
        if(outer>-5){
            const edge=lip-outer;
            c=light(c,-37*bell(edge-5,2.9)+23*bell(edge-2.6,0.84));
            c=mix(c,0x261307,clamp(2.45-edge));
        }
        return light(c,grit);
    };
}

// Slot 254 is a glass transform. Leave the plants and boards underneath
// visible through the panes. The clear surface mode supplies the wash.
function greenhouse(source,id,n,palette,{surface,timber,pin,hash,noise}){
    const {w,pixels}=source;
    if(id===853){
        const sample=surface(source,palette);
        return (i,j)=>{
            const x=i/2+0.25,y=j/2+0.25;
            const p=pixels[(j>>3)*w+(i>>3)];
            if(p===254)return -1;
            const a=sample(x,y);
            if(!a)return -1;
            const u=(x+y)*SQRT1_2,v=(x-y)*SQRT1_2;
            const base=p>=118&&p<=133;
            const c=base?light(0x80766a,(a.lum-111)*0.82+17*(noise(x/2,y/2)-0.5))
                :timber(light(0x79462b,26*bell(v-3,2.3)-33*bell(v+8,4)-38*bell(abs(v)-12,1.7)),u,v,83);
            return mix(c,0x201611,a.edge*0.94);
        };
    }
    return (i,j)=>{
        const x=i/2+0.25,y=j/2+0.25;
        const p=pixels[(j>>3)*w+(i>>3)];
        if(p===255)return -1;
        const ax=n%3===0?x:n%3===2?132-x:256;
        const ay=n<3?y:n>=6?132-y:256;
        const side=ax<ay,dist=min(ax,ay);
        const u=side?y:x;
        if(dist<24.3){
            if(dist<1.6)return 0x1e150f;
            const relief=26*bell(dist-4,1.58)-30*bell(dist-8,0.95)
                +13*bell(dist-11,1.26)-37*bell(dist-20.6,1.36);
            const c=timber(light(0x82523a,relief),u,dist,182);
            return pin(c,u-64,dist-13,2.05);
        }
        const dx=min(x,128-x),dy=min(y,128-y);
        const edge=min(dx,dy);
        if(edge<4.1||p!==254){
            const along=dx<dy?y:x;
            const metal=light(0x46372a,41*bell(edge-2.31,0.87)-22*bell(edge-0.63,0.62));
            return pin(metal,along-64,edge-2,1.45);
        }
        // Fine glazing bars and a small brass crossing. Reflections
        // break up before the middle of the glass.
        const a=abs(x-64),b=abs(y-64);
        if(max(a,b)<3.7)return pin(0x5a462e,x-64,y-64,2.23);
        if(min(a,b)<1.23)return min(a,b)<0.6?0x544c3b:0x958873;
        const ray=x+y*0.61;
        if(dist<40&&hash(floor(x),floor(y))>0.42
            &&(abs(ray-71-7*n)<0.91||abs(ray-76-7*n)<0.53))return 0x91a9aa;
        return -1;
    };
}

// The travelling wagon has a shallower pitch and its own painted gable.
// The right panel starts 244 display pixels from the left panel's origin.
function wagon(source,n,palette,{surface,timber,hash}){
    const sample=surface(source,palette);
    return (i,j)=>{
        const u=i/2+0.25,y=j/2+0.25;
        const x=u+244*n,run=y-72;
        // The source alternates which panel owns the last column.
        // Cover the seam even at the two notches in the original mask.
        const seam=x>=244&&x<248&&y>=3&&y<252;
        const s=sample(u,y);
        if(!s&&!seam)return -1;
        const edge=392+(run<0?-run:run/3)-x;
        const dist=min(x-(run<0?-run:run/3),edge);
        if(edge<-1.2)return mix(timber(s.color,y,u,138),0x241513,s.edge);
        const t=x-(run<0?-run:run/3);
        const row=floor(y/18);
        const dx=mod(t+row%2*13,26);
        const key=hash(floor((t+row%2*13)/26),row);
        const dy=mod(y+0.71*key+0.36*sin(t/3),18);
        const w=16*(hash(floor(x),floor(y))-0.5);
        let c=light(run<0?0x90817a:0x736560,35*(key-0.5)+w+10*dy/18
            -28*bell(dy,3)-29*bell(dx,1.25)+23*bell(dy-15.3,1.1)
            -34*bell(dy-17.3,0.86)+14*bell(dx-2,1.15));
        if(abs(run)<9||dist<7){
            const d=min(abs(run),dist);
            c=timber(light(0x78513a,w+36*bell(d-2,1.6)-44*bell(d-6,1.3)),
                abs(run)<9?x:y,d,151);
        }
        // The overlap is an internal joint, with no silhouette shadow.
        const outline=x>=242&&x<250?0:s.edge;
        return mix(c,0x241813,clamp(max(outline,2.3-dist,3-y,y-252)));
    };
}

// Use the actual breaches and fire damage, including their blackened
// outlines. Chipped slate ends can be lighter than the charred backing.
function ruined(source,n,palette,tools){
    const sample=tools.surface(source,palette);
    const {w,h,left,above,pixels}=source;
    const open=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&pixels[y*w+x]===255;
    const base=n<7?roofing(source,n,164,slope(['SE','E','E','S','S','W','S'][n])):null;
    return (i,j)=>{
        const x=i/2+0.25,y=j/2+0.25;
        const a=sample(x,y);
        if(!a)return -1;
        const u=x+(31-left)*4,v=y+(31-above)*4;
        let c=base?base(i,j):pantiles(v,u,1,tools);
        if(c===-1){
            if(n!==0&&n!==3)return -1;
            c=light(0x705d50,a.lum-110);
        }
        if(n===7)c=clayCap(c,abs(x-y)*SQRT1_2,x,0);
        const k=i>>3,l=j>>3;
        const distance=min(...[1,2,3].map(r=>open(k+r,l)||open(k-r,l)||open(k,l+r)||open(k,l-r)?r:5));
        const char=clamp((4.4-distance)*0.26+0.42*(tools.noise(x/7,y/6)-0.5));
        const grit=tools.hash(floor(x),floor(y));
        c=mix(c,light(0x33231e,23*grit),char*0.83);
        if(distance<=2&&a.lum>84)c=light(c,27*grit);
        return mix(c,0x150e0b,clamp(a.edge+0.67*clamp(1-a.lum/41)*char));
    };
}

export function rooftop(source,id,n,palette,tools){
    if(id===853||id===954)return greenhouse(source,id,n,palette,tools);
    if(id===979)return wagon(source,n,palette,tools);
    if(id===223)return ruined(source,n,palette,tools);
    if(id===156||id===908||id===966)return clayRoof(source,id,n,tools);
    const profile=id===173?woodDeck(n):slope(sections.get(id)[n]);
    return roofing(source,n,id,profile);
}
