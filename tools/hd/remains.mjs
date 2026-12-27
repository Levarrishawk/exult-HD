// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate bodies use the poses in data/bg/bodies.txt. Shape 507 is
// separate scenery. Leave empty archive records and actor art alone.
import {light,mix,rgb} from './portraits.mjs';

const seq=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i);
export const remainsFrames=new Map([
    [400,seq(1,31)],[414,seq(1,31)],[507,seq(0,9)],[762,[1,2,...seq(4,26)]],
    [778,seq(1,12)],[867,seq(0,4)],[892,seq(1,29)],[912,seq(0,31)]
]);

// The RLE painter still writes the original transform to the classic
// buffer. Where it would touch HD art, composite sampled opacity once.
const opaque=new Map([
    [414,[4,5,8,12,26,29,30,31]],[762,[7,13,15,16,17,20]],
    [867,[4]],[892,[9,14,22,23,26,28]]
]);
export function remainsSurface(id,n){
    return id===507||opaque.get(id)?.includes(n)?'solid':'spirit';
}

const {abs,exp,cos,sin,min,max,hypot,floor,round}=Math;
const bell=(a,w)=>exp(-a*a/(w*w));
const sat=a=>min(1,max(0,a));
const repeat=(a,w)=>a-round(a/w)*w;
const order=[0,2,3,1];

// The yellow and magenta swatches in the SHAPES palette are transform
// commands. Separate them from the opaque figure before interpolation.
// The two green washes have different strengths, as in XFORM.TBL.
const washes=new Map([
    [238,[0x636b78,0xb7bfcb,0xe7f5ff]],
    [239,[0x451939,0x802d8d,0xc778e2]],
    [240,[0x826721,0xf7ec54,0xfff8c1]],
    [251,[0x430e15,0x8c131d,0xe96f68]],
    [250,[0x143510,0x39791f,0x88ba45]],
    [247,[0x164523,0x54af32,0xbada82]],
    [248,[0x785019,0xdb9c36,0xffed9c]],
    [249,[0x100f31,0x303389,0x7b8de2]],
    [244,[0x4e164c,0x9e468f,0xe299d7]],
    [253,[0x161012,0x2a1e1a,0x573526]],
    [254,[0x97918a,0xe2d8cd,0xfff7d9]]
]);
const liquid=[251,250,247,248,249,244];

// All eight trail stamps are flips/transposes of one left print. Shape
// coordinates follow the source, including its asymmetric heel offset.
function track(n){
    const flip=[0,2,5,7,1,3,4,6][n-24];
    return (i,j)=>{
        if(flip&4)[i,j]=[j,i];
        if(flip&2)i=23-i;
        if(flip&1)j=47-j;
        const x=(i+.5)/8,y=(j+.5)/8;
        const heel=hypot((x-1.02)/.94,(y-4.87)/1.12);
        const toe=hypot((x-1.61+.23*(y-1.49))/1.36,(y-1.58)/1.5);
        const sole=hypot((x-1.24+.24*(y-3))/.79,(y-3)/1.63);
        const d=min(heel,toe,sole);
        if(d>1||abs(y-3.88+.21*x)<.12)return -1;
        const worn=.55*bell(x-1.16,.49)*bell(y-3,.68)+.32*bell(y-1.78,.19);
        const coverage=round(3.1-1.23*d*d-2*worn);
        if(order[(i&1)+2*(j&1)]>=coverage)return -1;
        return light(mix(0x841d20,0x4f0c12,d*d),6*cos(x*5+y*7));
    };
}

// Subpixel taps are shared by all poses. A narrower kernel keeps the
// outline and narrow bones intact. A wider one describes the light and
// the curvature of wet edges without borrowing colors from the ground.
const taps=seq(0,63).map(k=>{
    const a=(k%8-3.5)/8,b=((k>>3)-3.5)/8;
    const row=[];
    let norm=0,wide=0;
    for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
        const dx=u-a,dy=v-b,r=dx*dx+dy*dy;
        if(r>4.9)continue;
        const t=exp(-1.99*r),q=exp(-1.09*r);
        row.push({u,v,t,q,dx,dy});
        norm+=t;wide+=q;
    }
    for(const tap of row){tap.t/=norm;tap.q/=wide}
    return row;
});

function stain(i,j,slot,a,wide,gx,gy,accent,noise,ground){
    const x=(i+.5)/8,y=(j+.5)/8;
    const grain=noise(2.3*x,2.3*y)-.5;
    const drift=noise(1.18*x,1.18*y)-.5;
    const level=a+drift*.17+grain*.07;
    if(level<.35)return -1;
    const [rim,base,shine]=washes.get(slot);
    const lip=bell(level-.5,.145);
    const turn=(gx+gy)/(.05+hypot(gx,gy));
    const weight=slot===253||slot===254?2:slot===247?1.85:2.58;
    const cover=round(weight+.7*lip+.4*accent+.35*drift);
    if(order[(i&1)+2*(j&1)]>=min(3,cover))return -1;
    const wave=.39*drift+.19*grain;
    let c=mix(base,rim,sat(.15+lip*.58-.23*turn+wave));
    // Broken glints are kept inside the rim, away from the silhouette.
    const gleam=bell(wide+.12*wave-.61,.067)*sat(turn-.15);
    if(ground){
        const streak=bell(wide-.78-.036*sin(x+y),.054)*sat(.58*turn+.8*drift);
        c=light(c,32*streak-20*bell(level-.41,.094)+9*accent);
    }
    c=mix(c,shine,(ground?.92:.36)*gleam+.24*accent);
    return light(c,10*grain+7*drift);
}

// A few unused records are single red outlines. Preserve the empty
// interior, including the holes around the bent arms.
function outline(palette){
    return palette.readUIntBE(21*3,3);
}

// Socket centers are in the original views, so the cranial vault stays
// on the correct side of the jaw when a skeleton faces the other way.
const skulls=[
    [27,10.1,.94,.34],[25.3,8.16,.96,.28],[13.53,34.1,-.08,-1],
    null,[25.75,6.95,.94,.34],[13.7,5.46,.08,1],null,[3.9,17.1,-.96,-.28],
    null,[20.3,7.98,.82,.57]
];
function bone(c,x,y,n,shade,grit){
    const head=skulls[n];
    let color=mix(c,0xe7d6af,sat((shade-38)/560));
    if(head){
        const [a,b,u,v]=head;
        const dx=x-a,dy=y-b,along=dx*u+dy*v,across=dy*u-dx*v;
        const scale=n===0?.78:1;
        const r=hypot(along/3.3,across/3.19)/scale;
        if(r<1.15){
            const ivory=n===0?0x968675:0xe3ceb0;
            const shell=light(ivory,-32*r*r-14*dx-10*dy+10*grit);
            color=mix(color,shell,sat((1.11-r)*3.3)*.79);
            const brow=along/scale+.66+.22*(abs(across)-1.19);
            const eye=hypot(brow/.57,(abs(across/scale)-1.19)/.76);
            const nose=hypot((along/scale+1.6)/.4,across/(.29*scale));
            const cut=min(eye,nose);
            color=light(color,26*bell(cut-1.23,.24)-23*bell(across,.35)*bell(along-1.23,.81));
            color=mix(color,0x281c17,sat((1.35-cut)*1.85));
            color=light(color,24*bell(brow-.73,.19)*bell(abs(across)-1.2,.82)
                -30*bell(along+1.98,.23)*bell(abs(across)-1.99,.47));
            if(along< -2.21*scale&&abs(across)<1.32)
                color=light(color,-43*bell(repeat(across,.51),.088));
        }
    }
    // Draw the arc of each rib either side of the breastbone.
    if(n===1||n===2||n===4||n===5||n===7){
        let u=x-15.1,v=(n===2?40-y:y)-14.26;
        if(n===1)[u,v]=[.59*(x-16.6)+.81*(y-12.45),.59*(y-12.45)-.81*(x-16.6)];
        if(n===4)[u,v]=[.47*(x-14.8)+.88*(y-4.65),.47*(y-4.65)-.88*(x-14.8)];
        if(n===7)[u,v]=[-.51*(x-11.9)-.86*(y-12.91),.86*(x-11.9)-.51*(y-12.91)];
        const t=repeat(v-.098*u*u,1.41);
        const k=sat((shade-31)/48)*sat(4.05-abs(u))*sat(4.2-abs(v));
        color=light(color,k*((34*bell(t+.24,.27)-63*bell(t-.28,.29))*sat(abs(u)*1.8-.51)
            +31*bell(u,.42)-22*bell(abs(u)-.62,.19)));
    }
    return color;
}

function face(c,x,y,n){
    // These four poses are frontal. Keep the closed eyelids and mouth
    // as short shadows in the skin color, with no separate face layer.
    const [u,v]=[[26.17,6.46],[26.7,7.4],[26.2,6.47],[26.63,4.21]][n];
    const a=x-u,b=y-v;
    const r=hypot(a/2.94,b/3.12);
    if(r>1.18)return c;
    const eyes=bell(abs(a)-1.27,.67)*bell(b+.23*cos(2*a),.213);
    const lips=bell(b-1.63,.19)*bell(a,.75);
    const cheek=bell(b-.66,.61)*bell(abs(a)-1.52,.82);
    return light(c,(15*cheek-84*eyes-44*lips+25*bell(a+.27,.24)*bell(b-.56,.57))*sat(3-2.4*r));
}

function material(id,n){
    if(id===507||id===762&&n===16||id===892&&(n===14||n===22))return 'bone';
    if(id===414&&(n===24||n===25))return 'ash';
    if(id===414&&(n===4||n===5)||id===762&&n===20)return 'stone';
    if(id===778&&[3,7,8].includes(n)||id===892&&n===13)return 'scale';
    if(id===762&&[9,12,19,26].includes(n)||id===892&&n===15)return 'shell';
    if(id===778&&[1,2,9,11,12].includes(n)||id===892&&[17,18,20,23,24,27].includes(n)
        ||id===762&&[11,14,21].includes(n)||id===414&&n===6)return 'fur';
    if(id===400&&[1,2,20,21,22,23].includes(n)||id===414&&n===20
        ||id===762&&(n===23||n===24)||id===892&&[7,8,10].includes(n))return 'armour';
    if(id===762&&(n===13||n===17)||id===892&&(n===12||n===26))return 'gel';
    return 'cloth';
}

function finish(c,p,id,n,kind,x,y,lum,slope,grain,noise){
    if(kind==='bone'){
        // Tight edge highlights keep ribs separated even at game size.
        c=light(c,19*bell(slope-51,33)-16*bell(slope+38,31)+7*grain);
        return id===507?bone(c,x,y,n,lum,grain):c;
    }
    if(kind==='ash'||kind==='stone'){
        const vein=sin(.73*x-.47*y+2*noise(.53*x,.53*y));
        return light(c,(kind==='ash'?36:21)*grain+17*(noise(x*.73,y*.73)-.5)
            +12*bell(vein-.69,.14)-19*bell(vein-.85,.08));
    }
    if(kind==='scale'){
        const v=y+.38*x+.8*sin(x*.51);
        const u=x-.24*y+.86*(floor(v/1.24)&1);
        const d=repeat(v+.28*cos(u*3.66),1.24);
        return light(c,19*bell(d-.18,.18)-27*bell(d+.14,.15)+8*grain);
    }
    if(kind==='shell'||kind==='gel'){
        const gloss=bell(slope-54,24)*sat(lum/94);
        return light(c,54*gloss+9*sin(3.7*(x-y)+2*sin(.61*x))+.18*slope);
    }
    if(kind==='fur'){
        const t=x*.86-y*.43+.42*sin(.88*y)+1.15*noise(x*.31,y*.29);
        return light(c,9*sin(11*t+sin(1.72*y))+29*(noise(t*4,y*1.2)-.5)+.13*slope);
    }
    if(id===400&&n<=2){
        // The cloak falls toward the raised corner over the shoulder.
        if(y>12&&y<31&&x>14&&p>=16&&p<=30){
            const u=x+.74*y+.62*sin(y*.74);
            const fold=repeat(u,3.26);
            return light(c,19*bell(fold+.71,.49)-33*bell(fold-.35,.51)
                +5*sin(8*u)+7*grain);
        }
        if(y>23&&p>0&&p<15){
            const lock=x+.56*y+.24*sin(y*1.7);
            return light(c,16*cos(lock*6.1)+7*sin(lock*10.5)+22*bell(y-.26*x-27,.61));
        }
    }
    if(kind==='armour'&&((p>=118&&p<=132)||p>0&&p<=15)){
        const reflection=bell(slope-49,24)+.42*bell(lum-156,26);
        const band=bell(repeat(x+.76*y+.9*sin(y*.85),4.18),.29);
        const metal=p>=118?0x9bb8d1:0xffc057;
        return light(mix(c,metal,.13*sat(lum/85)),46*reflection+16*band-20*bell(slope+44,27));
    }
    if(id===867&&n<4&&y<13){
        if(n===1&&p>=101&&p<=117){
            const locks=8*hypot((x-26)*.64,y-8)+1.4*sin(x*1.6+y*.78);
            c=light(c,9*cos(locks)+14*grain);
        }
        return face(c,x,y,n);
    }
    if(id===414&&n===18&&y>24&&x<12&&p>=118&&p<=132)
        return light(c,9*sin(8*x-2*y+2.2*noise(x*1.1,y*.9))+16*bell(x+y-35,.77)+7*grain);
    if(p>=179&&p<=190)return light(c,4*grain+.15*slope);
    // Fibres follow long folds, without imposing a grid over the figure.
    const warp=.75*x+.51*y+.51*sin(.6*y+.12*x)+.36*noise(x*.24,y*.37);
    const shine=bell(slope-54,31);
    return light(c,5.1*sin(warp*11.4+1.7*sin(y*1.72))+.16*slope+11*shine+9*grain);
}

export function remainsBrush(source,id,n,palette,noise,kind=material(id,n),firstWash=240){
    if(id===912&&n>=24)return track(n);
    const {pixels,w,h}=source;
    const mask=pixels.every(k=>k===255||k===21);
    const ground=id===912;
    const ramp=ground?liquid[n>>2]:0;
    // Pad the source once, so the same filter covers edge and interior.
    const stride=w+4,buf=new Uint8Array(stride*(h+4)).fill(255);
    for(let y=0;y<h;y++)buf.set(pixels.subarray(y*w,(y+1)*w),stride*(y+2)+2);
    const luma=Array.from({length:256},(_,k)=>
        (palette[3*k]+2*palette[3*k+1]+palette[3*k+2])*.25);
    const fields=taps.map(t=>t.map(s=>({...s,off:s.u+stride*s.v})));
    return (i,j)=>{
        const index=((j>>3)+2)*stride+(i>>3)+2;
        let alpha=0,r=0,g=0,b=0,strength=0,p=255,value=0,change=0,weight=0,tilt=0;
        let a=0,wide=0,gx=0,gy=0,accent=0,slot=ramp,peak=0;
        for(const {off,t,q,dx,dy} of fields[(i&7)+8*(j&7)]){
            const k=buf[index+off];
            if(k===255)continue;
            if(ground||k>=firstWash){
                a+=t;wide+=q;gx+=dx*q;gy+=dy*q;
                if(!ground&&t>peak){peak=t;slot=k}
                if(k<firstWash)accent+=q;
                continue;
            }
            if(t>strength){strength=t;p=k}
            const offset=3*k;
            alpha+=t;r+=t*palette[offset];g+=t*palette[offset+1];b+=t*palette[offset+2];
            weight+=q;value+=luma[k]*q;change+=luma[k]*q*(dx+dy);tilt+=q*(dx+dy);
        }
        if(alpha<.392){
            if(a<.26)return -1;
            return stain(i,j,slot,a,wide,gx,gy,accent,noise,ground);
        }
        if(mask)return outline(palette);
        const x=(i+.5)/8,y=(j+.5)/8;
        const lum=value/weight,slope=2.53*(change-lum*tilt)/weight;
        const fine=(r+2*g+b)*.25/alpha;
        const edge=sat((.79-alpha)*2.5),grain=noise(4.8*x,4.8*y)-.5;
        const bevel=17*bell(slope-51,37)-14*bell(slope+53,32);
        let c=rgb(r/alpha,g/alpha,b/alpha);
        // Protect the highlights on fine bones and links. Keep ink around
        // the outside, with a warmer dark edge than absolute black.
        const boneLight=kind==='bone'?15*bell(fine-80,60):0;
        c=light(c,.45*(fine-lum)+bevel+boneLight+6*grain);
        c=finish(c,p,id,n,kind,x,y,lum,slope,grain,noise);
        const ink=kind==='bone'?0x231611:kind==='ash'?0x241a14:0x110e11;
        return mix(c,ink,.75*edge);
    };
}
