// SPDX-License-Identifier: GPL-2.0-or-later
// The western forest, the camp and the passages beneath the hollow tree.
import {ghost} from './ghosts.mjs';
import {remainsBrush} from './remains.mjs';
import {finish} from './monitor-interiors.mjs';
import {relief} from './relief.mjs';
import {light,mix} from './portraits.mjs';
import {bell,clamp,grain,noise,surface} from './husbandry.mjs';

const {abs,min,sin,cos,floor,hypot}=Math;
const mod=(a,b)=>a-b*floor(a/b);

// The red-robed figure on the chessboard is the Black Gate lich.
// SI's own shape 354 is Pomdirgun and has a different set of poses.
export function goblinPeer(id,n) {
    if(id===854&&n===9)return [354,16];
}

// Each pair has the same outline across the diagonal. The lighting
// and the position of the ropes are painted separately on each face.
const timber=new Map([
    [308,[5,6]],[273,[5,6]],[256,[3,4]],[348,[11,12]],
    [344,[11,12]],[362,[9,10]],[346,[4,5]],[359,[6,7]]
]);
function stockade(src,palette,heavy) {
    const turned=[273,348,362,359].includes(src.id);
    const sample=relief(src,palette);
    const pitch=heavy?32:12.8,low=min(src.w,src.h)===16;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(src.w*8-i-.5)/2,y=(src.h*8-j-.5)/2;
        // Work down the post along the screen diagonal. Measure from
        // the foot so that the low sections join the taller walls.
        const z=min(x,y),u=turned?y-x:x-y;
        const shake=sin(.18*z+.15*u)+.3*cos(.53*z-.36*u);
        const a=u+.28*shake+pitch/2,k=floor(a/pitch),t=mod(a,pitch);
        const r=2*t/pitch-1,d=min(t,pitch-t);
        const grit=grain(i>>1,j>>1)-.5;
        const stripe=t+.62*shake+.81*sin(.14*t+.056*z)+.5*grit;
        const bark=9*sin(1.75*stripe)+5*sin(3.1*stripe+.35*z)+14*grit;
        const check=bell(sin(.67*stripe+.22*k)/.12)*bell((z-27-8*sin(k))/23);
        const face=(turned?-1:1)*r;
        let c=light(mix(s.color,0x6c4631,.36),18-27*r*r+13*face+bark-27*check
            -42*bell(d/.88)+21*bell((d-1.66)/.94)-.31*s.slope-29*s.edge);
        const cap=(turned?src.w:src.h)*4-4-z;
        if(cap<5.5&&z>24) {
            const ring=hypot(r*4,(cap+1)*.79);
            c=mix(c,light(0x996b44,13*cos(4.1*ring)+23*grit-12*ring),
                clamp(5.5-cap)*clamp(s.lum/64));
        }
        // Each rope circles the whole stockade at the same lift. Bend
        // it around each pole, even on the narrow corner sections.
        const level=low?(heavy?17:20):heavy?(z<40?20:65):(z<45?27:68);
        const cord=z-level+1.85*r*r+.6*sin(.19*u);
        if(abs(cord)<5.4) {
            const twist=cos(1.19*cord+.97*u);
            const rope=light(0xb78145,24*twist-16*r*r+7*cord-9*abs(cord)+16*grit);
            c=mix(light(c,-46),rope,clamp(4.2-abs(cord)));
        }
        return c;
    };
}

function hedge(src,palette) {
    const sample=relief(src,palette);
    const vine=surface(src,c=>c>=167&&c<=174?1:2);
    return (i,j,index)=>{
        const s=sample(i,j);
        if(!s||index===255&&s.edge>.42)return -1;
        const x=i/2,y=j/2,t=grain(i>>1,j>>1)-.5;
        if(vine(i,j)?.mat===1) {
            const mid=sin(x*.53+y*.37+2*sin(.46*y));
            return light(s.color,19*mid+29*bell(mid/.19)+20*t-.37*s.slope-27*s.edge);
        }
        return light(s.color,12*sin(1.7*(x-y)+.8*sin(.44*x))+18*t-.56*s.slope-20*s.edge);
    };
}

function forest(src,palette) {
    const sample=relief(src,palette);
    return (i,j)=>{
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const grainy=grain(i>>1,j>>1)-.5;
        const shade=14*grainy-.55*s.slope-25*s.edge;
        if(src.id===267) {
            const pit=noise(x*.76,y*.76);
            return light(s.color,shade+28*grainy-47*bell((pit-.24)/.09)+21*bell((pit-.4)/.07));
        }
        if(src.id===264) {
            const u=.71*(y+(src.n<2?x:-x)),v=.71*(y+(src.n<2?-x:x));
            const row=floor(v/5),ridge=mod(u+row*3,6)-3;
            const scale=mod(v+.22*ridge*ridge,5);
            const c=mix(s.color,0x965731,clamp(s.lum/130)*.68);
            return light(c,shade+56*bell((scale-1)/.83)-40*bell((scale-4)/.65)-1.9*ridge*ridge);
        }
        const stalk=x+3.5*sin(.13*y+x*.23);
        const pulse=sin(.88*stalk+.71*y);
        return light(s.color,shade+13*pulse+19*bell(pulse/.18)+7*cos(1.87*stalk));
    };
}

// The western shore has two facing versions of the same yellow bloom.
function blossom(src,palette) {
    const leaf=forest(src,palette);
    return (i,j)=>{
        const x=(i+.5)/8-5.5,y=(j+.5)/8-4.5;
        const r=hypot(x,y),angle=Math.atan2(y,x);
        const petal=cos(5*angle);
        if(r<.7)return light(0xac520a,57-89*r-42*y+14*petal);
        if(r<1.69+.36*petal)
            return light(0xffc331,24*petal-26*y-31*bell((r-1.64-.36*petal)/.17));
        const c=leaf(i,j);
        if(c<0)return c;
        const vein=abs(abs(x)-abs(y))-.19*sin(r*2);
        return light(c,39*bell(vein/.21)+13*cos(4*r+2*vein));
    };
}

// A sinuous blade with a central ridge. Keep the green pommel jewel
// in its source cell so that its glint follows palette rotation.
function dagger(palette) {
    return (i,j,index)=>{
        if(index>=224&&index<255)return {slot:index,color:palette.readUIntBE(index*3,3)};
        const u=(i-j)/Math.SQRT2/2,v=(i+j+1)/Math.SQRT2/2;
        const pommel=hypot(u,v-54);
        if(pommel<5.4)return pommel>4.6?0x241104:light(0xb67d24,32*cos(1.25*pommel)-9*u);
        if(v>=38&&v<52&&abs(u)<3.3)return abs(u)>2.4?0x241813:light(0x754222,29*cos(1.73*v)-12*u);
        if(abs(u)<8.4&&abs(v-39+.05*u*u)<3)
            return light(0xb37c22,48*cos(.55*u)-32*(v-39+.05*u*u));
        if(v<1||v>39)return -1;
        const a=u-2.35*sin(v*.39)*clamp(v/7)*clamp((39-v)/6);
        const w=clamp((v-1)/13)*3.7+.38;
        if(abs(a)>w+.78)return -1;
        if(abs(a)>w)return 0x1d1920;
        return light(a<0?0xb4c7d5:0x58616c,64*bell(a/.75)+27*cos(.37*v)+35*bell((abs(a)-w+.56)/.38));
    };
}

export function goblinShape(src,palette) {
    const {id,n}=src;
    const solid=sample=>({sample,surface:'solid'});
    const pair=timber.get(id);
    if(pair?.includes(n))return solid(stockade(src,palette,n===pair[0]));
    if(id===374&&n===3)return solid(hedge(src,palette));
    if(id===346&&n===3)return solid(finish(src,palette,'stone'));
    if(id===467&&n<2)return solid(blossom(src,palette));
    if((id===264||id===267)&&n<4||id===467&&n<7&&n!==4)return solid(forest(src,palette));
    if(id===467&&n===4)return {...solid(finish(src,palette,'paint')),highColors:true};
    if(id===383&&n<2)return solid(finish(src,palette,'metal'));
    if(id===636&&n===0)return {...solid(dagger(palette)),highColors:true};
    if(id===937&&(n===1||n===6)||id===553&&n<5)
        return {...solid(finish(src,palette,'metal')),highColors:true};
    if(id===400&&n===5||id===402&&n===11)
        return {sample:remainsBrush(src,id,n,palette,noise),surface:'spirit'};
    if(id===853)return {sample:ghost(src,n,id),surface:'spirit'};
    return null;
}
