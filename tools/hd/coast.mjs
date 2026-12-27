// SPDX-License-Identifier: GPL-2.0-or-later
// Trinsic coast. The eight-tile period agrees with BG's 64-pixel animated
// surf objects, anchored on the southeast corner of each patch.
import {brush} from './materials.mjs';
import {meadow,noise,guide,grassTiles} from './terrain.mjs';
import {mask,shoots} from './dirt.mjs';

const {min,max,hypot,abs,round,floor,sin,PI}=Math;
const size=grassTiles*32;
const at=(x,y)=>(y & (size-1))*size+(x & (size-1));
const clamp=(t,a=0,b=1)=>min(b,max(a,t));
const tone=(t,a,b)=>clamp(round(t),a,b);
const sequence=(n,start=0)=>Array.from({length:n},(_,i)=>i+start);
const sea=c=>c>=73 && c<=87 || c>=224 && c<=231;
const green=c=>c>=163 && c<=177 || c===54 || c===202 || c===203;
export const coastFrames=new Map([
    [8,sequence(7,8)], [10,sequence(32)], [22,sequence(30)],
    [28,sequence(31)], [111,sequence(31)],
    ...[2,7,13,14,15,19,20,26,29,30,64,65,67,...sequence(26,84),...sequence(22,112)].map(i=>[i,sequence(32)])
]);
export const surfIds=[612,613,632,699,736,737,751,808,834,875,907,911,918,1012,1020,1022];
export const waveIds=[384,985,1008,1009];

// Keep the original nearest material indices as fallbacks. The added
// chroma belongs to these sheets alone, never to the live cycle slots.
export const coastTints=new Map([
    ...[0xf1faf1,0xc6e8dc,0x98d3ce,0x73bfc1,0x55abb4,0x3c96a7,0x298398,
        0x216f91,0x1a6088,0x155480,0x124874,0x103c65,0x0e3257,0x0c2747,0x081d36]
        .map((c,i)=>[73+i,c]),
    ...[0xf7e7c6,0xe7cd9f,0xdab987,0xcda875,0xbf9564,0xb38554,0x9e7349,
        0x89643f,0x755537,0x65482e,0x543b26,0x422e1e,0x302317,0x211a12]
        .map((c,i)=>[134+i,c])
]);

// Build each material once in world space. Broad sand drifts, shallow
// ripples and clumps of sedge must continue through a change of shape ID.
function materials() {
    const random=brush(0x7472696e);
    const broad=noise(size,5,random),medium=noise(size,13,random);
    const small=noise(size,33,random),fine=noise(size,87,random);
    const swell=noise(size,8,random),ripple=noise(size,20,random);
    const length=size*size;
    const sand=new Float32Array(length),water=new Float32Array(length),mud=new Float32Array(length);
    const edge=new Float32Array(length),salt=new Float32Array(length),reed=new Float32Array(length);
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const i=at(x,y),a=broad(x,y),b=medium(x,y),c=small(x,y),d=fine(x,y);
        const grit=random()-0.5;
        const drift=sin(PI*2*(x*7+y*31)/size+a*4+b*1.7+c*0.45);
        sand[i]=137.95-0.91*a+0.58*b+0.35*c+0.29*d+grit*1.27+drift*max(0,b+0.35)*0.56;
        mud[i]=143.6+1.24*b-0.85*c+0.67*d+1.88*grit;
        edge[i]=c*0.16+d*0.085+grit*0.12;
        salt[i]=d*0.3+c*0.32+grit*0.82;
        reed[i]=169.15+1.46*a+0.67*b+1.12*c+0.83*d+grit*1.54;
        // Horizontally stretched, broken specular ridges across two swells.
        const bend=3.3*a+1.2*b+0.36*c, t=y+bend;
        const undulation=swell(x,t*4),wave=ripple(x,t*5),cap=fine(x,t*3);
        const reflection=clamp((wave+0.24*cap+0.16*d-0.4)*2.2);
        water[i]=81.55+0.74*a+0.64*undulation-0.7*wave+0.25*cap+0.3*grit
            -reflection**2*(2.35+1.6*b);
    }
    // Little stones with lit shoulders, dark undersides and half-buried
    // rims. A secondary trail of broken shell gathers around each one.
    for(let k=0;k<74;k++) {
        const x=floor(random()*size),y=floor(random()*size),r=0.57+random()**4*3.45;
        const value=random()<0.35?135.5:139+random()*2;
        for(let j=0;j<9;j++) {
            const p=at(x+round((random()-0.5)*16),y+round((random()-0.5)*10));
            sand[p]+=random()>0.5?2.15:-2.1;
        }
        for(let v=-5;v<=5;v++) for(let u=-6;u<=6;u++) {
            const i=at(x+u,y+v),d=hypot(u+v*0.29,v*1.4)/r;
            if(d<1+0.27*edge[i]) sand[i]=value+(u+v*1.8)/r*1.7+0.66*d;
            else if(hypot(u-r*0.27,(v-r*0.35)*1.35)<r+0.6) sand[i]+=2.34;
        }
    }
    for(let k=0;k<900;k++) {
        const x=floor(random()*size),y=floor(random()*size),l=random()*5+2;
        const lean=random()*1.7-0.94;
        for(let j=0;j<l;j++) {
            const u=x+round(lean*j*j/l);
            reed[at(u+1,y-j)]+=1.55;
            reed[at(u,y-j)]=171-5*j/l;
        }
    }
    return {sand,water,mud,edge,salt,reed};
}
const field=materials();

// These 64-pixel estuaries use the same tide as the beach sprites.
// Keep the topsoil, cut edge and turf anchored to the first frame.
// Only pixels within reach of the original tide use the moving wash.
export const deltaIds=[256,419,516,610,926,927,930,938];
export function delta(frames,id) {
    const shore=surf(frames),l=size/4;
    // Each wedge has one side facing the river and one joining the
    // beach surf. Ease the shallow wave color into the channel side.
    const vertical=id<900;
    const reverse=id===516||id===610||id===930||id===938;
    const positive=id===256||id===516||id===926||id===930;
    const first=frames[0].pixels;
    const grass=resample(blur(Float32Array.from(first,green),l,l,1),l,l);
    const silt=resample(blur(Float32Array.from(first,c=>c<139||c>147?0:c-138),l,l,2),l,l);
    const sand=resample(blur(Float32Array.from(first,c=>c>=136&&c<139?c-138:0),l,l,1),l,l);
    const wet=new Float32Array(l*l);
    for(const {pixels} of frames)for(let i=0;i<wet.length;i++)if(sea(pixels[i]))wet[i]=1;
    const reach=resample(blur(wet,l,l,3),l,l);
    return n=>{
        const tide=shore(n);
        return (x,y)=>{
            const i=at(x,y),g=grass(x,y),f=field.edge[i];
            const edge=g-0.51-0.98*f;
            if(edge>0)return tone(meadow(x,y)+2.7*clamp(1-edge*3.1),165,175);
            const c=tide(x,y);
            if(c<134){
                const coord=vertical?x:y;
                const river=reverse?size-1-coord:coord;
                // Narrow the blend where the animated crest crosses
                // onto the next beach sprite, leaving its foam intact.
                const along=vertical?y:x;
                const end=positive?size-1-along:along;
                const fade=clamp(end/71);
                const t=clamp(river/(2+fade*fade*(3-2*fade)*(30+24*f)));
                const weight=t*t*(3-2*t);
                return tone(field.water[i]+weight*(c-field.water[i]),73,86);
            }
            const dry=clamp(1-2.7*reach(x,y));
            const dirt=silt(x,y);
            const d=clamp(dirt/6.2);
            const lip=clamp(1+edge*2.5);
            const sediment=0.88*dirt+0.46*sand(x,y)+d*(field.mud[i]-143.6);
            return tone(c+dry*(sediment+lip*(2.7+field.salt[i])),134,147);
        };
    };
}

// The eight water markers point clockwise from north. Keep their tips
// and stems pale over the same water used by the adjacent open sea.
export function current(n) {
    const angle=n*PI/4,dx=sin(angle),dy=-Math.cos(angle);
    const r=n%2?12.1:10.5;
    return (x,y)=>{
        const i=at(x,y),u=x%32-15.5,v=y%32-15.5;
        const a=abs(u*dy-v*dx),b=u*dx+v*dy;
        const tip=r-b;
        const shaft=max(a-1.44,-b-r,2.4-tip);
        const head=max(abs(a-tip*.92)-1.94,tip-8.2,-tip-.79);
        const d=min(head,shaft);
        if(d<0)return d<-.73?73:74;
        return tone(field.water[i]+(d<1.19?1.94:0),76,86);
    };
}

// 109.16 is a magenta placeholder in SHAPES.VGA but occurs twice in
// the map. The neighboring bank starts inside 109.17. Continue the
// open water here and interpolate the depth from 109.8 and 109.24.
export function riverGap(north,south) {
    const ramp=f=>mask(f.pixels,p=>p>=81&&p<=87?min(3,p-80):0);
    const top=ramp(north),bottom=ramp(south);
    return (x,y)=>{
        const u=x&31,t=((y&31)+.5)/32;
        const depth=(1-t)*top[31*32+u]+t*bottom[u];
        return tone(field.water[at(x,y)]+depth,73,86);
    };
}

export function rockyBank(source) {
    const rock=c=>c>=121&&c<=133;
    const shape=mask(source.pixels,rock);
    const value=mask(source.pixels,c=>rock(c)?c:129);
    return (x,y)=>{
        const i=at(x,y),j=(y&31)*32+(x&31);
        const d=shape[j]+.48*field.edge[i];
        if(d<.51)return tone(field.mud[i]+3.65*d,140,147);
        const u=min(31,(x&31)+2),v=min(31,(y&31)+2);
        const slope=value[v*32+u]-value[max(0,(y&31)-2)*32+max(0,(x&31)-2)];
        return tone(value[j]-.48*slope+1.88*field.salt[i]+5*(1-d),120,133);
    };
}

export function coast(source,id,n,seed) {
    const {pixels}=source;
    const beach=id===10 || id===28 || id===111 || id>=118;
    const marsh=id===22 || id===67 || id===8 && (n===9 || n===10) || id>=113 && id<=117;
    const wet=mask(pixels,sea),plant=mask(pixels,green);
    const dirt=id===111?mask(pixels,c=>c>=142):null;
    const grass=plant.some(Boolean),sprigs=grass && shoots(plant,brush(seed));
    const tint=beach?guide(source,138,134,142):guide(source,144,139,147);
    const foam=mask(pixels,c=>c>=73 && c<=79 ? (80-c)/7 : 0);
    const depth=mask(pixels,c=>c>=81 && c<=87?min(3,c-80):0);
    return (x,y,index)=>{
        const i=at(x,y),j=(y&31)*32+(x&31);
        const f=field.edge[i],w=wet[j],g=plant[j];
        if(sprigs && sprigs[i]) return sprigs[i];
        // A few short glints retain Exult's actual water palette rotation.
        if(index>=224 && index<=231 && id!==10 && (x&3)!==3 && (y&3)===1) return index;
        if(g>0.49+f) {
            const shade=clamp((0.76-g)*4);
            return marsh ? tone(field.reed[i]+shade*2.6,164,175)
                         : tone(meadow(x,y)+shade*1.7,165,175);
        }
        if(w>0.5+f) {
            const bank=clamp((0.98-w)*2.25);
            const white=foam[j]*(0.88+field.salt[i]*0.55);
            const roll=beach ? -4.8*bank : (marsh?2.8:1.52)*bank;
            return tone(field.water[i]+depth[j]*0.98+roll-9.35*white,73,86);
        }
        const shade=clamp((w+g)*2.25);
        if(beach && !(dirt && dirt[j]>0.46+f))
            return tone(field.sand[i]+0.42*tint(x,y)+1.7*shade,134,144);
        if(index>=118 && index<=132) return tone(index+3*field.salt[i],118,132);
        return tone(field.mud[i]+0.52*tint(x,y)+2.64*shade,138,147);
    };
}

// Resample original silhouettes and foam intensity with a separable filter.
// Clamp at the outside, where BG's neighboring frame owns the next sample.
function blur(data,w,h,radius) {
    const tmp=new Float32Array(data.length),out=new Float32Array(data.length);
    const kernel=sequence(2*radius+1,-radius).map(i=>Math.exp(-2*i*i/(radius*radius)));
    const sum=kernel.reduce((a,b)=>a+b);
    for(let i=0;i<kernel.length;i++) kernel[i]/=sum;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        let q=0;
        for(let j=-radius;j<=radius;j++) q+=data[y*w+clamp(x+j,0,w-1)]*kernel[j+radius];
        tmp[y*w+x]=q;
    }
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        let q=0;
        for(let j=-radius;j<=radius;j++) q+=tmp[clamp(y+j,0,h-1)*w+x]*kernel[j+radius];
        out[y*w+x]=q;
    }
    return out;
}
function resample(data,w,h) {
    return (x,y)=>{
        const a=clamp((x-1.5)/4,0,w-1),b=clamp((y-1.5)/4,0,h-1);
        const u=floor(a),v=floor(b),s=a-u,t=b-v,i=v*w+u,j=min(v+1,h-1)*w+u;
        const k=u<w-1?1:0;
        return (1-t)*((1-s)*data[i]+s*data[i+k])+t*((1-s)*data[j]+s*data[j+k]);
    };
}

const froth=c=>c===15 ? 1.3 : c>=73 && c<80 ? (80-c)/7 : 0;
export function surf(frames) {
    // Compute a common tidal reach, so that damp patches and sand ripples
    // stay put between the advance and the backwash. A few frames have a
    // transparent 65th column which is outside the 64x64 patch.
    const l=size/4;
    const wet=new Float32Array(l*l);
    const maps=frames.map(({w,pixels})=>{
        const land=new Float32Array(l*l),crest=new Float32Array(l*l);
        const rock=new Float32Array(l*l);
        let count=0;
        for(let y=0;y<l;y++) for(let x=0;x<l;x++) {
            const c=pixels[y*w+x],i=y*l+x;
            land[i]=sea(c) || c===15?0:1;
            wet[i]+=(1-land[i])/frames.length;
            crest[i]=froth(c);
            if(c>=118 && c<=132) {
                rock[i]=1;
                count++;
            }
        }
        return {
            sand:resample(blur(land,l,l,1),l,l),
            foam:resample(blur(crest,l,l,1),l,l),
            wash:resample(blur(crest,l,l,4),l,l),
            stone:count?resample(blur(rock,l,l,1),l,l):null
        };
    });
    const reach=resample(blur(wet,l,l,12),l,l);
    const depth=resample(blur(wet,l,l,26),l,l);
    return n=>{
        const {sand,foam,wash,stone}=maps[n];
        return (x,y)=>{
            const i=at(x,y),salt=field.salt[i],f=field.edge[i],r=reach(x,y);
            const a=sand(x,y)+0.27*f,cap=foam(x,y),air=wash(x,y);
            const line=clamp(1-abs(a-0.45)*3.8);
            if(a>0.52+air*0.3) {
                if(stone && stone(x,y)>0.42+0.2*f) {
                    const light=stone(x+3,y+3)-stone(x-3,y-3);
                    return tone(126-light*3.3+salt*2.35+2.6*(1-stone(x,y)),120,131);
                }
                return tone(field.sand[i]+clamp((1.63+f*0.77)*r)*2.52+line*1.7,134,144);
            }
            const near=clamp((1-depth(x,y))*(2.06+0.21*f));
            const bubbles=clamp(cap*(1.08+f)+air*(0.7+salt*1.7+f));
            const lace=clamp(line*(0.55+0.65*salt+air)+bubbles);
            const base=field.water[i]-near*3.3-clamp((1-r)*2)*0.74;
            return tone(base-(base-72.55)*lace,73,85);
        };
    };
}

// The dark blue square at the southeast anchor is part of the VGA sprite,
// not part of the crest. Expose the underlying patterned water there.
export function breaker({w,h,pixels}) {
    const caps=Float32Array.from(pixels,froth);
    const shade=resample(blur(caps,w,h,1),w,h);
    const spray=resample(blur(caps,w,h,3),w,h);
    return (x,y,index)=>{
        if(index===81) return 255;
        const i=at(x-w*4,y-h*4);
        const density=shade(x,y)*0.89+spray(x,y)*0.61+field.salt[i]*0.7+field.edge[i];
        return density<0.32?255:tone(81.5-density*7.6,73,80);
    };
}

// Mud bubbles have the swamp floor baked into the original frame. Hold
// that material still and follow the source's eight stages of expansion.
export function bubbles({w,h,pixels}) {
    const hot=resample(Float32Array.from(pixels,c=>c<=166 && c>=163?(167-c)/4:0),w,h);
    const hole=resample(Float32Array.from(pixels,c=>c>=169 && c<=174?(c-168)/3:0),w,h);
    return (x,y)=>{
        const i=at(x,y),q=hot(x,y),d=hole(x,y);
        const rim=clamp(1-abs(q-0.45)*4);
        return tone(field.reed[i]*(1-q)+q*163.7+6.6*d-1.35*rim,163,176);
    };
}
