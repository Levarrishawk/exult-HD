// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate building sections. A single shape can include several
// materials, false walls, mechanical states and underground cutaways.
import {light,mix} from './portraits.mjs';
import {block} from './masonry.mjs';
import {doorLeaf} from './joinery.mjs';

const {abs,min,max,hypot,sin,cos,exp,floor}=Math;
const mod=(x,n)=>x-n*floor(x/n);
const bell=(x,r)=>exp(-((x/r)**2));
const sat=x=>min(1,max(0,x));
const repeat=(n,v)=>Array(n).fill(v);
export const sections=new Map();
function register(ids,...types){
    for(const id of ids)sections.set(id,new Map(types.map((k,n)=>[n,k]).filter(([,k])=>k)));
}
export const sectionType=(id,n)=>sections.get(id)?.get(n);
// Left leaves already registered by the first joinery pass.
export const partner=(id,n)=>(id===270||id===376)&&(n>=3&&n<=7||n>=11&&n<20);
export const isSeal=(id,n)=>n%4===3&&(partner(id,n)||sectionType(id,n)==='door'&&id!==151);
const mask='mask',field='field',grey='grey',red='red',oak='oak',lime='lime';
const rubble='rubble',spall='spall',bars='bars',vine='vine',log='log',patch='patch';
register([151],mask,field,grey,red,oak,lime,null,null,mask,null,mask,'door');
register([152],mask,field,grey,red,oak,lime,null,null,mask,...repeat(4,'arch'));
register([205,206,217,220],rubble,rubble,spall,spall);
register([208,211],...repeat(4,'splinter'));
register([216,218,219,221,255,347],rubble,spall);
register([225,246],...repeat(4,'door'));
register([250,392],'door','door');
register([253,273,308,344,346,348,362],null,grey,red);
register([254],vine,bars,log);
register([266],oak,lime,log);
register([303,876],...repeat(5,'iron'));
register([345,371],null,lime,log,vine,bars);
register([349,355],null,lime,'brace','counter');
register([350],log,vine,bars);
register([351],oak,lime,log);
register([356],rubble,spall,spall,rubble,rubble);
register([357],...repeat(5,grey),...repeat(5,red));
register([358,374],oak,lime,log,vine);
register([359],null,grey,red,rubble,spall);
register([365],null,grey,red,oak,lime,log);
register([366],null,grey,red,oak,lime,log,mask);
register([373,832,833,841,996,1005,1007,1019],'glass');
register([425],...repeat(5,null),...repeat(4,bars));
register([426,427,428,429,430],null,null,...repeat(4,'stair'));
register([432,433],...repeat(12,'door'));
register([497],...repeat(6,vine),log,log,log);
register([828,845],...[field,grey,red,oak,lime].flatMap(k=>repeat(4,k)));
register([868],...repeat(4,'socket'));
register([869],null,grey,red,oak,lime,'brace','counter',log,vine,bars,rubble,patch,spall,bars);
register([871],null,grey,red,oak,lime,'brace','counter',log,vine,bars,patch,rubble,spall,spall,patch,rubble,rubble,bars);
register([879],field,field,null,field,null,log,log,log,grey,grey,null,null,grey,field,
    mask,mask,null,'rail',...repeat(6,bars));
register([899],field,grey,red,oak,lime,log,rubble,rubble);
register([904],field,grey,red,oak,lime,log,vine,rubble,patch,spall);
const breaches=[...repeat(6,rubble),...repeat(6,spall)];
register([909],field,grey,red,oak,lime,log,vine,bars,...breaches);
register([910],field,null,red,oak,lime,log,vine,bars,...breaches);
register([967,1006],...breaches);

// Preserve every indexed run, including the handful of near-black
// registration pixels. The adjacent rock faces are in cave-walls.mjs.
for(const [id,ns] of [
    [279,[2]],[390,[3,7,11,13]],[393,[1,4,7,11,15]],[531,[2,7]],[905,[2,3]],
    [924,[2,3]],[928,[2]],[939,[2,3,6]],[940,[2,3,8]],[943,[2,3,7]],
    [953,[2,3,6]],[972,[2,3,6]],[980,[2,3,7]]
])sections.set(id,new Map(ns.map(n=>[n,mask])));

// Display pixels. Moving down the face adds the same amount to both
// screen coordinates. Keep the bed joints level around both returns.
const capColors=[0x817672,0x786f69,0x847971,0x766d69];
const ashlar=[0x827a72,0x736a66,0x706967,0x82756a,0x777371,0x736e6d];
const brick=[0xa54e2b,0x934322,0x9d4221,0xb05832,0x954325,0x98462a,0xa74b23];
function laid(type,u,v,east,length,depth,noise,hash){
    const clay=type===red||type===spall;
    const random=type===field||type===rubble;
    const course=random?depth===32?2:4:depth===32?3:7;
    const step=depth/course;
    const jitter=(noise(u/12,v/7)-0.5)*(random?3.2:0.85)*sat(min(v,depth-v)/4);
    const row=min(course-1,max(0,floor((v+jitter)/step)));
    const width=length===32?32:random?length/Math.round(length/42):32;
    const offset=length>32&&row%2?width*0.5:0;
    const col=floor((u+offset)/width),a=max(0,col*width-offset),b=min(length,(col+1)*width-offset);
    const key=41+row*31+col*73+(east?13:0);
    const colors=clay?brick:ashlar;
    const paint=colors[floor(colors.length*hash(key,28))];
    const tone=(east?-7:-39)+(clay?4:-4)-14*bell(v,3)-12*bell(v-depth,7)
        -10*sat((noise(u/5,2+v/28)-0.55)*4);
    const stone=block(noise,paint,u-a,v+jitter-row*step,b-a,step,key,tone,0.12*sat((v-depth+22)/22));
    if(!clay)return stone;
    const join=min(u-a,b-u,v+jitter-row*step,(row+1)*step-v-jitter);
    const mortar=light(0x867868,tone*0.68+24*(noise(u*0.5,v*0.7)-0.5));
    return mix(mortar,stone,sat((join-0.46)*1.7+0.29*noise(u/3,v/2)));
}

function masonry(type,w,h,depth,{noise,hash}){
    return (x,y)=>{
        const z=max(0,x-w,y-h);
        if(!z){
            const a=w>=h?x:y,b=w>=h?y:x;
            const idx=floor(a/32),t=mod(a,32);
            return block(noise,capColors[idx%4],t,b,32,32,21+idx*13,-10,0.1);
        }
        const east=x-w>=y-h;
        const span=east?h:w;
        const along=min(span-0.01,max(0,(east?y:x)-z));
        const v=min(z,depth-0.01);
        return light(laid(type,along,v,east,span,depth,noise,hash),
            10*bell(span-along,1.7)+8*bell(z-1.7,1.38));
    };
}

// The timber sill is shared by plastered rooms and open planking.
// Draw braces on the wall plane before projecting the short return.
function studwork(type,side,length,depth,{timber,pin,noise}){
    const plaster=type!==oak;
    return (x,y)=>{
        const a=side?y:x,b=side?x:y;
        const z=max(0,b-32),u=a-z;
        const rail=z<0.01||z>depth-16;
        const rim=rail?(z?z-depth+16:b):0;
        const hue=side?0xd8b5a0:0xab846a;
        if(plaster && z<0.01){
            const tint=(noise(a/13,b/12)-0.5)*13+7*(noise(a,b)-0.5);
            return light(0xe3c1a9,tint+11*bell(b-29,1.6)-17*bell(b-31,1.2));
        }
        const outer=rail||u>length-8||depth<=32;
        let dist=outer?0:100,along=rail?a:z,across=rail?rim:length-u;
        if(!outer && plaster && type!==lime){
            const slope=(depth-17)/length;
            const dir=type==='brace'?1:-1;
            const high=dir===1?u:length-u;
            across=z-slope*high+6;
            along=high+slope*z;
            dist=abs(across-6)-6;
        }
        if(!outer&&plaster&&dist>0){
            const wash=noise(u/19+1,z/15),grit=noise(x*.8,y*.8);
            const flake=noise(u/2.7,z/3.1);
            const marks=(grit-0.5)*16+(wash-0.5)*22+(flake-0.5)*10
                -sat((flake+wash*0.4-1.06)*11)*24;
            const crack=u-32-.27*z-2.3*sin(z/9)-1.9*flake;
            const seam=bell(crack,.64)*sat((21-z)/6);
            return light(hue,marks-28*seam-19*bell(z,5)-28*bell(z-depth+16,5)
                -28*bell(dist,3.8)-20*bell(length-u-8,3.6));
        }
        let width=rail?(z?16:32):length-u<=8?8:12;
        if(!outer&&!plaster){
            const idx=floor(u/18);
            const t=mod(u,18);
            let c=timber(side?0x976045:0x623b24,z,t,idx+3);
            return light(c,12*sin(3.61*idx)-34*bell(t,1.6)+15*bell(t-2.6,1.04)
                -24*bell(18-t,1.3)-23*bell(z,3.4)-14*bell(depth-z-16,4));
        }
        if(depth<=32 && z>0){along=u;across=z;width=depth;}
        let c=timber(rail&&!z?0x946047:side?0x70432b:0x523020,along,across,53,1.13);
        c=light(c,-34*bell(across,1.6)+25*bell(across-2.25,1.18)
            -33*bell(across-width,1.75)+9*bell(across-width+3,1.15));
        if(width>=12)c=pin(c,mod(along,32)-16,across-width/2,1.36);
        return c;
    };
}

// Rounded beams on cabin walls and woven saplings around the gardens.
// The narrow bars follow the source runs so the gaps remain see-through.
function lattice(s,type,x,y,side,p,{noise,timber},length){
    const a=side?y:x,b=side?x:y;
    const u=a-b;
    if(type===log){
        const top=b<32;
        const j=max(0,floor((b-32)/16));
        const t=top?b:mod(b-32,16);
        const r=top?32:16;
        const bevel=20*cos((t/r-.26)*3.9)-29*bell(r-t,2.2)-16*bell(t,1.7);
        const wood=timber(top?0x93634a:side?0x775039:0x573524,top?a:u,t,17+j*7,1.28);
        const e=a-length-j*16;
        if(e>=0&&length>=64){
            const radius=hypot(e/10-1,(b-18-j*16)/17);
            const grain=sin(26*radius+.7*noise(a/3,b/3));
            return light(0xaa723e,12*grain-28*sat((radius-.63)*4)-16*s.edge);
        }
        return light(wood,bevel-20*s.edge);
    }
    const t=noise(x/2,y/2);
    if(type===vine){
        const leaf=(s.color>>8&255)>(s.color>>16)*.96&&s.lum>32;
        if(leaf){
            const mid=mod(u+.23*a+t,7);
            return light(0x565b31,45*(t-.5)+17*bell(mid-2,.8)-23*bell(mid-5,1.1));
        }
        const cane=mod(u+.72*sin(b*.15)+t*.5,12);
        const tie=mod(b+.72*sin(u*.17),16);
        const over=abs(tie-7)<2.25&&(floor(u/12)+floor(b/16))%2===0;
        const grain=timber(over?0x956942:0x785333,b,u,floor(u/12),.79);
        const relief=over?19*bell(tie-6,.9)-24*bell(tie-9,1):
            23*bell(cane-2.6,1.1)-32*bell(cane-8,2.2);
        return light(mix(s.color,grain,.7),relief-22*s.edge);
    }
    const v=mod(u+1,16);
    const steel=mix(s.color,0x514f4d,.23);
    return light(steel,8*(t-.5)+21*bell(v-3,1.08)-25*s.edge-s.slope*.18);
}

// Riveted plate and bar stock. The five panel lengths share their
// end bands, each interior span adds one row of fasteners.
function plate(u,v,east,span,{noise,pin}){
    const top=v<4;
    const along=top?u+v:u+4;
    const edge=min(along,span-along);
    const y=mod(v-4,32);
    const rim=min(6.8-edge,5-abs(y-2.3));
    const belt=6.8-edge>0||abs(y-2.3)<5;
    const metal=east?0x515255:0x343336;
    let c=light(metal,4*sin(u/7)+5*sin(v/9+u/21)+12*(noise(u,v)-.5)
        -22*bell(edge-7,2.15)-24*bell(y-9,2.1));
    if(belt)c=light(metal,14+33*bell(edge-1.8,1)+28*bell(y-.9,.8)-12*bell(rim,1.1));
    if(top)return light(0x575658,21*bell(v-1,1)-24*bell(v-4,1));
    if(edge<7)return pin(c,edge-3.3,mod(v,11)-5.5,1.37);
    return pin(c,mod(u+2,13)-6.5,y-2.9,1.38);
}

// Doors and their open counterparts use the same local coordinates.
// Axis u runs along the door. Coordinate v follows the projected lift.
// Restrict changes between states to the latch and the enchanted seal.
function leaf(id,n,palette,tools){
    const {timber,pin,noise}=tools;
    const side=id===433||id===151||id===250||id===392||id===376;
    const left=partner(id,n);
    const grille=left&&n>=4&&n<=7;
    const abbey=id===225||id===246||id===250||id===392;
    const family=left?(n>=16?1:n>=12?2:0):abbey||id===151?0:floor(n/4);
    const state=id===151||id===250||id===392?0:n%4;
    const hinge=id===225||id===392?1:-1;
    const top=abbey?(hinge===1?16:12):0;
    const end=abbey?top+138:102;
    const band=abbey?0x936336:family===1?0xbe862f:family===2?0x46474a:0x676360;
    const lock=left?(side&&n===15?-9:side?3:0):abbey?(hinge===1?-10:82):family===2?97:90;
    const mid=abbey?top+102:grille?53:62;
    return (x,y,s)=>{
        const a=side?y:x,v=side?x:y,u=a-v;
        const t=v-top;
        const anchor=id===246?0:96;
        if(abbey&&a>=anchor&&a<anchor+37&&v<39){
            const edge=min(v,a-anchor,anchor+37-a,abs(v-39));
            return light(mix(s.color,0x81756c,.48),20*(noise(x/2,y/2)-.5)
                +28*bell(edge-3,1.12)-33*bell(edge,1.1));
        }
        const along=t<16?a:u+16+top;
        const spacing=abbey?32:21.35;
        const j=floor(along/spacing),k=mod(along,spacing);
        const col=family===0?(side?0x8c5434:0x67412b):(side?0x39393c:0x29292b);
        let c=family?light(col,5*sin(t/12+j)+7*(noise(u,v)-.5)):
            timber(col,t<16?along:t,t<16?t:along,j+15,.94);
        c=light(c,4*sin(3.7*j)+(t<16?21:0)+18*bell(t-4,1.4)-26*bell(t-16,1.3)
            +15*bell(t-13.5,1.15)-32*bell(v-end+2,2)-20*bell(t,3));
        if(family!==2)c=light(c,-32*bell(k,1.4)+18*bell(k-2.5,1.05)-18*bell(k-spacing,1.36));
        const rail=t<(abbey?73:62)?t-(abbey?33:43):t-(abbey?121:80);
        const cap=abbey?min(u+top+10,109-top-u):min(u+7,103-u);
        const edge=min((family===2?6.5:4.7)-abs(rail),cap);
        c=light(c,-23*bell(rail-5.7,2.6)*sat(cap+1));
        if(edge>0){
            const iron=light(band,(side?9:-5)+7*cos(u/8)+9*(noise(x,y)-.5)
                +42*bell(rail+3,1.15)-29*bell(rail-2.9,1.4));
            c=mix(0x201b18,iron,edge);
            c=pin(c,mod(u+12,22)-11,rail,1.57);
        }
        if(abbey&&(id===250||id===392))return c;
        if(grille){
            const rib=mod(u+9,16),cross=min(abs(v-26),abs(v-64));
            c=light(side?0x585757:0x403d3e,33*bell(rib-3,1.45)-24*bell(rib-11,2.4));
            if(cross<4.5||v<13||v>80){
                const k=cross<4.5?cross:mod(v,11);
                c=light(0x4a4643,31*bell(k-1,1.21)-22*bell(k-4,1.2));
                c=pin(c,mod(u+8,16)-8,cross,1.4);
            }
        }else if(left&&n<12)c=doorLeaf(u,v,side,n-3,timber);
        const h=u-lock,b=v-mid;
        if(abs(h)>19||abs(b)>17)return c;
        const plate=min(7.2-abs(h),9.8-abs(b),13-abs(h)-abs(b));
        if(plate>0)c=light(0x453b30,27*bell(plate-1.7,.8)-22*bell(plate,.55));
        const r=hypot(h+.15*b,b*1.22);
        if(state===3){
            const glint=bell(r-9,1.85);
            c=mix(c,0x409248,.42*bell(r-9,4.3));
            if(glint>.35){
                const angle=Math.atan2(b,h);
                const slot=240+mod(floor(5.3*angle+(side?1:0)),4);
                return {slot,color:palette.readUIntBE(3*slot,3)};
            }
            if(abs(r-5.2)<.92)return 0xe7fda7;
        }
        if(state===1){
            const ring=hypot(h+b-2,b-3.8);
            if(abs(ring-5)<2.4)c=light(0xa47a45,36*bell(ring-4,1.2)-5*b-38*bell(ring-7,1.1));
        }else if(state===2||state===3){
            if(abs(h)<4&&abs(b-2)<6)c=light(0xae803c,-5*h-3*b);
            if(hypot(h,b)<2.1||abs(h)<1&&b>0&&b<6)return 0x211912;
        }
        return pin(c,h,b+5,1.7);
    };
}

// Each step is two overlapping shapes three tiles apart. Measure the
// braid from the common centre, including the diagonal drop at the nose.
export function stairRunner(source,id,n,{noise,stone},wool=n>=4?0x2f292d:0x8f1421){
    const right=n%2===1;
    const dx=(right?96:0)-source.left*4+16*(id-426);
    const rise=id-426;
    return (x,y,s)=>{
        const fold=max(0,y-34);
        const u=x+dx-fold;
        const margin=72-abs(u+12);
        const edge=id===430?min(margin,y-3.7):margin;
        if(margin<0||y>=48){
            let c=stone(s,x,y,82+rise);
            const lip=23*bell(y-4,2)-20*bell(y-36,2)+15*(noise(x/3,y/2)-.5);
            return light(c,lip-19*bell(margin,3));
        }
        const nap=noise(u*.68,y*.62),dye=noise(u/10,y/6);
        const thread=sin(3.1*u+.45*sin(y*.7))+cos(y*2.2+u*.4);
        const value=(nap-.5)*21+(dye-.5)*10+thread*2.9
            +12*bell(y-31,2.3)-22*bell(y,5)-20*sat(fold/4)-18*bell(y-46,2.2);
        let c=light(wool,value);
        const along=edge===margin?y:u;
        const stitch=cos(1.32*along+.78*edge);
        const t=min(abs(edge-3),abs(edge-10.2));
        if(t<2)c=light(0xe5af44,value+19*stitch-30*bell(t-2,.6));
        else if(edge>4&&edge<9)c=light(0x7c451c,value+29*stitch);
        else if(edge<1||abs(edge-13)<.8)c=light(0x552612,value*.6);
        return c;
    };
}

// Shattered edges retain the source cutouts. Keep the break separate
// from the coursing so a chipped face can reveal the lighter core.
function fragment(s,type,x,y,side,p,tools){
    const {stone,noise,timber}=tools;
    const b=side?x:y,u=(side?y:x)-b;
    if(type==='splinter'){
        const black=(s.color>>16)<(s.color&255)+11;
        const band=(p>0&&p<=14)||(p>=118&&p<=129&&s.lum>48);
        if(band)return light(s.color,31*bell(mod(b,8)-2,1.5)-.24*s.slope);
        const t=mod(u+8,22);
        const wood=timber(black?0x343235:0x664531,b,u,4);
        const shear=mod(u+5*noise(u/24,b/38),3.7);
        const split=sat((noise(u/6,b/25)-.42)*3)*bell(shear-1,0.6);
        return light(mix(wood,s.color,.46),-25*bell(t,.9)+13*bell(t-2,.86)
            -25*s.edge-17*split+8*bell(t-4,1));
    }
    const rock=stone(s,x,y,side?97:45);
    if(type===patch)return rock;
    const plane=b-32;
    if(plane<0||s.lum>123||p===0)return rock;
    const chips=noise(x*.29,y*.29);
    const face=laid(type,mod(u,128),min(79.99,plane),side,128,80,noise,tools.hash);
    const weight=(type===spall?.62:.41)*sat(s.lum/43)*sat(1-abs(s.slope)/76);
    return light(mix(rock,face,weight),13*(chips-.5)-24*s.edge);
}

function glasswork(s,id,x,y,p,{timber,noise}){
    // Glass and its narrow shadows are Exult transforms, including
    // the reveals at the edge of the pane. Do not paint over them.
    if(p>=252&&p<=254)return -1;
    const side=id===832||id===833||id===1005||id===1019;
    const a=side?y:x,b=side?x:y;
    if(id<990){
        const wood=timber(side?0x835338:0x694127,a-b,b,16);
        return light(mix(wood,s.color,.48),16*bell(mod(b,12)-2,1.1)-18*s.edge);
    }
    const u=a-b;
    if(b>76){
        const z=b-76;
        const base=side?0x948880:0x827974;
        return light(base,16*(noise(u,b)-.5)+19*(noise(u/9,b/8)-.5)
            +23*bell(z-4,1.7)-28*bell(z-2,.96)-22*bell(z-30,2));
    }
    const brace=b>=28&&b<=36;
    const bar=brace?b-28:mod(u-18,64);
    const cast=timber(0x664229,brace?u:b,bar,4,.69);
    return light(mix(cast,s.color,.4),22*bell(bar-2,1.2)-27*bell(bar-7,1));
}

export function sectionBrush(source,id,n,palette,tools){
    const kind=partner(id,n)?'door':sectionType(id,n);
    const {surface,noise,timber,hash}=tools;
    const {w,h,left,above}=source;
    const side=h>w;
    const low=[346,358,359,374,899,904].includes(id);
    const depth=low?32:80;
    const width=max(32,Math.round(((left+1)*4-depth)/32)*32);
    const height=max(32,Math.round(((above+1)*4-depth)/32)*32);
    const dx=(left+1)*4-depth-width,dy=(above+1)*4-depth-height;
    const sample=surface(source,palette);
    let render;
    if([field,grey,red].includes(kind)){
        const draw=masonry(kind,width,height,depth,tools);
        render=(x,y)=>draw(x-dx,y-dy);
    }else if(kind===oak||kind===lime||kind==='brace'||kind==='counter'){
        render=studwork(kind,side,max(width,height),depth,tools);
    }else if(kind==='door')render=leaf(id,n,palette,tools);
    else if(kind==='stair')render=stairRunner(source,id,n,tools);
    else if(kind==='iron')render=(x,y)=>plate(side?y-x:x-y,side?x:y,side,(max(w,h)-20)*4,tools);
    else if(kind==='glass')render=(x,y,s,p)=>glasswork(s,id,x,y,p,tools);
    else if([rubble,spall,patch,'splinter'].includes(kind))
        render=(x,y,s,p)=>fragment(s,kind,x,y,side,p,tools);
    else if(kind==='arch')render=(x,y,s,p)=>p===78||p===80?
        light(palette.readUIntBE(p*3,3),5*sin((x-y)/12)-13*bell(y-24,4)):
        tools.stone(s,x,y,56);
    else if(kind===bars||kind===vine||kind===log)
        render=(x,y,s,p)=>lattice(s,kind,x,y,side,p,tools,max(width,height)+4);
    else if(kind==='rail')render=(x,y,s)=>light(s.color,10*sin((x-y)*.75)-.22*s.slope);
    else if(kind==='socket')render=(x,y,s,p)=>{
        const metal=(p>0&&p<15)||(p>=118&&p<=133);
        const wood=timber(s.color,x+y,x-y,30,.82);
        return light(metal?s.color:wood,-.24*s.slope+17*(hash(floor(x),floor(y))-.5));
    };
    else throw Error('Unknown building section '+id+' / '+n);
    return (i,j,p)=>{
        const x=i*.5+.25,y=j*.5+.25;
        const s=sample(x,y);
        if(!s){
            // The two halves can meet exactly at the inside corners of a
            // riser. Fill their common woven area through the full fold.
            if(kind==='stair'&&y<48&&abs(x+(n%2?96:0)-left*4+16*(id-426)+8)<16)
                return render(x,y);
            return -1;
        }
        const c=render(x,y,s,p);
        if(c===-1||typeof c!=='number'||kind==='stair')return c;
        return light(c,-17*s.edge);
    };
}
