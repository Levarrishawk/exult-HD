// SPDX-License-Identifier: GPL-2.0-or-later
// Temple of Enthusiasm. The original frames determine every object
// outline and the moving palette inks in the western gallery.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';

const {abs,atan2,cos,hypot,max,min,PI,round,sin}=Math;
const bevel=(t,w=.21)=>39*bell((t+.29)/w)-46*bell(t/w);
const repeat=(t,span)=>t-span*round(t/span);

// The top is centred above and to the left of the foot. Lay the
// joints along radii on the coping and stagger them down the shaft.
function well(x,y,s,grit) {
    const u=x-19.7,v=y-19.7,r=hypot(u,v);
    const angle=atan2(v,u),pits=noise(.8*x,.8*y)-.5;
    const sediment=sin(x*.96-.61*y+1.21*noise(.42*x,.42*y));
    let base=s.color,detail=14*grit+10*pits+9*sediment;
    if(r<11.1) {
        const shade=clamp((u-v+9)/16);
        base=mix(base,0x12151c,.89*shade);
        const joint=repeat(u-v+2*round((u+v)/5.7),6.2);
        detail=(1-.88*shade)*(detail+.68*bevel(joint)+.58*bevel(repeat(u+v,5.7)));
    } else if(r<19.8) {
        const joint=repeat(angle*16,PI*2);
        base=mix(base,0xd8c6b1,.22);
        detail+=bevel(joint+.12*pits,.17)+bevel(r-11.63)+bevel(r-19.13);
        // Alternating coils between the inner and outer mouldings.
        const band=abs(r-15.31);
        const wave=band-abs(1.6*sin(8*angle));
        detail+=.76*bevel(wave)+.63*bevel(band-2.42);
        detail+=21*bell(hypot(band,joint)/.47)+7*cos(round(angle*8/PI)*3.1);
    } else {
        const across=(u-v)*.7071;
        const down=(u+v)*.7071-Math.sqrt(max(0,392-across*across));
        const row=round(down/5.1);
        const joint=repeat(19.8*angle+row*3.4,7.1);
        detail+=.75*bevel(repeat(down,5.1))+.71*bevel(joint+.28*pits);
        base=mix(base,0x796152,.13);
    }
    return light(base,detail+.62*s.slope-39*s.edge);
}

// The last three prisms are surrounded by two translucent palette
// transforms. Keep the engine's halo clear of the opaque facets.
function prism(src,palette) {
    const {w,h,n}=src;
    const core=src.pixels.map(c=>c>=240?255:c);
    const model=relief({w,h,pixels:core},palette);
    const tint=[0xe2e0e9,0xf6f6ff,0x475bff,0xff461f,0x52ed21][n>4?n-3:n];
    return (i,j,c)=>{
        if(c>=240)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8-w/2,y=(j+.5)/8-h/2;
        const u=abs(x),v=abs(y),r=u+v;
        const rim=n===0?3.14:4.12;
        const facet=u-.44*v-.73;
        const gleam=hypot(x+.74,y+1.68);
        const ray=sin(atan2(y,x)*4+.32);
        const depth=clamp((rim-r)*.93);
        const base=mix(s.color,tint,.45*depth);
        const detail=bevel(r-rim+.48)+.64*bevel(facet,.15)+24*ray
            +132*bell(gleam/.57)+26*bell((y+.31*x+.54)/.18);
        return light(base,detail+.52*s.slope-35*s.edge);
    };
}

function hammer(n,x,y,s,c) {
    // Rotate the striking head into local coordinates for each pose.
    const [u,v]=n<=1?[(x-y+.57)*.7071,(x+y-10.35)*.7071]:
        n===2?[x-5.5,y-3.7]:n===3?[y-5.5,11.38-x]:[x-5.5,11.41-y];
    if(v>3.18) {
        const band=repeat(v,2.36);
        return light(mix(s.color,0x673a20,.17),.76*s.slope-38*s.edge+
            16*cos(3.4*u)+.4*bevel(band-.63*u));
    }
    const metal=c>=120&&c<=127?0xc3c6d1:0xe8aa37;
    const stamp=abs(u)+abs(v)-1.43;
    const flash=bell((v+.18*u+1.18)/.34);
    return light(mix(s.color,metal,.23),.81*s.slope-42*s.edge+76*flash+
        bevel(abs(u)-3.27)+.76*bevel(stamp)+22*cos(1.34*v));
}

function details(src,palette) {
    const {id,n}=src,model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        if(c>=224)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8,grit=grain(i,j)-.5;
        if(id===617)return well(x,y,s,grit);
        if(id===942)return hammer(n,x,y,s,c);
        let base=s.color,detail=10*grit;
        if(id===544) {
            const vein=noise(x*.46,y*.61)-.5;
            const seam=repeat(y-x*.47+.7*sin(.78*x)+1.5*vein,7.65);
            detail+=.64*bevel(seam,.16)+16*vein+8*sin(y*.76+x*.37);
        } else if(id===293||id===849) {
            const [u,v]=id===293?[y-x,x]:[x-y,y];
            const edge=min(v,22-v);
            const braid=abs(edge-2.82)-1.1*abs(sin(u*.72));
            detail+=12*sin(7.8*u)+11*cos(9.25*v)+.73*bevel(braid);
            base=mix(base,0xdfb54e,.32*bell(braid/.54));
        } else if(id===587) {
            const seam=repeat(x+.28*y,6.53);
            detail+=.54*bevel(seam)+31*bell((y-.16*x-6)/.52);
            base=mix(base,0x1b1b27,.26);
        } else if(id===715) {
            detail+=15*sin(x*1.9+y)+.57*bevel(repeat(y-.5*x,3.94));
        } else if(id===682) {
            base=mix(base,0x2534c3,.23);
            detail+=50*bell((x+.32*y-7.2)/.53)+22*sin(x*.8-y*.6);
        } else {
            // Brass wand, sceptre and the two serpent carvings.
            const cross=id===548&&n===1?x-y:x;
            const flash=cos(.98*cross+.29*y);
            if(c<16)base=mix(base,0xd7a13f,.19);
            detail+=17*flash+47*bell((flash-.86)/.1)+.51*bevel(repeat(y-.45*x,3.26));
        }
        return light(base,detail+.73*s.slope-36*s.edge);
    };
}

export function enthusiasmShape(src,palette) {
    const {id,n}=src;
    if(id===445&&n>=0&&n<=7)
        return {surface:n>=5?'clear':'solid',sample:prism(src,palette)};
    if(id===617&&n===0||id===942&&n>=0&&n<=4||id===548&&(n===0||n===1)||
        id===682&&n===13||id===587&&n===4||id===476&&n===0||id===715&&n===1||
        (id===293||id===849)&&n===8||id===544&&(n===10||n===11)||id===688&&(n===0||n===3))
        return {surface:'solid',sample:details(src,palette)};
    return null;
}
