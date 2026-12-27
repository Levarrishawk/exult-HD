// SPDX-License-Identifier: GPL-2.0-or-later
// Lasher, BG shape 375. The head turns independently of the body.
// Landmarks are the visible eye and muzzle in original frame pixels.
import {light,mix} from './portraits.mjs';
import {surface,noise,nap,bell,oval,clamp,eye} from './husbandry.mjs';

const {sin,cos,abs,hypot}=Math;
const landmarks=new Map([
    [0,[15.85,8.59,16.94,2.1]],[1,[14.76,9.04,14.97,2.21]],
    [2,[14.76,9.04,14.97,2.21]],[3,[13.31,11.4,18.8,8.56]],
    [7,[16.54,8.17,18.56,2.3]],[8,[16.54,18.17,18.56,12.3]],
    [9,[15.54,17.17,17.56,11.3]],[11,[18.32,12.8,23.37,15.76]],
    [13,[11.63,14.68,3.32,17.31]],[16,[16.33,40.25,17.71,46.8]],
    [17,[15.68,44.91,15.52,51.91]],[18,[14.82,45.51,15.08,52.67]],
    [19,[16.79,44.41,20.55,49.39]],[23,[15.59,16.36,15.66,24.53]],
    [24,[15.59,11.36,15.66,19.53]],[25,[15.59,19.36,15.66,27.53]],
    [27,[11.38,49.4,18.33,48.58]],[29,[33.63,49.32,42.99,47.04]]
]);
// Shoulder and hip pivots shift in both axes as the leading leg
// changes. Keep the dapples attached to the original coat underneath.
const body=new Map([
    [0,[28,19,30,39]],[1,[28.5,22.5,25,43]],[2,[26.5,22,25,42.25]],
    [3,[17,27.5,20,48]],[7,[26,17,34.5,34]],[8,[30.5,29,44.75,40.25]],
    [9,[27.5,29,31.25,45.5]],[11,[13.5,30.5,10,48.75]],[13,[17,23.25,33.5,33.5]],
    [16,[33.5,30,35.25,9.5]],[17,[28.25,33,33.75,15.5]],[18,[29.75,34,29.75,16.75]],
    [19,[34,28.5,32,10.25]],[23,[29,24,42,11]],[24,[27,20,42.5,10.5]],
    [25,[33,30,41.75,16.25]],[27,[10,30,17,9]],[29,[20,39.5,15.75,20.5]]
]);
const tone=(a,b,c,t)=>t<0.5?mix(a,b,t*2):mix(b,c,t*2-1);

function flank(pose){
    const [sx,sy,hx,hy]=body.get(pose);
    const len=hypot(hx-sx,hy-sy),dx=(hx-sx)/len,dy=(hy-sy)/len;
    const sign=pose<13?1:-1;
    return (x,y)=>{
        const a=sign*((x-sx)*dy-(y-sy)*dx);
        const b=(x-sx)*dx+(y-sy)*dy;
        const shoulder=b-3.9+0.49*a+0.043*(a-1)**2;
        const knee=b-len+5.2-0.071*(a-2)**2;
        const haunch=oval(a-0.42,b-len+0.31,4.73,5.14);
        const ridge=oval(a+1.84,b-0.42,3.67,5.13);
        return 25*ridge+22*haunch-33*oval(a-4.1,shoulder,5.3,1.63)
            -30*oval(a-3.4,knee,6.28,1.61)+16*oval(a-3.38,knee-2.63,3.57,1.27)
            -37*oval(a-6.31,b-0.5*len,2.53,8.27)-18*oval(a+4.1,b-len+5.81,3.1,3.34)
            +14*oval(a+2.89,b-len*0.54,2.86,5.13);
    };
}

// The ochre ramp does double duty. Small flecks in the coat follow
// the light on the flank. Larger areas form the flowing mane and tail.
function materials({w,h,pixels},palette){
    const luma=k=>(palette[3*k]*3+palette[3*k+1]*5+palette[3*k+2]*2)/2550;
    const types=Uint8Array.from(pixels,k=>k===255?0:k>=224?6:k>=51&&k<=55?5:k===0?2:
        k<=15||k>=31&&k<=47||k===185?3:1);
    const shade=Float32Array.from(pixels,luma);
    const mat=types.slice(),spots=new Float32Array(w*h);
    for(let k=0;k<types.length;k++){
        if(types[k]!==3||pixels[k]<38||pixels[k]===47)continue;
        const x=k%w,y=Math.floor(k/w);
        let mass=0,total=0,weight=0;
        for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
            if(x+i<0||x+i>=w||y+j<0||y+j>=h)continue;
            const q=k+j*w+i;
            if(types[q]===3)mass++;
            if(types[q]!==1)continue;
            const a=1/(1+i*i+j*j);
            total+=shade[q]*a;
            weight+=a;
        }
        if(mass>14||weight<1.63)continue;
        mat[k]=1;
        shade[k]=total/weight-0.08;
        spots[k]=0.74+0.25*noise(x,y);
    }
    const spot=(x,y)=>{
        const a=Math.floor(x),b=Math.floor(y);
        if(a<0||b<0||a>=w-1||b>=h-1)return 0;
        const q=b*w+a,u=x-a,v=y-b;
        return (1-v)*(spots[q]*(1-u)+spots[q+1]*u)+v*(spots[q+w]*(1-u)+spots[q+w+1]*u);
    };
    return {mat,shade,spot};
}

function head(color,u,v,length){
    const b=v-length;
    const edge=clamp((3.13-abs(u))*1.47)*clamp((v+2.45)*1.42)*clamp((1.99-b)*2.1);
    if(!edge)return color;
    const bridge=oval(u+0.92,v-3.24,1.16,3.45);
    const cheek=oval(u-1.14,v-1.23,1.41,2.35);
    const blaze=oval(u+1.48,v-1.88,0.57,3.67);
    let c=light(mix(color,0xe6dcd3,0.45*bridge+0.17*cheek),
        31*bridge+19*cheek+24*blaze-31*oval(u-2.06,v-3.91,0.63,2.2)
        +27*oval(u+0.28,v+1.04,1.66,0.38)-33*oval(u,v,1.81,1.03));
    c=eye(c,u+0.23*v,v-0.16*u,0.96,0x515484);
    const muzzle=oval(u,b,2.81,1.47);
    c=mix(c,0x827370,muzzle*0.61);
    const nose=hypot((u+0.53-0.52*b)/0.64,(b+0.16)/0.39);
    c=light(c,39*bell((nose-1.19)/0.33)-34*oval(u+1.45,b,0.68,0.95));
    c=mix(c,0x241b26,clamp((1.12-nose)*4.3));
    const lip=b-0.71+0.23*u+0.11*u*u;
    c=mix(c,0x2b2230,0.91*bell(lip/0.16)*bell((u-0.46)/1.56));
    return mix(color,c,edge);
}

export function lasher(src,n,palette){
    const pose=n===12?3:n===28?19:n;
    const [ex,ey,mx,my]=landmarks.get(pose);
    const muscle=flank(pose);
    const len=hypot(mx-ex,my-ey),dx=(mx-ex)/len,dy=(my-ey)/len;
    const flip=n<13||n===27||n===29?-1:1;
    // Slots 224 and 228 also animate the hoof glints in the high steps.
    // Keep them separate from the permanent gold center of the horn.
    const {mat,shade,spot}=materials(src,palette);
    const sample=surface(src,(_,k)=>mat[k],(_,k)=>shade[k]);
    return (i,j,index)=>{
        const p=sample(i,j);
        if(!p)return -1;
        if(p.mat===6){
            const slot=index===224||index===228?index:p.shade>0.68?224:228;
            return {slot,color:palette.readUIntBE(3*slot,3)};
        }
        const x=(i+0.5)/8-ex,y=(j+0.5)/8-ey;
        const u=flip*(dy*x-dx*y),v=dx*x+dy*y;
        const edge=p.edge*0.79;
        let c;
        if(p.mat===5){
            const coil=sin(3.13*u+2.19*v);
            c=tone(0x784807,0xffc223,0xfffbd2,0.33+0.69*p.shade+0.23*coil-0.14*p.boundary);
        }else if(p.mat===3){
            const locks=x*0.81+y*0.53+0.38*sin(y*1.36-0.27*x)+0.48*noise(0.91*x,0.76*y);
            const sheen=0.069*sin(7.43*locks+0.36*y)+0.052*cos(16.21*locks+0.47*x)
                +0.11*bell((p.shade-0.86)/0.15)+0.093*(noise(3*x,4*y)-0.5);
            c=tone(0x321413,0xbe630d,0xfff0ab,0.084+0.91*p.shade+sheen-0.12*p.slope-0.14*p.boundary);
        }else{
            const dapples=0.102*(noise(x*0.61,y*0.68)-0.5);
            const hair=nap(x*0.81+y*0.52,y*0.81-x*0.52);
            const sheen=0.065*sin(0.82*x+0.48*y)*bell((p.shade-0.59)/0.31);
            const value=0.069+1.07*p.shade+dapples+sheen+hair/280-0.09*p.slope;
            c=p.mat===2?0x1b161e:tone(0x181723,0xa29a96,0xfff9ed,value);
            const pigment=spot(x+ex-0.5+0.42*(noise(x,y)-0.5),y+ey-0.5+0.36*(noise(y,x)-0.5));
            if(pigment)c=mix(c,tone(0x331b17,0x99552f,0xeeb473,value),pigment*0.83);
            if(p.mat===1)c=light(c,muscle(x+ex,y+ey));
        }
        if(v> -2.5&&v<len+2&&abs(u)<3.24&&p.mat!==5){
            // The portrait has a continuous blaze. Individual gold
            // source flecks here would split the eyelid or nostril.
            const plane=0.52+0.24*bell((u+0.5)/1.64)+0.11*bell((v-3)/2.41);
            const enamel=tone(0x332e2c,0xa19692,0xfff9ef,plane);
            const strength=clamp((2.64-abs(u))*1.83)*clamp(v+2.1)*clamp(1.74+len-v);
            c=head(mix(c,enamel,strength*(p.mat===1?0.38:0.96)),u,v,len);
        }
        return mix(c,0x151320,edge);
    };
}
