// SPDX-License-Identifier: GPL-2.0-or-later
// The Bee Cave pair. Local coordinates run from crown to shoulders, so
// the same parting, curls and beard follow both of Exult's diagonals.
import {light,mix,outline} from './portraits.mjs';
import {features} from './britain.mjs';
import {profileFor,projection} from './residents.mjs';

const {abs,exp,sin,cos,hypot,min,max}=Math;
const bell=(d,w)=>exp(-((d/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);
const mama={skin:[0x733522,0xd28a55,0xffe4b5],hair:[0x702e0b,0xe78a21,0xffef91],
    width:0.985,height:1.015,smile:true,curve:0.043,short:true,iris:0x4382a7,lip:0xbd4e38};
const papa={skin:[0x572514,0xb46a42,0xffdaa0],hair:[0x201010,0x663719,0xc0803f],
    width:0.965,height:1.02,brow:0.042,curve:0.024,age:true};

const curtain=outline(-13,28, -16,18,-7,15, -3,11,3,13, 12,12,14,23,
    14,29,16,34, 19,39,15,45, 13,48,10,45, 12,49,7,50,
    8,47,6,44, 5,49,1,48, 5,43,4,37, 6,33,3,28,
    -1,26,-2,19, -5,22,-9,22, -12,22,-13,28);
const cascade=outline(-14,25, -13,12,-2,13, 11,10,14,23, 14,32,17,39,
    18,44,13,47, 14,45,11,44, 11,51,6,51, 8,48,6,47,
    3,54,-2,54, -1,51,-3,49, -6,53,-10,51, -8,50,-9,46,
    -13,49,-16,46, -13,43,-15,40, -18,38,-14,25);
const browLock=outline(-12,26, -14,19,-8,16, -6,14,-2.2,15, -4,23,-9,23,
    -12,23,-12,26);
const hairline=outline(-12,25, -12,13,-2,13, 10,11,13,21, 14,26,14,33,
    17,39,14,44, 14,43,12,42, 13,47,8,49, 9,46,7,45,
    5,50,1,49, 4,47,4,42, 6,38,3,34, 5,31,2,28,
    1,25,1,21, -1,17,-6,18, -10,18,-12,25);
const beard=outline(-12.4,38, -11.4,39.6,-8.6,39.1, -2,39.1,1.9,31.8,
    3.6,34.2,6.2,33.6, 7.2,42,1,45.2, -0.3,48,-6.6,49.4,
    -6,48.5,-6.1,47.3, -9,49,-11.5,47, -13,45,-12.4,38);

// Vary the wave radius as locks open below the ear. Short, broken
// highlights follow each crest instead of enclosing the hair in rings.
function locks(m,x,y,back){
    const amber=m===mama;
    const a=x+(back?-2:2),side=Math.tanh(a*0.52);
    const t=y-17,lower=min(1,max(0,t/9));
    const curl=0.81*t+0.48*x+0.74*sin(x*0.67+t*0.2);
    const wave=sin(curl)+0.53*sin(1.69*curl+0.66*x);
    const k=a-4.3*side*sin(0.135*t)+lower*wave*(amber?1.13:0.71);
    const gloss=bell(t-2.1-0.035*a*a+0.91*cos(k),4.18);
    const bounce=bell(x-(back?0:11),back?13:5.8)*bell(y-35,12);
    const ridge=0.085*cos(1.22*k)+0.064*sin(2.8*k+0.33*y)+0.049*cos(3.17*x-t);
    return tone(m.hair,(amber?0.39:0.22)+0.45*gloss+0.23*bounce+ridge
        +lower*(0.116*cos(curl)+0.06*wave)-0.26*bell(a,1)*bell(t,4)
        -0.19*bell(y-49,6)+0.13*bell(x-13,2.51));
}
function golden(x,y,back){
    const wave=sin(y*0.93+x*0.32)+0.55*sin(y*1.62-x*0.84);
    const u=x+0.57*wave,v=y+0.58*sin(1.13*x+y*0.56);
    if(back?cascade(u,v):curtain(u,v)||browLock(x,y))return locks(mama,x,y,back);
    if(back)return -1;
    if(hypot((x-4.7)*1.46,y-32)<3.4)return light(0xc37840,34*sin(1.62*x));
    const c=features(255,mama,x,y);
    if(c<0)return c;
    return mix(c,0xd45b3b,0.37*bell(x+2.5,3.8)*bell(y-34,1.79));
}
function chestnut(x,y,back){
    const u=x+0.55*sin(y*0.93+x*0.42),v=y+0.41*cos(1.24*x);
    if(back?cascade(u,v+2):hairline(u,v))return locks(papa,x,y,back);
    if(back)return -1;
    const lip=y-36.45-0.125*(x+9.2)**2;
    if((abs(lip)<1.13&&x>-12.7&&x<-3.9&&y<40.4)||beard(x,y+0.065*max(0,y-36)+0.39*sin(1.85*x))){
        const a=x+0.53*(y-39)+0.6*sin(0.9*y+0.7*x);
        return tone(papa.hair,0.26+0.33*bell(x+7,6.3)*bell(y-42.7,4.83)
            +0.19*bell(lip+0.42,0.47)+0.097*cos(a*2.29)+0.081*sin(a*3.3+0.67*y));
    }
    if(hypot((x-4.4)*1.48,y-32.6)<3.3)return light(0xbd7f51,32*sin(1.6*x));
    const c=features(241,papa,x-0.65*bell(x+13,2.7)*bell(y-34.6,2),y);
    if(c>=0)return light(c,-22*bell(y-28.36+0.17*(x+5),0.8)*bell(x+5,7));
    if(y<26&&hypot(x+0.69,y-26)<12.35)return tone(papa.skin,0.3+0.46*bell(x+4,7)*bell(y-22,6));
    return -1;
}

// Projected joints in display pixels relative to the head. The two
// walking diagonals have different stride lengths in the original art.
// Each row gives the elbow, wrist and fingertips or knee, ankle and toes.
const forward=[
    [[-8,73,-5,91,-12,96],[5,77,8,99,0,104],[-16,39,-16,53,-17,60],[16,40,8,53,2,59]],
    [[-3,74,14,90,12,98],[-2,77,0,103,-9,109],[-22,35,-27,48,-30,54],[20,38,25,51,26,57]],
    [[-15,75,-13,99,-21,104],[9,74,20,88,17,95],[-18,35,-11,49,-11,54],[9,39,-1,49,-6,54]]
];
const away=[
    [[-6,75,-8,94,-1,97],[8,78,9,98,16,101],[-17,38,-15,53,-15,58],[17,40,21,54,22,60]],
    [[-9,78,-9,102,-3,109],[15,70,18,89,24,89],[-19,40,-23,55,-24,61],[13,41,17,55,18,61]],
    [[0,71,-15,90,-10,93],[9,79,3,106,8,113],[-20,39,-11,51,-7,56],[20,36,26,48,30,53]]
];
// Raised and bent arms move independently of the planted feet.
const reach={
    3:[28,10,29,-6,27,-12],4:[22,6,16,-4,12,-8],
    5:[25,30,35,21,37,16],6:[22,4,21,-14,18,-21],
    7:[26,12,19,-1,15,-4],8:[25,25,31,12,27,7],9:[15,1,4,-12,-2,-14],
    19:[16,39,3,54,-3,57],20:[15,38,1,37,-4,35],
    21:[31,15,45,4,49,-1],22:[10,41,-3,53,-8,58],
    23:[18,39,3,34,-3,30],24:[30,17,44,8,49,3],25:[17,41,4,53,-2,56]
};

// In the other views the axis of the back turns relative to the crown.
// The folded frames have less head-to-hip distance in projection.
const folded={
    10:[0.993,0.118,39,[[71,43,89,39,94,33],[75,15,89,17,94,11],[40,43,55,47,60,42],[46,7,60,11,64,15]]],
    11:[0.19,0.982,52,[[43,90,59,107,65,111],[63,82,84,101,89,100],[21,55,26,68,28,73],[54,52,64,66,68,71]]],
    12:[0,1,51,[[40,88,44,103,51,109],[61,76,71,93,77,96],[18,53,14,65,15,70],[58,49,63,57,62,63]]],
    13:[-0.31,0.951,53,[[17,94,18,128,10,133],[39,94,60,112,58,122],[15,57,9,38,9,32],[64,55,69,68,68,75]]],
    26:[Math.SQRT1_2,Math.SQRT1_2,47,[[47,69,61,91,60,99],[66,59,81,88,81,96],[33,54,37,62,41,65],[64,42,65,56,60,61]]],
    27:[0.8,-0.6,36,[[72,38,80,53,80,60],[71,15,87,37,90,45],[54,43,62,55,67,59],[30,10,15,16,10,22]]],
    28:[0.28,-0.96,34,[[56,29,66,44,69,53],[23,19,32,9,38,6],[51,46,58,61,61,66],[13,40,9,55,9,61]]],
    29:[0.344,-0.939,46,[[77,39,79,13,86,8],[51,41,34,14,41,8],[74,96,64,105,59,110],[22,83,11,77,10,70]]]
};

function stance(src,id,n){
    const head=projection(id,n);
    const back=n<16||head.turned,small=id===229;
    let s=head.s,c=head.c,hip=small?51:53,paths;
    if(folded[n]){
        const [a,b,h,world]=folded[n];
        s=a;c=b;hip=h;
        paths=world.map(row=>{
            const line=[];
            for(let i=0;i<6;i+=2){
                const x=row[i]-head.x,y=row[i+1]-head.y;
                line.push(c*x-s*y,s*x+c*y);
            }
            return line;
        });
    }else{
        const cycle=back?away:forward;
        paths=cycle[min(2,n%16)].slice();
        if(reach[n]){
            paths[3]=reach[n];
            paths[2]=n===21?[-26,37,-33,52,-34,59]:back?[-18,36,-17,49,-18,54]:[-22,37,-27,46,-29,51];
            if(back)paths[1]=[17,69,24,88,31,87];
        }
    }
    const fromWorld=(x,y)=>[c*(x-head.x)-s*(y-head.y),s*(x-head.x)+c*(y-head.y)];
    // Reserve the ink width at the ends of the extremities inside the
    // original rectangle, even when the other leg is outstretched.
    const room=(u,v,r)=>fromWorld(
        min(src.w*4-r,max(r,head.x+c*u+s*v)),
        min(src.h*4-r,max(r,head.y-s*u+c*v)));
    const shoulder=small?11.85:14.05;
    const lean=n===17||n===2?1.6:n===18||n===1?-1.6:0;
    const starts=[[-6+lean,hip-0.5],[6+lean,hip+0.5],[-shoulder,21.5],[shoulder,22.5]];
    const limbs=paths.map(([x,y,u,v,w,h],k)=>{
        const bend=room(x,y,k<2?7.1:6.5);
        const wrist=room(u,v,5.1);
        const tip=room(w,h,k<2?4.8:4.5);
        return [starts[k],bend,wrist,tip];
    });
    return {head,back,small,hip,lean,limbs,fromWorld};
}

// A continuous section through neck, rib cage, waist and hips. Matching
// the tangent on either side of a joint keeps the shoulders rounded.
const smooth=t=>t*t*(3-2*t);
const sat=t=>max(0,min(1,t));
function section(points){
    const slope=points.map(([,r],i)=>{
        const [x,a]=points[max(i-1,0)],[y,b]=points[min(i+1,points.length-1)];
        return (r-a)*(b-r)<=0?0:(b-a)/(y-x);
    });
    return h=>{
        for(let i=1;i<points.length;i++){
            const [b,q]=points[i];
            if(h>b)continue;
            const [a,p]=points[i-1],t=sat((h-a)/(b-a));
            return p+(q-p)*smooth(t)+(b-a)*t*(1-t)*(slope[i-1]*(1-t)-slope[i]*t);
        }
        return 0;
    };
}
const slim=section([[4,4],[12,4.9],[15,7.2],[20,13.6],[24,12.4],[30,12],[40,9.65],[50,12.97],[54,12.66],[58,9],[61,0]]);
const broad=section([[4,5],[12,5.8],[15,8.6],[20,16],[26,14.5],[32,13.4],[41,11.7],[50,12.7],[55,11.6],[59,7.4],[61,0]]);
function trunk(rig,u,v){
    const {hip,small,back,lean}=rig;
    const y=v<=17?v:17+(v-17)*34/(hip-17);
    if(y<4||y>=61)return;
    const w=(small?slim:broad)(y);
    const centre=lean*smooth(sat((y-25)/25))+(back?-0.72:1.26)*bell(y-16,10);
    const a=u-centre;
    const d=w-abs(a);
    if(d< -1.1)return;
    const x=a+(back?-1.9:3.35),r=abs(x);
    const mark=(dx,dy,s,t)=>bell(x-dx,s)*bell(y-dy,t);
    let value=0.315+0.36*bell(a+1.6,w*0.73)+0.16*bell(a-0.5*w,0.34*w)
        -0.16*(a/w)**2-0.38*bell(y-13,6.5)-0.105*bell(y-41,7);
    // At this scale collarbones and the shadows under the ribs describe
    // the pose. Keep the lower torso in broad, unbroken shadow.
    if(back){
        value+=0.12*bell(r-6,4.4)*bell(y-27,7)-0.15*mark(0,33,1.7,12)
            -0.09*bell(y-33+0.11*(r-5)**2,1.56)*bell(r-5,4)
            +0.09*mark(0,44,7,4.5)-0.14*mark(0,48,3.6,3.3)
            +0.144*bell(r-5,4.8)*bell(y-52,5.7)-0.27*mark(0,54,1.3,5.1)
            -0.12*bell(y-56.6+0.071*(r-5)**2,1.22)*bell(r-5,4.8);
    }else{
        const arc=y-21.2+0.26*r;
        value+=0.12*bell(arc,1.05)*bell(r-5,4.2)-0.07*bell(arc+1.25,0.93)*bell(r-4,4.5)
            +0.09*mark(-1.4,39,4.8,6.3)-0.165*mark(0,41.7,1.09,0.96)
            -0.11*bell(r-7,2.56)*bell(y-38,5.9);
        const half=x<0?4.45:5.37;
        const line=y-(small?31.8:30.7)+(small?0.12:0.055)*(r-half)**2+0.056*x;
        value+=(small?0.15:0.115)*bell(r-half+0.6,4.22)*bell(y-26,3.6)
            -(small?0.24:0.16)*bell(line,1.58)*bell(r-half,4.41)
            -0.072*mark(0,26,0.97,3.66)-0.22*mark(0,52,5,3.6);
    }
    value-=0.115*bell(y-57,5);
    return {d,value};
}

// Radii are measured along each chain from shoulder to fingertip or
// hip to toes. The same surface supplies the contour and the light.
const leg=section([[0,6.49],[0.2,6.69],[0.55,5.53],[0.88,4.34],[1,4.21],
    [1.14,4.03],[1.35,4.56],[1.78,2.84],[1.94,2.57],[2,2.86],[2.32,3.03],[2.78,3.17],[3,2.51]]);
const arm=section([[0,4.49],[0.13,4.72],[0.42,3.89],[0.65,3.78],[0.94,2.89],[1,3.13],
    [1.25,3.4],[1.49,3.01],[1.92,1.98],[2,1.99],[2.38,2.92],[2.65,2.76],[3,1.92]]);
function stroke(points,index,small){
    const upper=index>=2,near=index%2===1;
    const radius=upper?arm:leg;
    const scale=upper?(small?0.93:1.11):(small?0.99:1);
    // Round each bend with one short quadratic. The central length
    // of every bone stays straight so a bent leg still bears weight.
    const steps=[];
    const towards=(a,b,f)=>a.map((v,i)=>v*(1-f)+b[i]*f);
    let start=points[0],t0=0;
    function segment(end,t1){
        const [a,b]=start,dx=end[0]-a,dy=end[1]-b;
        const length=max(0.01,hypot(dx,dy));
        steps.push({a,b,length,c:dx/length,s:dy/length,t0,t1});
        start=end;t0=t1;
    }
    for(const k of [1,2]){
        const f=k===1?0.17:0.105,g=k===1?0.17:0.26;
        const joint=points[k];
        const a=towards(joint,points[k-1],f),b=towards(joint,points[k+1],g);
        segment(a,k-f);
        for(let j=1;j<=4;j++){
            const p=j/4;
            segment(towards(towards(a,joint,p),towards(joint,b,p),p),k-f+(f+g)*p);
        }
    }
    segment(points[3],3);
    return (x,y)=>{
        let d=-1.5,side,t,lamp;
        for(const {a,b,length,c,s,t0,t1} of steps){
            const along=c*(x-a)+s*(y-b),p=sat(along/length);
            if(along< -9||along>length+9)continue;
            const across=c*(y-b)-s*(x-a);
            if(abs(across)>9)continue;
            const phase=t0+(t1-t0)*p;
            const width=radius(phase)*scale;
            const depth=width-hypot(across,along-p*length);
            if(depth<=d)continue;
            d=depth;side=across/width;t=phase;lamp=s-0.54*c;
        }
        if(d< -1.05)return;
        // A thumb sits just inside the palm. Keep the toes together in
        // the silhouette and separate them with a few short marks.
        const thumb=upper?bell(t-2.46,0.22)*sat((near?side:-side)*2):0;
        d+=0.71*thumb;
        const shade=side*lamp;
        let value=(near?0.565:0.38)+0.18*shade+0.195*bell(side-0.35*lamp,0.47)
            -0.26*side*side+0.07*bell(d-0.75,0.61)-0.08*bell(d,0.73);
        if(upper){
            value+=0.105*bell(t-0.13,0.19)-0.122*bell(t-0.97,0.091)+0.06*bell(t-1.13,0.13)
                -0.095*bell(t-1.96,0.11);
        }else{
            value+=0.11*bell(t-0.93,0.115)-0.11*bell(t-1.08,0.09)
                -0.09*bell(t-1.95,0.12)+0.076*bell(t-2.14,0.13);
        }
        const digits=bell(t-2.84,0.26)*bell(side,0.84);
        value+=0.14*digits*cos((side+0.15*t)*(upper?10:13))-0.075*bell(t-2.57,0.068)
            -0.11*bell(t-2.95,0.09)*bell(side-0.71,0.29)
            +thumb*(0.17-0.28*bell(abs(side)-0.52,0.14));
        return {d,value,t};
    };
}

export function caveArt(npc,n,src){
    const blonde=npc===255,model=blonde?mama:papa;
    const rig=stance(src,blonde?229:228,n);
    const {head,back,limbs,fromWorld,hip}=rig;
    const portrait=profileFor(npc,back,blonde?golden:chestnut);
    const [farLeg,nearLeg,farArm,nearArm]=limbs.map((p,i)=>stroke(p,i,blonde));
    return (i,j)=>{
        const x=(i+0.5)/2,y=(j+0.5)/2;
        const dx=x-head.x,dy=y-head.y;
        const hx=dx*head.c-dy*head.s,hy=dx*head.s+dy*head.c;
        // Size the face independently from the shoulders. Keep the
        // same registration at every step and in both reflected views.
        const face=portrait(hx/0.74,26+(hy+1.15)/0.75);
        if(face>=0)return face;
        const [a,b]=fromWorld(x,y);
        const body=trunk(rig,a,b),arm=nearArm(a,b),leg=nearLeg(a,b);
        const far=farArm(a,b),foot=farLeg(a,b);
        const edge=max(body?.d??-2,arm?.d??-2,leg?.d??-2,far?.d??-2,foot?.d??-2);
        if(edge< -0.82)return -1;
        if(edge<0)return 0x24171a;
        let t=foot?.value??far?.value??0.35;
        if(body){
            const rise=foot?smooth(sat((b-hip+2)/12)):0;
            const legWeight=rise*sat((foot?.d??-1)+1);
            const shoulder=far&&b<hip-5?sat((body.d+1)/3):1;
            t+=(body.value-t)*(1-legWeight)*shoulder;
            if(foot&&foot.d>0)t-=0.077*bell(b-hip-6,1.87)*bell(a+1,2.68);
            if(far&&b<hip-3)t-=0.14*bell(body.d,0.92)*sat((b-26)/9);
        }
        if(leg){
            const fade=smooth(sat((b-hip+1)/11));
            const weight=body?fade*sat((leg.d+1)/1.4):1;
            t+=(leg.value-t)*weight;
            if(foot||body)t-=0.16*bell(leg.d-0.14,0.86)*fade;
        }
        if(arm){
            const cap=smooth(sat(arm.t*2.4));
            const fade=body||leg?sat((arm.d+0.6)/1.9+0.17*(1-cap)):1;
            t+=(arm.value-t)*fade;
            if(body||leg)t-=0.266*bell(arm.d+0.09,1.17)*cap;
        }
        const grain=3.1*sin(x*1.9+0.7*cos(y*1.53))*cos(y*2.19-0.68*x);
        const color=light(tone(model.skin,0.068+0.866*t),grain);
        return mix(color,0x331b18,0.61*bell(edge,0.92));
    };
}
