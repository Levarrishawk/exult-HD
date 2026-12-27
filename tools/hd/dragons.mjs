// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,noise,bell,clamp} from './husbandry.mjs';
import {ruby,jade,moss,gold,ramp,scales} from './wyrm-hide.mjs';
import {head,hydraHeads,steam} from './dragon-faces.mjs';
import {seaSerpent,tentacle} from './leviathans.mjs';
import {breath} from './dragon-fire.mjs';

const {abs,sin,atan2,hypot,round}=Math;
const skin=1,outline=2,horn=3,belly=4,mouth=5,talon=6,smoke=7,wing=8;
const ivory=[0x695752,0xdccdb5,0xfffced];
const sulphur=[0x4b370e,0xb2a123,0xfff68c];
const ember=[0x521317,0xd2331d,0xffbf5f];

// The membranes span the fingers of the open wing. In the folded
// poses only a narrow sliver is visible beside the raised leading edge.
function membrane(n,x,y) {
    if(n===0||n===3||n===8) {
        if(n===8) {x--;y-=2;}
        if(y<18||y>35) return;
        if(x<29&&y>17+0.54*(x-16)) return [x-17,y-17];
        if(x>33&&y>18+0.58*(44-x)) return [x-44,y-18];
    } else if(n===16||n===19||n===24) {
        if(n===24) {x-=2;y-=2;}
        if(y>=21&&y<44&&x>=38&&x>38+0.31*(y-29)) return [x-47,43-y];
        if(x<10&&y>21&&y<35) return [x-13,37-y];
    } else if(n<13) {
        if(x<13&&y>=16&&y<48) return [x-3,y-13];
    } else if(n!==29&&x>15&&x<34&&y>14&&y<41) return [x-21,43-y];
}

function web([u,v],s) {
    const t=atan2(u,v)*6.9+0.043*hypot(u,v),rib=t-round(t);
    const ray=bell(rib/0.075),side=bell((rib-0.11)/0.086);
    const shade=clamp((71.76-s.shade)/7.25);
    const c=ramp(jade,shade);
    return light(c,12*(noise(t*5,v*0.41)-0.5)-24*ray+15*side-18*s.boundary+14*s.slope);
}

function reptile(src,n,id) {
    const red=id===504,drake=id===505,hydra=id===381;
    const face=hydra?hydraHeads(src,n):head(n,drake);
    const finish=red?ruby:drake?jade:moss;
    const classify=(c,k)=>{
        const x=k%src.w,y=Math.floor(k/src.w);
        // Remove the single detached specks in the drake's rear puff
        // and both fallen views. Keep individual toes and horn tips.
        if(drake&&((n===8&&x===46&&y===45)||(n===13&&x===28&&y===6)
            ||(n===29&&x===11&&y===54))) return 0;
        if(c===0) return outline;
        // The same white used on horns and teeth is also stippled
        // into the belly plates. Keep those points in the gold ramp.
        if(c===15&&(red||hydra)) {
            const neighbors=[k-1,k+1,k-src.w,k+src.w];
            const plate=j=>red?src.pixels[j]===9:src.pixels[j]>=47&&src.pixels[j]<=58;
            if(neighbors.filter(plate).length>=2) return belly;
        }
        if(c===15||c>=118&&c<=133||c===192||c===193||c===148||c===149) {
            if(red&&(n===9&&y<=10||n===25&&y>=41&&x<=22&&c!==15&&c!==129)
                ||drake&&(n===8&&y<7||n===24&&x<25&&y>=44)) return smoke;
            return horn;
        }
        if(red) {
            if(c<=14||c>=141&&c<=144) return belly;
            if(c>=152&&c<=162) return talon;
            return skin;
        }
        if(drake) {
            if(c>=157&&c<=161) return talon;
            if(c>=17&&c<48) return belly;
            if(membrane(n,x+0.5,y+0.5)) return wing;
        } else {
            if(c>=47&&c<=58||c===202||c===203) return belly;
            if(c>=77&&c<=83) return talon;
            if(c<47) return c===30?outline:mouth;
        }
        return skin;
    };
    const tone=(c,k)=>{
        switch(classify(c,k)) {
        case horn: return c===15||c>133?1:(132-c)/15;
        case belly:
            if(c===15) return red?0.75:0.92;
            if(red) return c>14?0.15:(14-c)/12;
            if(drake) return c>=31?(44-c)/12:(31-c)/21;
            return c>58?0.23:(58-c)/10;
        case skin:
            if(!red) return c>72?69:c;
            if(c<=30) return c;
            if(c>=31&&c<=45) return 17+0.56*(c-33);
            if(c>=58&&c<=72) return 26;
            return c>=208?29:21;
        default: return c;
        }
    };
    const sample=surface(src,classify,tone);
    // Offset by the crop, except on the hydra's held pose. Its pixels
    // repeat exactly in slot 7 even though its vertical origin changes.
    const ox=src.left,oy=hydra&&n===7?57:src.above;
    return (i,j)=>{
        const s=sample(i,j);
        if(!s) return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const a=x-ox,b=y-oy;
        let c;
        if(s.mat===smoke) return steam(x,y,s,i,j);
        if(s.mat===skin) {
            const t=red?(30.51-s.shade)/10.05:(72.26-s.shade)/(hydra?8.52:8.13);
            const u=0.86*a-0.47*b+0.43*sin(b*0.38),v=0.89*b+0.44*a;
            c=ramp(finish,t);
            c=light(c,scales(u,v)*(0.43+0.66*clamp(t))+18*s.slope-19*s.boundary);
        } else if(s.mat===horn) {
            const vein=noise(x*3.57+y,y*0.78);
            const ridge=bell((sin(3.61*y+0.57*x+0.31*vein)+1)/0.27);
            c=light(ramp(ivory,s.shade),39*s.slope-40*s.boundary+19*(vein-0.5)-13*ridge);
        } else if(s.mat===belly) {
            const plate=0.61*a+0.18*b+0.13*sin(1.57*b);
            const gap=plate-round(plate);
            c=ramp(red?gold:drake?ember:sulphur,s.shade);
            c=light(c,18*s.slope-17*s.boundary+15*bell((gap+0.16)/0.18)-23*bell(gap/0.098));
        } else if(s.mat===talon) {
            const nail=hydra?mix(0x293360,0x8798e5,(84-s.shade)/8):
                mix(0x463e42,0xd7c7ac,(162-s.shade)/9);
            c=light(nail,31*s.slope-13*s.boundary);
        }
        else if(s.mat===mouth) c=mix(0x700b19,0xf64337,(30-s.shade)/9);
        else if(s.mat===wing) c=web(membrane(n,x,y)??[x,y],s);
        else c=red?0x1f0d13:0x0b1512;
        if(s.cover>0.67&&s.mat!==talon&&(red||s.mat!==horn)) c=face(c,x,y);
        return mix(c,red?0x200f12:0x08140e,s.edge*0.92);
    };
}

const brushes=new Map([[504,reptile],[505,reptile],[381,reptile],
    [525,seaSerpent],[536,tentacle],[857,breath]]);
export const dragonsFrames=new Map(Array.from(brushes.keys(),id=>[id,id===857?24:32]));
export function dragon(src,id,n) {
    return brushes.get(id)(src,n,id);
}
