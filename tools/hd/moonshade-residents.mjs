// SPDX-License-Identifier: GPL-2.0-or-later
// Personal art follows the moonshade_npcs list in SI Fixes. The same
// bodies also appear outside town, including on the Isle of the Mad Mage.
import {figure} from './figures.mjs';
import {civilianArt} from './residents.mjs';
import {serpentPortrait,serpentPose} from './monitor-residents.mjs';
import {light,mix} from './portraits.mjs';
import {bell,clamp} from './husbandry.mjs';
import {smith,smithTies} from './workers.mjs';

const {abs,max,min,hypot,cos,sin}=Math;
const fair=[0x58231a,0xd99471,0xffeacd],tan=[0x36180d,0xa15531,0xf8bf84];
const copper=[0x441407,0xa43c11,0xed8c3c],honey=[0x633009,0xbd7636,0xffda8a];
const ash=[0x211d1a,0x53443c,0xa2856a],brown=[0x2e1207,0x643316,0xb87637];
const coal=[0x0f0a10,0x291917,0x67463a],grey=[0x25232c,0x716962,0xd9d3c9];
const snow=[0x463c3b,0xb3aaa2,0xfff4e2],steel=[0x1e1c30,0x818296,0xf5f8ff];
const green=[0x20340e,0x688339,0xd8df84];
const gold=0xe6b245,ice=0x9eeaff;

const people=new Map([
    [4,[916,copper,{part:3,width:.95,iris:0x365978}]], // Andrio
    [13,[742,brown,{fringe:true,long:true,smile:true,iris:0x467236}]], // Bucia
    [14,[888,coal,{long:true,wave:1.9,iris:0x2c7445,lip:0xb31b39}]], // Columna
    [15,[304,brown,{skin:tan,long:true,strong:true,wave:1.2,moustache:true}]], // Ducio
    [16,[462,brown,{part:4,wave:.69,iris:0x367747}]], // Edrin
    [17,[817,grey,{skin:tan,age:true,moustache:true,width:1.06}]], // Fedabiblio
    [18,[814,brown,{skin:tan,width:1.15,age:true}]], // Filbercio
    [19,[472,honey,{smile:true,short:true,width:.9,height:.92,wave:1.6,iris:0x3768a4}]], // Freli
    [20,[652,honey,{long:true,part:5,wave:.83,lip:0xc60b37,iris:0x4073a7}]], // Frigidazzi
    [21,[744,coal,{goblin:true,skin:[0x172f14,0x678b48,0xd7e388],long:true,earring:true}]], // Goblin messenger
    [22,[581,snow,{age:true,beard:true,strong:true,part:-4}]], // Gustacio
    [23,[461,brown,{earring:true,lip:0x9f3420,part:-3}]], // Julia
    [24,[226,snow,{age:true,bald:true,moustache:true,iris:0x396983}]], // Melino
    [26,[809,ash,{long:true,wave:1.43,skin:[0x67382c,0xe8b495,0xffefce],iris:0xb23d11}]], // Mortegro
    [27,[446,grey,{long:true,age:true,wave:1.56,part:4}]], // Mosh
    [28,[658,steel,{skin:steel,long:true,iris:0xd5edff,lip:0x66749e,smile:true}]], // Petra
    [29,[830,honey,{long:true,part:3}]], // Pothos
    [30,[468,grey,{age:true,width:1.12,wave:1.84,smile:true}]], // Rocco
    [31,[766,brown,{long:true,wave:1.3,earring:true,lip:0xe9213c}]], // Rotoluncia
    [32,[265,grey,{skin:tan,age:true}]], // Topo
    [33,[818,copper,{long:true,moustache:true,wave:1.47,part:-3}]] // Torrissio
]);

// Enamel colors and engraved marks distinguish the machines in a
// household. The musicians share a finish, with one to three brass pins.
const machines=new Map([
    [5,[0x319a78,1]], [6,[0x5688d0,2]], [7,[0xb9bb3a,1]], // Melino, Gustacio, Torrissio
    [8,[0xd19447,2]], [9,[0xc54425,3]], [10,[0x5146bf,3]], // Baker, smith, palace
    [11,[0xbb276a,2]], [12,[0x2b6599,1]], [25,[0x36adcb,3]], // Rotoluncia, Flindo, courier
    [191,[0xd8c683,1]], [192,[0x87448b,2]], [193,[0x54969e,1]], [194,[0x992740,2]],
    [198,[0x3656a6,1]], [199,[0x3656a6,2]], [200,[0x3656a6,3]],
    [206,[0x96344a,1]], [216,[0x992740,3]] // Seamster and patrol
]);
export const moonshadeResidents=new Map([
    ...Array.from(people,([npc,[id]])=>[npc,id]),
    ...Array.from(machines.keys(),npc=>[npc,747])
]);
const shared=new Map([
    [916,[brown,{}]], [888,[coal,{long:true}]], [817,[grey,{age:true}]],
    [814,[brown,{age:true}]], [744,[coal,{skin:green,goblin:true,long:true}]],
    [581,[grey,{age:true,beard:true}]], [226,[grey,{age:true}]],
    [658,[grey,{skin:steel,long:true}]], [766,[brown,{long:true}]]
]);

function gem(x,y,color) {
    const d=hypot(x,y);
    return light(d<2?color:gold,90*bell((x+.8)/.74)*bell((y+.8)/.63)-19*y-48*bell((d-2)/.34));
}

// A convex steel dome, hinged jaw and two inset lenses. Rotate the
// joints with the figure, including its tumble and folded poses.
function automaton(x,y,back,enamel) {
    const r=abs(x),d=hypot(x,(y-26)*.91);
    const stud=hypot(r-12,y-29);
    if(stud<2.85)return light(stud<1.4?gold:0x464359,30*(29-y));
    if(d>13.5)return -1;
    const lat=y-26.4+.017*x*x;
    const gleam=bell((x+5)/6)*bell((y-19)/5);
    let c=mix(0x353044,0xc2d0e0,clamp(1.43-d/12-.023*(x+y-26)));
    if(abs(lat+3)<1.5)c=enamel;
    if(!back&&lat>0) {
        const eye=hypot(abs(x+4)-5,(lat-2)*1.3);
        if(eye<3.5)return light(eye<1.84?0x93edff:0x231f33,50*bell(eye/.7));
        if(lat>7&&abs(x+4)<5.8)return light(0x494559,46*cos(2.9*x));
    }
    const etch=back?min(abs(lat-7),abs(x)-.2):min(abs(lat),abs(lat-6));
    return light(c,124*gleam-73*bell((d-13)/.74)-46*bell(etch/.57)+24*cos(.44*y+.11*x));
}

function portrait(npc,id,m,x,y,back) {
    if(id===747)return automaton(x,y,back,m.enamel);
    if(npc===18||npc===23||npc===29) {
        const slope=npc===23?-.33:.21, v=y-21+slope*x;
        const crown=hypot(x+2,1.67*v);
        if(npc===18&&!back&&hypot(x-7,v+1)<3.2)return gem(x-7,v+1,0x4976fc);
        if(npc===23&&hypot(x-7,v+6)<3)return light(0xd62717,-13*(v+6));
        if(crown<16&&v<3.2+.012*x*x) {
            const base=npc===18?0x182fb0:npc===23?0x186b25:0xbb1934;
            return light(base,42*bell((v+4)/3)+11*cos(x*.53+.2*v)-53*bell((v-2.5)/1.2));
        }
    }
    if(!back&&npc===13&&abs(y-19+.19*x-.04*x*x)<.94&&abs(x)<11.4)return gold;
    if(npc===28) {
        if(back) {
            const braid=x+1.2*sin(y*.66);
            if(abs(braid)<2.3&&y>16&&y<41)return light(0xb7c8f2,37*cos(y*1.32)-16*braid);
        } else {
            const line=abs(x+5.6)-.63*(y-18);
            if(abs(line)<.95&&y>18&&y<24)return ice;
        }
    }
    if(npc===21&&back&&abs(y-31+.034*x*x)<1.32&&abs(x)<10)return light(ice,26*cos(x));
    const c=serpentPortrait(m,x,y,back);
    if(c<0)return c;
    if(npc===26&&x<-4&&!back)return light(c,-48*bell((x+10)/5));
    if(id===658)return light(c,45*bell((x+.69*y-14)/2.17)-27*bell((y-38+.18*x)/.67));
    return c;
}

function plate(m,x,y,back,fallen,c,value) {
    const r=abs(x),t=clamp((132-value)/13);
    const metal=mix(0x242231,0xf5f6ff,t);
    const spec=bell((x+.38*y-17)/3);
    let shade=38*spec+13*cos(.54*x+.14*y);
    if(!fallen&&y>39&&y<87) {
        const chest=hypot(x,(y-59)*.89);
        if(chest<6)return gem(.51*x,.46*(y-59),m.enamel);
        const waist=y-74+.024*x*x;
        if(r<14&&abs(waist)<2.8)return light(m.enamel,shade-18*waist);
        const joint=y-47+.18*(r-17)**2;
        if(r>11&&abs(joint)<2.3)return light(m.enamel,shade-14*joint);
        if(!back&&abs(y-67)<1.4)for(let i=0;i<m.pins;i++) {
            const d=hypot(x+(m.pins-1)*2.6-i*5.2,y-67);
            if(d<1.42)return light(gold,52-51*d);
        }
        shade-=44*bell((chest-7)/.76)+36*bell((abs(waist)-5)/.88);
    }
    return light(mix(c,metal,.52),shade);
}

function dress(npc,id,m,u,v,mat,c,value,back,fallen) {
    const x=u+(back?0:3),r=abs(x),neck=v-49+.024*x*x;
    if(id===658||id===747)return plate(m,x,v,back,fallen,c,value);
    if(id===304)return smith(null,u,v,mat,c,value,back,fallen);
    if(npc===13&&!fallen&&r<16&&v>41&&v<68) {
        // Bucia's gold chain rests on a dark embroidered bodice.
        const seam=abs(x)-4-.18*(v-45);
        if(abs(neck)<1.2)return light(gold,26*cos(2*x));
        if(neck>0)return light(0x562639,17*cos(.51*x+.08*v)+33*bell(seam/.78));
    }
    if(mat===178)return npc===17||npc===32?mix(c,0x813410,.45):c;
    if(id===916&&mat===88)c=mix(c,0x72288b,.31);
    if(npc===20&&mat===74)c=mix(c,0x355bd2,.33);
    const fold=cos(.55*x+.043*v+.69*sin(v*.19)),thread=sin(2.4*x)*cos(2.7*v);
    if(fallen||v<37||v>112||r>25)return c;
    c=light(c,10*fold+4*thread);
    if(r>17)return c;
    if(npc===18||npc===24||npc===14||npc===31) {
        const d=npc===18?min(abs(neck),abs(neck-3.6),abs(neck-7.2)):abs(neck);
        const stone=npc===14?0x00d96d:npc===31?0xdb277d:gold;
        if(!back&&hypot(x,neck-2)<3.6&&npc!==18)return gem(x,neck-2,stone);
        if(d<(npc===24?2.62:1.46))return light(npc===14?stone:gold,36*cos(x*1.26)-24*d);
    }
    if(npc===20||npc===19||npc===26||npc===22||npc===33||npc===4) {
        const trim=npc===20?ice:npc===19?0xfff2d6:npc===33?0xc3d925:gold;
        if(abs(neck)<2.2)return light(trim,19*fold-18*neck);
        if(!back&&hypot(x,neck-3)<3.1)return gem(x,neck-3,npc===26?0xad1e25:0x306eb6);
        if(!back&&npc===26&&v>51&&v<86&&r<1.4)return light(gold,-29*x);
        if(npc===20&&v>55&&hypot((r+2)%6-3,(v+2)%6-3)<.87)return ice;
        if(npc===33&&v<57&&r>10)return light(0x313aaa,27*fold+25*cos(2*x));
    }
    if(npc===17&&!back&&v<72&&r<9-.18*(v-38))return light(0xe2dfd1,10*fold-38*bell(x/1.17));
    if(npc===23||npc===16||npc===29||npc===32||npc===21||npc===30) {
        const belt=v-73+.018*x*x;
        if(abs(belt)<3&&r<15) {
            if(!back&&abs(max(r*.66,abs(belt))-2)<.83)return light(gold,-14*belt);
            return light(npc===32?0x852118:0x472517,-7*belt);
        }
    }
    return c;
}

export function moonshadeFigure(src,palette,npc) {
    const {id,n}=src;
    if(npc!==undefined&&moonshadeResidents.get(npc)!==id)return null;
    const spec=npc===undefined?shared.get(id):people.get(npc)?.slice(1);
    if(!spec&&id!==747)return null;
    const [hair,traits]=spec??[steel,{}];
    const [enamel,pins]=machines.get(npc)??[npc===28?0xb6cfef:0x636884,0];
    return townFigure(src,palette,npc,{hair,enamel,pins,...traits});
}

// Freedom uses the same articulated machines and several of the same
// robe and staff poses. Keep head registration and sleeve occlusion here.
export function townFigure(src,palette,npc,traits,head=portrait,costume=dress) {
    const {id,n}=src;
    const m={skin:fair,width:1,height:1,...traits};
    const art=civilianArt(id,n,{
        npc:npc===undefined?'si-body'+id:'si-npc'+npc,
        longHair:m.long,pose:serpentPose(id,n),townPose:true,
        portrait:(x,y,back)=>head(npc,id,m,x,y,back),
        dress:(...args)=>costume(npc,id,m,...args)
    });
    // The head mask also covers the staff when Gustacio lifts it, the
    // child's near hand, and the goblin's forearm during the last fall.
    const profile=art.profile;
    art.profile=(x,y,coverage)=>{
        // Elissa raises both hands over her hair. Follow the inside
        // edges of the two bent sleeves where they cross the head mask.
        if(id===1015&&n%16>=14) {
            const ink=profile(x,y,coverage);
            if(ink>=0)return ink;
            if((n===14||n===30)&&(x<28||x<37&&y>.68*x+15&&y<51||y<20||x-y>29))return;
            if(n===15&&(x<39&&y>=38||x>71))return;
            if(n===31&&(x<32||x<40&&y>=19&&y<36||x>82))return;
            return ink;
        }
        if(id===581&&(n===30&&x<26||n===31&&x+y<65))return;
        if(id===472&&(n===1&&x>=28||[19,23].includes(n)&&y>=29&&x<20))return;
        if(id===744&&n===29&&x>40&&y<118)return;
        const color=profile(x,y,coverage);
        if(color===undefined) {
            // Draygan's raised sleeve preserves a sliver of the old scalp.
            if(npc===156&&id===816&&[3,7,8].includes(n)&&x<36&&y<12)return -1;
            // Boydon's old hairline extends past the right temple on
            // the reaching frames. The eighth pose drops one source row.
            if(id===815&&(n===17||n>=19&&n<=25)&&x>=26&&x<40&&y<(n===24?18:14))return -1;
            // Xenka's extended arm passes just below the old hair tip.
            if(id===392&&n===25&&x<13.5&&y<36.5)return -1;
            // Tips of the old ranger's hood and mage's hair outside
            // the new profiles in the fallen and reaching poses.
            if(id===259&&n===29&&x<8&&y>116)return -1;
            if(id===401&&(n===3||n===8)&&x<40&&y<15)return -1;
            // Erase the original tips of the hats and loose hair above
            // the new outline, clear of the outstretched sleeves.
            if(id===461&&y<20&&x<50)return -1;
            if((id===830||id===818)&&(n===3||n===8)&&x<45&&y<19)return -1;
            if(id===658&&n===29&&x<3&&y<108)return -1;
        }
        return color;
    };
    const draw=figure(src,id,n,palette,art);
    return id===304?smithTies(n,draw):draw;
}
