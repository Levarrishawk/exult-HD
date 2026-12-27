// SPDX-License-Identifier: GPL-2.0-or-later
// Serpent Isle woodland encounters. Landmarks are local to the trimmed
// frame. Each stride moves its own eyes, jaw and coat with the muzzle.
import {bell,clamp,eye,finish,nap,noise,oval,surface} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {figure} from './figures.mjs';
import {human} from './cove-minoc.mjs';

const {abs,sin,cos,hypot,PI}=Math;
const bears={
    16:[7.9,32.6],17:[7.2,34.6],18:[7.6,32.8],
    19:[6.5,15.3],20:[5,7.4],21:[9.9,16.8],22:[12.9,9.8],
    26:[6.5,15.3],27:[7.6,32.8],28:[7.2,34.6]
};
const wolves={
    16:[5.2,26.4],17:[6.3,27.6],18:[4.6,26.1],19:[5.6,26.4],
    23:[4.1,26.4],24:[4.1,26.4],25:[5.6,26.4]
};
const leopards={
    16:[6.2,29.4],17:[7.2,33],18:[5.5,33],19:[6.7,34],
    23:[6.4,34.8],24:[6.7,34.4],25:[6.3,30.3]
};

function muzzle(c,u,v,bear,cat,pale) {
    if(abs(u)>6||v< -3||v>7)return c;
    // Angle the face towards the leading paw. The same registration
    // also works after the engine's diagonal reflection.
    const s=bear?1.22:cat?1:.85;
    [u,v]=[(.943*u-.333*v)/s,(.333*u+.943*v)/s];
    const cream=pale||cat?0xfff6e0:bear?0xcd9e78:0xe0d6c6;
    const fur=nap(u*.89+.22*v,v);
    const width=cat?2.35:1.84;
    c=mix(c,light(cream,fur-11*v),.88*oval(u,v-.62,width,1.68));
    c=light(c,31*oval(abs(u)-1.4,v-3.66,1.37,.46)-21*oval(u,v-3.7,.7,1.62)
        -46*oval(abs(u)-1.5,v-2.5,1.19,.87)-38*oval(u,v+1,.18,.53));
    c=eye(c,u-1.52,v-2.61,.78,cat?0x91a865:0xd69847);
    c=eye(c,u+1.35,v-2.49,.68,0xa47f36);
    const nose=hypot((u+.2)/(cat?.84:1.04),v/.67);
    if(nose<1)return light(cat?0x713e34:0x190f10,62*oval(u+.48,v-.23,.44,.22));
    if(cat&&abs(u)>1&&abs(u)<3.38&&abs(v-.1)<1.6) {
        const line=sin((v-.17*u)*5.2);
        c=light(c,54*bell(line/.35)-22*bell((line-.56)/.25));
    }
    return c;
}

function beast(src) {
    const {id,n,w,h}=src;
    const cat=id===754,wolf=id===447,pale=id===449,bear=!cat&&!wolf;
    const nose=(cat?leopards:wolf?wolves:bears)[n];
    const read=surface(src,c=>{
        if(c===0)return 2;
        if(c>=23&&c<=26)return 3;
        if(c===15&&!cat&&!pale)return 4;
        if(cat&&c>=148&&c<200)return 5;
        return 1;
    },c=>{
        if(c===15)return 1.08;
        if(pale)return c>=118?1-(c-118)*.15:.13;
        if(bear)return (117-c)/7;
        if(wolf)return c>=148?(161-c)/14:c<130?.95:.28;
        return (132-c)/14;
    });
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const a=x-(nose?.[0]??w*.5),b=(nose?.[1]??h*.52)-y;
        const sweep=.21*sin(b*.83)+a*.007*b;
        const coat=nap(.87*a+sweep,.82*b);
        const t=clamp(s.shade);
        let c;
        if(s.mat===2)c=0x1b1416;
        else if(s.mat===3)c=0x94362d;
        else if(s.mat===4)c=0xfff6da;
        else if(s.mat===5)c=light(0x3b3536,14*bell((s.shade+1.3)/.22)+coat);
        else if(bear)c=pale?mix(0x625b5b,0xfff5df,t):mix(0x321b17,0xbf8860,t);
        else if(wolf)c=mix(0x27242a,0xdecfbc,t);
        else c=mix(0x3d393b,0xf5eddb,t);
        if(s.mat===1) {
            // Dark guard hairs meet a softer undercoat. Keep the
            // leopard's rosettes on the actual dark source patches.
            const hair=coat+(noise(2.9*a+sweep,.68*b)-.5)*16;
            const ridge=bell((x-w*.48)/3.8)*bell((y-h*.41)/8.7);
            c=light(c,hair*(bear?1.5:1.25)-13*s.slope-9*s.boundary-(wolf?34:8)*ridge);
        }
        if(nose) {
            const lift=pale&&n===16?1:0;
            c=muzzle(c,a,b+lift,bear,cat,pale);
        }
        return finish(c,s);
    };
}

const vipers={
    0:[11.4,3],1:[12.7,3],2:[9,3],3:[6.8,3],4:[16,3],5:[6,4],6:[3,3],
    16:[10.3,21.3],17:[8.4,22.4],18:[16,22.1],19:[6.2,17],
    20:[7.6,16.6],21:[15,12.2],22:[6,24.5]
};
function viper(src) {
    const {n,w,h}=src;
    const read=surface(src,c=>!c?2:c>=118&&c<=133?3:c===175?4:c>=186?5:1);
    return (i,j)=>{
        const s=read(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const head=vipers[n],a=x-w*.5,b=y-h*.53;
        const scale=sin(y*PI*2+.64*cos(x*3.6));
        let c;
        if(s.mat===2)c=0x170f19;
        else if(s.mat===4)c=0xf4ba46;
        else if(s.mat===3)c=light(mix(0x4c3540,0xf3dbc0,(132-s.shade)/11),12*scale);
        else if(s.mat===5) {
            const vein=sin(.49*abs(a)+1.36*b);
            c=light(mix(0x360e1c,0x9e2030,(191-s.shade)/5),
                28*bell(vein/.28)+8*cos(a*.51)-19*s.boundary);
        } else c=light(mix(0x740d24,0xe3342b,(29-s.shade)/5),14*scale-18*s.slope);
        if(head)c=eye(c,x-head[0],y-head[1],.64,0xffbc25);
        return finish(c,s);
    };
}

// A deep cowl and a red sash share the same black dye in the folds.
// Anchor the profile independently of the reaching and raised hands.
function monk(src,palette) {
    const {id,n}=src, hood=id===179;
    const look={hair:[0x190e0b,0x48251c,0x90603e],skin:[0x401b11,0x9d5534,0xf6b880],
        width:.96,height:1,wave:1.17,part:-4,lip:0x8f382e};
    const dx=n===30||n===31?(hood?28:20):0,dy=n===30?(hood?20:16):0;
    const front=n>=16&&!(n>=27&&n<=29);
    const art={
        dye:(a,b,c)=>c===15?118:c,
        profile(a,b) {
            if(!front)return;
            const x=a-dx-20,y=b-dy-20;
            const u=(x-y)*Math.SQRT1_2,v=(x+y)*Math.SQRT1_2+26;
            if(abs(u)>17||v>51)return;
            if(!hood) {
                const c=human(null,u,v,false,look);
                if(c>=0)return c;
                return;
            }
            const d=hypot((u+1)*1.13,v-26.4);
            if(d>16.9)return;
            const edge=hypot((u+3+.23*(v-29))*1.37,v-30);
            if(edge<10.1)return light(0x0d0a10,14*bell((v-36)/3.7));
            const fold=sin(.67*u+.44*v);
            return light(0x352e32,9*fold+33*bell((edge-11.3)/1.14)-
                38*bell((d-16.7)/1.5)+19*oval(u+4,v-16,9,4));
        },
        costume(a,b,mat,c,value) {
            const weave=3*sin(2.56*a)*cos(2.73*b);
            if(mat===16)return light(mix(0x590d1a,0xe0232a,(30-value)/6),weave+11*cos(.67*(a-b)));
            if(mat===178)return c;
            const fold=cos(.43*(a-b)+.8*sin(.27*b));
            return light(mix(c,0x2b2129,.31),weave+7*fold);
        }
    };
    return figure(src,id,n,palette,art);
}

export function trialCreature(src,palette) {
    switch(src.id) {
    case 302:case 449:case 447:case 754:return beast(src);
    case 882:return viper(src);
    case 179:case 665:return monk(src,palette);
    }
    return null;
}
