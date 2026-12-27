// SPDX-License-Identifier: GPL-2.0-or-later
// Individual Black Gate workers. Their jobs come from SCHEDULE.DAT and
// dialogue, their profiles and cap colors from the original FACES.VGA.
import {bareFace,light,mix,outline} from './portraits.mjs';
import {civilianArt,projection} from './residents.mjs';
import {townCloth,townDye} from './townsfolk.mjs';
import {figure} from './figures.mjs';
import {ghost} from './ghosts.mjs';

export const workers=new Map([
    [87,304],[192,304],[196,304], // Zorn, Menion, Richter
    [52,455],[53,454],            // Willy and Gaye
    [60,265],[61,265],[177,452],  // Brownie, Mack, Camille
    [155,265],[157,265],[158,265],// Cubolt, Tolemac, Morz
    [239,319],[243,265],          // Owings and Malloy
    [58,455],[146,317]            // Gordon and Quenton
]);

const {abs,sin,cos,max,min,hypot,tanh,exp}=Math;
const bell=(x,r)=>exp(-((x/r)**2));
const ramp=([a,b,c],t)=>t<0.54?mix(a,b,t/0.54):mix(b,c,(t-0.54)/0.46);
const edge=d=>23*bell(d+0.94,0.72)-32*bell(d,0.66)-10*bell(d-1.3,1.3);
const umber=[0x180f0d,0x46221b,0x985432],nut=[0x2c160d,0x713918,0xbe7c38];
const coal=[0x0d0c13,0x2d2020,0x625047],honey=[0x582712,0xb97420,0xffdf79];
const linen=[0x504040,0xc6baab,0xfff9ed],moss=[0x142015,0x465732,0x91a856];
const russet=[0x331619,0x85382a,0xd06543],leather=[0x241212,0x60331d,0xac7341];
const flax=[0x493029,0x94653e,0xe4b476],slate=[0x141421,0x39394c,0x777a8a];
const gold=[0x4b240e,0xbb8023,0xffdf74],indigo=[0x14132b,0x2b3973,0x5b81be];
const silver=[0x383a50,0x9093a5,0xefeef8],claret=[0x291322,0x71244a,0xb94274];
const hair=new Map([
    [87,coal],[192,nut],[196,[0x090910,0x1e1820,0x635565]],[52,silver],[53,umber],
    [60,honey],[61,umber],[177,honey],[155,coal],[157,nut],[158,[0x3a130e,0x853519,0xdd7137]],
    [239,umber],[243,coal],[58,coal],[146,silver]
]);
const felt=new Map([[155,moss],[157,flax],[158,moss],[58,gold]]);
const short=outline(-13,28, -14,14,-2,14, 10,12,14,22, 15,30,11,36,
    9,34,7,36, 7,31,3,31, 2,33,0,34, -1,26,-5,24, -11,24,-13,28);
const fringe=outline(-13,29, -17,18,-8,15, 2,10,10,17, 17,22,13,34,
    12,38,9,37, 8,34,6,36, 7,30,3,31, 0,37,-1,33, -1,29,-4,25,
    -4,29,-6,29, -5,25,-9,24, -8,27,-10,28, -11,25,-13,29);
const side=outline(-13,30,-16,24,-11,18, -6,12,5,15, 16,16,13,33,
    11,37,7,35, 6,29,3,31, 1,35,0,33, 0,26,-2,21, -5,26,-13,30);
const fall=outline(3,26,11,19,13,26,15,38,18,41,15,42,12,40,15,45,11,47,
    11,45,9,44,9,49,4,50,6,45,4,42,2,47,0,45,5,38,3,26);
const cap=outline(-15,25,-18,20,-13,16,-9,11,-5,12,-1,7,5,11,13,10,15,15,
    21,21,14,26,7,27,-2,25,-10,25,-15,25);
const kerchief=outline(-14,26,-13,12,-1,12,13,12,15,25,18,33,14,39,
    10,49,3,50,-1,48,0,41,5,31,0,23,-7,22,-14,26);
const upper=outline(-13,35,-8,34,-5,37,-1,36,1,32,4,30,3,37,
    0,44,-6,47,-13,48,-15,42,-15,38,-13,35);

function face(npc,x,y,back){
    const dye=hair.get(npc),female=npc===53||npc===177;
    const spot=(u,v,a,b)=>bell(x-u,a)*bell(y-v,b);
    const dx=x+(back?-4:4),dy=y-17;
    const lock=dx-3.7*tanh(dx*0.35)*sin(0.16*dy)+0.7*sin(0.49*y+0.3*x);
    const curly=[60,239,243,192,146].includes(npc);
    const texture=curly?0.16*sin(x*1.57+1.3*sin(y*1.2))*cos(1.13*y)+0.07*cos(lock*1.83):
        0.1*cos(1.57*lock)+0.052*sin(3.16*lock)+0.044*cos(0.66*lock);
    const gleam=spot(-2,19+0.026*x*x+texture,12,5.65);
    const sheen=spot(back?0:9,34,back?12:6,14);
    const ink=ramp(dye,0.17+0.68*gleam+0.39*sheen+texture);
    const dome=hypot(x/13,(y-26)/12.8);
    const collar=back&&abs(x)<12+1.3*cos(y*0.46)&&y>23&&y<(female?49:38)+1.4*cos(1.21*x);
    let c=back?-1:bareFace(x,y,female);
    if(c>=0){
        if(npc===196)c=mix(c,0x58240f,0.46);
        if(npc===58||npc===87)c=mix(c,0x74351e,0.27);
        if([52,155,157,158,177].includes(npc))c=light(c,15);
        if(female)c=mix(c,0xad2427,1.16*spot(-8.4,37.4,2.22,0.84));
        if([60,158,192,196].includes(npc)){
            const d=y-37.8+0.16*(x+8.5)**2;
            c=mix(c,0x381716,1.25*bell(d,0.99)*bell(x+8,3.6));
            c=mix(c,0xfce7c6,0.86*bell(d+0.26,0.55)*bell(x+8,2.7));
        }
    }
    if(npc===87){
        // Zorn's beard rises above the ears, leaving the temples bare.
        if(dome<1&&(back||y<30)){
            const hairline=y-(back?24.2:18.6)+0.043*x*x;
            if((back||x>7||x<-11)&&hairline>0)return ink;
            const scalp=ramp([0x542a1c,0xb16a41,0xe4ac80],0.39+0.58*spot(-2,19,10,7)+0.12*sheen-0.29*dome**5);
            return c<0?scalp:mix(scalp,c,(y-22+0.036*(x+3)**2)/5);
        }
        if(back&&collar)return ink;
        if(!back&&upper(x,y)){
            const beard=0.38+0.22*cos(1.8*x+0.18*y)+0.28*spot(-3,44,9,3.2);
            if(y>39+0.32*cos(x)||x>0)return ramp(coal,beard);
        }
    } else {
        if(npc===52){
            const band=back?29-0.017*x*x:23.5+0.024*(x+3.4)**2,d=y-band;
            if(abs(x)<13.8&&abs(d)<3.7)
                return light(ramp(linen,0.9-0.0019*(x+2)**2),edge(d-2.3)-16*bell(d+2.6,0.61));
            if(cap(x*1.12,(y-24)*1.22+24)&&d<0){
                const flute=cos(1.41*x*(0.87+0.02*(y-17))+0.09*y);
                return ramp(linen,0.51+0.29*gleam+0.12*flute+0.15*sin(x*0.65)-0.23*bell(d+4.6,1.1));
            }
        }
        if(npc===177){
            const knot=back?hypot((x-6)/4,(y-38)/4.1):hypot((x-2)/3.8,(y-44)/3.9);
            const shawl=back?(dome<1.12||y>24&&y<42-0.29*x&&abs(x)<14.5):kerchief(x,y);
            if(shawl||knot<1){
                const weave=cos(1.3*x+1.37*y)+cos(1.37*x-1.4*y);
                const hem=back?y-42+0.29*x:max(y-22-0.029*(x+5)**2,4-x-0.035*(y-31)**2);
                let cloth=ramp([0x641a20,0xd44432,0xffba79],0.42+0.32*gleam+0.16*sheen+0.11*weave);
                cloth=light(cloth,18*sin(0.56*x+0.3*y)+edge(hem));
                if(abs(hem)<0.93||knot<0.55)cloth=light(0xffc474,12*weave);
                return cloth;
            }
        }
        if(felt.has(npc)){
            const fabric=felt.get(npc),flop=npc===158,flat=npc===58;
            const hx=x; x*=flop?1.21:1.07;
            const curve=(back?29:24)+0.018*(x+3)**2+(flat?0.18:-0.095)*x;
            const d=y-curve;
            const r=abs((x+(flop?2:flat?1:-1)))/(flop?16:flat?14:13);
            const crown=flat?12+0.035*x*x+0.18*x:flop?12+0.029*(x+4)**2:11+(npc===155?0.83:0.73)*abs(x-3);
            const brim=abs(x+(back?0:1.3))<(flop?15:flat?15.7:17);
            if(brim&&d>-2.1&&d<1.7)
                return light(ramp(fabric,0.53+0.23*gleam+0.13*cos(0.31*x)),edge(d-0.6)-28*bell(d-1.4,0.65));
            if(d<0&&r<1&&y>crown){
                const slope=flop?x+5+0.41*(y-17):x-3-0.33*(16-y);
                const crease=0.12*cos(slope*0.72)+0.21*bell(slope-1,2.5);
                return ramp(fabric,0.29+0.46*gleam+crease-0.32*bell(d+3.3,1.04)-0.24*r*r);
            }
            x=hx;
            if(d<-2.05)return -1;
        }
        const top=npc===196||npc===53||npc===146?side:curly||npc===61?fringe:short;
        if(back?(dome<1||collar):(top(x,y)||female&&fall(x,y)))return ink;
    }
    if(back)return -1;
    if([58,61,155,243,192].includes(npc)){
        const width=npc===58||npc===243?5:4.1;
        const d=y-36.1-(npc===58?0.1:0.055)*(x+8.3)**2;
        if(abs(x+8.1)<width&&abs(d)<(npc===243||npc===58?1.55:0.91))
            return ramp(dye,0.29+0.17*cos(x*2.1)+0.07*d);
        if(npc===192&&c>=0)c=mix(c,0x57220f,0.82*spot(-7,40.1,3.3,1.3));
    }
    if(npc===58){
        const hoop=hypot((x-2)*1.23,y-36.4);
        if(abs(hoop-1.7)<0.68)return light(0xf0ae36,28*(36.6-y));
    }
    return c;
}

// The field hands share the red coat. Keep its broad scarlet panel and
// use the outer mantle, lining and neckband to pick up the portrait dyes.
const mantles=new Map([[60,leather],[61,indigo],[155,leather],[157,flax],[158,moss],[243,slate]]);
const collars=new Map([[60,flax],[61,indigo],[155,linen],[157,gold],[158,moss],[243,flax]]);
function coat(npc,u,v,mat,base,value,back,turned){
    const r=abs(u),neck=back?47-0.026*u*u:51-0.45*abs(u+1);
    const d=v-neck;
    if(v<58&&r<21&&mat===178){
        const seam=v-55+0.024*u*u;
        let c=ramp(mantles.get(npc),0.36+0.017*u+0.14*cos(0.56*u)+0.15*bell(v-49,5));
        if(abs(d)<2.2&&r<14)c=ramp(collars.get(npc),0.66-0.08*d+0.12*cos(u*1.3));
        if(!back&&hypot(u+1,v-52)<1.8)c=light(0xd69b42,26*(52-v));
        return light(c,edge(d-2.1)+edge(seam)-35*bell(v-39,5));
    }
    if(mat===102){
        const sleeve=v<87&&r>7;
        const dye=sleeve?(npc===243?slate:leather):npc===61?slate:umber;
        const crease=sin(0.48*u+0.2*v);
        const hem=v-73+0.18*(r-17);
        return light(ramp(dye,(117.6-value)/6.6),7*crease+(sleeve?edge(hem)+0.6*edge(hem+3):0));
    }
    if(mat===16){
        if(r>16&&v>81)return ramp(umber,0.38+0.12*cos(0.54*v));
        let c=ramp(npc===243?leather:russet,(30.5-value)/10.7);
        if(npc!==243)c=mix(c,base,0.42);
        if(!turned)c=light(c,edge(v-88+0.016*u*u)+7*sin(u*0.63+0.09*v));
        return c;
    }
    return base;
}

// Keep the original bare shoulders and blue trousers. Let the straps
// meet the bib just below the chest, without painting over a raised arm.
export function smith(npc,u,v,mat,c,value,back,turned){
    const r=abs(u),bib=npc===87?leather:npc===192?[0x211913,0x604326,0xb67e48]:[0x18131a,0x442825,0x975336];
    const fold=cos(u*0.45+0.05*v),shade=bell(v-42,7)*bell(u,9);
    if(mat===178){
        if(npc===196)c=mix(c,0x522210,0.4);
        if(npc===87)c=mix(c,0x632311,0.21);
        c=light(c,15*bell(r-17,4.8)*bell(v-51,9)-33*shade-15*bell(v-66,2)*bell(r-18,6));
        if(!turned&&r<15&&v>38&&v<67){
            const strap=back?r-11+0.395*(v-41):r-11+0.065*(v-41);
            if(abs(strap)<2.15)c=light(ramp(bib,0.64-0.069*strap),edge(abs(strap)-1.9));
            if(!back&&hypot(strap,v-54)<1.25)c=light(0xc99b61,23*(54-v));
        }
    }else if(mat===134){
        const seam=v-56-0.018*u*u;
        c=ramp(bib,(147.6-value)/9.7);
        c=light(c,9*fold+4*sin(1.73*v)*sin(2.08*u)+edge(seam));
        if(!turned&&r<14&&abs(seam-1.65)<0.51&&cos(2.87*u)>0)c=light(c,37);
    }else if(mat===74){
        c=ramp(indigo,(87.7-value)/6.8);
        c=light(c,9*fold-8*sin(v*0.44+u*0.31)+edge(v-118));
    }else if(mat===148){
        if(v>104)c=ramp(coal,0.29+0.47*bell(value-157,2.3));
        else c=light(ramp(silver,(161-value)/10.5),14*cos(v*1.8));
    }
    if(!turned&&r<17&&(mat===134||mat===74)){
        const belt=v-77+0.017*u*u;
        if(abs(belt)<3.1)c=light(0x512517,-5*belt+edge(abs(belt)-2.4));
        const buckle=max(0.72*abs(u+2),abs(belt));
        if(!back&&buckle<3.05&&buckle>1.65)c=light(npc===196?0xc5cdd3:0xcd994e,-17*belt);
    }
    return c;
}
function outfit(npc,id,u,v,mat,base,value,back,turned,weight){
    const r=abs(u),seam=v-(back?48-0.024*u*u:52-0.48*abs(u+2));
    let c=townCloth(id,u,v,mat,base,value,back,turned,weight);
    if(id===304)c=smith(npc,u,v,mat,base,value,back,turned);
    if(id===265)c=coat(npc,u,v,mat,c,value,back,turned);
    if(npc===239){
        if(mat===134)c=ramp(flax,(147.4-value)/10.6);
        if(mat===118)c=mix(c,0x55505a,0.38);
        if(mat===102)c=ramp(slate,(118-value)/7.4);
    }
    if(npc===239||npc===243){
        if(mat!==178&&v>48){
            const dust=sin(0.72*u+0.53*v)*cos(0.33*u-0.45*v)+0.41*sin(2*u+1.02*v);
            c=light(c,8*dust-22*bell(v-97,9)*bell(r-10,6));
        }
        if(v>50&&v<83&&r<15&&mat!==178&&mat!==118&&mat!==102){
            const pack=back?u+11-0.61*(v-50):u-11+0.61*(v-50);
            if(abs(pack)<2.22)c=light(0x41261a,edge(pack-1.4)+10*cos(pack));
            if(!back&&hypot(pack,v-59)<1.63)c=light(0xc59a61,23*(59-v));
        }
    }
    if(npc===53||npc===177){
        const green=npc===53?[0x0d1d14,0x284f23,0x79ac58]:moss;
        if(mat===148){
            c=mix(c,ramp(green,(162-value)/14),0.86);
            if(abs(seam)<1.86&&r<14)c=light(0xe1cc9e,-24*seam);
            c=light(c,edge(seam+1.73)+edge(seam-1.85)+0.79*edge(v-69));
            if(npc===53&&!back&&v>53&&v<66&&r<6){
                const stitch=abs(u+2)-2.92*abs(sin((v-53)*0.74));
                c=light(c,62*bell(stitch,0.6)-19*bell(abs(u+2)-3.8,0.8));
            }
        }
        if(npc===177&&mat===102&&v>73&&!back&&r<10+0.094*(v-73)){
            const hem=v-112+0.019*u*u;
            if(hem<2)c=light(ramp(linen,0.57+0.14*cos(u*0.73)-0.13*bell(v-76,5)),edge(hem)+edge(hem+2.7));
        }
        if(npc===177&&v>43&&v<56&&r<7&&abs(u+1)<(56-v)*0.67)
            c=light(0xcb4b33,24*cos(1.3*(u+v))+21*cos(1.3*(u-v)));
    }
    if(npc===52||npc===58){
        if(mat===31){
            const turn=back?abs(u)-9+0.36*(v-49):r-9-0.06*(v-54);
            if(npc===52){
                const bib=back?abs(turn)<1.44&&v<78:v>53&&turn<0.5;
                c=mix(c,ramp(linen,(46.7-value)/8.9),bib?0.97:0.46);
                if(bib)c=light(c,edge(v-55)+0.68*edge(turn)+8*sin(0.69*u));
                if(abs(v-72)<1.8)c=light(0xceab81,edge(v-73));
            }else{
                c=mix(c,ramp(leather,(46.7-value)/9.4),0.58);
                if(seam<5.5&&r<16)c=light(ramp(claret,0.63+0.2*sin(0.49*u)),edge(seam-4.7));
            }
        }
        if(npc===52&&mat===118&&v<80)c=light(c,7*sin(v*0.58)+edge(v-69));
    }
    const rim=min(1,max(0,(1.74-weight)*1.46));
    return mix(c,0x201316,rim*rim*(mat===178?0.17:0.28));
}

// Preserve all four subsample masks of the original HD spirit. Only tint
// the visible wisps, so no solid face or dark halo can cover the floor.
function fisherman(source,n) {
    const spirit=ghost(source,n,317);
    const {x,y,s,c,turned}=projection(317,n),back=n<16||turned;
    return (i,j)=>{
        const color=spirit(i,j);
        if(color<0)return -1;
        const dx=(i+0.5)/2-x,dy=(j+0.5)/2-y;
        const u=dx*c-dy*s,v=dx*s+dy*c+26;
        if(v<48&&abs(u)<18){
            const ink=face(146,u,v,back);
            if(ink>=0){
                const l=((ink>>16)*3+(ink>>8&255)*5+(ink&255))/2295;
                return mix(color,mix(0x262638,0xf6f7ff,l),0.93);
            }
        }
        const neck=v-(back?49:55)+0.42*abs(u+1);
        const folds=bell(u,14)*bell(v-71,27)*cos(u*0.74+0.09*v);
        return light(mix(color,0xadc8d9,0.09),15*folds+edge(neck)*bell(u,13));
    };
}

// The narrow apron ties are only one source pixel across. Carry the
// leather around each diagonal bend where the silhouette filter cuts it.
const ties=new Map([
    [2,[[12,17,14,18,13,20]]],
    [17,[[16,12,18,10,19,10,21,11]]],
    [20,[[17,11,20,10,21,10],[19,11,20,11,21,12,22,12]]],
    [21,[[17,12,19,11,21,9,22,9]]],
    [22,[[17,12,19,10,20,9,21,9,22,10],[19,11,20,11,21,12,22,12]]],
    [31,[[17,7,19,4,20,5,21,4,22,4]]]
]);
function apronTies(n,paint) {
    const segments=[];
    for(const path of ties.get(n))for(let k=2;k<path.length;k+=2){
        const x=path[k-2],y=path[k-1],a=path[k]-x,b=path[k+1]-y;
        segments.push({x,y,a,b,r2:a*a+b*b});
    }
    return (i,j)=>{
        const ink=paint(i,j);
        if(ink>=0)return ink;
        const x=(i+0.5)/8-0.5,y=(j+0.5)/8-0.5;
        let d=1;
        for(const p of segments){
            const a=x-p.x,b=y-p.y,t=max(0,min(1,(a*p.a+b*p.b)/p.r2));
            d=min(d,hypot(a-t*p.a,b-t*p.b));
        }
        return d>0.43?-1:light(0x744127,-132*d);
    };
}

export function smithTies(n,paint) {
    return ties.has(n)?apronTies(n,paint):paint;
}

export function workerArt(source,npc,n,palette){
    const id=workers.get(npc);
    if(id===317)return fisherman(source,n);
    const art=civilianArt(id,n,{
        npc,townPose:true,longHair:npc===53||npc===177,
        portrait:(x,y,back)=>face(npc,x,y,back),
        dyeMap:(u,v,k,back)=>{
            if(id===304&&k>=102&&k<118&&v<53&&abs(u)<19)return 184;
            return townDye(id,u,v,k,back);
        },
        dress:(...args)=>outfit(npc,id,...args)
    });
    const paint=figure(source,id,n,palette,art);
    return id===304?smithTies(n,paint):paint;
}
