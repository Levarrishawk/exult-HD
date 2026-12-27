// SPDX-License-Identifier: GPL-2.0-or-later
// The eighteen numbered goblins have two bodies and no individual
// portraits. Keep a consistent dye, skin tone and adornment per actor.
import {townFigure} from './moonshade-residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {light,mix} from './portraits.mjs';
import {bell} from './husbandry.mjs';

const {abs,hypot,sin,cos}=Math;
const shades=[
    [0x102111,0x506435,0xa8ca73],[0x1c200c,0x787636,0xd5c979],
    [0x0e251a,0x40733d,0x93c773],[0x142213,0x5c7c4b,0xc1cf82],
    [0x1d210f,0x56602b,0xadc569]
];
const hair=[0x10160f,0x293221,0x626749];
// Body, sash dye, skin ramp, face paint and ornament.
const camp=new Map([
    [101,[744,0x983824,0,'brow','hoop']],
    [102,[744,0x865410,2,'cheek','band']],
    [103,[744,0x395c71,1,null,'hoop']],
    [104,[744,0x7f252c,3,'star','band']],
    [105,[744,0x6c412b,4,'brow']],
    [106,[744,0x38746a,0,null,'band']],
    [107,[744,0x74385e,3,'cheek','hoop']],
    [108,[725,0x953426,4,'star']],
    [109,[725,0x635340,0,null,'patch']],
    [110,[725,0x47658a,1,'cheek']],
    [111,[725,0x834324,3,'star','band']],
    [112,[725,0x7b2931,2,'brow']],
    [113,[725,0x806323,4,'cheek','hoop']],
    [114,[725,0x345e65,3,null,'band']],
    [115,[725,0x694125,2,'brow','hoop']],
    [116,[725,0x955928,1,'star']],
    [117,[725,0x47335c,0,'cheek','band']],
    [118,[725,0x6b2924,4,null,'patch']],
    [256,[691,0xa9501a,1,'brow','patch']], // Hollow tree
    [265,[354,0x893028,0]],               // Pomdirgun
    [274,[691,0x395978,2,'star','hoop']], // Chuck
    [285,[228,0x197439]]                  // Johnson
]);
export const goblinResidents=new Map(Array.from(camp,([npc,[id]])=>[npc,id]));
export const goblinFaces=new Map([[265,270]]);

// Work in the moving head's own plane. The arched band, points and
// earrings follow the skull through the turned and inverted poses.
function crown(x,y,back,royal) {
    const r=abs(x),u=x+(back?0:4);
    const v=y-22.8+.016*x*x;
    const tooth=abs((u+37.5)%7.5-3.75);
    const top=-10+1.53*tooth;
    if(r>14.6||v>1||v<top-1)return;
    if(v>0||v<top||r>13.8)return 0x42200a;
    const gold=light(0xd5961f,48*cos(.26*u)+43*bell((v+1.6)/.8)
        -52*bell((v+3.2)/.55)+53*bell((v-top)/.86)-.12*x*x);
    if(back&&royal&&hypot(tooth,v+4.5)<1.6)return light(0x9c2310,-24*(v+4.5));
    if(!back&&royal) {
        const d=hypot(u*.91,v+5.1);
        if(d<3.8)return d>2.8?0xffda63:light(0xb52316,85*bell(d/1.8)-14*(v+5));
    }
    return gold;
}

function head(npc,id,m,x,y,back) {
    if(id===354) {
        const metal=crown(x,y,back,npc===265);
        if(metal!==undefined)return metal;
    }
    if(m.earring||id===354) {
        const r=hypot(abs(x)-14.2,(y-32.2)*.78);
        if(abs(r-2.2)<1.05)return light(0xd79628,52*cos(2.3*r)-11*(y-32));
    }
    return serpentPortrait(m,x,y,back);
}

function dress(npc,id,m,u,v,mat,c,value,back,fallen) {
    if(mat===163&&m.goblin)c=mix(c,m.skin[1],.33);
    if(mat===178||v<36||v>111)return c;
    const x=u+(back?0:3),r=abs(x);
    const fold=cos(.49*x+.085*v+.68*sin(.16*v)),weave=sin(2.4*x)*cos(2.77*v);
    const belt=v-75+.018*x*x,neck=v-52+.029*x*x;
    if(id===354) {
        if(r<22)c=mix(c,v<55?0x777b81:0x53291c,.24);
        if(r<17&&v>53&&v<100&&abs(r-10)<1.45)
            return light(0xbc8134,29*fold+16*sin(v*1.22));
        // Two linked chains over the shoulders as in face 270.
        if(r<18&&v>38)for(const d of [neck,neck+5]) {
            const link=hypot(((x+22)%4.4-2.2)*.74,d);
            if(link<2.16)return light(link<.85?0x272121:0xb6a585,-37*d+31*fold);
        }
        if(!back&&r<4&&abs(neck-3)<4)
            return light(hypot(x,neck-3)<2.7?0x9d1512:0xe5b442,32-10*neck);
    } else if(id===744) {
        if(r<14&&v>50&&v<91)c=mix(c,m.dye,.34);
        if(r<14&&abs(neck)<2)return light(0xe9c780,24*fold-14*neck);
    } else if(r<17&&v<74) {
        const mail=sin(1.83*x+1.4*cos(1.4*v))*cos(1.5*v);
        c=light(mix(c,id===228?0x505959:0x554d46,.35),20*mail+13*fold);
        if(abs(neck)<2)return light(m.dye,24*fold-12*neck);
        if(id===228&&v>53&&r<9)return light(x<0?0xe2dbc7:m.dye,25*fold+7*weave);
    }
    if(!fallen&&r<16&&abs(belt)<3.5) {
        if(!back&&r<3.4)return light(0xc08e38,38*bell(x)-11*belt);
        return light(m.dye,20*fold-9*belt);
    }
    return light(c,12*fold+5*weave);
}

export function goblinFigure(src,palette,npc) {
    if(npc===undefined?src.id!==354:goblinResidents.get(npc)!==src.id)return null;
    const [id,dye,skin,mark,ornament]=camp.get(npc??265);
    const traits=id===228?{hair,dye,skin:[0x401e13,0xb66b3c,0xfbd090],helm:true,crest:true}:
        {hair,dye,mark,skin:shades[skin],goblin:true,long:id===744,width:id===354?1.15:1,
            band:ornament==='band',earring:ornament==='hoop',patch:ornament==='patch',
            iris:id===354?0xc33a19:0xe0a536};
    // Both armed guards share the stance of 725. Keep their own pixels.
    return townFigure(id===691?{...src,id:725}:src,palette,npc,traits,head,dress);
}
