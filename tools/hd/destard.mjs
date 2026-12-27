// SPDX-License-Identifier: GPL-2.0-or-later
// Fellowship Retreat and Dungeon Destard. Ian (202) keeps the
// portrait and medallion already registered by fellowship.mjs.
import {figure} from './figures.mjs';
import {light,mix} from './portraits.mjs';
import {civilianArt} from './residents.mjs';
import {townDye} from './townsfolk.mjs';
import {hairColor,human,outfit,fitCap} from './cove-minoc.mjs';
import {winged} from './terfin-vesper.mjs';
import {lasher} from './lasher.mjs';

export const destard=new Map([[128,463],[138,458],[244,460],[252,473],[253,462],[254,375]]);
const {abs,hypot,cos,sin,exp}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const red=[0x330d1b,0x9c1525,0xf74c3d],pine=[0x081b15,0x207040,0x8fb24c];
const linen=[0x4e4240,0xaca391,0xfff2cc],leather=[0x231119,0x70432b,0xcb874b];
const gold=[0x462107,0xcc8125,0xffe891],steel=[0x101829,0x778291,0xfffbe1];
const people=new Map([
    [128,{skin:[0x5a2616,0xc57636,0xffcf85],hair:[0x545064,0xbcb8cf,0xfffcf0],trim:steel,
        width:1.02,height:1.06,gaze:-0.37,part:0.68,brow:0.31,curve:-0.048,lip:0xa42420,iris:0x21448d}],
    [138,{skin:[0x36100b,0x974825,0xe99b6a],hair:[0x21090c,0x641d13,0xab5026],trim:linen,
        width:1.09,height:1.07,wave:0.61,long:true,beard:true,strong:true,part:1.6,
        jaw:1.1,brow:0.23,curve:-0.04}],
    [244,{skin:[0x3a1c0d,0x966033,0xf0c588],hair:[0x150f0c,0x3e2614,0x86603a],trim:leather,
        width:1.05,height:1.02,strong:true,brow:0.18,jaw:0.79,curve:0.048,part:-1.75}],
    [253,{skin:[0x7d483a,0xe7b598,0xfff4e0],hair:[0x261713,0x5a3728,0xae794d],trim:red,
        width:1.02,height:0.98,short:true,iris:0x6c6558,part:1.8,curve:0.028,brow:0.005}]
]);
const kallibrus={
    skin:[0x370418,0xc30e2a,0xff5947],hornColor:[0x380617,0xa61123,0xff5450],
    eye:0xa99727,horn:0.83,size:0.59,trim:gold,fang:0.72,smile:true,
    slant:0.13,curve:0.037,opening:1.62,turn:{s:sin(0.31),c:cos(0.31)}
};

function cap(x,y,back){
    // The cap sits high enough to expose the hairline from the portrait.
    const u=x+(back?-1:1)*1.15,v=y-20.12+0.014*u*u;
    const edge=v-0.13*u;
    if(hypot(u/13.66,v/7.1)>1.02||hypot(x,y-26)>14.39)return -1;
    const quill=x-6.74+0.24*(y-21);
    if(y<21.8&&y>13.2&&abs(quill)<1.71-0.087*(y-17.62)**2)
        return tone(red,0.54-0.16*quill+0.13*sin(2.8*y+1.14*abs(quill)));
    if(edge>4.8)return -1;
    const fold=0.21*bell(edge-2.75,1.15)-0.23*bell(edge-0.76,0.81);
    return tone(pine,0.43+fold-0.043*v-0.14*bell(u-3+0.38*v,1.5)+0.13*cos(u*0.45+v*0.31));
}

function portrait(npc,x,y,back){
    const m=people.get(npc);
    if(npc===244){
        const cloth=cap(x,y,back);
        if(cloth>=0)return cloth;
    }
    if(npc===128){
        // Silvermist has a high central part and short swept temples.
        const part=x+0.31*sin(0.51*y);
        if(y>14.2&&y<22.04+0.37*abs(part)&&abs(x)<10.6&&hypot(x,y-26)<12.59){
            const arc=y+0.087*part*part-0.84*abs(part);
            return tone(m.hair,0.84+0.086*cos(2.8*arc)+0.055*sin(1.63*arc+part)
                -0.39*bell(part,0.76)-0.18*bell(y-22,2.01));
        }
        if(!back&&hypot(x-4.67,y-34.55)<1.22)return tone(gold,0.71-0.27*(y-34.55));
    }
    if(npc===138){
        const ribbon=y-22.17+0.033*x*x+0.45*sin(x*0.67);
        if(abs(x)<12.35&&abs(ribbon)<1.28&&hypot(x,y-26)<13.25)
            return tone(red,0.47-0.16*ribbon+0.11*sin(1.68*x));
        if(x>1.95&&x<6.81&&y>21&&y<34.67-0.26*(x-4)**2)
            return hairColor(m,x,y,back);
    }
    let c=human(npc,x,y,back,m);
    if(back||c<0)return c;
    const a=x/m.width,b=30+(y-30)/m.height;
    if(npc===138||npc===244){
        const d=a+8.21,lip=b-36.71-0.062*d*d;
        const fleck=0.096*cos(2.53*a-0.85*b)+0.063*sin(b+3.12*a);
        if(abs(lip)<(npc===138?1.58:1.13)&&abs(d)<5.7-0.23*lip)
            c=tone(m.hair,0.49+fleck-0.19*lip-0.13*bell(d,0.92));
        if(npc===244){
            // Trimmed chin and jaw, with the cheeks left visible.
            const cut=b-39.5+0.067*(a+7)**2;
            if(cut>0&&b<42.6-0.018*d*d&&a<2.9&&b>32)
                c=mix(c,tone(m.hair,0.36+fleck),0.86*bell(cut-2.3,3.3));
        }
    }
    const lid=b-30.24+0.14*(a+4.33);
    if(npc===128){
        c=mix(c,0x181326,1.15*bell(lid+0.83,0.53)*bell(a+4.6,3.11));
        c=light(c,-21*bell(lid-1.72,0.41)*bell(a+4.1,2.52));
    }
    if(npc===253){
        const u=a+4.47,v=b-30.18;
        const eye=hypot(u/2.11,v/1.23);
        if(eye<1.18){
            c=mix(0xfff6dc,0x623827,0.41*eye+0.53*bell(eye-1.13,0.21));
            if(hypot(u+0.2,v+0.05)<1.13)c=light(0x352420,37*v);
            c=light(c,177*bell(u+0.56,0.42)*bell(v+0.61,0.46));
        }
        c=mix(c,0xe77860,0.18*bell(a+1.96,2.68)*bell(b-34,1.51));
    }
    return c;
}

function clothing(npc,id,u,v,mat,base,value,back,turned,weight){
    const m=people.get(npc);
    let c=outfit(npc,m,id,u,v,mat,base,value,back,turned,weight);
    const x=u+(back?0:2.5),r=abs(x),line=v-53+0.024*x*x;
    const grain=0.04*sin(0.54*x+0.13*v)+0.034*cos(1.48*u-0.32*v);
    if(mat===178&&v>67&&v<97)c=mix(c,tone(m.skin,(190-value)/11.81),0.69);
    if(npc===138){
        if(mat===118&&v<78){
            const seam=x+0.09*(v-58)+0.54*cos(0.34*v);
            c=tone(linen,(133-value)/12.49+grain-0.18*bell(seam,0.96));
            if(!back&&abs(seam)<3.3&&v>49&&v<66&&abs(sin(v*0.84+abs(seam)*0.61))<0.5)
                c=tone(leather,0.64+grain);
        }
        if(mat===16)c=tone(red,(31-value)/10.16+0.42*grain+0.093*bell(v-75+u*0.26,1.36));
        if(mat===178){
            const elbow=v-68+0.018*(r-18)**2;
            c=tone(m.skin,(190-value)/11.71+0.19*bell(elbow+10,5.1)-0.14*bell(elbow,1.91)
                +0.13*bell(r-18,4.7)*bell(v-61,6.1)-0.13*bell(r-21,2.11)*bell(v-66,4.71));
            if(!turned&&v>73&&v<80&&r>12)c=tone(leather,0.48+grain+0.16*cos(1.67*v));
        }
        if(mat===118&&v>=78)c=tone([0x18171f,0x504946,0x918879],(133-value)/12.84+grain);
    }
    if(npc===244&&!turned&&v>43&&v<74&&r<16){
        const strap=u+0.85*(v-58);
        if(abs(strap)<2.46)c=tone(leather,0.49+grain+0.26*bell(strap+1.76,0.45));
        if(!back&&hypot(strap,v-57)<1.97)c=tone(gold,0.67-0.15*strap);
    }
    if(npc===128||npc===253){
        if(mat===118){
            const shoulder=v-55.76+0.026*(r-16)**2;
            const plate=0.29*bell(shoulder+2.48,1.31)-0.24*bell(shoulder,0.92);
            c=tone(steel,(133-value)/13.26+0.36*grain+plate+0.17*bell(r-14,4.31));
            if(v>59&&v<81)c=light(c,7*sin(1.96*v)*cos(1.74*u+0.62*sin(v))
                -29*bell(v-64.26+0.028*x*x,0.86)+20*bell(v-63.1+0.028*x*x,0.69));
        }
        if(!turned&&v>38&&v<60&&r<17){
            if(npc===128&&line<1.39)c=tone(steel,0.52-0.24*bell(v-41,2.6)+grain+0.23*bell(line+3,1.5));
            if(npc===128&&abs(line)<1.42)c=tone(gold,0.61+0.18*sin(1.59*x)-0.16*line);
            if(npc===253&&line<2.11)c=tone(red,0.32+0.32*bell(line+1.62,1.75)+grain);
            if(!back&&hypot(x,line-0.38)<1.72)c=tone(npc===253?steel:gold,0.79-0.22*line);
        }
    }
    if(mat===178&&!turned&&v>65&&v<99){
        const wrist=v-79.2+(u>0?0.46:-0.27)*(r-16);
        c=light(c,19*bell(wrist-3.9,3.7)-12*bell(wrist,1.1)
            +12*cos(1.68*x+0.27*wrist)*bell(wrist-8.1,3.11));
        if((npc===128||npc===253)&&wrist<0&&r>8.4)
            c=light(tone(steel,0.52+0.33*bell(r-15,2.16)-0.26*bell(wrist+2.3,1.16)),
                31*bell(wrist+1.24,0.67));
    }
    return c;
}

export function retreatAndDestardArt(source,npc,n,palette){
    const id=destard.get(npc);
    if(id===375)return lasher(source,n,palette);
    if(id===473)return winged(source,npc,id,n,palette,kallibrus);
    const art=civilianArt(id,n,{
        npc,townPose:true,walkShoulders:true,longHair:npc===138,
        portrait:(x,y,back)=>portrait(npc,x,y,back),
        dyeMap:(u,v,k,back)=>{
            if(id===463&&v<60&&abs(u)<22&&((k>=157&&k<=162)||(k>=178&&k<=191)||(k===0&&abs(u)<15&&v>38)))return 128;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>clothing(npc,id,...args)
    });
    // Suppress remnants of the long black hair on shape 463 behind
    // the raised arm, as on the other wearers of this suit.
    if(id===463&&(n===25||n===27||n===28)){
        const draw=art.profile;
        art.profile=(a,b,w)=>n===25&&a<10&&b>26&&b<36||n===27&&a<9.5&&b>20&&b<24||
            n===28&&a>=49&&b>76?-1:draw(a,b,w);
    }
    return figure(source,id,n,palette,fitCap(art,id,n));
}
