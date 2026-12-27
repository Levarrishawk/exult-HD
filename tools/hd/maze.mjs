// SPDX-License-Identifier: GPL-2.0-or-later
// The Silver Seed Maze, the approach through Serpent's Fang and the
// separate cave passages east of the Isle of Crypts.
import {carved} from './monitor.mjs';
import {finish} from './monitor-interiors.mjs';
import {remainsBrush} from './remains.mjs';
import {bell,clamp,noise,surface} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';

const {abs,cos,hypot,sin}=Math;
const live=(palette,c)=>({slot:c,color:palette.readUIntBE(3*c,3)});

// The room scripts place, remove and replace these specific wall frames.
// In particular, 475.10 is stone, despite the other Wall of Lights frames.
// Continue the courses of the stationary walls through each moving section.
// The black cutaways and the outside corners need exact coverage.
const stone=new Map([[728,4],[475,10],[534,0],[774,15],[441,9]]);
function block(src,palette) {
    const masonry=carved(src,palette,src.id!==441);
    return (i,j,c)=>{
        if(c===255)return -1;
        if(c===0)return 0;
        const color=masonry(i,j);
        return color<0?palette.readUIntBE(3*c,3):color;
    };
}

// Chain, pointed bars and the two cross rails. Work in the axes of
// the portcullis so its repeated panels catch the light along each rail.
function portcullis(src,palette) {
    const chain=finish(src,palette,'metal');
    return (i,j,c)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(y<15||x<1&&y<20&&c>15) {
            if(c===255)return -1;
            const iron=chain(i,j,c);
            const base=iron<0?palette.readUIntBE(3*c,3):iron;
            const t=(x+y)*.5-1.5,v=t-4*Math.round(t/4);
            const r=hypot((x-y+.33)*.58,v*.54);
            return light(base,73*bell((r-.74)/.21)-38*bell(r/.37)-17*v);
        }
        // In the sloping frame the seven bars are five pixels apart.
        // Measure across them in the plane of the gate. Only the tips
        // taper. Keep the source silhouette at the chain attachment.
        const u=x-y+15.5,d=u-5*Math.round(u/5);
        const rail=abs(y-23)<abs(y-33)?y-23:y-33;
        const tip=y<17||y>=38;
        if(tip&&c===255)return -1;
        if(!tip&&(u< -1.98||u>31.98||abs(d)>1.98&&abs(rail)>1.98))return -1;
        const dark=0x18131b;
        if(abs(rail)<1.93) {
            if(abs(rail)>1.48)return dark;
            const pin=hypot(.8*d,rail);
            const base=mix(0x513313,0xc69038,.46-.35*rail);
            if(pin<.8)return pin>.59?0x472610:light(0xd89634,-84*(d+rail));
            return light(base,56*bell((rail+1.1)/.22)-24*bell((rail-1.19)/.22));
        }
        const width=1.4*clamp(Math.min(y-15,38.5-y)/2);
        if(abs(d)>width||tip&&c===0)return dark;
        const metal=mix(0x61360e,0xdeaa3b,.45+.48*d);
        const tarnish=clamp(1.3-abs(y-25)/3.5)*(.6+.25*sin(2*u));
        const shine=46*bell((d-.71)/.26)-29*bell((d+.22)/.24)+12*cos(2.2*y);
        return light(mix(metal,0x658019,tarnish),shine-31*bell((abs(rail)-2.1)/.53));
    };
}

// The automaton has pale gold plate and dark joints. The animated suit
// has a separate copper ramp. Anchor their reflections to the moving pose.
export function armour(src,palette,gold=src.id===734) {
    // Keep even the thin dark joints between overlapping plates.
    const plate=surface(src,c=>c===0||c===133?4:c===192||c===72?3:1,
        c=>(palette[3*c]+palette[3*c+1])/(gold?496:351));
    let sx=0,sy=0,count=0;
    for(const [p,c] of src.pixels.entries())if(c===192||c===72) {
        sx+=p%src.w+.5;
        sy+=Math.floor(p/src.w)+.5;
        ++count;
    }
    if(count) {sx/=count;sy/=count;}
    return (i,j)=>{
        const s=plate(i,j);
        if(!s)return -1;
        if(s.mat===4)return 0x100d16;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        if(s.mat===3) {
            const u=x+src.left-sx,v=y+src.above-sy;
            const facet=abs(u)+1.36*abs(v);
            return light(mix(0x204276,0xd4fcff,1.16-.36*facet),31*(u-v)+38*s.slope);
        }
        const arc=x-.76*y+.4*sin(.69*y+.24*x);
        const t=clamp(1.18*s.shade-.12+.21*s.slope-.13*s.boundary);
        const half=mix(0x301627,gold?0xb5751a:0xa34711,1.9*t);
        const c=mix(half,gold?0xfff5bc:0xffaf51,(t-.49)*2);
        const gleam=bell((sin(1.28*arc)-.84)/.18);
        const bevel=29*s.slope-20*s.boundary-31*s.edge;
        return light(c,bevel+29*gleam*t+5*cos(4*arc)+8*(noise(3*x,3*y)-.5));
    };
}

function helm(src,palette) {
    const metal=finish(src,palette,'metal');
    return (i,j,c)=>{
        const v=metal(i,j,c);
        if(v<0||c===0||c===131)return v;
        const x=(i+.5)/8-4.5,y=(j+.5)/8-7.5;
        const brow=y+x-.2;
        const crest=x-.19*y;
        const gold=mix(v,0xffb933,.17);
        const rim=30*bell((brow+1.07)/.42)-38*bell((brow-.94)/.32);
        const flash=bell(hypot(x,y)/.85);
        const nose=bell(crest/.43)*clamp(y+.7);
        return light(gold,rim+66*nose+55*flash+24*bell(brow/.66)+6*cos(6*crest));
    };
}

function arrows(src,palette) {
    const metal=finish(src,palette,'metal');
    return (i,j,c)=>{
        if(c>=240&&c<=243)return live(palette,c);
        const ink=metal(i,j,c);
        if(ink<0||c===0)return ink;
        const x=(i+.5)/8,y=(j+.5)/8;
        return light(ink,9*sin(4*x+2*y)+19*bell((x+y-src.w)/1.6));
    };
}

// Keep individual flecks in the entrance and transporter rooms. The
// second frame has a different origin and a narrower dispersal pattern.
function dust(src,palette) {
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=i>>3,y=j>>3;
        const u=((i&7)+.5)/8-.5,v=((j&7)+.5)/8-.5;
        const r=hypot(1.2*u+.19*v,v);
        if(r>.41+.23*noise(x,y))return -1;
        const salt=24*(noise(i*.42,j*.45)-.5);
        return light(palette.readUIntBE(3*c,3),salt-37*(u+v)-24*r);
    };
}

function effigy(src,palette) {
    const folds=finish(src,palette,'cloth'),trim=finish(src,palette,'metal');
    return (i,j,c)=>{
        if(c<16||c>29)return trim(i,j,c);
        const red=folds(i,j,c);
        if(red<0)return red;
        const x=i/8,y=j/8;
        const seam=sin(.88*x-.56*y+.57*sin(.58*y));
        return light(mix(red,0xb31223,.12),13*seam+4*cos(9*seam));
    };
}

export function mazeShape(src,palette) {
    const {id,n}=src;
    if(stone.get(id)===n)return {surface:'solid',sample:block(src,palette)};
    if(id===272&&n===1)return {surface:'solid',sample:portcullis(src,palette)};
    if(id===550||id===734)return {surface:'solid',actor:true,sample:armour(src,palette)};
    if(id===402&&n===28)return {surface:'spirit',sample:remainsBrush(src,id,n,palette,noise)};
    if(id===1013&&n===0)return {surface:'lit',sample:helm(src,palette)};
    if(id===591)return {surface:'solid',sample:arrows(src,palette),highColors:true};
    if(id===525&&n<2)return {surface:'ground',sample:dust(src,palette)};
    if(id===998&&n===4)return {surface:'solid',sample:effigy(src,palette)};
    if(id===152&&n===20) {
        // The fiery pad in the northern caves uses the orange cycle.
        // Keep each source phase through the center of the facets.
        return {surface:'lit',sample:(i,j,c)=>{
            if(c===255)return -1;
            const d=cos(.59*(i-j))+.42*sin(.56*j);
            if((i&7)===(j&7)||d<.8)return live(palette,c);
            return light(palette.readUIntBE(3*c,3),58*(d-.8));
        }};
    }
    return null;
}
