// SPDX-License-Identifier: GPL-2.0-or-later
// Personal world figures for Fawn. Keep NPC numbers out of the shared
// figure cache and the Black Gate portrait and costume dispatchers.
import {figure} from './figures.mjs';
import {civilianArt} from './residents.mjs';
import {serpentPortrait,serpentPose} from './monitor-residents.mjs';
import {light,mix} from './portraits.mjs';
import {pet} from './pets.mjs';
import {relief} from './relief.mjs';

const {abs,min,max,cos,sin,hypot,exp}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const fair=[0x54241b,0xd98d6a,0xffe5c8],bronze=[0x34180c,0x9e552e,0xfbc181];
const chestnut=[0x23110c,0x60321c,0xa7612c],copper=[0x451308,0xa63b12,0xee9343];
const honey=[0x4a2009,0xa5622f,0xf6bd68],flax=[0x714019,0xdaa960,0xfff1bf];
const ash=[0x221718,0x554039,0x9c8674],iron=[0x24202b,0x675e62,0xc8b7a1];
const black=[0x100c13,0x301f1b,0x685044];

const people=new Map([
    [46,[454,copper,{long:true,wave:1.55,part:-3,smile:true,lip:0xb43a39}]], // Alyssand
    [47,[468,iron,{skin:bronze,age:true,moustache:true,width:1.1}]], // Delin
    [48,[742,black,{long:true,earring:true,part:4,lip:0xc71531,iris:0x436349}]], // Delphynia
    [49,[855,chestnut,{wave:1.21,strong:true,beard:true,part:-4}]], // Garth
    [50,[855,black,{bald:true,width:1.1,beard:true,strong:true,brow:.31}]], // Joth
    [51,[855,iron,{age:true,bald:true,moustache:true,width:.96}]], // Voldin
    [52,[319,ash,{width:1.13,smile:true,part:3,age:true}]], // Jendon
    [53,[464,black,{skin:bronze,helm:true,strong:true}]], // Jorvin
    [54,[560,honey,{long:true,fringe:true,smile:true,lip:0xe81743}]], // Kylista
    [55,[274,flax,{long:true,wave:1.37,smile:true,iris:0x516e81,lip:0xb92236}]], // Yelinda
    [56,[455,chestnut,{part:3,smile:true,iris:0x435979}]], // Leon
    [57,[458,black,{patch:true,brow:.38,strong:true}]], // Kalen
    [58,[457,copper,{wave:1.1,moustache:true,earring:true,width:1.15}]], // Olon
    [59,[462,chestnut,{skin:bronze,strong:true,moustache:true,width:1.08}]], // Ruggs
    [60,[265,iron,{skin:[0x201009,0x704122,0xc88b4e],part:-4,age:true,iris:0x716432}]], // Scots
    [61,[818,chestnut,{part:4,moustache:true,iris:0x4c5a27}]] // Zulith
]);
export const fawnResidents=new Map([...Array.from(people,([npc,[id]])=>[npc,id]),[260,496]]);
const bodies=new Map([
    [855,[black,{strong:true}]], [560,[chestnut,{long:true}]],
    [274,[honey,{long:true}]], [818,[ash,{}]]
]);

function jewel(x,y,stone) {
    const d=abs(x)+abs(y)*.85;
    return light(d>2?0xe2ab4a:stone,91*bell(x+.6,.83)*bell(y+1,1.4)-12*y-37*bell(d-3.2,.51));
}

function portrait(npc,id,m,x,y,back) {
    const r=abs(x);
    if(npc===53&&!back&&abs(x+5)+.85*abs(y-21)<3.6)return jewel(x+5,y-21,0xe2242b);
    if(npc===57) {
        const edge=y-24.1+.17*x-.011*x*x;
        if(hypot(x,(y-26)*.98)<14.3&&edge<.7 || (back||x>0)&&hypot(r-11,(y-29)*.64)<3.1)
            return light(0xb41025,33*bell(x+3,7)+18*cos(.97*edge)-43*bell(edge,.96));
    }
    if(id===560) {
        // A folded veil widens at the shoulders. Leave the fringe and
        // the near cheek visible through the opening.
        const hem=48-.028*x*x+1.2*cos(x*.7);
        const hood=hypot(x,(min(27,y)-27)*.92)-14.4-.14*max(0,y-29);
        const edge=abs(x+3)-10-.15*max(0,y-28);
        if(hood<0&&y<hem&&(back||edge>0||y<17.1+.047*(x+3)**2))
            return light(0xd6cfd0,19*cos(x*.68+.093*y)-23*bell(hood,1.1)-.79*x+
                (back?0:32*bell(edge-2,1.39)-49*bell(edge,.91))-45*bell(y-hem,1.13));
    }
    if(npc===55) {
        const band=y-21.6+.17*x-.023*x*x;
        if(!back&&abs(x+6)+.85*abs(y-22)<3.4)return jewel(x+6,y-22,0x12bda6);
        if(!back&&hypot(x-6.4,.69*(y-37))<2.2)return jewel(x-6.4,y-37,0xbce6ff);
        if(r<13.6&&abs(band)<1.5)return light(0xd6e0ed,37*cos(1.45*x)-29*band);
        // Plaited coronet and a comb at the nape.
        const braid=hypot(x,(y-23)*1.15);
        if(braid<13.9&&braid>8.6&&y<22||back&&abs(y-34+.024*x*x)<2&&r<11)
            return light(0xe9ba76,42*sin(1.5*x+sin(y*1.2))-28*bell(braid-13,1.2));
    }
    return serpentPortrait(m,x,y,back);
}

function costume(npc,id,u,v,mat,c,value,back,fallen) {
    const x=u+(back?0:3.7),r=abs(x);
    const neck=v-50+.025*x*x;
    // These strands sit above the original bare neck as well as the
    // bodice. Keep them clear of hands reaching across the chest.
    if(!back&&!fallen&&r<13.5&&(id===560||npc===55||npc===46||npc===48)) {
        const strand=id===560?min(abs(neck),abs(neck-4)):abs(neck);
        if(npc===55&&r+.85*abs(neck-2)<3.6)return jewel(x,neck-2,0x13abb8);
        if(strand<1.65) {
            const bead=hypot((r+1.4)%2.8-1.4,strand);
            return light(id===560?0xfff4e6:npc===55?0xc2ddff:0xe9b351,43-42*bead);
        }
    }
    if(mat===178)return npc===60?mix(c,0x502714,.62):c;
    const fold=cos(.53*x+.06*v+.66*cos(v*.19)),weave=sin(2.4*u)*sin(2.2*v);
    if(id===855&&mat===1) {
        // Ivory coats with two rows of brass buttons and gold braid.
        const ivory=mix(0xffefb5,0x77501b,min(1,max(0,(value-5)/7)));
        c=mix(c,ivory,npc ? .75 : .46);
    }
    if(id===274&&mat===59)c=mix(c,0x008452,.29);
    if(id===560&&mat===118)c=mix(c,0xf1e6de,.27);
    if(mat===118&&(npc===53||npc===59))
        c=light(mix(c,0x37425b,.26),19*sin(1.57*v)*cos(1.62*x+1.76*sin(1.57*v)));
    if(v<39||v>108||r>24)return c;
    c=light(c,9*fold+4*weave);
    if(fallen)return c;
    if(id===855) {
        const trim=back?neck:r-3-.46*max(0,56-v);
        if(abs(trim)<1.24&&r<15&&v<74)return light(0xe1ac44,44*trim+9*fold);
        if(!back&&v>52&&v<72) {
            const stud=hypot(r-7.5,(v-52)%6-3);
            if(stud<1.82)return light(0xf7ce60,50*(.9-stud)+14*sin(v*1.2));
        }
        const tab=v-48+.1*(r-17)**2;
        if(abs(tab)<3.8&&r>12)return light(0xd69a2e,25*cos(2*x)-12*tab);
    }
    if(npc===46||npc===48||npc===58) {
        if(!back&&v>56&&v<73&&r<4.1) {
            const seam=abs(abs((v-56)%6-3)-.71*r);
            if(seam<.74)return light(0xefca8d,17*cos(v)+6*x);
            c=light(c,-23*bell(x,3));
        }
    }else if(id!==560&&id!==274&&r<15&&abs(neck)<2.7) {
        const piping=npc===61?0x95ab3a:npc===60?0xba5026:
            npc===53||npc===59?0x94a3b7:npc===56?0x7a9ec8:0xd79744;
        return light(piping,18*fold-16*neck);
    }
    if(id===274||id===560) {
        const trim=v-79+.013*x*x;
        if(abs(trim)<1.9&&r<16)return light(id===274?0xc2be86:0xc0bfce,14*fold-23*trim);
        if(v>82)c=light(c,8*sin(.77*x+.18*v)+5*cos(.39*x-.11*v));
    }else if(r<15&&npc!==undefined) {
        const waist=v-75+.019*x*x;
        if(abs(waist)<2.72) {
            if(!back&&abs(max(.66*r,abs(waist))-2)<.8)return light(0xe5bb68,-19*waist);
            return light(npc===52?0x883215:0x492518,9*fold-9*waist);
        }
    }
    return c;
}

// The dog shares a body with wild hounds. Register the collar relative
// to the moving muzzle, including the two side-on frames.
function buster(c,u,v) {
    const band=v-5.55+.34*u-.07*u*u;
    if(hypot(u-1.15,v-4.61)<.72)return light(0xe3af43,-68*(v-4.5));
    if(abs(u-1)<5.1&&abs(band)<.68)
        return light(0x852021,22*cos(u*2)-42*band+49*bell(abs(band)-.53,.11));
    return light(mix(c,0xffedce,.49*bell(u,.9)*bell(v-2,2.5)),
        -26*bell(v-11,5)*bell(u-4,2.6)*(1+.52*sin(u*3.6+.87*v)));
}

// The dream creature appears through an encounter generator. Its eyes
// use a live palette entry, even on frames with the wings folded.
function dream(src,palette) {
    const sample=relief(src,palette);
    return (i,j,c)=>{
        if(c===228)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=sample(i,j);
        if(!s)return -1;
        const x=(i+.5)/2,y=(j+.5)/2;
        const shade=.41*s.slope-33*s.edge;
        if(c>=92&&c<=99) {
            const scales=cos(1.2*y+.87*sin(x*.92));
            return light(mix(s.color,0x872275,.27),shade+11*scales);
        }
        const rib=sin(.43*y+.053*x+.8*sin(x*.24));
        return light(s.color,shade+13*bell(rib,.32)-6*cos(x*.67+y*.52));
    };
}

export function fawnFigure(src,palette,npc) {
    const {id,n}=src;
    if(npc!==undefined&&fawnResidents.get(npc)!==id)return null;
    if(npc===260)return pet(src,id,n,buster);
    if(id===521&&n%16<=6)return dream(src,palette);
    const spec=npc===undefined?bodies.get(id):people.get(npc).slice(1);
    if(!spec)return null;
    const [hair,traits]=spec,m={hair,skin:fair,width:1,height:1,...traits};
    if(id===560&&(n===19||n===27)) {
        // Hide the old veil tip outside the new outline. In the fall
        // the far hand touches its cuff only at a diagonal corner.
        const pixels=Buffer.from(src.pixels);
        if(n===19)pixels[8*src.w+2]=255;
        else pixels[18*src.w+26]=pixels[18*src.w+27];
        src={...src,pixels};
    }
    const art=civilianArt(id,n,{
        npc:npc===undefined?'si-body'+id:'si-npc'+npc,
        pose:serpentPose(id,n),townPose:true,longHair:m.long,
        portrait:(x,y,back)=>portrait(npc,id,m,x,y,back),
        dress:(...args)=>costume(npc,id,...args)
    });
    return figure(src,id,n,palette,art);
}
