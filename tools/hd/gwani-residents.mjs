// SPDX-License-Identifier: GPL-2.0-or-later
// The two adult shapes use the same stance. Neyobi has a smaller,
// separately drawn set of poses, including her rest beside the hearth.
import {light,mix} from './portraits.mjs';
import {bell,clamp,finish,nap,oval,surface} from './husbandry.mjs';

const {abs,cos,hypot,sin,SQRT1_2}=Math;
export const gwaniResidents=new Map([
    [143,862],[144,862],[145,862],[146,862],[147,867],[148,862],
    [153,862],[154,862],[275,917],[295,917]
]);
export const gwaniFaces=new Map([[275,280],[295,289]]);

// Winter coat, bare skin, iris, neck, shoulder strap, brow.
const markings=new Map([
    [143,[0xc2c5ce,0x626879,0xe8a454,null,0,'arch']],    // Baiyanda
    [144,[0xe7e0d4,0x63574f,0xafcbde,'gold',1,'bar']],   // Bwundiai
    [145,[0xd2d8e1,0x525471,0x569ef2,null,0,'bar']],     // Mwaerno
    [146,[0xdcd4c9,0x49526a,0xd67837,null,0,'high']],    // Myauri
    [147,[0xf7e8db,0x757586,0x533629]],                  // Neyobi
    [148,[0xeee9db,0x65677b,0xac875d,'pendant']],        // Yenani
    [153,[0xdddce3,0x585969,0xf3bd53,'gold',-1,'arch']], // Gilwoyai
    [154,[0xcfcfd2,0x424d61,0xe6b051,null,1,'tuft']]     // Kapyundi
]);
const adult={
    1:[4,6],2:[4,6],3:[5,6],5:[5,6],6:[5,9],9:[5,10],
    11:[7,4.6],12:[8,4.6],13:[10,4.6],14:[12,11],15:[11,6],21:[5,6],24:[5,6],
    27:[5,12],28:[6.5,16],29:[11.5,31],30:[13,9],31:[13,5]
};
const child={
    1:[5,4],11:[5,4],12:[5,4],13:[6.8,4],14:[5,4],15:[4,3.5],
    17:[5,4],18:[4.5,4],27:[4,7.2],28:[3.7,8],29:[4,15],30:[6.8,5.5],31:[6,4]
};
const trapper={
    7:[6,5],9:[5,8],11:[9,5],12:[10,5],13:[16,6],14:[13,11],15:[13,5],
    24:[6,6],25:[5,6],27:[6,13],28:[6,16],29:[8,26],30:[13,10],31:[13,5]
};

function features(u,v,coat,skin,iris,brow,young,human) {
    const x=u+.93,y=v-.88,r=abs(x);
    const width=human?2.52:young?3.22:3.06;
    const chin=hypot(x/width,y/2.99);
    const locks=nap(u-.18*u*v,v);
    const hood=light(coat,locks+20-2.7*u*u-1.3*v*v);
    if(chin>1.12) {
        const ear=hypot((abs(u)-3.5)*1.22,v+.6);
        if(!human&&ear<1.03)return light(ear<.66?0x9b6550:skin,23*ear-11*v);
        return hood;
    }
    const nose=oval(x+.28,y-.28,.75,1.05);
    const cheek=oval(r-1.68,y-.65,1.13,.72);
    let c=light(skin,26+37*nose+21*cheek-50*chin**2-6*x);
    if(human) {
        if(y< -1.47+.36*sin(1.85*x)||r>1.94&&y<.8)
            c=light(brow,locks-9*x);
        if(y>1.02+.23*cos(x*1.9))c=mix(c,light(brow,locks),.68);
    }
    const h=young?-.58:-.66;
    const d=r-(young?1.44:1.31);
    const lift=brow==='arch'?.32*bell(d):brow==='bar'?.15:brow==='high'?.52:0;
    const arc=y-h+.65+lift-.11*d*d;
    if(abs(d)<1.05&&abs(arc)<.26)
        c=light(human?brow:coat,locks-64*arc-17);
    if(brow==='tuft'&&y< -1.06-.95*r)c=light(coat,locks);
    if(abs(d)<.85&&abs(y-h)<.54) {
        const eye=hypot(d,(y-h)*1.42);
        if(eye<.73)c=eye<.46?iris:0x19151f;
        if(eye<.24)c=0x0f1421;
        if(hypot(d+.18,y-h+.12)<.15)c=0xfff8d8;
    }
    c=light(c,-85*oval(r-.43,y-.52,.25,.19));
    const mouth=y-1.42+.13*x*x;
    if(r<1.28)c=light(c,24*bell((mouth-.33)/.23)-68*bell(mouth/.14));
    return mix(c,hood,clamp((chin-.9)*6+.016*locks));
}

function necklace(x,y,style) {
    const d=y-8.3+.131*x*x;
    if(style==='pendant'&&hypot(x,y-8.67)<1.03)
        return light(0xcb873d,41*cos(6*hypot(x,y-8.67))-31*x);
    if(abs(d)<.45)return light(style==='gold'?0xe2a633:0x7e4c26,37*cos(x*5)-78*d);
}

export function gwaniFigure(src,palette,npc) {
    const {id}=src;
    if(npc===undefined?![214,862,867].includes(id):gwaniResidents.get(npc)!==id)return null;
    return winterCoat(src,palette,npc,markings.get(npc));
}

export function winterCoat(src,palette,npc,traits) {
    const {id,n}=src;
    const young=id===867,human=id===917,back=n<16,fallen=n%16>=11&&n%16<=13;
    const [coat,skin,iris,neck,strap,brow]=human?
        npc===275?[0xb6a492,0xc78053,0x7b975c,null,1,0x8d401a]:
            [0x968579,0xb16943,0x66502d,null,-1,0x5b270e]:
        traits??[0xd5d4ce,0x595b67,0xba8332];
    const [a,b]=(young?child:human?trapper:adult)[n]??(young?[4,4]:[5,5]);
    const scale=young?1.39:1;
    const material=surface(src,c=>c===0?2:c>=178&&c<=191?3:1,
        c=>palette.readUIntBE(c*3,3)>>8&255);
    return (i,j)=>{
        const s=material(i,j);
        if(!s)return -1;
        const x=((i+.5)/8-a)*scale,y=((j+.5)/8-b)*scale;
        const u=(x-y)*SQRT1_2,v=(x+y)*SQRT1_2,r=abs(u);
        const tuft=1.65*nap(u+.37*sin(v+.35*u),v);
        const fold=cos(1.9*u+.45*sin(.92*v));
        let c;
        if(s.mat===2)c=0x171825;
        else if(hypot(u,v)<4.55&&!fallen) {
            c=back?light(coat,tuft+19-1.47*u*u-1.76*v*v):
                features(u,v,coat,skin,iris,brow,young,human);
        } else if(s.mat===3) {
            c=light(skin,(s.shade-94)*.54+8*fold);
        } else {
            // Keep the original light and occlusion when the arms fold
            // across the face or the head turns away on the ground.
            const base=human?mix(coat,0x281c19,.41):coat;
            c=light(base,.88*(s.shade-(human?112:190))+tuft+11*fold-13*s.boundary);
            if(young&&fallen&&hypot(x,y)<5)
                c=light(coat,tuft+17-1.5*x*x-1.7*y*y+11*fold);
            if(!fallen&&r<4.95&&v>4.4&&v<17) {
                const band=u*strap-.71*(v-10);
                if(strap&&abs(band)<1.02)
                    c=light(abs(band)>.82?0x462418:0x92522a,18*fold-21*band+tuft*.43);
                if(neck&&!back)c=necklace(u+.7,v,neck)??c;
                if(human&&abs(v-14.3+.054*u*u)<.97)
                    c=light(r<1.12?0xb78549:0x3c241c,14*fold);
            }
        }
        return finish(c,s);
    };
}
