// SPDX-License-Identifier: GPL-2.0-or-later
// Skullcrusher's river, stonework and Ophidian instruments.
import {brush} from './materials.mjs';
import {noise as periodic} from './terrain.mjs';
import {floorBrush} from './floors.mjs';
import {magicBrush} from './magic.mjs';
import {stoneBrush} from './mountains.mjs';
import {iceRelief} from './serpent-terrain.mjs';
import {remainsBrush} from './remains.mjs';
import {finish} from './monitor-interiors.mjs';
import {light,mix} from './portraits.mjs';
import {clamp,noise,bell,surface} from './husbandry.mjs';
import {skullCreature} from './skullcrusher-creatures.mjs';

const {min,abs,sin,cos,hypot}=Math;

export function skullPeer(id,n) {
    if(id===774&&(n===7||n===11))return [390,n===7?1:8];
}

// SPRITES.VGA stores the entire open coffin with the dissolving figure.
// Its origin stays fixed as the moving spark expands the frame bounds.
export function skullSprite(src,palette) {
    if(src.id!==61)return null;
    const {pixels,w}=src,wood=finish(src,palette,'wood');
    // Only the red eyes remain in the first and last poses.
    const eye=pixels.indexOf(22);
    const spark=c=>c>=17&&c<=26&&c!==22;
    let cx=0,cy=0,count=0;
    for(let k=0;k<pixels.length;k++)if(spark(pixels[k])) {
        cx+=k%w+.5;
        cy+=Math.floor(k/w)+.5;
        count++;
    }
    if(count) { cx/=count; cy/=count; }
    return {surface:'solid',sample:(i,j,index)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(spark(index)) {
            const u=abs(x-cx),v=abs(y-cy);
            const glint=bell(min(u,v)/.26)+bell(hypot(u,v)/1.34);
            return mix(0xc1112a,0xffefda,glint);
        }
        // Isolated flecks in the transition must survive the relief filter.
        let c=wood(i,j,index);
        if(index===255)return c;
        const dye=palette.readUIntBE(3*index,3);
        if(c<0)c=dye;
        if(eye>=0) {
            const u=x-eye%w-1.5,v=y-Math.floor(eye/w)-.5;
            const d=hypot(abs(u)-1,1.45*v);
            if(d<.68)return mix(0xff3923,0x280917,d*d*2.1);
            if(abs(u)<1.5&&abs(v-1.96+.12*u*u)<.19)return 0x5f2223;
            if(index>=179&&index<=189)c=light(mix(c,dye,.35),19*bell(u/.33)*bell(v-1));
        }
        if(index>=75&&index<=87) {
            const fold=sin(2.4*x+.26*y+sin(.73*y));
            return light(mix(c,dye,.36),14*fold+5*cos(11*y));
        }
        if(index>=118&&index<=133)
            return light(c,11*cos(1.26*x+.4*sin(y))+4*cos(9*x)*sin(9*y));
        return c;
    }};
}

// Both banks cover four tiles per frame. A single periodic field breaks
// up the crust without introducing a new seam as the hot frames advance.
const random=brush(0x177184);
const flow=periodic(256,5,random),chips=periodic(256,24,random),grit=periodic(256,82,random);
function lava(src) {
    const sample=surface(src,c=>c>=118?3:1,c=>c>=118?(130-c)/12:(30-c)/9);
    return (i,j,index)=>{
        const s=sample(i,j);
        // The river is opaque, including the four corners of each frame.
        const stone=s?s.mat===3:index>=118;
        const t=s?s.shade:stone?(130-index)/12:(30-index)/9;
        const dx=flow(i,j),chip=chips(i,j),dust=grit(i,j);
        const line=sin(Math.PI*(i*7-j*11)/128+3.7*dx+1.33*chip);
        const split=bell(line/.17);
        if(stone) {
            const base=mix(0x292435,0xcfbfa8,t);
            const relief=22*chip+16*dx+14*dust-34*split+17*(s?.slope??0);
            return mix(light(base,relief),0xe2431b,.48*(s?.boundary??0));
        }
        const heat=clamp(t+.094*dx+.093*chip+.046*dust+.19*split);
        const crust=mix(0x211321,0x8c1517,heat*2.25);
        const melt=mix(crust,0xff4810,(heat-.31)*2.64);
        return light(mix(melt,0xffde54,(heat-.68)*3.18),9*chip+6*dust);
    };
}

// Runes 8-25 are plaques. Keep the strokes in their original cells,
// with a bevel along the raised ink and a dark rim around the socket.
function rune(src,palette) {
    const {pixels,w,h}=src;
    const glyph=c=>c>0&&c<118;
    const type=(x,y)=>x<0||x>=w||y<0||y>=h?false:glyph(pixels[x+y*w]);
    return (i,j,index)=>{
        if(index===255)return -1;
        const x=i>>3,y=j>>3,u=i&7,v=j&7;
        const edge=min(i,8*w-1-i,j,8*h-1-j);
        const c=palette.readUIntBE(3*index,3);
        if(glyph(index)) {
            const top=!type(x,y-1)&&v<2||!type(x-1,y)&&u<2;
            const bottom=!type(x,y+1)&&v>5||!type(x+1,y)&&u>5;
            return light(c,(top?51:bottom?-42:0)+15*cos(.19*i+.1*j));
        }
        return light(c,12*bell((edge-8)/2)+7*sin(i*.43+j*.32)-13*bell(edge/5));
    };
}

// Preserve the center of every wall cell. The black sections are
// functional cutaways and must not admit light from adjacent rooms.
function wall(src,palette,material='stone') {
    const texture=finish(src,palette,material);
    return (i,j,index)=>{
        if(index===255)return -1;
        if(index===0)return 0;
        const color=texture(i,j,index);
        return color<0?palette.readUIntBE(index*3,3):color;
    };
}

function basin(src,palette) {
    const stone=finish(src,palette,'stone');
    return (i,j,index)=>{
        const c=stone(i,j,index);
        if(c<0)return c;
        const x=src.id===322?i/8:j/8,y=src.id===322?j/8:i/8;
        // The stream is part of the basin, and the dry state has none.
        if(src.n!==6&&y<18&&index!==255)
            return light(mix(c,0x8dbfe8,.44),32*sin(x*3+y*2)+17*cos(y));
        if(src.n!==6&&x>8&&x<60&&y>21&&y<33&&index>=118&&index<=133) {
            const r=hypot(x-12,2.36*(y-26));
            return light(mix(c,0x406781,.46),17*sin(2.44*r)+9*cos(4.34*y));
        }
        return c;
    };
}

const stonework=new Map([
    [218,[9]],[378,[11]],[538,[11]],[388,[0,1,2,4]],[411,[9,10,11,12,13]],
    [439,[7,8,10]],[441,[8,10,11]],[513,[0,1,6,7]],[544,[2,12]],
    [687,[10]],[728,[1]],[770,[0]],[871,[22]],[910,[21]]
]);
export function skullShape(src,palette) {
    const {id,n}=src;
    const solid=sample=>({sample,surface:'solid'});
    if(id===177||id===184)return {sample:lava(src),surface:'ground'};
    if(id===294&&[9,10,13,14,15].includes(n))
        return {sample:floorBrush(src,id,n,src.hash),tint:true};
    if(id===330)return solid(n>=8?rune(src,palette):finish(src,palette,'metal'));
    if(id===412||id===927||stonework.get(id)?.includes(n))return solid(wall(src,palette));
    if(id===322||id===714)return solid(basin(src,palette));
    if(id===768&&n===15)return {sample:magicBrush(src,id,n,palette,false),surface:'glass'};
    if(id===456||id===929||id===637&&n<=1||id===450&&n!==7||id===209&&n>=10&&n<=12)
        return {...solid(finish(src,palette,id===450?'glass':'metal')),highColors:true};
    if(id===203&&(n===19||n===20))return solid(stoneBrush(src,id,n,src.hash,palette));
    if(id===151&&(n===10||n===14)||id===152&&n===21||id===905&&n===8)
        return solid(iceRelief(src,palette));
    if(id===755)return solid(finish(src,palette,'glass'));
    if(id===313&&n===6)return solid(finish(src,palette,'wood'));
    if(id===778&&(n===1||n===6)||id===762&&n===3||id===892&&n===25)
        return {sample:remainsBrush(src,id,n,palette,noise),surface:'spirit'};
    if(id===365&&n===7||id===366&&n===7||id===869&&n===12||id===871&&n===18||id===904&&n===10)
        return solid(wall(src,palette,'wood'));
    return skullCreature(src,palette);
}
