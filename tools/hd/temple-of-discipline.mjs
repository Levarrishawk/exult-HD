// SPDX-License-Identifier: GPL-2.0-or-later
// The Temple of Discipline, its bridge and its three lower chambers.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';
import {templeCarving} from './temple-of-logic.mjs';

const {abs,cos,hypot,max,min,round,sin}=Math;
const bevel=(d,r=.2)=>36*bell((d+.32)/r)-43*bell(d/r);

// The inserts and the recess share one centreline. Reverse the light
// on the cut into the table so it remains distinct from a loose piece.
function fork(x,y) {
    const u=abs(x-3.5);
    const arm=clamp(((4.15-y)*3.1+u*2.21)/14.49);
    const stem=hypot(u,y-min(8.4,max(4.15,y)));
    return min(stem,hypot(u-arm*2.21,y-4.15+arm*3.1));
}

function insert(n,x,y,s) {
    const d=fork(x,y);
    const k=clamp(1.24-.81*d+.18*sin(2.1*x-y));
    const colour=n===14?mix(0x536597,0xe0faff,k):
        n===15?mix(0x100e24,0x253898,k):mix(0x713311,0xffdf70,k);
    const shine=bell((x+y*.39-4.12)/.26)+.84*bell((x-y*.24-2.32)/.14);
    return light(mix(s.color,colour,.64),.35*s.slope-45*s.edge
        +70*shine-44*bell((d-1.12)/.22)+19*cos(2.3*y-x));
}

// Position the gold paving relative to each shape origin. The two
// wide sections have one extra pixel to the west.
function bridge(x,y,s,grit) {
    const u=x+36,v=y+36;
    const d=min(abs(u-2.2),abs(u-31.46),abs(v-2.22),abs(v-31.46));
    const fissure=noise(x*.46,y*.57)-.5;
    const gold=mix(0x743810,0xffda65,clamp((s.lum-43)/144));
    const sun=sin(.58*u+.31*v+.18*fissure);
    const corner=hypot(abs(u-16.83)-12.5,abs(v-16.83)-12.5);
    const pin=59*bell(corner/.48)-47*bell((corner-.84)/.2);
    return light(mix(s.color,gold,.47),.84*s.slope-29*s.edge+10*grit
        +14*fissure+pin+bevel(d-.13)+17*sun+18*bell((sun-.83)/.12));
}

function statue(n,x,y,s) {
    // The heads point right, down and left. Measure the face in the
    // direction of the jaw, and keep the base free of scale marks.
    const [u,v]=n===15?[x-18.3,y-7.4]:n===16?[y-13.2,6.25-x]:[8.1-x,y-10.16];
    const base=mix(s.color,0x80717b,.18);
    const eye=hypot(u*.91,v+.19*u);
    if(eye<.98) {
        const iris=mix(0x251c1e,0xf6b246,clamp(7*(abs(u)-.13)));
        return light(iris,110*bell(hypot(u+.33,v+.36)/.19)-110*bell((eye-.91)/.23));
    }
    let line=0;
    if(u>-5&&u<8&&abs(v)<5) {
        const lip=v-2.19+.18*u-.24*sin(u*.84);
        const arch=v+1.17-.3*u-.05*u*u;
        line=bevel(arch,.25)+bevel(lip,.23)-53*bell(hypot(u-4.75,v-.42)/.53);
    } else if(n===15?y<32:n===16?x<31:y<34) {
        const a=x+.32*y+.6*cos(y*.23),b=y-.24*x+1.1*sin(x*.32);
        const row=round(b/2.18);
        const wave=b-row*2.18+.74*cos(a*1.65+Math.PI*row);
        line=.56*bevel(wave);
    }
    return light(base,line+.65*s.slope-36*s.edge+9*(noise(.84*x,.77*y)-.5));
}

// Chased bronze. Repeat the coiled motif on the eighteen coffin lids
// and leave the outer step clear where the lid meets its plinth.
function bronze(id,x,y,s) {
    const base=mix(s.color,mix(0x572211,0xffce54,clamp(s.lum/169)),.39);
    let detail=0;
    if(id===243) {
        const u=x-14.68,v=y-24.2;
        const dist=min(12.2-abs(u),21.7-abs(v));
        detail=bevel(dist)+.75*bevel(dist-1.28);
        if(dist>2) {
            const wave=sin(.342*v);
            const braid=abs(u)-5.74*abs(wave);
            const diamond=abs(u)+abs(v-9.2*round(v/9.2));
            detail+=bevel(braid-.57)+bevel(braid+.8)+.8*bevel(diamond-2.13)
                +27*bell(hypot(braid,v-4.6-9.2*round((v-4.6)/9.2))/.74);
        }
    } else if(id===914) {
        const band=y-.31*x;
        detail=bevel(band-3.11)+bevel(band-6.82)+41*bell((x-6+.19*y)/.53);
    } else {
        // Brass straps on the silver and gold chests.
        const strap=min(abs(x-1.58-.24*max(0,y-4)),abs(x-15.34-.31*max(0,y-4)),abs(x-19.52));
        const stud=hypot(strap,y-5.33);
        detail=bevel(strap-.54)+bevel(y-10.47)
            +64*bell(stud/.39)-34*bell((stud-.61)/.21);
        const band=mix(s.color,0x83919c,.57);
        return light(mix(base,band,clamp(2-strap*2)),detail+.64*s.slope-37*s.edge);
    }
    return light(base,detail+.61*s.slope-35*s.edge+11*sin(.84*x-.31*y));
}

function fittings(src,palette) {
    const {id,n}=src,model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        if(c>=224)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8,y=(j+.5)/8,grit=grain(i,j)-.5;
        if(id===160)return bridge(x-src.left,y-src.above,s,grit);
        if(id===209) {
            if(n!==17)return insert(n,x,y,s);
            const d=fork(x,y);
            return light(mix(s.color,0x351f18,.29),-bevel(d-1.13)-36*s.edge+8*grit);
        }
        if(id===854)return statue(n,x,y,s);
        if(id===243||id===914||id===800)return bronze(id,x,y,s);
        let base=s.color,detail;
        if(id===210) {
            const rim=min(x,y,17-x,17-y);
            base=mix(base,0x343846,.34);
            detail=bevel(rim-1.45)+.6*bevel(rim-2.32)+9*sin(.75*x+.3*y);
        } else if(id===847) {
            const d=max(abs(x-8.6),abs(y-8.55));
            if(d<6.13) {
                base=mix(base,0x0d4936,.54);
                detail=12*sin(.88*x-.41*y)+8*cos(y*1.54);
            } else detail=bevel(d-6.42)+bevel(d-7.74)+19*cos(x*.81-y*.4);
        } else if(id===788) {
            const v=y-7.65,u=x-9.52-.96*v;
            const d=hypot(u,v*1.18);
            detail=bevel(d-2.05)+36*bell((d-1.32)/.21);
        } else if(id===293||id===849) {
            const u=id===293?y-x:x-y,v=id===293?x:y;
            const hem=abs(v-6.9);
            detail=11*sin(8*u)+9*sin(11*v)+bevel(hem-4.87)+14*cos(.53*u+v*.23);
        } else if(id===641) {
            detail=31*bell((y-2.82)/.25)-17*bell((y-3.71)/.26);
        } else {
            // Blue residue left by the acid. The rim still cycles.
            const r=hypot(x-3.98+.24*y,(y-5.1)*.76);
            base=mix(base,0x3362c7,.24);
            detail=34*bell((r-2.3)/.25)+22*sin(1.97*x+y*.63);
        }
        return light(base,detail+.55*s.slope-32*s.edge+8*grit);
    };
}

export function disciplineShape(src,palette) {
    const {id,n}=src;
    if(id===714&&n===2)return {surface:'solid',sample:templeCarving(src,palette)};
    if(id===748&&n===10) {
        // The guard barrier uses the north-south orientation. Only
        // the gold trim is opaque. Exult applies the four transforms.
        return {surface:'clear',sample:(i,j,c)=>c===7?
            light(0xd6a32b,28*sin(.4*(i+j))):-1};
    }
    if(id===912&&n===24)return {surface:'spirit',sample:fittings(src,palette)};
    if(id===160&&n>=8&&n<=11||id===209&&n>=14&&n<=17||id===210&&n===4||
        id===243&&n===4||id===641&&n===25||id===788&&(n===8||n===9)||
        id===800&&(n===2||n===4)||id===847&&n===30||id===854&&n>=15&&n<=17||
        (id===293||id===849)&&n===9||id===914&&n===0)
        return {surface:'solid',sample:fittings(src,palette)};
    return null;
}
