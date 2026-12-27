// SPDX-License-Identifier: GPL-2.0-or-later
// Masonry for Black Gate. Exult projects a tile to 32 display pixels and
// one level of lift to (-16,-16). The top and both visible returns of a
// stone are shaded separately in those coordinates.
import {light,mix} from './portraits.mjs';

const {min,max,exp,floor,sin}=Math;
const clamp=x=>min(1,max(0,x));
const bell=(d,r)=>exp(-((d/r)**2));
const mod=(a,b)=>a-b*floor(a/b);

// Width, length and height in the world. Several shapes in these groups
// also contain unrelated frames (brick, ironwork, timber or rubble).
const bodies={
    191:[128,128,80],192:[128,128,80],352:[128,128,80],
    260:[64,128,80],263:[128,64,80],257:[128,128,16],368:[128,32,16],369:[32,128,16],
    253:[128,32,80],273:[32,96,80],308:[96,32,80],344:[64,32,80],346:[128,32,32],
    348:[32,128,80],359:[32,128,32],362:[32,64,80],425:[32,32,80],
    378:[64,32,32],538:[32,64,32],420:[32,32,32]
};

export const wallFrames=[
    [191],[192],[257,[0,1]],[260],[263],[352],[368,[26,27,28]],[369,[22,23,24]],
    [852],[878],[896],[901],[903],
    ...[253,273,308,344,346,348,359,362].map(id=>[id,[0]]),[425,[0,1,2,3,4]],
    [378,[3]],[538,[3]],[420,[0,2,3]]
];

const limestone=[0xa39992,0x958f8c,0x948c87,0xaca19a,0x9b9894,0x89898a,0xa4978a,0x948e8b];
const paving=[0x9f9188,0x958d88,0xa9978d,0x908983,0x808282,0xa5988d,0x998a80,0x968d89];

// A chipped arris catches light on the upper and left lips of the joint.
// Stone coordinates follow the block, so mineral streaks never run across
// the mortar into the next one.
export function block(noise,base,x,y,w,h,key,shade,weather=0) {
    const u=x+mod(key,293)*17, v=y+mod(key,179)*13;
    const grain=noise(floor(u),floor(v));
    const fleck=noise(u*0.48,v*0.48);
    const cloud=noise(u/11,v/9);
    const rough=noise(u/4.6,v/4.6);
    const right=w-x, foot=h-y;
    const dx=min(x,right),dy=min(y,foot);
    const side=dx<dy;
    const fracture=noise(u*0.22+37,v*0.13);
    const dust=noise(u*0.84+1,v*0.84);
    const pock=clamp((dust-0.79)*6.4);
    const rim=side?dx:dy;
    const lit=side?x<right:y<foot;
    const chip=clamp((rough*0.67+fracture*0.33-0.61)*4.1);
    const corner=max(0,3.3+4.2*(cloud-0.5)-max(dx,dy))*0.52;
    const d=rim-0.75*(fleck-0.5)-0.8*(rough-0.5)-chip*2.65-corner;
    const color=light(base,shade);
    const mortar=light(0x433e3b,0.37*shade+20*(grain-0.5)+25*(cloud-0.5));
    const plane=clamp((d-0.35)*1.22);
    const bevel=bell(d-2.26,1.09);
    const rimLight=((lit?41:-30)*bevel+9*bell(d-3.65,1.22))*(0.45+fracture);
    const slope=(lit?13:-12)*bell(rim,5.6);
    const wash=clamp((fracture*0.6+cloud*0.4-0.57)*5);
    const patina=clamp((rough*0.42+cloud*0.58-0.62)*6.5);
    const pits=clamp((fleck-0.75)*6.5);
    const band=sin((v+u*0.29+cloud*4+rough*1.7)*1.21);
    let relief=(cloud-0.5)*36+(rough-0.5)*22+(fleck-0.5)*18+(grain-0.5)*26
        +4.2*band-27*pits-34*pock+rimLight+slope-21*bell(d,1.2)
        -13*wash+10*patina-7*(x/w+y/h-1);
    // Tool marks on the flatter part of the face. Interrupt them where
    // the stone has spalled away.
    const chisel=mod(0.73*x+0.42*y+1.9*cloud+rough,3.1);
    relief+=wash*(12*bell(chisel-1,0.52)-12*bell(chisel-1.85,0.52));
    // Occasional short fissures from a bed joint, with a worn pale lip.
    if(key%4===1 && w>22) {
        const t=key%8===1?y:foot;
        const z=x-w*(0.24+mod(key,7)*0.067)+0.49*t+3.7*(rough-0.5)+1.3*(fleck-0.5);
        relief+=clamp(1-t/23)*(29*bell(z-1,0.6)-68*bell(z,0.7));
    }
    let c=mix(mortar,light(color,relief),plane);
    const moss=clamp((cloud*0.6+rough*0.4-0.55)*6.6)*clamp((fleck-0.34)*3.4);
    c=mix(c,light(0x595e39,shade*0.43+37*(grain-0.5)),
        moss*(0.34*bell(d,5)+0.63*weather));
    return c;
}

// Walkway flags. Rows and vertical cuts follow the large, mixed warm and
// blue-grey pavers of the original map. A narrow strip over the passage
// uses the same beds as the adjoining full-width walk.
function walk(noise,u,v,w,h,key,variant) {
    u+=1.45*sin(v/22+key)*clamp(min(u,w-u)/20);
    v+=1.28*sin(u/29-key)*clamp(min(v,h-v)/20);
    let rows=h===32?[0,32]:h===64?[0,28,64]:[0,46,81,128];
    if(variant)rows=[0,32,74,102,128];
    const row=rows.findIndex(t=>t>v)-1;
    const y=v-rows[row],height=rows[row+1]-rows[row];
    let cuts;
    if(h===32)cuts=[0,26,79,128];
    else if(w===32)cuts=[0,32];
    else if(w===64)cuts=row%2?[0,36,64]:[0,64];
    else if(variant)cuts=[[0,44,94,128],[0,69,128],[0,29,82,128],[0,51,94,128]][row];
    else cuts=[[0,42,81,128],[0,27,82,128],[0,25,78,128]][row];
    const col=cuts.findIndex(t=>t>u)-1;
    const x=u-cuts[col],width=cuts[col+1]-cuts[col];
    const i=key+row*29+col*13;
    let base=paving[i%8];
    if(w===128 && !variant) {
        if(row===1 && col===1)base=0x898d90;
        if(row===1 && col===2)base=0xa59183;
    }
    const shade=-7-11*bell(min(u,v),5)-8*bell(min(w-u,h-v),7);
    return block(noise,base,x,y,width,height,i,shade,0.12);
}

// Courses wrap the corner of the tower. A running bond offsets the head
// joints. The first and last courses include the projecting cap and foot.
const beds=[0,16,37,57,80];
const bonds=[
    [0,35,86,128],[0,56,98,128],[0,28,72,128],[0,48,93,128]
];
function courses(noise,u,z,length,height,key,east,shade) {
    const small=height===32;
    const row=small?(z<12?0:1):beds.findIndex(t=>t>z)-1;
    const y=small?(row?z-12:z):z-beds[row];
    const h=small?(row?20:12):min(height,beds[row+1])-beds[row];
    let cuts=bonds[(row+(east?1:0))%4];
    if(length===32)cuts=[0,32];
    if(length===64)cuts=row%2?[0,25,64]:[0,39,64];
    if(length===96)cuts=row%2?[0,28,65,96]:[0,50,96];
    const i=cuts.findIndex(t=>t>u)-1;
    const k=key+row*37+i*23;
    const base=limestone[k%8];
    const bottom=clamp((z-height+18)/17);
    const drip=clamp((noise((u+key)/6,z/23)-0.54)*3);
    const shadow=(east?-38:-68)+shade-21*bottom-19*drip
        -24*bell(z-(small?13:17),3.6)+9*bell(z-2,1.95)-14*bell(z,6)
        -14*bell(z-6,1.1)+13*bell(z-7.6,0.95);
    return block(noise,base,u-cuts[i],y,cuts[i+1]-cuts[i],h,k,shadow,bottom);
}

function coping(noise,u,length,v,key,shade) {
    const i=floor(u/32);
    return block(noise,limestone[(key+i*5)%8],mod(u,32),v,min(length,32),32,
        key+53*i,shade);
}

// A missing return is intentional at a join. Painting a side there would
// cover the adjacent floor, or close the opening beneath a lintel.
const returns={
    192:['S','E','S','E',''],257:['S','E'],260:['S','ES','S'],
    263:['E','ES','E'],352:['E','S','','E','S']
};

function solid(id,n,source,key,noise) {
    const [w,h,d]=bodies[id];
    const thin=min(w,h)===32 && d!==16;
    const offset=thin?4:0;
    const left=source.left*4-w-d+offset;
    const above=source.above*4-h-d+offset;
    const faces=id===368?'S':id===369?'E':returns[id]?.[n]??'ES';
    const variant=(id===192 && n>=1 && n<=3) || (id===352 && n===3);
    const shade=thin?-22:0;
    return (x,y)=>{
        const u=x-left,v=y-above;
        const z=max(0,u-w,v-h);
        if(z>=d || u<z || v<z)return -1;
        if(!z) {
            if(!thin)return walk(noise,u,v,w,h,key,variant);
            return w===32?coping(noise,v,h,u,key,shade):coping(noise,u,w,v,key,shade);
        }
        const right=u-w>=v-h;
        if(!faces.includes(right?'E':'S'))return -1;
        const a=right?v-z:u-z, length=right?h:w;
        const corner=min(length-0.001,a);
        const lift=(right?10:-8)*bell(length-a,2.4);
        return courses(noise,corner,z,length,d,key+(right?17:30),right,shade+lift);
    };
}

// A merlon is a raised cap over the continuous parapet. Project the caps
// first so the notch below a cap and its short return stay visible from
// either direction. The wide middle cap sits directly over the gateway.
function parapet(id,n,source,key,noise) {
    const vertical=id===852 || id===903 || (id===901 && n%4===2);
    const length=id===901?32:id===878||id===903?192:128;
    const pale=id===901?n>=4:length===192?n===1:n===2||n===3||n===4;
    const offset=pale?-8:-28;
    const along=(vertical?source.above:source.left)*4-length-44;
    const across=(vertical?source.left:source.above)*4-32-44;
    const raised=[];
    if(length===32) {
        if(n%4===0 || n%4===3)raised.push([0,32]);
    } else if(length===128 && n===2)raised.push([37,48]);
    else {
        const start=length===128 && (n===1 || n===4)?0:32;
        for(let i=start;i<length;i+=64)raised.push([i,32]);
    }
    return (x,y)=>{
        const u=(vertical?y:x)-along, v=(vertical?x:y)-across;
        for(const [a,w] of raised) {
            const t=u-a, z=max(0,t-w,v-32);
            if(t<z || v<z || z>=11)continue;
            const k=key+floor(a/16)*11;
            const stone=mix(0xc7baad,limestone[k%8],0.47);
            if(!z) {
                const sun=offset+4-16*bell(v-32,7.4)+6*sin(t/11);
                return block(noise,stone,t,v,w,32,k,sun,0.23);
            }
            const end=t-w>=v-32;
            const s=end?v-z:t-z, span=end?32:w;
            const tint=offset+((end!==vertical)?-38:-68)-16*bell(z-9,3);
            return block(noise,stone,min(span-0.001,s),z,span,11,k+4,tint);
        }
        const z=max(11,u-length,v-32);
        if(u<z || v<z || z>=48)return -1;
        if(z===11) {
            const t=u-z;
            const shadow=raised.reduce((s,[a,w])=>max(s,27*bell(t-a-w,8),13*bell(t-a+8,8)),5);
            return coping(noise,t,length,v-z,key,offset+11-shadow);
        }
        const end=u-length>=v-32, span=end?32:length;
        const s=min(span-0.001,end?v-z:u-z);
        const east=end!==vertical;
        const course=z<19?0:z<33?1:2;
        const bed=[11,19,33,48];
        const y0=z-bed[course];
        const width=span===32 || course===0?32:span===128?128/3:48;
        const shifted=s+(course===2 && span>32?21:0);
        const t=mod(shifted,width);
        const k=key+31*course+floor(shifted/width)*11;
        const shadow=offset+(east?-32:-57)-20*bell(z-21,3.2)-21*clamp((z-41)/7);
        const base=course?limestone[k%8]:0xc2b3a0;
        return block(noise,base,t,y0,width,bed[course+1]-bed[course],k,shadow);
    };
}

export function wallBrush(source,id,n,seed,noise) {
    const key=seed%997;
    const draw=bodies[id]?solid(id,n,source,key,noise):parapet(id,n,source,key,noise);
    return (sx,sy)=>draw((sx+0.5)*0.5,(sy+0.5)*0.5);
}
