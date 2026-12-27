// SPDX-License-Identifier: GPL-2.0-or-later
// Work in the actor's shoulder and spine axes. A southward step runs
// down and left in these coordinates. Exult mirrors it for the east view.
const {abs,exp,min,max,round,sqrt}=Math;
const sat=x=>min(1,max(0,x));
const byte=x=>min(255,max(0,round(x)));
export const rgb=(r,g,b)=>(byte(r)<<16)|(byte(g)<<8)|byte(b);
export function mix(a,b,t) {
    t=sat(t);
    const s=1-t;
    return rgb((a>>16)*s+(b>>16)*t,((a>>8)&255)*s+((b>>8)&255)*t,(a&255)*s+(b&255)*t);
}
export const light=(c,v)=>rgb((c>>16)+v,((c>>8)&255)+v,(c&255)+v);

// A closed outline starts at a point, then takes one control point and
// endpoint per quadratic segment. Sample the curves once per character.
export function outline(x,y,...points) {
    const segments=[];
    for(let i=0;i<points.length;i+=4) {
        const [cx,cy,bx,by]=points.slice(i,i+4);
        let px=x,py=y;
        for(let step=1;step<=10;step++) {
            const t=step/10,s=1-t;
            const u=x*s*s+2*s*t*cx+t*t*bx,v=y*s*s+2*s*t*cy+t*t*by;
            if(py!==v) segments.push([px,py,v,(u-px)/(v-py)]);
            px=u;py=v;
        }
        x=bx;y=by;
    }
    return (x,y)=>{
        let inside=false;
        for(const [a,b,c,slope] of segments) {
            if((b>y)!==(c>y) && x<a+(y-b)*slope) inside=!inside;
        }
        return inside;
    };
}

// Cheek, chin and neck form one connected profile. More of the crown
// and the near temple are visible than in a front-facing portrait.
const neck=outline(-6,33, 0,30,8,31, 8,37,11,41, 2,46,-5,42, -6,38,-6,33);
const skull=outline(-12,26, -11,16,-2,16, 10,15,11,25, 11,33,5,36,
    1,39,-6,41, -8.8,41.9,-9.5,39, -10.3,38,-10.5,36.5,
    -14,36,-12.8,34.8, -11.1,32.4,-11.5,31.2, -12.8,29.6,-12,26);
const mane=outline(-12,29, -14,28,-13.1,23, -14.7,19,-9.6,17.5, -4.7,11.8,2.5,14.7,
    11,14.5,13,24, 14,30,12.1,32.7, 12.4,35,14.6,37.7, 12.4,38,10.4,36.5,
    10.5,37.7,11.8,39.2, 7.5,38.6,4.6,34.8, 5.1,30,1.4,31.5,
    0.6,32.9,1.9,35.4, -1,33.9,-2.4,29.6, -4,26,-7.7,24.7,
    -8.3,28.6,-10.9,29.7, -10,26.6,-10.6,25.3, -11.5,28.3,-12,29);
const silver=outline(-12,29, -14,21,-10,18, -4,11,4,14.5, 13.5,15,14,26,
    14,34,17,40, 14,40,12,38, 12.3,40,14.2,42, 8,42,5.8,38,
    5,36,4.8,33, 4.4,30,1.2,31, 0.4,34,0.4,36.5, -1.8,35,-2.3,29,
    -1.1,23,-5,22, -10,20,-12,29);
const beard=outline(-11.1,36.6, -10.1,34.4,-7.4,36.1, -4.5,38.2,0,32.7,
    2.6,38.4,-3.4,43.4, -6.8,46.3,-10.8,46.9, -10.1,45.5,-10,44.7,
    -11.6,46.2,-13,46.5, -10.3,42.2,-11.1,36.6);
const ear=outline(1,32, 2.7,29.9,4.2,31.6, 4.9,33.5,1.9,35.6, 0,36,1,32);
const longHair=outline(3,26, 11,20,13,27, 15,34,18,40, 14,39,12,37.4,
    12,43.3,5,47, 7,44,6,42, 1,48,-3.8,48.1, 2,43,2,40, 5,35,3,26);

// Hairlines and napes in the same projection as the cheek. The back
// views reveal the parting and the fall of the hair over the shoulders.
// Dupre has a short, broken fringe. Spark's hair forms a fuller cap
// with a part above the far eyebrow. Both leave the cheek visible.
const crop=outline(-12,29, -16,18,-8,16, 2,10,10,18, 16,24,13,33,
    14,35,14,37, 9,38,6,35, 5,29,2,32, 1,34,0,35,
    -2,31,-2,27, -4,25,-5,24, -5,27,-6,27, -6,25,-8,24,
    -8,26,-9,27, -9,25,-10,24, -11,28,-12,29);
const fringe=outline(-12,30, -16,27,-13.7,20, -11,14,-6,15, -1,11,7,15,
    15,18,14,27, 14,34,9,36, 7,37,5,35, 5,29,2,32, -1,30,-1,28,
    -7,28,-9,22, -10,28,-12,30);
const swept=outline(-12,28, -15,20,-8,16, -1,10.5,8,16, 14,19,14,30,
    14,37,17,40, 13,40,11,38, 12,40,13,42, 7,40,5,35,
    4,29,1,32, 0,29,-1,26, -1,21,-5,22, -10,20,-12,28);
const circletHair=outline(-12,27, -15,18,-7,16, -1,11,8,16, 14,19,14,29,
    12,36,16,40, 5,41,3,33, -1,24,-6,22, -8,24,-12,27);
const nape=outline(-12,25, -11,13,-1,14, 11,13,13,24, 15,32,11,38,
    10,36,9,35, 8,40,4,41, 5,39,4,37, 0,42,-5,41, -3,39,-4,37,
    -7,39,-10,38, -13,33,-12,25);
const fall=outline(-11,26, 4,21,12,28, 13,40,15,47, 12,46,11,44,
    11,49,5,53, 6,50,5,46, 1,53,-4,54, -2,50,-3,48, -6,51,-10,50,
    -8,47,-9,45, -12,41,-11,26);
// Shadow, local color and sunlight, following the Black Gate portraits.
const hair=new Map([
    [721,[0x683212,0xc98713,0xffdf6c]], [989,[0x794015,0xe1a223,0xffe78e]],
    [465,[0x51474a,0xb7b5b5,0xfffdf7]], [487,[0x49200b,0xa05716,0xe2a440]],
    [488,[0x301009,0x702b0e,0xb45b20]], [489,[0x85400d,0xe4a918,0xffed79]],
    [490,[0x632e0d,0xde9c1b,0xffdf64]],
    [454,[0x792608,0xf46d0f,0xffc060]], [452,[0x260d0b,0x58200e,0x99441c]],
    [460,[0x2c140e,0x572917,0x915028]],
]);
function locks(id,x,y,back,colors=hair.get(id)) {
    const [shadow,base,sun]=colors;
    const part=id===465?-4:id===490?2:id===989?-2:id===489?-9:id===452?-4:id===454?-1:-7;
    const t=x-part+0.12*(y-20);
    const flow=t-(id===721&&!back?0.56*(y-22):4.1*Math.tanh(t/3.5)*Math.sin((y-18)*0.16))
        +0.6*Math.sin(x*0.37+y*0.48)+0.24*Math.sin(y*0.74-x*0.7);
    const streak=0.49*Math.cos(flow*1.5)+0.33*Math.cos(flow*0.72)+0.18*Math.cos(flow*3.4);
    const crown=exp(-((x*x/176)+((y-21)**2)/127));
    const shine=exp(-(((y-21-0.023*x*x-1.2*streak)/4.8)**2+((x+1)/11)**2));
    const side=exp(-(((x-(back?0:9))/(back?11:3.8))**2+((y-34)/13)**2));
    const split=exp(-((t*t/1.6)+((y-18)**2)/11));
    let c=mix(shadow,base,0.09+0.89*crown+0.56*side+0.18*streak);
    c=mix(c,sun,0.92*shine+0.24*side+0.17*streak);
    return light(c,15*streak-(id===465?15:48)*split-26*exp(-(((y-39)/4)**2))*Math.max(0,1-side));
}

// Shamino's portrait (FACES.VGA 3) shows a scarlet kerchief, warm locks
// around the ears and a fair moustache that stops above the lip.
const kerchief=outline(-13,26, -14,19,-8,16, -3,12,5,15,
    13,16,13.6,25, 14,28,12,31, 3,32,-3,28, -7,26,-13,26);
const forelock=outline(-3,23, 7,20,12,25, 13,30,15,36,
    13,36,12,35, 12,38,13,39, 8,39,5,36, 4,34,4,31,
    1,30,0,34, -2,33,-2,30, -1,27,-3,23);
function linen(x,y,hem) {
    const edge=y-hem;
    const shine=exp(-(((x+3)/10.6)**2+((y-20)/6.8)**2));
    const seam=edge+3.5+0.55*Math.sin(x*0.36);
    let c=mix(0x550e11,0xb6171c,0.16+0.91*shine);
    c=mix(c,0xf44932,0.58*shine*exp(-(((y-18+0.25*x)/2.6)**2)));
    return light(c,14*exp(-((seam+1.25)**2))-23*exp(-(seam**2)/0.92)
        +15*exp(-((edge+1)**2)/0.47)-29*exp(-(edge**2)/0.31));
}
function rangerHair(x,y,back) {
    const hem=back?30-0.017*x*x:26.5+0.21*(x+7)+0.012*(x+3)**2;
    const knot=back?4.5:12, tail=x-knot-0.25*(y-31);
    if(y>28 && y<41 && abs(tail)<1.9-0.07*(y-30))
        return mix(0x5b0d10,0xb5221c,exp(-((tail+0.46)**2)));
    if(((x-knot)/2.9)**2+((y-29.6)/2.45)**2<1)
        return mix(0x661014,0xd9372a,exp(-((x-knot+0.7)**2+(y-29)**2)/3));
    if(y<=hem && (kerchief(x,y)||nape(x,y)))return linen(x,y,hem);
    if(back?nape(x,y):forelock(x,y))
        return light(locks(487,x,y,back),-24*exp(-((y-hem)**2)/3));
    return -1;
}

// In the six turned and fallen poses the source hair mask provides
// the silhouette. Project the same kerchief along each tilted head.
const turns=new Map([
    [11,[7,3.4,0.39,0.92]], [12,[9,3.4,0.34,0.94]], [13,[12,3.4,-0.4,0.92]],
    [27,[5,10.8,0.75,-0.66]], [28,[6.8,16.5,0.17,-0.99]], [29,[8.5,28,0.74,-0.67]],
]);
function turnedRanger(n,x,y) {
    const [cx,cy,s,c]=turns.get(n),u=(x-cx)*4,v=(y-cy)*4;
    const across=c*u-s*v,down=24+s*u+c*v;
    const hem=28-0.022*across*across;
    return down<hem?linen(across,down,hem):locks(487,across,down,true);
}

// Face 5. The point of Jaana's hood comes down between her eyebrows.
// A narrow lock of hair remains visible between the cheek and the lining.
const hood=outline(-13,32, -16,24,-12,19, -9,13,0,13, 13,13,15,26,
    15,36,18,43, 14,44,9,43, 8,47,2,49, -4,50,-6,47,
    -11,44,-13,32);
const opening=outline(-16,31, -13,24,-8,26, -7,26,-5,28, -2,23,3,26,
    10,31,8,40, 3,46,-8,45, -15,44,-16,31);
function burgundy(x,y,back) {
    const d=x-0.22*(y-31);
    const fold=back?abs(d)-9+0.43*(y-35):x-9+0.19*(y-34);
    const high=exp(-(((x+3)/11)**2+((y-20)/8)**2));
    const c=mix(0x380d18,0xa0212e,0.82*high+0.30*exp(-((x/15)**2)));
    const pleat=exp(-(((y-40)/9)**2));
    const seam=y-44+0.064*d*d;
    return light(c,pleat*(21*exp(-(((fold-2)/1.8)**2))-28*exp(-((fold/1.6)**2)))
        +14*exp(-(((seam+1.3)/1.2)**2))-19*exp(-((seam/0.85)**2))
        +8*exp(-(((x+7+0.35*(y-26))/3.7)**2)));
}
function cowl(x,y,back) {
    if(!hood(x,y))return -1;
    if(back)return burgundy(x,y,true);
    if(!opening(x,y)) {
        const lip=opening(x,y+1.1)||opening(x-1,y);
        return light(burgundy(x,y,false),lip?21:0);
    }
    if(x>1.25+0.26*(y-31)-0.045*(y-31)**2 && y>26)
        return light(locks(490,x-5,y,true),8-55*exp(-(((y-27)/2.4)**2)));
    return -1;
}
function circlet(x,y) {
    const t=y-25.8-0.14*(x+7);
    if(x < -12.3 || x>10 || abs(t)>1.4)return -1;
    if(abs(t)>0.94)return 0x76401d;
    return mix(0xd78316,0xfff4a5,exp(-(((t+0.24)/0.75)**2))
        *exp(-(((x+6)/12)**2)));
}

// Sentri's low sallet catches a reflected strip of sky above its rim.
// The cheek guard falls behind the jaw. The far side stays in shadow.
const sallet=outline(-16,28, -15,14,-4,12, 10,9,15,23, 18,30,15,36,
    13,42,8,43, 0,44,-11,38, -15,36,-16,28);
export function steel(x,y,back) {
    if(!sallet(x,y))return -1;
    const brim=back?33-0.014*x*x:25+0.019*(x+6)**2;
    const lip=y-brim;
    if(lip>2.4) {
        if(!back && x>-13.1 && x<1.4-0.26*(y-30))return -1;
        const seam=back?y-39+0.018*x*x:x-3+0.28*(y-31);
        const c=mix(0x1d1b20,0x959299,0.92*exp(-((seam/2.65)**2)));
        return light(c,50*exp(-(((seam+0.65)/0.81)**2))-18*exp(-(((lip-3)/1.8)**2)));
    }
    const shine=exp(-(((x+4)/9.5)**2+((y-18)/7.5)**2));
    const glint=exp(-(((x+4+0.21*(y-20))/3.2)**2));
    let c=mix(0x30303b,0xbac4cb,0.92*shine+0.17*glint+0.13*Math.cos(0.42*x));
    c=mix(c,0xfffdf2,1.32*shine*glint);
    if(lip>1.15)return 0x211e21;
    if(lip>-0.75)return mix(0x6f7278,0xfff6dd,0.32+0.62*glint-0.22*lip);
    return light(c,-32*exp(-(((lip+1.5)/1.1)**2)));
}

// Tseramed's hat has a sloping crown, a turned-up brim and a small
// scarlet feather. Its quill changes sides when we see the back.
const felt=outline(-17,29, -15,26,-12,25, -10,20,-14,11, -3,15,3,12,
    14,12,15,23, 17,26,15,30, 6,29,-6,28, -17,32,-17,29);
const plume=outline(4,17, 3,8,6,6, 10,2,16,2, 14,3,13,5, 15,4,16,4,
    12,10,8,10, 6,13,6,18, 5,18,4,17);
function olive(x,y) {
    const ridge=x+5+0.26*(y-17);
    const high=exp(-(((x+1)/12)**2+((y-18)/6)**2));
    return light(mix(0x1e2211,0x728036,0.23+0.81*high),
        16*exp(-(((ridge+2)/2.6)**2))-26*exp(-((ridge/2.15)**2)));
}
function hat(x,y,back) {
    const z=back?-x:x;
    if(felt(z,y)){
        const seam=y-(27.8-0.105*z);
        if(seam>0.8)return 0x20180e;
        if(seam>-2.6)return light(olive(z,y),12-6*seam);
        return light(olive(z,y),-29*exp(-(((seam+3.3)/1.0)**2)));
    }
    if(plume(z,y)) {
        const quill=y-4+0.53*(z-12)-0.12*(z-12)**2;
        return light(mix(0x73121a,0xe33716,exp(-(((z-10)/5.8)**2))),
            55*exp(-((quill/0.64)**2))+11*Math.cos(z*2.7-y));
    }
    if(back ? nape(x,y+4) : x>0 && nape(x,y+4))return locks(460,x,y,true);
    return -1;
}

const copper=outline(-12,29, -16,26,-14,20, -10,12,-2,13, 8,11,13,20,
    16,27,13,34, 13,40,16,43, 10,44,7,39, 0,37,-0.5,28,
    -3,25,-4,24, -3,26,-3.3,28, -7,26,-7,24, -7,26,-8,27,
    -9,26,-10,25, -10,28,-12,29);
const chestnut=outline(-12,27, -14,17,-7,15, 1,11,9,15, 16,18,14,30,
    13,40,16,43, 7,43,5,37, 2,31,0,25, -3,19,-6,21,
    -7,23,-8,24, -8,22,-9,22, -11,24,-12,27);

// Source-pixel centers for poses viewed from above or on the ground.
// Clip to the head dye near each center. Spark's boots and Dupre's belt
// also use gold, so a palette-wide swap would change their costumes.
const tilted=new Map([
    [462,[[7.5,4],[9.5,4],[11,4],[5.5,12.5],[7,17],[11,32]]],
    [454,[[7,6],[8,6],[16,7],[7,10],[7,14],[16,30]]],
    [452,[[7,6],[8,6],[16,7],[7,10],[7,14],[16,30]]],
    [460,[[8,5],[8,4.5],[11,5],[8,11],[8,17],[11,32]]],
    [465,[[8,4],[8.5,4],[13,4],[6,11],[6.5,17],[7,28]]],
    [488,[[8,3.5],[9,3.5],[10.5,3.5],[4,12],[5.5,17],[8,28.5]]],
    [489,[[4,3.5],[4,3.5],[8,3.5],[4.5,9],[4.5,10.5],[5,18]]],
    [490,[[7.5,7],[8.5,7],[15,7],[8,11.5],[7,13.5],[6.5,24]]],
    [721,[[7.5,5],[8.5,5],[11.5,4],[6.5,13],[7.5,15.5],[11.5,31.5]]],
    [989,[[8,7],[7.5,7],[15,6.5],[7.5,14.5],[7,14.5],[15,30.5]]]
]);
const tiltAxes=[[0,1],[0,1],[-0.51,0.86],[0.75,-0.66],[0.26,-0.97],[0,-1]];
export function turnedHead(id,n,x,y,mat,variant) {
    if(id===487 && (mat===148 || mat===118))return turnedRanger(n,x,y);
    const i=n<16?n-11:n-24;
    const origin=tilted.get(id)?.[i];
    if(id===462||id===454||id===452||id===460) {
        if(!origin || mat!==(id===460?59:178))return -1;
        const [s,c]=tiltAxes[i], dx=x-origin[0],dy=y-origin[1];
        const across=c*dx-s*dy, down=s*dx+c*dy;
        if(id===462) {
            if(abs(dx)>4.4||abs(dy)>4.4)return -1;
            const u=3.1*across,v=26+down*3.2;
            const c=steel(u,v,true);
            return c<0?0x36333a:c;
        }
        if(id===460)return abs(dx)<5 && abs(dy)<5 ? olive(3*across,20+3*down) : -1;
        if(abs(dx)>7.4||abs(dy)>7.2)return -1;
        return locks(id,across*1.94,26+down*2.4,true);
    }
    const lining=id===490 && mat===134;
    if(!origin || (!lining && mat!==(variant?.hairRamp ?? (id===465?118:1))))return -1;
    const dx=x-origin[0],dy=y-origin[1];
    const long=id===490||id===989;
    if(abs(dx)>(long?7:id===489?3.5:4.5)||abs(dy)>(long?7.5:id===489?3.2:5))return -1;
    const [s,c]=tiltAxes[i];
    const u=(c*dx-s*dy)*(long?2.4:3.5),v=26+(s*dx+c*dy)*(long?2.5:4.3);
    if(id===490) {
        if(i===2 && u<-8 && v>23)return locks(id,u,v,true);
        return burgundy(u,v,true);
    }
    // The rest of the circlet is hidden by the hair in profile.
    if(id===989 && i===2 && u<-4) {
        const band=circlet(u,v);
        if(band!==-1)return band;
    }
    return locks(id,u,v,true,variant?.hair);
}

// The town portraits supply their own hair, headwear and facial hair.
// Keep the same projected cheek, neck and eyes as the companions.
export function bareFace(x,y,fair) {
    return headPixel(fair?454:319,x/(fair?1.05:1)+0.6,y-0.7,false,true);
}
function headPixel(id,u,v,back,skinOnly=false,variant) {
    const older=id===465, long=id===989||id===490||id===452||id===454, brown=id===319;
    const boy=id===489, ranger=id===487, knight=id===488;
    const x=(u-0.6)*(long?1.05:knight||boy?0.94:1), y=v+(older?0.8:0.7);
    const cap=older?silver:knight?crop:boy?fringe:id===721?swept:id===989?circletHair:
        id===452?chestnut:id===454?copper:mane;
    if(id===462||id===460) {
        const c=id===462?steel(x,y,back):hat(x,y,back);
        if(back || c!==-1)return c;
    }
    if(id===490) {
        const c=cowl(x,y,back);
        if(back || c!==-1)return c;
    }
    if(ranger) {
        const c=rangerHair(x,y,back);
        if(back || c!==-1)return c;
    }
    if (back) {
        if(nape(x,y+(knight||boy?2:0)) || (long && fall(x,y+(id===452?6:0)))
            || (id===721 && fall(x*1.11,y+7))) return locks(id,x,y,true,variant?.hair);
        return -1;
    }
    const spot=(cx,cy,w,h)=>exp(-(((x-cx)/w)**2+((y-cy)/h)**2));
    let col=-1;
    if(neck(x,y)) {
        col=mix(variant?.shadow ?? 0x55291c,variant?.mid ?? 0xaf6240,spot(4,38,4.4,5.4));
        col=light(col,-22*spot(-2,40,5.2,2.5));
    }
    if(skull(x,y)) {
        const shadow=variant?.shadow ?? (brown?0x5d291b:0x693321);
        const mid=variant?.mid ?? (older?0xbc7a51:long||boy?0xd39878:brown||ranger?0xa35631:0xbf7045);
        const lit=variant?.lit ?? (older?0xf4c39f:long||boy?0xf4ceb0:0xeab587);
        col=mix(shadow,mid,spot(-5.6,29.8,8.1,11.1));
        col=mix(col,lit,0.63*spot(-8.8,27.2,5,4.5)+0.64*spot(-4,33.7,4.2,2.5));
        // Brow and the shaded planes of the temple and jaw.
        col=light(col,-25*spot(-0.8,29,3.5,4.4)-22*spot(-3.5,38.3,4.6,1.35)
            +18*spot(-7.8,39.7,2.6,1.55)-13*spot(-9.8,35.7,2,0.7));
        const brow=y-29.2-(ranger||knight?0.04:boy?0.29:0.17)*(x+8);
        col=mix(col,older?0x58463a:0x61321b,0.91*exp(-((brow+0.65*spot(-5.8,29.5,1.3,2))**2)/0.58)*spot(-6.4,29.4,3.0,2.8));
        col=light(col,-43*spot(-6.7,30.9,2.9,1.25)-35*spot(-11.1,30.3,1.05,1.1));
        // The far eye is foreshortened and partly hidden by the nose.
        col=mix(col,0x351e17,1.02*spot(-11.15,30.7,0.78,0.66));
        col=mix(col,0xe5c49d,0.8*spot(-6.2,31.43,1.88,0.65));
        col=mix(col,0x25181a,1.2*spot(-7.2,31.25,1.13,0.92)+0.96*spot(-6.5,30.87,2.13,0.48));
        col=light(col,59*spot(-6.85,31.22,0.46,0.33)+14*spot(-5.5,32,1.65,0.36));
        if(boy||id===490||id===452||id===454) {
            col=mix(col,id===452?0x455420:0x254e8a,1.25*spot(-7.1,31.3,1.19,0.88));
            col=light(col,92*spot(-7.4,31.1,0.45,0.46));
        }
        // Project the nose down toward the far shoulder.
        const bridge=x+9.35+0.45*(y-31.4);
        col=light(col,44*exp(-bridge*bridge/0.96)*spot(-10.1,32.7,3.7,3.45)
            +32*spot(-11.5,34.7,1.08,0.66)-52*spot(-10.5,35.5,1.42,0.44)
            -23*spot(-8.4,34,0.82,1.14));
        col=mix(col,long?0x873229:0x552516,spot(-8.5,37.4,2.22,0.48));
        col=light(col,18*spot(-8.45,38.1,1.6,0.5));
        if(id===452)col=mix(col,0xa31121,1.35*spot(-8.55,37.25,2.62,0.97));
        if(id===454)col=light(col,13*spot(-4,33.5,4,3)-37*spot(-5,33.6,0.51,0.44)
            -39*spot(-3.4,33.7,0.48,0.4)-32*spot(-4.2,34.6,0.55,0.48));
        if(id===460||id===462) {
            col=light(col,-34*spot(-6,28,9,3.3));
            if(id===460) {
                const lip=y-36.25-0.092*(x+8.8)**2;
                col=mix(col,0x632d18,exp(-(lip**2)/0.78)*spot(-8,36.7,4.5,1.8));
                col=light(col,25*spot(-4,33.4,5,4));
            }
        }
        if(knight) {
            const lip=y-36.1-0.088*(x+8.8)**2;
            col=light(col,32*spot(-7.2,39.8,3.3,1.55));
            col=mix(col,0x41170c,1.6*exp(-((lip/1.21)**2))*spot(-8.3,36.7,5.1,2.2));
            col=light(col,13*spot(-7.5,35.5,2.44,0.42));
        }
        if(ranger) {
            const lip=y-36.33-0.072*(x+9)**2;
            col=light(col,27*spot(-6.8,39.6,3,1.35));
            col=mix(col,0x8b4812,1.24*spot(-8.2,36.6,3.65,1.19));
            col=mix(col,0xf2b448,0.95*exp(-(lip**2)/0.44)*spot(-8.3,36.6,3.05,1.9));
        }
    }
    if(ear(x,y)) {
        col=mix(variant?.shadow ?? 0x73351e,variant?.lit ?? 0xe5a171,spot(2.6,32.2,2,2.8));
        col=light(col,-66*spot(2.4,32.9,0.85,1.05));
    }
    if(skinOnly||ranger||id===490||id===460||id===462)return col;
    if(id===989) {
        const band=circlet(x,y);
        if(band!==-1)return band;
    }
    if(older && beard(x,y)) {
        const tilt=x+0.41*y;
        const [dark,mid,pale]=hair.get(id);
        col=mix(dark,mid,0.84*spot(-7.7,39,5.2,4.8)+0.53*spot(-1,36,2.1,3.5));
        col=mix(col,pale,0.82*spot(-8.2,36.6,3.1,1.1)+0.77*spot(-8.5,42,4.7,4.1));
        col=light(col,14*Math.cos(tilt*2.7+x*0.3)-58*spot(-8,37.7,2.3,0.56));
    }
    if(cap(x,y) || (long && longHair(x,y+(id===452?4:0)))) {
        if (!brown) return locks(id,x,y,false,variant?.hair);
        const dark=0x211813, base=0x56331a, pale=0xa78156;
        const crown=spot(-2,21,12.5,8.8);
        const glow=spot(-2,19.9,9.3,4.1)+0.48*spot(8.8,25,3,6.7);
        const a=x+5.8-0.53*(y-18)+0.014*(y-18)**2;
        const flow=a+1.8*Math.sin(a*0.21)+0.4*Math.cos(x*0.44+y*0.37);
        const streaks=0.46*Math.cos(flow*1.61)+0.35*Math.cos(flow*0.84)+0.19*Math.cos(flow*3.75);
        col=mix(dark,base,0.25+0.91*crown+0.12*streaks);
        col=mix(col,pale,0.98*glow+0.15*streaks);
        col=light(col,18*streaks-19*spot(-6.8,22.5,1.4,3.2)-18*spot(4,33.3,2.4,4.25));
    }
    return col;
}

// Bake once per character. The mirrored direction uses this same array.
const heads = new Map();
export function headArt(id,back=false,variant) {
    const key=variant ? variant.key+'/'+id+'/'+back : back?-id:id;
    if(heads.has(key)) return heads.get(key);
    const span=128, offset=id===460?26:12, array=new Int32Array(span*span).fill(-1);
    for(let j=0;j<span;++j) for(let i=0;i<span;++i) {
        const x=(i-offset-0.5)/2, y=(j-offset-0.5)/2;
        const scale=id===489?0.79:1;
        array[j*span+i]=headPixel(id,(x-y)*Math.SQRT1_2/scale,(x+y)*Math.SQRT1_2/scale,back,false,variant);
    }
    const at=(x,y)=>x<0||x>=span||y<0||y>=span?-1:array[y*span+x];
    const lookup=(x,y)=>{
        const i=x*2+0.5+offset,j=y*2+0.5+offset;
        const color=at(i,j);
        if(color>=0) return color;
        if(at(i-2,j)>=0||at(i+2,j)>=0||at(i,j-2)>=0||at(i,j+2)>=0) return 0x201512;
        return -1;
    };
    heads.set(key,lookup);
    return lookup;
}
