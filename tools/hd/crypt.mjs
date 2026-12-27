// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate dungeon fittings and graveyards. Geometry is in source
// coordinates, with eight samples per original pixel on each axis.
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';

export const cryptFrames=new Map([
    [200,8],[264,8],[484,4],[522,2],[627,8],[667,2],[681,10],[685,4],
    [708,6],[709,1],[715,5],[734,13],[756,1],[787,4],[788,4],[800,2],
    [812,2],[813,2],[855,3],[866,1],[894,6],[898,2]
]);

const {min,max,hypot,floor,ceil,abs,sin,cos,exp,PI}=Math;
const sat=x=>max(0,min(1,x));
const bell=(x,w)=>exp(-((x/w)**2));
const mod=(a,b)=>a-b*floor(a/b);
const blend=(a,b,t)=>a+(b-a)*t;

// Draw a fine filament between two anchors. Bow both ends toward a
// control point, then use those same curves to locate the loose rings.
function silk({w,h},n,{hash}){
    const width=w*8,height=h*8;
    const layer=new Int32Array(width*height).fill(-1);
    function line([x,y],[u,v],r,shade){
        const a=u-x,b=v-y,d=a*a+b*b||1;
        const left=max(0,floor(8*(min(x,u)-r))),right=min(width,ceil(8*(max(x,u)+r)));
        const top=max(0,floor(8*(min(y,v)-r))),bottom=min(height,ceil(8*(max(y,v)+r)));
        for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
            const dx=(i+.5)/8-x,dy=(j+.5)/8-y;
            const t=sat((dx*a+dy*b)/d);
            if((dx-a*t)**2+(dy-b*t)**2>r*r)continue;
            const k=j*width+i;
            layer[k]=max(layer[k],light(0xa1a097,shade+9*hash(i,j)));
        }
    }
    function arc(a,b,bow,r,shade){
        const point=t=>[blend(a[0],b[0],t)+4*t*(1-t)*bow[0],
                         blend(a[1],b[1],t)+4*t*(1-t)*bow[1]];
        let p=a;
        const count=ceil(hypot(b[0]-a[0],b[1]-a[1])/1.5)+1;
        for(let i=1;i<=count;i++){
            const q=point(i/count);
            line(p,q,r,shade+12*sin(.83*i+a[0]));
            p=q;
        }
        return point;
    }
    // The first shape clings to the corner. Its two outer spans reach
    // the top and side wall seams. The second hangs between four hooks.
    const start=n?[5.5,.5]:[.5,.5];
    const rim=n?[[28.5,.5],[26,6],[32.5,9.5],[28.5,13.5],[25.5,17],
        [28.5,22.5],[21,20],[17.5,26.5],[13,22],[8.5,19.5],[.5,22.5]]:
        [[45.5,15.5],[41.5,20.5],[35.5,21.5],[38.5,26.5],[31,24],
        [29.5,29.5],[27.5,36.5],[22.5,32],[21.5,42.5],[16.5,45.5]];
    const spans=rim.map((q,k)=>{
        const t=k/(rim.length-1);
        const outer=k===0||k===rim.length-1;
        const sway=n?[3.6*t-1,5.8-3*t]:[5*t+1,5.5-4*t];
        return arc(start,q,sway,outer?.167:.111,outer?3:-18);
    });
    for(let j=0;j<8;j++){
        let last;
        for(let k=0;k<spans.length;k++){
            const t=.135+.106*j+.05*(hash(k,j+61)-.5);
            const p=spans[k](t);
            if(k && !(j>3 && hash(k,38+j)<.17)){
                const dip=.16+.57*hash(k,j+27);
                arc(last,p,[-.53*dip,dip],.078+.032*hash(k,5+j),-22+17*hash(j,k));
            }
            if(hash(j+56,k)>.81)line(p,p,.19,27);
            last=p;
        }
    }
    if(!n){
        arc([.5,.5],[11.5,40.5],[6,1],.109,-11);
        arc([11.5,40.5],[16.5,37],[-.2,.86],.105,-9);
    }
    return (i,j)=>layer[j*width+i];
}

function marker(x,y,n,s,{noise,timber}){
    const grit=noise(x*3.4,y*3.4)-.5;
    const cloud=noise(x*.69,y*.6)-.5;
    if(n>=3){
        // Keep the opening in the loop of the ankh. Frame 3 is wood,
        // frame 4 stone. The shaft runs along the diagonal projection.
        const u=x-y,v=x+y;
        const c=n===3?timber(0x7e4c1c,3*v,3*u,18,.86):light(0x736964,19*cloud+15*grit);
        const radius=abs(u-1.95);
        const moulding=26*bell(radius-.6,.19)-32*bell(radius-1.17,.28);
        return light(mix(c,s.color,.39),moulding+11*grit-43*s.edge-.46*s.slope-18*bell(s.lum,26));
    }
    const u=x-y+3.5,v=y;
    const broken=n===2;
    const crown=2.24+.065*(u-6.7)**2;
    const side=min(u-.5,12.2-u);
    const d=min(v-crown,side);
    const crack=u-10.6+.55*v-.83*sin(.94*v)-.5*cloud-.27*grit;
    const fork=.6*(v-8)+u-5+.38*sin(v*2)+.46*grit;
    const split=broken?min(abs(crack),v>7?abs(fork):99):99;
    const stone=0x777573;
    let tint=13*grit+20*cloud+12*(noise(x*1.9,y*.91)-.5);
    tint+=26*bell(d-.08,.23)-23*bell(d+.33,.22)-17*bell(d-.88,.103);
    tint+=11*bell(d-1.07,.109)-17*bell(v-14,.5);
    let c=light(mix(s.color,stone,sat(s.lum/60)*.68),tint-.32*s.slope-25*s.edge);
    // Short incised strokes follow the slant of the original epitaph.
    // The text of a grave remains in the game's click response.
    for(const [row,len] of [[4.68,7],[6.86,8],[9.26,5],[11.2,4]]){
        if(abs(v-row)>.89)continue;
        const a=u-6.35+len*.49,b=v-row;
        if(a<0||a>=len*.98)continue;
        const k=floor(a/.98),qx=mod(a,.98)-.43;
        const seed=noise(k*31.8,row*11.4);
        const mark=t=>min(abs(qx+.26),abs(qx-.21+(seed>.43?.32:-.29)*t),
            abs(t-.4*(seed-.4))+.24*Number(qx>.22));
        if(abs(b)<.64)c=light(c,26*bell(mark(b-.19),.1)-54*bell(mark(b),.112));
    }
    const moss=broken?max(sat((v-11.5)*.51+cloud)*sat(1.6+grit-split),
        sat((v-13.35)*.92+cloud+grit)):0;
    return mix(light(c,19*bell(split-.28,.13)-60*bell(split,.14)),0x454731,.76*moss);
}

function monument(x,y,n,s,{noise}){
    const grain=noise(x*3.73,y*3.73)-.5;
    const p=noise(.61*x,.5*y)-.5;
    const ridge=noise(.18*x,.18*y)-.5;
    const a=noise(.27*x+2,.82*y)-.5;
    const marble=n===0||n===5;
    const cut=n===1;
    const v=x-y;
    const seam=sin((x*.55+y*.39)+1.66*ridge+1.72*p+grain*.22);
    const r=bell(seam,.1)*sat(2*a+ridge);
    const texture=18*p+14*grain+11*a+8*ridge;
    let c=s.color;
    if(marble){
        const fissure=bell(s.lum-111,41);
        c=mix(c,0x9c867b,.085);
        c=light(c,texture-34*r-13*fissure+16*bell(seam-.19,.12)*sat(2*a));
    }else if(cut){
        const edge=min(x,y,25-y,25-x);
        c=light(c,texture*.81-20*r+32*bell(edge-1.5,.39)-21*bell(edge-2.2,.3));
    }else{
        const strata=sin(v*.92+1.3*ridge+sin(.42*x)+.56*p);
        const lichen=sat(4*(p+.69*ridge+.4*grain-.31))*sat((y-16)/23);
        c=mix(light(c,texture-24*r+7*strata+9*bell(strata-.22,.15)),0x595537,.44*lichen);
    }
    return light(c,-.71*s.slope-19*s.edge);
}

function altar(x,y,n,s,{noise}){
    const f=noise(.7*x,.93*y)-.5,g=noise(3.63*x,3.63*y)-.5;
    const d=min(x,y,27-x,11-y);
    const edge=min(x,y);
    const vein=sin(x*.7-y*1.36+2.6*f+g*.53);
    const tone=15*f+13*g-18*bell(vein,.145)*sat(f+.55);
    const relief=(d===edge?21:-17)*bell(d-1,.36)-31*bell(d-1.75,.14)+14*bell(d-2.04,.17);
    const moulding=17*bell(d+2.71,.26)-31*bell(d+1.2,.24);
    const c=mix(s.color,n?0x4b4948:0xa19b94,.67*sat(s.lum/62));
    return light(c,tone+relief+moulding-.46*s.slope-24*s.edge);
}

// The two chests share an arched lid. Exchange axes for the north-facing
// frame, including the latch. On 522 the latch takes a little iron lock.
function chest(x,y,locked,s,{noise,pin,timber}){
    const side=x>17+.34*max(0,y-9),front=y>=9.42;
    const u=front?x-.95*(y-9.42):x;
    const arch=front?0:sin(PI*sat(y/9.42));
    const shade=side?-23:front?-26:6+23*arch-4.5*y;
    const seam=front?mod(y-9.46,1.69):mod(y+.35,2.22);
    const wood=side?0x67401f:front?0x75421b:0x975726;
    let c=timber(wood,4*(side?y:x),4*(side?x-y*.6:y),floor(y/2.22)+33,.86);
    c=light(c,shade-32*bell(seam-.14,.128)+15*bell(seam-.38,.17));
    if(!side){
        const b=min(abs(u-3.1),abs(u-15.13));
        if(b<.72){
            const val=shade+19*(noise(x*4,y*4)-.5)-36*bell(b-.58,.15);
            c=light(0x534b40,val+41*bell(b-.36,.09));
            c=pin(c,4*(b-.04),4*(mod(y+.09,3.31)-1.7),.79);
        }
        const dx=x-9.06-.67*(y-9.8),dy=y-10.4;
        c=light(c,-33*bell(y-9.43,.17));
        if(abs(dx)<.92&&abs(dy)<2.05)c=0x2c1d12;
        if(abs(dx)<.71&&abs(dy)<1.92)c=light(0x79634c,9-21*dy-28*dx);
        if(abs(dx)<1.06&&abs(dy-.19)<.74)c=light(0x827667,3-42*dy-13*dx);
        if(locked){
            const hoop=hypot(dx,dy-.25);
            if(hoop<1.21&&hoop>.75)c=light(0x928779,-34*dx-47*dy);
            if(abs(dx)<1.24&&abs(dy-1)<.89){
                c=light(0x987139,25-14*dx-27*(dy-1)+41*bell(dy-.39,.11));
                if(hypot(dx,dy-.85)<.29||abs(dx)<.14&&dy>.85&&dy<1.48)c=0x241c17;
            }
        }else c=pin(c,dx*4,(dy-.17)*4,1.37);
    }else{
        const band=mod(x-y*.88+10,2.53);
        c=light(c,17*bell(band-.52,.16)-29*bell(band-.17,.16));
    }
    return light(mix(c,s.color,.15),-46*s.edge-26*bell(s.lum,23));
}

// Round over the exposed edge of a bar. Sample the source coverage
// normal so bent pieces and the links between straight runs stay thin.
function wrought(x,y,s,{noise},finish=0x646467){
    const scale=noise(1.65*x,1.17*y)-.5;
    const speck=noise(4.33*x,4.31*y)-.5;
    const pits=bell(scale-.31,.074)*sat(3*speck);
    const c=mix(s.color,finish,.24);
    return light(c,17*speck+14*scale-21*pits-26*s.edge
        -.35*s.slope+22*bell(s.lum-121,23)-16*bell(s.lum-32,23));
}

const handles=[
    [6.6,5.8,1.88,10.13],[8.2,7.9,1.8,1.85],
    [6.2,5.6,13.1,1.81],[7.35,7.33,1.67,1.76]
];
function lever(x,y,n,{pin,noise}){
    const [ox,oy,hx,hy]=handles[n];
    const a=hx-ox,b=hy-oy,u=x-ox,v=y-oy;
    const t=(a*u+b*v)/(a*a+b*b),r=(a*v-b*u)/hypot(a,b);
    const [left,top]=[[4,0],[6,4],[0,3],[4,5]][n];
    const px=x-left,py=y-top;
    const m=n<2?px:py,l=n<2?py:px;
    const d=min(m,l,5-m,9-l);
    const grit=noise(x*3,y*3)-.5;
    let c=-1;
    if(d>=0){
        c=light(0x63584e,grit*25-48*bell(d,.45)+(m<2.5?30:-16)*bell(d-.72,.24));
        if(abs(m-2.5)<.76&&abs(l-4.5)<2.76)c=0x211c19;
        for(const p of [1.08,7.92])c=pin(c,4*(abs(m-2.5)-1.35),4*(l-p),1.04);
    }
    if(hypot(u,v)<1.21)c=light(0x756a5a,-26*(u+v));
    if(t>=0&&t<=1&&abs(r)<.71)c=light(0x716961,grit*22-66*abs(r)+60*bell(r+.24,.15));
    const ball=hypot(x-hx,y-hy);
    if(ball<1.58)c=light(0x83654c,grit*18-40*ball-24*(x-hx+y-hy)
        +67*bell(hypot(x-hx+.61,y-hy+.65),.37));
    return c;
}

function switchPlate(x,y,n,s,tools){
    const {pin,noise}=tools;
    const u=x-y+1,v=y;
    const edge=min(v,13-v,u,15-u);
    let c=wrought(x,y,s,tools,0x56524a);
    c=light(c,24*bell(edge-1.12,.23)-28*bell(edge-1.61,.19));
    for(const i of [2.52,12.41])for(const j of [3.56,10.52])
        c=pin(c,3.7*(u-i),4*(v-j),1.33);
    const t=n%2?7-y:y-8;
    const r=n%2?x-.94*y-4.24:x-.94*y-3.83;
    if(t>-.27&&t<5.34&&abs(r)<1.04){
        c=light(0x60402b,12*noise(3*x,y)-26*abs(r)+43*bell(r+.36,.22));
        if(t>3.3)c=light(0x8a5332,21*noise(2*x,y)-47*abs(r)+27*bell(t-3.62,.17));
    }
    return c;
}

// Keep the jar colours and fill levels, including the small red caps.
// The diagonal axis runs from the stopper to the opposite glass edge.
function jar(x,y,f,n,s,{noise}){
    const u=(x-y-(f.w-f.h)*.5)*.7071;
    const v=(x+y)*.7071;
    const radius=min(f.w,f.h)*.36;
    const t=u/radius;
    const cap=[0,3,4,6,7,8].includes(n);
    const ceramic=n===1||n===2||n===9;
    const fleck=(noise(x*4,y*4)-.5)*(ceramic?21:8);
    let c=s.color;
    if(cap&&v<3.14){
        c=light(0x8d1816,-21*u+27*bell(v-1.41,.22)-44*bell(v-2.73,.24));
    }else{
        const spec=bell(t+.55,.125)*bell(v-f.h*.71,f.h*.26);
        if(cap){
            const glass=light(n===8?0xd78d45:0xbdbeb7,-56*t*t-24*bell(v-3.61,.31));
            c=mix(c,glass,.54);
            c=light(c,33*bell(v-3.83,.13)+17*bell(v-f.h*.87,.23));
        }
        const rim=bell(abs(t)-.84,.072);
        c=light(c,40*rim+(ceramic?35:84)*spec-27*t-24*bell(v-3.1,.17));
    }
    return light(c,fleck-39*s.edge-25*bell(s.lum,19));
}

// Three diagonal braces stand proud of four horizontal rails. Drawing
// these in the wall's projection leaves the gaps open even on dark rock.
function grate(x,y,{noise,pin}){
    const u=x-y;
    const fleck=14*(noise(3.51*x,3.16*y)-.5);
    const rust=sat((noise(.77*x,.88*y)-.64)*2.8);
    const iron=mix(0x55575c,0x6f4731,rust);
    const t=y-4.51-5*Math.round((y-4.51)/5);
    let c=-1;
    if(abs(t)<1.26&&y>2&&y<21&&u+t>=-4.5&&u+t<=27.5){
        c=light(iron,fleck-35*t-54*t*t+54*bell(t+.53,.22));
    }
    for(const a of [2.15,11.16,20.28]){
        const s=u-a;
        if(abs(s)>2.09)continue;
        if(abs(s)<1.68&&y>.07&&y<23.96){
            c=light(iron,fleck-31*s*s+24*s+69*bell(s-.81,.32));
            if(y>2.5&&y<21)c=pin(c,s*3,t*3,1.69);
            if(y<.39||y>23.59)c=light(c,-37);
        }else if(c>=0)c=light(c,-32);
    }
    return c;
}

function ironwork(x,y,id,n,s,tools){
    let c=wrought(x,y,s,tools);
    if(id===484&&n===1)c=light(c,23*bell(mod(y,4)-1,.24));
    if(id===855&&n<2&&x<14&&y<14){
        const a=mod(x,2),b=mod(y,2);
        const rim=min(x,14-x,y,14-y);
        if(rim>1.55&&!(n===0&&abs(x-y)<1.19)){
            const bar=min(abs(a-.58),abs(b-.57));
            c=light(0x373638,73*bell(bar,.26)-12*bar);
        }
        c=light(c,31*bell(rim-1.15,.22)-26*bell(rim-1.55,.21));
    }
    return c;
}

// In the moving fixtures the timber and forged metal are tied to the
// frame's origin. Only the original moving parts change between poses.
function woodwork(x,y,id,n,s,p,tools){
    const {timber,noise,pin}=tools;
    const diagonal=x-y;
    const rail=id===734&&y>=8&&(diagonal<6||diagonal>12);
    const post=id===708&&y>11&&diagonal<7;
    const long=rail||post||id===812||id===484;
    const u=long?x+y:x,v=long?diagonal:y;
    const stock=id===708;
    const board=id===734?(rail?diagonal>12?1:2:3):id;
    const tone=timber(stock?0xae6842:id===812?0x93602e:0x98531b,u*3.3,v*3.8,board,.83);
    const dark=sat((s.lum-6)/57);
    const edge=rail?min(abs(diagonal-3),abs(diagonal-15)):min(y,abs(y-6));
    const base=mix(s.color,tone,sat(.53-abs(s.lum-105)*.0032)*dark);
    const patina=18*(noise(x*3.1,y*3.1)-.5);
    let c=light(base,patina-.36*s.slope-27*s.edge-13*bell(edge-.23,.142));
    if(id===734){
        if(p>=118&&p<=131){
            const polished=42*bell(s.lum-181,27)+18*bell(mod(x-y*.73,6)-2,.6);
            return light(mix(s.color,0x969795,.22),patina+polished-.42*s.slope);
        }
        if(diagonal< -5&&y>10)return light(0x795332,14*sin((x+y)*2.35)-31*s.edge);
        if(y<6.2){
            c=light(c,14*bell(y-1.4,.25)-24*bell(y-5.6,.21));
            for(const a of [2.6,18.81])c=pin(c,3.8*(x-a),3.8*(y-3.72),1.77);
        }
        if(rail)c=light(c,26*bell(edge-1.21,.24)-34*bell(edge-1.71,.23));
    }
    if(id===709){
        const ring=hypot((x-7.5)*.74,(y-11)*.83);
        if(x<16&&y<30)c=light(c,9*cos(6.1*ring+noise(x,y)*5)-11*bell(x-15.6,.23));
        if(p===24||p===25||p===26)c=mix(c,0x661717,.53);
    }
    if(id===812){
        const t=y-.66*x;
        if(n===0&&p>=178&&p<=191)c=light(s.color,patina-.53*s.slope-19*s.edge);
        if(n===1)c=light(c,21*bell(t-2.4,.36)-18*bell(t-2.95,.22));
    }
    if(id===813){
        if(p>=118&&p<=133)return wrought(x,y,s,tools);
        if(y>1&&x>(n===0?20:1)){
            const seam=mod(y-3.13,4.55);
            c=light(c,-17*bell(seam-.52,.18)+12*bell(seam-.87,.24));
        }
    }
    if(id===866&&p>0&&p<134){
        const thread=sin(y*5.3+x*1.4);
        c=light(wrought(x,y,s,tools),thread*23);
    }
    if(stock&&p>=118&&p<=133)c=wrought(x,y,s,tools);
    return c;
}

function machine(x,y,s,p,tools){
    const {noise,pin}=tools;
    const fleck=15*(noise(3.28*x,3.2*y)-.5);
    const stone=p>=148&&p<163;
    if(stone){
        const v=mod(y,6.42),u=mod(x+6.41*(floor(y/6.42)%2),12.82);
        const d=min(u,v,12.82-u,6.42-v);
        return light(s.color,fleck+16*(noise(.87*x,y)-.5)-16*bell(d,.21)+9*bell(d-.54,.21));
    }
    const warm=(s.color>>16)-(s.color&255)>47;
    let c=warm?light(s.color,fleck-.29*s.slope):wrought(x,y,s,tools);
    if(y<16&&x>1){
        const rim=hypot((x-8.25)*.56,y-21);
        c=light(c,-17*bell(rim-18,.28)+27*bell(rim-18.57,.24));
        c=pin(c,(x-10)*3.8,(y-9.7)*3.8,3.1);
    }
    if(warm&&p<16)c=light(c,34*bell(y-28.3,.63)+21*bell(x-20,.48));
    if(p>=16&&p<31)c=light(c,47*bell(s.lum-88,13)+1.2*fleck);
    return c;
}



// A rounded section along a straight tool, tapering from a to b.
function tapered(x,y,x0,y0,x1,y1,a,b){
    const dx=x1-x0,dy=y1-y0;
    const t=sat(((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy));
    return hypot(x-x0-dx*t,y-y0-dy*t)-blend(a,b,t);
}
const spikes=[[10.5,2.1],[2.4,5.4],[8.7,8.7],[13.2,11.9],[5.5,13.08]];
function caltrops(x,y){
    let c=-1;
    for(const [cx,cy] of spikes){
        const dx=x-cx,dy=y-cy;
        if(abs(dx)>3||abs(dy)>3.6)continue;
        for(const [a,b] of [[-1.06,-2.21],[2.42,.03],[-.67,2.63],[1.72,2.92]]){
            const d=tapered(dx,dy,0,0,a,b,.84,.035);
            if(d>.16)continue;
            const t=(dy*a-dx*b)/hypot(a,b);
            c=d>0?0x221d1a:light(0x898d91,48*bell(t+.14,.19)-48*t-24*(dx+dy));
        }
        if(hypot(dx,dy)<.79)c=light(0x9a9ea3,-62*(dx+dy));
    }
    return c;
}
function picks(x,y,n){
    let c=-1;
    const offsets=n===0?[[0,0]]:n===1?[[0,0],[2,2]]:n===2?[[4,0],[0,1],[2,3]]:
        Array.from({length:n+1},(_,i)=>[i%2*(n>4?4:2),i*1.18]);
    for(const [a,b] of offsets){
        const u=x-a,v=y-b-2.48;
        const tip=tapered(u,v,4.85,-1.43,4.85,1.03,.18,.27);
        const bar=tapered(u,v,.84,0,5.9,-.32,.58,.24);
        const d=min(tip,bar);
        if(d>.29)continue;
        if(d>.03)c=0x211e27;
        else if(tip<bar)c=light(0xa6a7c4,-66*(u-4.85)-29*v);
        else c=light(u<2.96?0x696681:0xabadca,56*bell(v+.28,.13)-45*v-28*bell(u-2.73,.15));
    }
    return c;
}

// Follow the two red counterweights as the handle turns. The fixed
// spindle and the brass casing are below the handle on all four frames.
const weights=[[37.55,28.29,36.5,47.5],[44.5,30.5,29.5,45.5],
    [27.29,37.45,46.5,38.5],[30.19,31.19,44.5,45.5]];
function crank(x,y,n,tools){
    const [a,b,u,v]=weights[n];
    const r=tapered(x,y,a,b,u,v,1.26,1.26);
    let c=-1;
    if(r<.21){
        const t=((x-a)*(v-b)-(y-b)*(u-a))/hypot(a-u,b-v);
        c=light(0x9495ab,68*bell(t+.41,.37)-105*abs(t)**2);
    }
    for(const [px,py] of [[a,b],[u,v]]){
        const dx=x-px,dy=y-py,r=hypot(dx,dy);
        if(r>2.87)continue;
        const shade=38-23*r-9*(dx+dy)-33*bell(r-2.7,.24);
        c=light(0xbb1526,shade+99*bell(hypot(dx+1.14,dy+1.21),.63));
    }
    const hub=hypot(x-37,y-38);
    if(hub<1.94)c=tools.pin(0x322129,(x-37)*2,(y-38)*2,2.77);
    return c;
}
function drawRope(x,y,n){
    if(y<9.01||y>(n===0||n===5?43.86:42.86))return -1;
    const t=x-y+9-1.18*max(0,13-y);
    if(abs(t)>.55)return -1;
    return light(0x99602c,19*sin(5.3*y-1.8*t)-67*abs(t)+28*bell(t+.18,.15));
}

function trap(x,y,n,s,tools){
    if(n>=2&&n<=5){
        // The four solid red arrows are direction markers.
        return light(0xf92534,17*bell(x+y-5,2)-38*s.edge);
    }
    if(n===1){
        const r=max(abs(x-5),abs(y-5));
        return light(s.color,24*bell(r-2.72,.29)-24*bell(r-3.1,.26)-27*s.edge);
    }
    const d=hypot(x-(n===6?2.95:3.73),y-(n===6?3.86:10.9));
    return light(s.color,37*bell(d,.93)+14*(tools.noise(x*3,y*3)-.5)-.27*s.slope-26*s.edge);
}


// Project each bent rod along its own centre line. The last two are
// reflected poses but the light still comes from the upper left.
const bars=[
    [[1.66,1.6],[3.62,7.9],[4.5,10.31],[7.9,13.5],[17.66,16.79]],
    [[4.23,1.36],[1.73,4.16],[2.81,11.6],[3.92,13],[9.54,16.32]],
    [[1.68,10.49],[6.72,4.58],[10.67,1.96],[12.1,1.87],[16.37,5.42]],
    [[1.79,1.97],[9.64,3.74],[11.22,4.57],[12.89,7.32],[16.61,17.38]],
    [[1.42,4.42],[4.57,1.58],[12.41,3.06],[13.49,4.03],[16.14,9.32]],
    [[10.51,1.42],[3.19,8.53],[1.84,11.65],[2.57,14.35],[5.08,16.67]]
];
function rod(x,y,n,tools){
    const nodes=bars[n>=6?n-4:n];
    let dist=100,shade=0;
    for(let k=1;k<nodes.length;k++){
        const [x0,a]=nodes[k-1],[x1,b]=nodes[k];
        const y0=n<6?a:(n===6?12:19)-a,y1=n<6?b:(n===6?12:19)-b;
        const dx=x1-x0,dy=y1-y0;
        const t=sat(((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy));
        const u=x-blend(x0,x1,t),v=y-blend(y0,y1,t);
        if(hypot(u,v)<dist){dist=hypot(u,v);shade=u+v}
    }
    if(dist>1.74)return -1;
    const rust=tools.noise(x*.72,y*.71);
    const c=mix(0x514d4a,0x834828,sat(1.8*rust-1.13));
    return light(c,18*tools.noise(x*3,y*3)-24*shade-23*dist*dist
        +61*bell(shade+.64,.24)*sat(1.6-dist));
}

function jaws(x,y,tools){
    const u=x-7.5,v=(y-7.6)*1.12,r=hypot(u,v);
    const a=Math.atan2(v,u);
    const tooth=mod((a+PI)*5/PI,1);
    const d=6.31-r+(v<.17?1.59*sat(1-abs(tooth-.5)*2):0);
    if(d<0)return -1;
    let c=light(0x504e4b,-2*(u+v)+18*(tools.noise(x*3,y*2)-.5));
    if(r<3.72)c=light(0x231f1d,13*bell(r-2.95,.18));
    if(v<0&&r>4.06)c=light(c,63*bell(tooth-.34,.17)-45*bell(tooth-.79,.17));
    if(abs(v-.82)<.67)c=light(0x807b72,-58*(v-.67));
    c=light(c,51*bell(r-4.28,.3)-34*bell(r-4.79,.23)-41*bell(d,.26));
    return tools.pin(c,(abs(u)-4.46)*3.5,(v-.77)*3.5,1.84);
}

export function cryptBrush(source,id,n,tools){
    if(id===667)return silk(source,n,tools);
    const sample=relief(source,tools.palette);
    return (i,j,p)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(id===787)return lever(x,y,n,tools);
        if(id===484&&n===0)return grate(x,y,tools);
        if(id===264)return rod(x,y,n,tools);
        if(id===200&&n===0)return jaws(x,y,tools);
        if(id===756)return caltrops(x,y);
        if(id===627)return picks(x,y,n);
        if(id===734&&x-y< -5&&y>=9.5)return drawRope(x,y,n);
        if(id===685){
            const c=crank(x,y,n,tools);
            if(c>=0)return c;
        }
        const s=sample(i,j);
        if(!s)return -1;
        switch(id){
        case 715:return marker(x,y,n,s,tools);
        case 894:return monument(x,y,n,s,tools);
        case 898:return altar(x,y,n,s,tools);
        case 522:case 800:return chest(n?y:x,n?x:y,id===522,s,tools);
        case 788:return switchPlate(n<2?x:y,n<2?y:x,n,s,tools);
        case 681:return jar(x,y,source,n,s,tools);
        case 685:return machine(x,y,s,p,tools);
        case 200:return trap(x,y,n,s,tools);
        case 484:if(n>=2)return woodwork(x,y,id,n,s,p,tools);
            return ironwork(x,y,id,n,s,tools);
        case 855:return ironwork(x,y,id,n,s,tools);
        default:return woodwork(x,y,id,n,s,p,tools);
        }
    };
}
