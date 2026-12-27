// SPDX-License-Identifier: GPL-2.0-or-later
// Draw in the original oblique projection. Dimensions in this file are
// display pixels, sampled four times per pixel like the actors and trees.
import {mix,light} from './portraits.mjs';
import {roofing} from './roofs.mjs';
import {roofFrames,rooftop} from './rooftops.mjs';
import {sectionType,sectionBrush,partner} from './sections.mjs';
import {panelFrames,panelBrush} from './panels.mjs';
import {cryptFrames,cryptBrush} from './crypt.mjs';
import {orreryFrames,orreryBrush} from './orrery.mjs';
import {gardenFrames,gardenBrush} from './garden.mjs';
import {transportFrames,transportBrush} from './transport.mjs';
import {miscFrames,miscBrush,miscSurface} from './misc.mjs';
import {remainsFrames,remainsBrush,remainsSurface} from './remains.mjs';
import {alternateFrames} from './alternates.mjs';
import {streetLamp} from './lamps.mjs';
import {equipmentFrames} from './equipment.mjs';
import {doorLeaf,casing,shutter} from './joinery.mjs';
import {well} from './wells.mjs';
import {shopSign} from './signs.mjs';
import {roundProp,carriage} from './cart.mjs';
import {fences,fenceBrush} from './fences.mjs';
import {wallFrames,wallBrush} from './masonry.mjs';
import {fittings,fittingBrush} from './fittings.mjs';
import {pennant} from './pennants.mjs';
import {waterfrontFrames,waterfront} from './waterfront.mjs';
import {raisedFloors,raisedFloor} from './floors.mjs';
import {furnitureFrames,furniture} from './furniture.mjs';
import {tabletopFrames,tabletop} from './tabletop.mjs';
import {decorationFrames,decoration} from './decorations.mjs';
import {ornamentFrames,ornament} from './ornaments.mjs';
import {fixtureFrames,fixture,hasFire} from './fixtures.mjs';
import {tradeFrames,trade} from './trade.mjs';
import {stainedGlass} from './stained-glass.mjs';
import {cavernFrames} from './cave-walls.mjs';
import {propSurface} from './dungeon-props.mjs';
import {magicSurface} from './magic.mjs';
import {artifacts} from './artifacts.mjs';
import {guardianSurface} from './guardian.mjs';
import {mountainGroups,cliffs,stones} from './mountains.mjs';
import {wildernessFrames} from './wilderness.mjs';
import {maritimeFrames,maritime} from './maritime.mjs';

const {sin,cos,hypot,floor,abs,max,min,exp}=Math;
const clamp=t=>min(1,max(0,t));
const mod=(x,p)=>x-p*floor(x/p);
const bell=(d,w)=>exp(-((d/w)**2));
function hash(x,y) {
    let z=Math.imul(x,374761393)+Math.imul(y,668265263);
    z=Math.imul(z^(z>>>13),1274126177);
    return ((z^(z>>>16))>>>0)/4294967296;
}
function noise(x,y) {
    const i=floor(x), j=floor(y);
    const a=x-i,b=y-j;
    return (1-b)*(hash(i,j)*(1-a)+hash(i+1,j)*a)+b*(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a);
}

// Interpolate colors in RGB. Renormalize at the alpha edge so transparent
// palette entries and adjacent runs never leave a colored fringe.
function surface(source,palette) {
    const {w,h,pixels}=source;
    const ink=Array.from({length:256},(_,i)=>palette.readUIntBE(i*3,3));
    const get=(x,y)=>x<0||y<0||x>=w||y>=h ? 255 : pixels[y*w+x];
    const lum=c=>((c>>16)+2*(c>>8&255)+(c&255))*0.25;
    const heights=ink.map(lum);
    return (x,y)=>{
        const u=x*0.25-0.5, v=y*0.25-0.5;
        const i=floor(u), j=floor(v);
        const a=u-i,b=v-j;
        const c00=get(i,j),c01=get(i,j+1),c10=get(i+1,j),c11=get(i+1,j+1);
        const p=c00===255?0:(1-a)*(1-b), q=c10===255?0:a*(1-b);
        const r=c01===255?0:(1-a)*b, s=c11===255?0:a*b;
        const opacity=p+q+r+s;
        if(opacity<0.49) return null;
        const color=mix(mix(ink[c00],ink[c10],q/(p+q||1)),
            mix(ink[c01],ink[c11],s/(r+s||1)),(r+s)/opacity);
        const slope=c11===255||c00===255 ? 0 : heights[c11]-heights[c00];
        return {color,lum:lum(color),slope,edge:clamp((0.82-opacity)*3)};
    };
}

// Growth lines turn around an elliptical knot. Change their phase at
// every plank. Short split fibers are brightest on their worn lip.
function timber(base,along,across,board,scale=1) {
    const phase=hash(board,45)*89;
    const s=mod(along+phase,97)-48, t=mod(across+phase*0.2,23)-11;
    const k=hypot(s/7,t/3.6);
    const u=across+phase+0.83*sin(0.10*along+phase)+0.32*cos(along*0.24-0.17*across)
        +1.25*t*bell(k,1.32);
    const drift=0.68*sin(along*0.34+u)+0.22*sin(along*0.75);
    const channel=mod(u*1.16+drift*0.35,5.7);
    const dent=hash(floor(u*1.5),floor(along/21)+board);
    let value=5*cos(u*0.74)+4.3*sin(2.54*u+drift)+2.5*sin(u*5.25);
    value+=dent*(15*bell(channel-2.6,0.52)-25*bell(channel-1.65,0.61));
    if(k<2.7) value+=17*cos(9*k)*bell(k,1.5)-34*bell(k,0.63);
    value+=12*(hash(floor(along),floor(across))-0.5);
    return light(base,value*scale);
}

function pin(color,x,y,r=1.9) {
    const d=hypot(x,y);
    if(d>r+1.4) return color;
    const iron=mix(0x312622,0xc9b69c,0.4-(x+y)*0.45/r);
    return mix(color,mix(0x1d120d,iron,clamp(r-d+0.5)),clamp(r+1.38-d));
}
function boards(s,x,y,id) {
    const post=id===497;
    const side=id===349 || id===371;
    const width=side?x:y;
    const u=side?y:x;
    const k=x-y;
    if(post && max(x,y)<36) {
        const d=hypot((x-16)*0.87,y-19);
        const ring=d+0.47*sin(0.62*x)*sin(y*0.31)+0.28*cos(x+y);
        const crack=abs(x-15+0.45*(y-20)+0.5*sin(y*0.9));
        return light(0xaa7951,10*sin(ring*2.35)+7*cos(ring*1.21)-20*bell(d,4)
            -49*bell(crack,0.66)*clamp((y-17)/13)-26*bell(max(x,y)-35,1.8)
            +16*(hash(floor(x),floor(y))-0.5));
    }
    if(post) {
        const bevel=21*bell(k-1.4,1.2)-23*bell(k+1,0.95);
        const base=mix(k>0?0x8d5736:0x412416,s.color,0.26);
        let col=timber(base,(x+y)*0.55,k,9,0.9);
        col=light(col,bevel-23*clamp((max(x,y)-97)/13));
        return pin(col,k-13,y-55);
    }
    if(width<36 || width>=100) {
        const cap=width<36;
        const a=cap?width:width-100;
        const base=mix(cap?0x905c3d:0x4c2c19,s.color,0.47);
        return light(timber(base,u,width,cap?42:38),15*bell(a-5,1.6)-25*bell(a-2,1.2)
           -25*bell(a-(cap?34:11),1.9));
    }
    // The planks lie between the sill and the top rail. The wall facing
    // the viewer is sheltered under the eave.
    const v=u-width;
    const n=floor((v+31)/16);
    const q=mod(v+31,16);
    const wood=side?0x855539:0x5e391f;
    const col=timber(mix(wood,s.color,0.32),width,v,n,0.76);
    const relief=10*(hash(n,14)-0.5)-33*bell(q-1,1.07)+17*bell(q-3,0.82)
        -15*bell(q-15,1.1)-24*bell(width-36,11)-16*bell(width-99,5);
    return pin(light(col,relief),q-8,width-93,1.4);
}

function stone(s,x,y,seed) {
    // Use the original joints as a relief map, including the returns
    // on the parapets. Break the edges with small chips and mineral veins.
    const xx=x+(seed&255), yy=y+((seed>>8)&255);
    const grain=hash(floor(xx),floor(yy));
    const field=noise(xx/8,yy/8);
    const chips=noise(xx/2.35,yy/2.35);
    const pits=clamp((chips-0.73)*7);
    const vein=bell(sin(0.098*xx+0.12*yy+2.6*field+chips*0.48),0.11);
    const relief=clamp(abs(s.slope)/60);
    const crack=clamp((field-0.56)*7)*vein;
    const bevel=max(-22,min(26,-s.slope*0.36));
    const fade=clamp(s.lum/55);
    let color=light(s.color,fade*((field-0.5)*25+(chips-0.5)*18+(grain-0.5)*23
        -24*crack-23*pits+bevel*(0.66+0.7*grain)));
    const moss=clamp((noise(xx/17,yy/17)-0.62)*4)*relief*clamp((118-s.lum)/42);
    color=mix(color,0x59602b,fade*moss*(0.25+0.52*grain));
    return color;
}

function door(s,x,y,id,n,c) {
    const along=id===376?x:y, across=id===376?y-x:x-y;
    if(n<3 || (n>=8 && n<=10)) return doorLeaf(across,along,id===376,n,timber);
    // Retain the original metalwork and magical seals on the other leaves.
    const metal=(c>=118 && c<=133) || (n>=4 && n<8) || n>=12;
    if(metal) {
        const spec=clamp(s.lum/66);
        return light(s.color,spec*(4*sin(1.74*along+across*0.32)
            +9*cos(0.27*across)-max(-26,min(30,s.slope*0.42))));
    }
    if(c<102 || c>=118) return s.color;
    const t=mod(across+4,24);
    const a=timber(mix(s.color,0x864d2b,0.23),along,across,floor(across/24));
    const edge=14*bell(t-3,1)-27*bell(t-1,1)-8*bell(t-23,1.4);
    let wood=light(a,edge-12*bell(along-4,4));
    if(n>=8 && n<12 && across>4 && across<119) {
        // Short hand-forged hinge straps on the fixed stile.
        const v=min(abs(across-24),abs(across-96));
        if(v<4 && along<30) {
            const strap=light(0x463e36,29*bell(v-2.1,0.6)-30*bell(v-3.7,0.8));
            wood=mix(wood,strap,clamp(28-along-v*1.6));
            wood=pin(wood,along-11,v,1.7);
        }
    }
    return wood;
}
function windowGlass(s,x,y,id,n,c) {
    const u=id===438 ? x-y : y-x, v=id===438 ? y : x;
    if(n===0 || n===1 || n===3) return casing(u,v,id===732,n,timber);
    if(c>=240 && c!==255) {
        // Leave the panes clear for Exult's native translucency tables.
        const a=mod(u+v*1.25,22), b=mod(u-v*1.25,22);
        const d=min(a,b,22-a,22-b);
        if(d>0.94) return -1;
        return light(0x524332,33*bell(d-0.68,0.21));
    }
    if(n>=4 || c===0) return light(s.color,max(-20,min(19,-s.slope*0.34)));
    const frame=mix(0x6b4a31,s.color,0.44);
    return light(timber(frame,u,v,3,0.59),22*bell(v-6,1.24)-26*bell(v-15,1.7)
        +23*bell(v-51,1.8)-19*bell(v-58,1));
}

const doors=[270,376];
const glass=[438,732];
const walls=[345,349,355,371,497];
const rails=[379,879];
const hardware=[935,936];
const shutters=[290,291,322,372];
const cart=[301,652,660,757,773,774];
const signs=[360,361];
const lamps=[435,481,535,336,338];
const rubble=[201,202];
// The broken low walls and the rock fragment have irregular outlines.
const fragments=[[257,[2]],[378,[8]],[538,[8]],[420,[1]]];
const matches=(frames,id,n)=>frames.some(([shape,ns])=>shape===id && (!ns || ns.includes(n)));
const roofs=[170,174,176,891,956,962,963];

// Limit special treatments to the verified shapes and frame families.
// Frames not listed here retain their original game art.
export const architecture=[
    [470],[740],[258],[434],[292,[0,1,2,3]],
    ...[170,176,891,956].map(id=>[id]),[174,[6]],[962,[0,1,2,3,4,10,11,12]],[963,[5,10]],
    [345,[0]],[349,[0]],[355,[0]],[371,[0]],[497,[9]],
    ...wallFrames,...fragments,
    ...[...doors,...glass,...shutters,...hardware,...signs,...cart,...rubble,819,889,526,435,481,535].map(id=>[id]),
    [336,[6,9]],[338,[6,9]],...fences,[379,[0,3,8]],
    [879,[2]],...fittings,[232]
];

// The projected silhouette of a wall or door can stop a light ray. Keep
// the transparent parts of windows, openings, bars and broken walls clear.
function lightRole(id,n,surface) {
    if(surface==='lit') {
        if(id===526)return 'lamp';
        if(id===338 || id===307)return 'candle';
        if(id===435)return 'sconce';
        if(id===701)return 'torch';
        if([664,739,825,831,872].includes(id))return 'hearth';
    }
    if(surface!=='solid')return;
    const section=sectionType(id,n);
    if(['door','field','grey','red','oak','lime','log','iron'].includes(section)
        || matches(wallFrames,id,n) || doors.includes(id)
        || (!section && walls.includes(id)))return 'wall';
}

// Preserve frames.txt byte for byte for existing readers and the frame
// registration tests. The optional companion uses the same source hashes.
export function lightManifest(frames) {
    const lights=['exult-bg-lights-4x-v1','# shape frame fnv1a material'];
    for(const row of frames) {
        const [id,n,,,hash,,,mode,surface]=row.split(' ');
        if(mode!=='rgb')continue;
        const role=lightRole(+id,+n,surface);
        if(role)lights.push([id,n,hash,role].join(' '));
    }
    return lights.join('\n')+'\n';
}

export function lightingSurface(id,n=0) {
    if(alternateFrames.get(id)?.includes(n))return 'solid';
    if(remainsFrames.get(id)?.includes(n))return remainsSurface(id,n);
    if(miscFrames.get(id)?.includes(n))return miscSurface(id,n);
    if(n<transportFrames.get(id))return id===267&&n===1?'spirit':'solid';
    if(gardenFrames.get(id)?.includes(n))return 'solid';
    if(n<orreryFrames.get(id)){
        if(id===177)return 'spirit';
        return id===307&&n===1||id===988&&n===8?'lit':'solid';
    }
    if(n<cryptFrames.get(id))return id===667?'spirit':'solid';
    if(panelFrames.get(id)?.includes(n))return id===436?'glass':id===161||id===162?'roof':'solid';
    const section=sectionType(id,n);
    if(section)return section==='mask'?undefined:section==='glass'?'clear':'solid';
    if(roofFrames.get(id)?.includes(n))return id===954 || id===853 ? 'clear':'roof';
    if(maritimeFrames.get(id)?.includes(n))return 'solid';
    if(wildernessFrames.get(id)?.includes(n))return 'solid';
    if(mountainGroups.has(id)||cliffs.has(id)||stones.has(id))return 'solid';
    const chamber=guardianSurface(id,n);
    if(chamber)return chamber;
    if(artifacts.has(id))return id===754||id===842?'glass':'solid';
    const magic=magicSurface(id);
    if(magic)return magic;
    const prop=propSurface(id,n);
    if(prop)return prop;
    if(cavernFrames.get(id)?.includes(n))return 'solid';
    if(equipmentFrames.get(id)?.includes(n)) {
        if(id===604)return 'glass';
        return id===701||id===553||id===551||id===782?'lit':'solid';
    }
    // The Ferryman is a world object. His four palette glints cycle
    // over opaque artwork but do not cast light onto the boat.
    if(id===155 || id===210 || id===423) return 'solid';
    // Lasher's horn and Kissme's two aura poses carry live palette ink.
    if(id===375||(id===382&&(n===9||n===25)))return 'solid';
    if(tradeFrames.has(id)) return id===518 && (n<10 || n>=20)?'clear':'solid';
    if(roofs.includes(id)) return 'roof';
    // Spark and Chuckles use transform ink 250, and Syria's armor uses
    // 253 in 14 poses. Sampled opacity keeps their HD silhouettes opaque
    // while Exult still applies those transforms to the classic buffer.
    if(id===299 || id===317 || id===337 || id===489 || id===467 || id===463) return 'spirit';
    // A few pixels on Komor's and Fenn's sprites carry transforms too.
    if(id===449 || id===450) return 'spirit';
    // Exult's glass mode draws detail after the source transforms. The
    // acid slug's trail and the wisp's halo also need that ordering.
    if(glass.includes(id) || id===508 || id===512 || id===491 || id===534) return 'glass';
    if(id===526 || id===338 || hasFire(id,n)) return 'lit';
    if(fixtureFrames.has(id)) return 'solid';
    if(waterfrontFrames.has(id) || raisedFloors.has(id) || furnitureFrames.has(id) || tabletopFrames.has(id)
        || decorationFrames.has(id) || ornamentFrames.has(id)
        || architecture.some(([shape])=>shape===id)) return 'solid';
}

export function architectureBrush(source,n,seed,id,palette) {
    if(remainsFrames.get(id)?.includes(n))return remainsBrush(source,id,n,palette,noise);
    if(miscFrames.get(id)?.includes(n))
        return miscBrush(source,id,n,{timber,pin,noise,hash,palette});
    if(n<transportFrames.get(id))
        return transportBrush(source,id,n,{timber,pin,noise,palette});
    if(gardenFrames.get(id)?.includes(n))
        return gardenBrush(source,id,n,{timber,pin,noise,hash,palette});
    if(n<orreryFrames.get(id))
        return orreryBrush(source,id,n,{timber,pin,noise,hash,palette});
    if(n<cryptFrames.get(id))
        return cryptBrush(source,id,n,{surface,timber,pin,noise,hash,palette});
    if(panelFrames.get(id)?.includes(n))
        return panelBrush(source,id,n,palette,{surface,timber,pin,noise,hash});
    if(sectionType(id,n)||partner(id,n))
        return sectionBrush(source,id,n,palette,{surface,timber,pin,noise,hash,stone});
    if(roofFrames.get(id)?.includes(n))
        return rooftop(source,id,n,palette,{surface,timber,pin,noise,hash});
    if(maritimeFrames.get(id)?.includes(n))
        return maritime(source,id,n,seed,palette,{surface,timber,pin,noise,hash});
    if(tradeFrames.get(id)?.includes(n))
        return trade(source,id,n,palette,{surface,timber,pin,noise,hash});
    if(fixtureFrames.get(id)?.includes(n) || (id===897 && n>=2) || (id===944 && n<2) || [435,481,535].includes(id))
        return fixture(source,id,n,palette,{surface,timber,noise,hash,pin});
    if(id===508 || id===512 || (id===438 && n>=4 && n<=7) || (id===732 && (n===4 || n===5)))
        return stainedGlass(source,id,n,palette,{surface,hash,noise});
    if(ornamentFrames.has(id) || id===697)
        return ornament(source,id,n,palette,{surface,timber,noise,hash,pin});
    if(decorationFrames.has(id) && n<decorationFrames.get(id))
        return decoration(source,id,n,palette,{surface,timber,noise,hash});
    if(tabletopFrames.get(id)?.includes(n)) return tabletop(source,id,n,palette,{surface,timber,noise,hash});
    if(furnitureFrames.has(id)) return furniture(source,id,n,palette,{surface,timber,pin,noise,hash});
    if(waterfrontFrames.get(id)?.includes(n)) return waterfront(source,id,n,seed,palette,{timber,pin,noise,hash});
    if(raisedFloors.get(id)?.includes(n)) return raisedFloor(source,id,n,seed,{timber,pin,noise,hash});
    if([819,774,258,434].includes(id)) return roundProp(id,n,timber);
    const vehicle=(cart.includes(id)||id===292) && !(id===301&&n>=4 || id===652&&n>=8);
    if(signs.includes(id) && n<=12) return shopSign(source,n,id,timber);
    if(id===470 || id===740) return well(source,n,id,timber,noise);
    if(roofs.includes(id)) return roofing(source,n,id);
    if(id===889 || id===526) return streetLamp(source,n,id===526);
    if(matches(wallFrames,id,n))
        return wallBrush(source,id,n,seed,noise);
    if(id===232)return pennant(source,n,noise);
    if(matches(fittings,id,n))return fittingBrush(id,n,timber,noise,pin);
    if(matches(fences,id,n)) return fenceBrush(id,n,timber,noise,pin);
    const sample=surface(source,palette);
    const masonry=matches(fragments,id,n) || (id===202 && n%2===0);
    const wall=walls.includes(id), gate=hardware.includes(id), planks=rails.includes(id)
        || cart.includes(id) || signs.includes(id) || rubble.includes(id);
    const aperture=glass.includes(id), entrance=doors.includes(id), louvres=shutters.includes(id);
    const acrossY=id===379 || id===360;
    return (sx,sy,c)=>{
        const x=(sx+0.5)*0.5,y=(sy+0.5)*0.5;
        let u=x,v=y;
        if(masonry) {
            u+=0.94*(noise(x/3,y/3)-0.5);
            v+=1.37*(noise(x/3+4,y/3)-0.5);
        }
        const s=sample(u,v);
        if(!s) return -1;
        let color=s.color;
        if(masonry) color=stone(s,x,y,seed);
        else if(wall) color=boards(s,x,y,id);
        else if(louvres) color=shutter(x,y,id,n,max(source.w,source.h),timber);
        else if(entrance) color=door(s,x,y,id,n,c);
        else if(aperture) {
            color=windowGlass(s,x,y,id,n,c);
            if(color===-1) return -1;
        }
        else if(vehicle) {
            color=carriage(s,x,y,source,id,n,c,timber);
            // Bed panels share edges. A dark sprite outline here would
            // draw a seam across a continuous plank.
            if(id===652 || id===660)return color;
        }
        else if(gate) {
            color=light(s.color,clamp(s.lum/37)*(6*cos(x*1.21-y*0.9)-max(-28,min(33,s.slope*0.56))));
        } else if(planks) {
            const a=acrossY?x:x+y, b=acrossY?y:x-y;
            const wood=timber(s.color,a,b,floor(b/17),clamp(s.lum/54));
            color=light(wood,-max(-18,min(18,s.slope*0.34)));
        } else if(lamps.includes(id)) color=light(color,-max(-15,min(15,0.25*s.slope)));
        return masonry ? color : mix(color,0x160f0d,s.edge*0.73);
    };
}
