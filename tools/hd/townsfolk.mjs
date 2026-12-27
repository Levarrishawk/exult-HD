// SPDX-License-Identifier: GPL-2.0-or-later
// Generic Black Gate civilian art. Heads and dyes follow SHAPES.VGA.
// Specific NPC portraits stay in the separate actor layer.
import {bareFace,light,mix,outline} from './portraits.mjs';
import {civilianArt} from './residents.mjs';

const {abs,cos,exp,hypot,max,min,sin,tanh}=Math;
const bell=(x,r)=>exp(-((x/r)**2));
const edge=d=>26*bell(d+0.92,0.69)-36*bell(d,0.77)-10*bell(d-1.3,1.4);
const tone=(a,b,c,t)=>t<0.52?mix(a,b,t/0.52):mix(b,c,(t-0.52)/0.48);

// Shades in the roots, local color and light on the crown.
const hair=new Map([
    [265,[0x241d20,0x56443d,0x9b887a]], // red coat, brown mantle
    [451,[0x2e2425,0x73665d,0xb9afa2]], // blue gown
    [452,[0x351409,0x7e3819,0xca7536]], // linen and russet
    [454,[0x421909,0x913611,0xe48739]], // amber skirt
    [455,[0x26110a,0x5f2d13,0xb06a25]], // ochre doublet
    [456,[0x783d0e,0xdc9a1b,0xffea88]], // blue and white dress
    [457,[0x100e13,0x282127,0x514649]], // plum coat and sash
    [459,[0x0c0b19,0x191936,0x474982]], // scarlet skirt
    [468,[0x231412,0x58382b,0xa07b52]], // buff tunic
    [469,[0x360e12,0x781623,0xd74836]], // purple skirt
]);
export const townBodies=new Set(hair.keys());
const gowns=new Set([452,454,456,459,469]);
const short=outline(-12,28, -14,20,-8,16, 0,11,8,16, 15,20,13,31,
    13,38,6,37, 5,28,1,32, 0,35,-1,34, -2,31,-2,27,
    -5,24,-8,24, -9,27,-9,27, -10,24,-12,28);
const swept=outline(-13,29, -17,20,-10,17, -2,10,9,16, 15,18,14,29,
    13,35,17,40, 12,40,10,38, 11,42,8,43, 4,40,5,34,
    5,30,1,31, 0,34,-1,34, -1,28,-4,23, -7,27,-10,27, -9,26,-9,25, -12,27,-13,29);
const length=outline(3,26, 11,22,13,28, 14,38,18,43, 13,43,12,41,
    12,48,7,51, 8,47,6,44, 3,50,-1,50, 3,44,2,41, 5,38,3,26);
const backHair=outline(-13,26, -12,13,-2,13, 12,12,13,25, 15,33,13,38,
    11,36,10,34, 10,40,6,41, 7,39,5,38, 2,41,-4,40, -2,39,-4,37,
    -7,40,-10,38, -14,34,-13,26);
const cascade=outline(-13,25, 0,18,13,24, 14,36,16,45, 13,44,12,42,
    11,49,7,51, 7,49,5,46, 4,52,-3,54, -1,50,-3,47, -7,52,-12,49,
    -10,47,-11,44, -13,46,-15,44, -12,38,-13,25);

function portrait(id,x,y,back) {
    const [root,mid,sun]=hair.get(id);
    const long=gowns.has(id),part=id===454?-3:id===459?3:id===456?0:-6;
    const curls=id===455||id===469;
    const spot=(a,b,w,h)=>bell(x-a,w)*bell(y-b,h);
    const dx=x-(back?-part:part);
    const sweep=tanh(dx*0.36)*sin((y-17)*0.14);
    const wave=sin(y*0.38+x*0.27);
    const strand=dx-3.9*sweep+0.5*wave+(curls?1.2*sin(y*0.95+0.64*x):0);
    const gloss=0.11*cos(strand*1.48)+0.064*cos(strand*2.9)+0.055*sin(strand*0.7+0.17*y);
    const crop=id===265||id===451||id===468;
    const cap=back?backHair(x,y+(crop?1:0)):(crop?short:swept)(x,y);
    const tail=id===452?5:id===454?2:id===456?-2:0;
    const fall=long&&(back?cascade:length)(x,y+tail);
    if(cap||fall){
        const shine=spot(-2,20+0.021*x*x+2*gloss,12,5.6);
        const side=spot(back?0:9,34,back?12:5,13);
        const split=0.26*bell(dx,1.2)*bell(y-17,3.4);
        let c=tone(root,mid,sun,0.14+0.74*shine+0.39*side+gloss-split);
        if(id===265||id===451)c=mix(c,sun,0.5*spot(back?10:6,30,4,4.1));
        if(id===456){
            // Sapphire ribbon over the crown. Its knot gathers the two
            // long golden locks on the back of the dress.
            const d=back?y-29+0.02*x*x:y-20+0.032*(x+4)**2;
            if(abs(d)<1.74 && (back||x>-9))c=tone(0x101039,0x2346af,0x8fc6ff,0.46+0.4*shine-0.19*d);
            if(back&&hypot(x,y-30)<2.35)c=light(0xd9a137,20-33*(y-29));
        }
        return c;
    }
    if(back)return -1;
    let c=bareFace(x,y,long);
    if(c<0)return c;
    if(long){
        c=mix(c,0xa33632,1.17*spot(-8.4,37.4,2.05,0.83));
        c=mix(c,id===456?0x314e7b:0x482815,spot(-7.1,31.3,0.93,0.7));
        if(id===459||id===469)c=mix(c,0x773515,0.16);
        if(id===456||id===459)c=mix(c,0xffd877,1.36*spot(2,35.3,0.85,1.1));
    }else{
        c=light(c,(id===451?21:9)*spot(-4,31,10,9));
        if(id===265||id===457){
            const d=y-36.1-0.071*(x+8.3)**2;
            c=mix(c,mid,1.3*bell(d,1.15)*bell(x+8,4));
            c=light(c,-19*spot(-4,37.1,3.8,2.1));
        }
    }
    return c;
}

// Rejoin adjacent ramps belonging to the same cloth before the contour
// filter samples them. Only convert hair dye around the old silhouette.
export function townDye(id,u,v,k,back) {
    const near=v<57&&abs(u)<19;
    // A few skin colors are also the warm folds in the buff tunic.
    if(id===468&&k>=178&&k<=191&&(v>97||v<57&&abs(u)<22||k===181&&v>77&&abs(u)<22))
        return 138+(k-180)*0.55;
    // The new belt replaces a diagonal line of old brown pixels.
    if((id===451||id===455)&&k>=185&&k<=190&&v>61&&v<83&&abs(u)<16)return id===451?83:43;
    if(id===454&&k>=185&&k<=190&&v>=62&&v<72&&abs(u)<15)return 43;
    if((id===459||id===469)&&k===0&&v>46&&v<70&&abs(u)<12)return 130;
    if(id===265&&near&&k>=148&&k<=162)return 185;
    if(id===455&&near&&k>=178&&k<=191)return 42;
    if(id===456&&near && (k<=15&&k>0 || k>=134&&k<148))return v<45?84:82;
    if(id===457&&near&&k===0&&v>37&&abs(u)<12)return 98;
    if(id===459&&near&&k>=74&&k<=87)return 131;
    if(id===469&&near&&k>=16&&k<=30&&back)return 28;
    return k;
}

const blue=[0x101334,0x213e93,0x678ddf], linen=[0x483932,0xbeb19d,0xfaf4e6];
const gold=[0x45210b,0xb67622,0xffd785], leather=[0x2e160f,0x63331a,0xb17039];
const crimson=[0x350f1b,0x972037,0xe75346], plum=[0x301328,0x752761,0xc2659e];
const amber=[0x4f200b,0xb75811,0xf7af37], buff=[0x3b2319,0x986339,0xe8bf82];
function cloth(id,mat,c,value) {
    if(mat===74)return tone(...blue,(87-value)/11);
    if(mat===16)return tone(...crimson,(30-value)/9);
    if(mat===88)return tone(...plum,(102-value)/11);
    if(mat===31)return tone(...amber,(46-value)/8.4);
    if(mat===134&&id===468)return tone(...buff,(147-value)/10.5);
    if(mat===118&&id!==457&&id!==459&&id!==469)return tone(...linen,(133-value)/13);
    if(mat===148&&id!==265)return tone(...linen,(161-value)/12);
    if(mat===1 && id===456)return tone(...gold,(14-value)/11);
    return c;
}
function dress(id,u,v,mat,base,value,back,turned) {
    let c=cloth(id,mat,base,value);
    const r=abs(u),gown=gowns.has(id),front=!back;
    const bodice=id===459||id===469;
    const mantle=id===265&&v<55&&r<19;
    const shadow=bell(v-41,7)*bell(u,11);
    if(mantle)c=tone(0x351c11,0x8c4421,0xcd8850,0.55+0.019*u+0.09*cos(u*0.64));
    // The short jacket is open down the chest. Leave its original sash
    // visible all the way to the loose end as the actor turns.
    if(id===457&&mat===178&&v>40&&v<64&&r<13){
        const opening=r-10+0.38*(v-41);
        if(opening>=0)c=tone(...plum,0.31+0.019*u);
        return light(c,edge(opening)-24*shadow);
    }
    if(mat===178&&!mantle)return c;
    if(mat===118&&(id===457||id===459||id===469)){
        if(id===457||v>70||r>13)return light(c,7*bell(v-58,6));
        c=mix(0x191321,0x513232,0.38*bell(u-6,7));
    }
    const torso=mat!==118&&mat!==148;
    if(v<60 && r<19){
        const hem=v-(back?48-0.024*u*u:51-0.38*abs(u+2));
        const embroidery=id===451||id===456||id===469;
        if(hem<1.5&&hem>-3.4 && r<14){
            const trim=embroidery?gold:mantle?leather:linen;
            c=tone(...trim,0.63-0.12*hem+0.1*sin(u*1.5));
        }
        c=light(c,edge(hem-1.4)-34*shadow);
        if(front && (id===451||id===456||id===454)){
            const pin=hypot(u+2,v-51.5);
            if(pin<2.65)c=pin>2.12?0x352014:pin<1.12?0x345879:light(0xeeba5c,23*(51.5-v));
        }
    }
    const side=u+1.8-0.073*(v-51);
    const waist=v-68+0.014*u*u;
    if(v>51&&v<104 && r<17){
        const fold=u*(1.36-0.005*v)+0.68*sin(0.1*v+0.3*u);
        const folds=bell(v-85,17)*(7.7*cos(0.84*fold)-6*sin(0.43*fold));
        const grain=2.4*sin(1.87*u+0.19*v)+1.9*cos(v*2.46);
        c=light(c,grain+folds*(gown?1.45:0.65));
        if(front&&v<66&&r<11){
            if(bodice||id===454){
                const lace=abs(side)-2.9*abs(sin((v-53)*0.68));
                c=light(c,42*bell(lace,0.58)-33*bell(abs(side)-4.3,0.81));
            }else if(torso){
                c=light(c,0.85*edge(side)+13*bell(side-1.8,0.65)*cos(2*v));
                if(abs(side)<1.21&&cos((v-54)*1.27)>0.65)c=light(0xc28a43,-27*side);
            }
        }
        if(!turned && abs(waist)<2.45 && id!==457 && (torso||gown&&r<9)) {
            c=tone(...(id===456?gold:leather),0.44-0.11*waist+0.08*sin(u*0.67));
            c=light(c,0.76*edge(waist-1.7));
            const clasp=max(0.73*abs(u+3.4),abs(waist));
            if(front&&clasp<2.62&&clasp>1.32)c=light(0xce9847,-23*waist);
        }
    }
    // Separate sleeve from torso and pick up the edge of the cuff.
    if(!turned&&r>10&&v>44&&v<81){
        const seam=r-17+0.13*(v-53);
        c=light(c,edge(seam)*0.69*bell(v-54,7));
        if(mat===118||mat===148)c=light(c,1.1*edge(v-70+0.034*(r-15)**2));
    }
    if(!turned&&id===468&&mat===134&&v>81) {
        const line=v-91+0.02*u*u;
        if(line>0)c=mix(c,0x482920,0.52+0.13*sin(0.42*u));
        if(line>23)c=mix(c,0x261211,0.64);
        c=light(c,edge(line)+edge(line-23)-17*bell(u,1.25));
    }
    if(!turned&&gown&&v>92&&mat!==118&&mat!==148&&mat!==134&&mat!==1) {
        const hem=v-(id===459?111:120)+0.016*u*u;
        c=light(c,0.69*edge(hem)+0.56*edge(hem+3)-9*bell(hem-2,4));
    }
    return c;
}

// Carry the pen line along the moving fingers, cuffs and shoes. A fully
// covered patch of cloth has weight 2.7 in the figure reconstruction.
export function townCloth(id,u,v,mat,color,value,back,turned,weight) {
    const c=dress(id,u,v,mat,color,value,back,turned);
    const rim=min(1,max(0,(1.77-weight)*1.52));
    return mix(c,0x1e1216,rim*rim*(mat===178?0.54:0.35));
}

export function townArt(id,n) {
    return civilianArt(id,n,{
        longHair:gowns.has(id),
        portrait:(x,y,back)=>portrait(id,x,y,back),
        dyeMap:(u,v,k,back)=>townDye(id,u,v,k,back),
        dress:(...args)=>townCloth(id,...args)
    });
}
