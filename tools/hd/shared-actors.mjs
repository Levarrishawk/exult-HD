// SPDX-License-Identifier: GPL-2.0-or-later
// Shared BG actor art for instances with no personal entry. A shape's
// clothing and colors come from its world sprite, independent of who
// happens to be using it in the starting roster.
import {figure} from './figures.mjs';
import {civilianArt,projection} from './residents.mjs';
import {mix,light,steel,outline} from './portraits.mjs';
import {human} from './cove-minoc.mjs';
import {crest,winged} from './terfin-vesper.mjs';
import {courtArt} from './court.mjs';
import {yewArt} from './yew.mjs';
import {islandResident} from './outlying.mjs';
import {retreatAndDestardArt} from './destard.mjs';
import {youngResident} from './nursery.mjs';
import {smith,smithTies} from './workers.mjs';

const {abs,min,max,cos,sin,exp,hypot} = Math;
const bell=(x,r)=>exp(-((x/r)**2));
const rim=d=>25*bell(d+.86,.7)-31*bell(d,.71);
const tone=([a,b,c],t)=>t<.5?mix(a,b,2*t):mix(b,c,2*t-1);
const honey=[0x47200e,0xc78829,0xffed9a],steelBlue=[0x141823,0x737e8b,0xe1e7e9];
const linen=[0x493d37,0xb4a699,0xfff7dd],scarlet=[0x400919,0xb61e29,0xff7564];
const walnut=[0x1d0c09,0x6d341a,0xb96a33],umber=[0x281311,0x5a3525,0xa5764b];
const copper=[0x401306,0xa74a18,0xed9853],soot=[0x0c0d16,0x2b2525,0x685344];
const silver=[0x252026,0x817773,0xe4dbc8],fern=[0x081907,0x285820,0x88b14c];
const fair=[0x52251c,0xd58b61,0xffe2c2],tan=[0x43190f,0xaf5b32,0xf7c786];
const faces=new Map([
    [304,{skin:tan,hair:umber,strong:true,width:1.09,beard:true,part:-4}],
    [318,{skin:tan,hair:copper,long:true,beard:true,part:1,wave:.68}],
    [445,{skin:fair,hair:silver,beard:true,age:true,width:1.07,brow:.22,wave:1.13}],
    [446,{skin:tan,hair:silver,long:true,age:true,width:.94,part:4,wave:.78}],
    [448,{skin:fair,hair:copper,long:true,width:.97,lip:0x922f31,part:-4,wave:.3}],
    [449,{skin:tan,hair:umber,beard:true,age:true,width:1.01,part:3,wave:1.17}],
    [450,{skin:tan,hair:walnut,age:true,part:-5,wave:.64}],
    [458,{skin:tan,hair:soot,beard:true,strong:true,brow:.27}],
    [460,{skin:tan,hair:walnut,long:true,part:2,wave:.34,strong:true}],
    [461,{skin:fair,hair:copper,long:true,part:-3,wave:.75,lip:0x913431}],
    [462,{skin:fair,hair:walnut,strong:true,part:4,wave:.77,brow:.24}],
    [463,{skin:fair,hair:soot,long:true,part:1,width:.96,lip:0x8f3740}],
    [464,{skin:tan,hair:soot}],
    [471,{skin:fair,hair:umber,short:true,part:2,smile:true,width:1.05,wave:.28}],
    [485,{skin:tan,hair:soot,width:1.08,beard:true,part:3}],
    [957,{skin:fair,hair:walnut,width:1.13,part:-4,wave:.76,smile:true}]
]);

// The named-only bodies have their own unique silhouette and regalia.
// Reuse their existing shape-specific brushes, including both animated
// palette effects. None of these are selected from another person's PNG.
const dedicated=new Map([
    [228,[yewArt,241]],[229,[yewArt,255]],
    [375,[retreatAndDestardArt,254]],[382,[islandResident,151]],
    [466,[courtArt,23]],[467,[courtArt,25]]
]);

const gargoyles=new Map([
    [274,{skin:[0x330413,0xb50620,0xff5848],eye:0xf6a83b,horn:.59,size:.49,
        trim:steelBlue,hornColor:linen,fang:1.39}],
    [473,{skin:[0x2d0517,0xa60c25,0xfb5145],eye:0xeeb841,horn:.78,size:.45,
        trim:honey,hornColor:linen,fang:1.19}],
    [475,{skin:[0x4c0910,0xc81a19,0xff7147],eye:0xfeb93f,horn:.48,size:.55,
        trim:honey,fang:1.02}]
]);
export const sharedBodies=new Set([...faces.keys(),...dedicated.keys(),...gargoyles.keys(),472,864]);

// The generic warrior has polished white metal across the thorax and
// the noble has a narrow gold circlet. Neither wears a personal badge.
function gargoyle(source,id,n,palette) {
    const m=gargoyles.get(id);
    if(id!==475)return winged(source,-id,id,n,palette,m);
    return figure(source,id,n,palette,civilianArt(id,n,{
        npc:-id,townPose:true,walkShoulders:true,
        portrait(x,y,back){
            const ink=crest(-id,m,x/.77,(y-27.8)/.79,back,true);
            if(ink>=0)return ink;
            if(y>32&&y<45-.04*x*x&&abs(x)<7)return tone(m.skin,.17+.22*bell(x-2,4));
            return -1;
        },
        dyeMap:(u,v,k)=>k>=9&&k<=14&&v<63?22:k,
        dress(u,v,mat,c,value,back,turned,weight){
            const x=u+(back?0:2),r=abs(x);
            if(mat===16||mat===31){
                c=tone(m.skin,(30.4-value)/10.5);
                const plane=bell(r-7,5)*bell(v-56,7);
                c=light(c,32*plane-19*bell(x,1.8)*bell(v-58,9)
                    +rim(v-75+.021*x*x)*bell(x,12)+3*sin(u*1.38)*cos(v*1.74)
                    -44*bell(r-12+.12*(v-55),1.7)*bell(v-61,10));
            }
            if(!turned&&abs(v-74+.012*x*x)<2&&r<15)
                c=light(!back&&r<2.6?0xe59b32:0x61260f,rim(v-75+.012*x*x));
            if(mat===1)c=tone(honey,(15-value)/12);
            return light(c,-22*max(0,1.55-weight));
        }
    }));
}

const hood=outline(-15,29,-12,24,-12,17,-7,18,1,13,8,11,13,13,10,15,
    14,22,13,27,16,29,10,31,-2,27,-9,28,-15,29);
function ranger(x,y,back) {
    const u=back?-x:x;
    const shaft=y-9.2+.71*(u-9)-.024*(u-9)**2;
    if(u>=3&&u<17&&abs(shaft)<.5+2.38*bell(u-10,5.5))
        return light(tone(scarlet,.62-.16*shaft),28*bell(shaft,.43)+10*cos(u*4.7));
    if(!hood(u,y))return -1;
    const lip=y-26.7+.06*u+.014*u*u;
    const green=tone(fern,.29+.57*bell(u+4,10)*bell(y-18,6)+.16*bell(u-8,3));
    return light(green,rim(lip)+rim(lip+2.3)-21*bell(y-20+.51*u,1.87));
}

function portrait(id,m,x,y,back){
    if(id===464){
        // The paladin wears a closed helm in the original sprite.
        const c=steel(x,y,back);
        if(!back&&hypot((x+2.6)/11.2,(y-31.5)/11.25)<1){
            const visor=y-28.6+.17*x;
            if(abs(visor)<1.12&&x<3)return 0x0a0b10;
            const vents=y>32&&y<38&&abs(x+4)<6?bell(sin(x*1.18),.42):0;
            return light(tone(steelBlue,.14+.67*bell(x+2,5.2)),rim(visor-2.2)-61*vents);
        }
        return c;
    }
    if(id===460||id===461){
        const cap=ranger(x,y,back);
        if(cap>=0)return cap;
    }
    if(id===458||id===485){
        const r=abs(x),edge=y-26.7-.019*(x+3)**2;
        if(hypot(x,(y-27)*.97)<14.7&&edge<1.5){
            const col=id===458?scarlet:soot;
            return light(tone(col,.25+.63*bell(x+5,10)*bell(y-19,6)),rim(edge)+rim(edge+3.24));
        }
        if(id===458&&back&&r<5.5&&y>21&&y<42-abs(x+1)*1.37)
            return tone(scarlet,.48+.24*sin(x*1.24+y*.21));
    }
    let c=human(-id,x,y,back,m);
    if(c<0||back)return c;
    // Keep the white eye band, the pirate's kerchief, and the dark road mask
    // distinct from the surrounding skin even on the smallest walking pose.
    const band=y-30.9+.18*x;
    if(id===450&&abs(band)<3.23&&x<7)
        return light(tone(linen,.81-.036*band),rim(band-2)+rim(band+2));
    if(id===485&&abs(band)<3.4&&x<7&&hypot((x+7)/2.1,band)>1.22)
        c=light(0x2a2121,rim(band-3)+10*cos(.61*x));
    return c;
}

// Only treat colors as trim inside the appropriate garment. In particular
// the pale brow, linen sleeves, mail and crutch tips share several indices.
function clothing(id,u,v,mat,c,value,back,turned,weight) {
    if(id===304)return smith(null,u,v,mat,c,value,back,turned);
    const x=u+(back?0:2.8), r=abs(x);
    const neck=v-50+.028*x*x, belt=v-74+.014*x*x;
    const fray=2.2*sin(1.64*u+.07*v)*sin(1.37*v);
    const metal=id>=462&&id<=464;
    if(mat===178)c=mix(c,tone(faces.get(id).skin,(190-value)/11),.58);
    // The capelet and bare hands share the same flesh ramp.
    if((id===460||id===461||id===485)&&v>37&&v<64&&r<24&&(mat===178||mat===16)){
        const hem=v-59+.019*x*x;
        c=light(tone(id===485?umber:walnut,.32+.37*bell(x+5,14)*bell(v-49,12)),
            fray+rim(hem)+rim(hem+3)+rim(neck)-18*bell(r-8,2.5));
    }
    if(id===445||id===446||id===318||id===448){
        const mage=id===445||id===446;
        if(mat===102){
            const crease=x+.083*(v-49)+1.8*sin(.08*v);
            c=light(tone(mage?[0x1d1317,0x57392f,0xb4997a]:[0x20191b,0x614237,0xbe9170],
                (117.6-value)/7.2),fray+rim(crease)*bell(x,12)-9*bell(belt-4,2));
        }
        if(!turned&&r<16&&v>39&&v<93&&mat!==178){
            const fold=v-58+.63*abs(x);
            if(abs(fold)<2.7)c=light(tone(umber,.58-.12*fold),rim(fold-1));
            if(hypot(x,fold)<2.4&&!back)c=light(mage?0xc8a769:0x997649,-28*fold);
            if(abs(belt)<1.9)c=light(0x593920,17*cos(2*u)-9*belt);
        }
    }else if(id===460||id===461){
        if(mat===59||mat===74)c=light(tone(fern,(73-value)/6.5),fray+rim(neck)+rim(neck+3));
        if(!turned&&v>40&&v<80&&r<16&&mat!==178){
            const sling=x+(back?-.61:.61)*(v-59);
            if(abs(sling)<2.1||abs(belt)<2.32)c=light(0x63341b,rim(abs(sling)-1.93)+rim(abs(belt)-1.8));
            if(!back&&abs(hypot(x,belt)-2.2)<.66)c=light(0xc39046,-25*belt);
        }
    }else if(metal){
        if(mat===118||mat===148){
            const z=mat===118?(133-value)/14:(162-value)/14;
            const plate=v-55+.046*(r-17)**2;
            const reflection=bell(r-16.6,2.6)*bell(v-51,10);
            c=light(tone(steelBlue,z),40*reflection+rim(plate)+rim(plate-4)+fray);
            if(id===464&&abs(plate-1)<1.08)c=tone(honey,z);
        }else if(mat===1)c=tone(honey,(14-value)/10);
        else if(mat===134)c=light(tone([0x402111,0xb0844e,0xf4e2ba],(147-value)/11),fray+rim(neck));
        if(mat===16)c=light(tone(scarlet,(30-value)/9),rim(belt));
        if(!turned&&id!==464&&r<14&&abs(belt)<2.2&&mat!==178)
            c=abs(x)<3&&max(abs(x),abs(belt))>1.52?0xce9643:light(0x86202a,-7*belt);
    }else if(id===458||id===485){
        if(mat===118){
            const t=(133-value)/13.8;
            c=light(tone(id===458&&v<72?linen:soot,t),fray+rim(neck));
        }
        if(mat===16)c=light(tone(scarlet,(30-value)/9),rim(belt)+fray);
        if(id===485&&v>42&&v<79&&mat!==178&&abs(x+.67*(v-60))<2.3)
            c=light(0x623820,rim(x+.67*(v-60)+1));
    }else if(id===449||id===450){
        if(mat===1||mat===134)c=light(tone([0x36200e,0x8c5624,0xd7a45a],
            mat===1?(15-value)/8:(147-value)/9),fray+rim(neck));
        if(mat===118)c=light(tone(linen,(133-value)/15),fray);
        if((mat===31||mat===102)&&r>15)c=light(tone(umber,.52+.23*sin(.49*x)),fray);
    }else if(id===957||id===471){
        if(mat===1||mat===31)c=light(tone(id===957?[0x541f0b,0xbd5a15,0xffbc52]:honey,
            mat===1?(15-value)/9:(46-value)/10),fray+rim(neck));
        if(mat===118)c=tone(linen,(133-value)/14);
    }
    return light(c,-20*max(0,1.46-weight));
}

export function sharedActor(source,id,n,palette) {
    if(dedicated.has(id)){
        const [brush,npc]=dedicated.get(id);
        return brush(source,npc,n,palette);
    }
    if(id===472||id===864)return youngResident(source,id===472?54:null,n);
    if(gargoyles.has(id))return gargoyle(source,id,n,palette);
    const m={width:1,height:1,...faces.get(id)};
    // Negative keys give each body its own head atlas, separate from every
    // numbered portrait. The head axes follow the stored reach and fall.
    const art=civilianArt(id,n,{
        npc:-id,townPose:true,longHair:!!m.long,walkShoulders:id!==304,
        portrait:(x,y,back)=>id===471 ? portrait(id,m,x/.8,26+(y-26)/.79,back) : portrait(id,m,x,y,back),
        dyeMap(u,v,k){
            if(k>=240)return 125;
            if(id===446&&k>=118&&k<=133)return 110+(k-121)*.56;
            if(id===448&&k>=16&&k<=30)return 183+(k-20)*.4;
            if(id===304&&k>=102&&k<118&&v<53&&abs(u)<19)return 184;
            if(id===445&&k===0&&v>44&&v<91&&abs(u)<11)return 115;
            if(id===463&&v<60&&abs(u)<22&&(k>=157&&k<=162||k>=178&&k<=191))return 128;
            return k;
        },
        dress:(...args)=>clothing(id,...args)
    });
    if(id===449&&(n===27||n===28)){
        // In the fall, both crutches cross the head replacement mask.
        const profile=art.profile;
        art.profile=(a,b,w)=>{
            const ink=profile(a,b,w);
            if(ink>=0)return ink;
            if(n===27&&(b>53||a<16&&b>39)||n===28&&(a<43||b>59))return;
            return ink;
        };
    }
    if(id===471){
        const base=art.profile,{x,y,s,c,turned}=projection(id,n);
        art.profile=(a,b,coverage)=>{
            const ink=base(a,b,coverage);
            if(ink>=0)return ink;
            const u=(a-x)*c-(b-y)*s,v=(a-x)*s+(b-y)*c+26;
            if(!turned&&v>=36.5+.026*min(u*u,121))return;
            return ink;
        };
    }
    const draw=figure(source,id,n,palette,art);
    return id===304?smithTies(n,draw):draw;
}
