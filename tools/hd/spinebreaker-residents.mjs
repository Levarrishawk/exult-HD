// SPDX-License-Identifier: GPL-2.0-or-later
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {bell} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';

const {abs,hypot,sin,cos}=Math;

// Butler, Guard_11, Password, Metal Man. Give the four machines
// individual enamel and pin arrangements in the shrine's colors.
const automatons=new Map([
    [125,{enamel:0x6987bb,pins:1}],[126,{enamel:0x2d408e,pins:3}],
    [129,{enamel:0x2882a9,pins:2}],[202,{enamel:0x322f7d,pins:2}]
]);

// Palos uses face 273. Selina already has her Sleeping Bull poses.
// Batlin appears as a monster using the shared SI body 318.
export const spineFaces=new Map([[127,127],[128,128],[272,273]]);
export const spineResidents=new Map([
    ...Array.from(automatons.keys(),npc=>[npc,747]),[127,805],[128,458],[272,883]
]);
const models=new Map([
    [127,{skin:[0x321607,0x784420,0xcf8e56],hair:[0x110b08,0x352114,0x70442d],
        strong:true,width:1.12,iris:0x311a0e}],
    [128,{hair:[0x522a0b,0xbc7115,0xffdb74],cap:true,wave:1.7,earring:true,iris:0x62554b}],
    [272,{skin:[0x490316,0xd21938,0xff9e9f]}]
]);

function head(npc,id,m,x,y,back) {
    if(id===883) {
        // The gold horns curve inward from the temples. The wingless
        // gargoyle has a high, bare forehead and bright slit pupils.
        const r=abs(x),horn=hypot(r-9,y-19);
        if(r>10&&y<25&&abs(horn-6)<(y-10)*.19)
            return light(0xb67520,31*(6-horn)+12*cos(2.2*y));
        const u=x+(back?0:3),v=y-27,d=hypot(u, .89*v);
        if(d>12.3)return -1;
        if(!back) {
            const eye=hypot(abs(u)-5,1.89*(v+.73));
            if(eye<2.82)return eye>2.1||abs(abs(u)-5)<.43?0x3c0412:0xffcf43;
            if(abs(v-6+.066*u*u)<.7&&abs(u)<5.6)return 0x580b23;
            if(hypot(abs(u)-1.7,v-3)<.87)return 0x740920;
        }
        const red=mix(m.skin[0],m.skin[1],1.2-d/21-.018*(u+v));
        return light(red,78*bell((v+6)/3)*bell((u+3)/6)+14*bell((r-6)/2)-37*bell((d-12)/1.1));
    }
    const c=serpentPortrait(m,x,y,back);
    if(c<0||back)return c;
    // Deadeye's right eye is closed beneath the red kerchief.
    if(npc===128&&hypot((x+10)/2.9,(y-30)/1.9)<1)
        return light(0xd8986b,-94*bell((y-30-.18*(x+10))/.49));
    if(npc===127&&y>35)return light(c,12*sin(3.5*x)*cos(3.7*y)-16);
    return c;
}

function dress(npc,id,m,u,v,mat,c,value,back,fallen) {
    const x=u+(back?0:3),r=abs(x);
    if(id===883) {
        const hide=mix(c,0xd40b30,.24);
        if(fallen||v<38||v>91||r>19)return hide;
        const chest=bell((r-8)/7.8)*bell((v-51+.16*r)/6);
        const ribs=bell((r-5)/5)*bell((v-65)/12);
        const shade=39*chest+12*ribs*cos(.71*v)-24*bell(x/1.3)-17*bell((v-57+.17*r)/1.7);
        return light(hide,shade+4*sin(.88*x+.46*v));
    }
    if(mat===178)return npc===127?mix(c,m.skin[1],.48):c;
    const fold=cos(.52*x+.12*v+.92*sin(.19*v));
    c=light(c,9*fold+5*cos(2.76*x)*sin(2.32*v));
    if(fallen||v<38||v>95||r>17)return c;
    if(npc===127) {
        const collar=v-51+.036*x*x;
        if(collar<1.5) {
            const ring=cos(1.95*x+sin(v*1.57))+cos(1.57*v);
            return light(0x7f8390,31*ring+10*fold-39*bell(collar));
        }
        if(v<72)return light(mix(c,0xc4a285,.33),10*fold-15*bell((r-10)/1.25));
    } else {
        const belt=v-74+.025*x*x;
        if(abs(belt)<3.5)return light(0xab1a28,13*fold-7*belt);
        if(!back&&abs(v-50+.25*r)<1.25)return light(0xc18b37,17*fold);
    }
    return c;
}

export function spineFigure(src,palette,npc) {
    if(!spineResidents.has(npc)||spineResidents.get(npc)!==src.id)return null;
    if(src.id===747)return townFigure(src,palette,npc,automatons.get(npc));
    return townFigure(src,palette,npc,models.get(npc),head,dress);
}
