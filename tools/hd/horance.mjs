// SPDX-License-Identifier: GPL-2.0-or-later
// Horance has two dialogue portraits but a single set of shape 519
// frames. Keep the original tattered silhouette in both story states.
import {light,mix,outline} from './portraits.mjs';
import {liche} from './bones.mjs';
import {clamp,noise,oval} from './husbandry.mjs';

const {abs,sin,cos,exp,hypot}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,2*t-1);
const silk=[0x110f19,0x393442,0x898494],ash=[0x161823,0x464751,0x92999f];
const pewter=[0x231e2b,0x8c8892,0xe4e4dd],locks=[0x24202a,0x898087,0xfff7e6];
const weathered=[0x361818,0x9d5636,0xf5c080],warm=[0x4f3029,0xb9774c,0xffda99];
// Draw the near cheek almost in profile, with the bridge and chin
// projected to the left. Exult transposes the whole design for east.
const face=outline(-10.3,-5.6,-6,-11.4,3.5,-8.3, 10,-4,6,5.6, 3,11,-6.6,13.5,
    -10.3,14,-9.8,10.4, -11,9.8,-10.5,7.8, -11.8,7.6,-10.85,5.7,
    -15.6,6.4,-11.9,2.84, -10,0.28,-11,-1.25, -11.6,-3,-10.3,-5.6);
const mane=outline(-11.2,-1.9,-10.1,-5.89,-13.4,-5.07, -11.2,-8.74,-8,-9.02,
    -10,-10.22,-11.65,-9.76, -9.17,-12.82,-4.58,-12.04, 4.18,-15.9,9.72,-7.11,
    13.49,0.04,7.8,8.21, 8.02,5.1,7.01,3.18, 5.65,7,3.5,7.74,
    4.16,4,2.24,2.15, 2.9,-1.66,-0.6,-5.25, -5.11,-3.14,-8.25,-6.22,
    -11.36,-6.54,-11.2,-1.9);
const beard=outline(-10.32,9.22,-6.65,11.4,-3.42,8.41, 1.69,5.88,1.65,-0.13,
    4.94,2.23,3.2,8.04, 2.1,13.36,-3.36,15.08, -1.79,13.47,-1.79,12.71,
    -5.32,16.75,-10.42,15.75, -7.91,14.71,-7.34,13.82, -11.56,14.2,-10.32,9.22);

function profile(u,v,free){
    if(mane(u,v)){
        const lock=v+6.61-0.34*u+1.86*cos(0.43*u+0.13*v);
        const lift=bell(v+8.1+0.067*u*u,4.13);
        const silver=0.34+0.36*lift+0.21*bell(u+6.3,4.74)+0.085*cos(lock*2.22)
            +0.062*sin(4.37*lock)-0.33*bell(u-5.18,3.21)-0.016*v;
        return tone(locks,silver);
    }
    if(beard(u,v+0.29*sin(3*u))){
        const curl=u+0.27*v+0.056*v*v+0.42*sin(1.3*u+0.46*v);
        return tone(locks,0.27+0.44*bell(v-11.8,3.34)+0.14*cos(curl*2.25)
            +0.068*sin(curl*4.24)+0.21*bell(u+8.3,1.7)-0.13*bell(u+1,2.38));
    }
    if(!face(u,v))return -1;
    const spot=(x,y,w,h)=>oval(u-x,v-y,w,h);
    const ridge=v+1.5+(free?0.013:0.47)*(u+6.63)-0.065*(u+4.1)**2;
    const lid=v-0.62+(free?0.043:0.23)*(u+6.13);
    const nose=u+9.52+0.5*v;
    const lip=v-8.43-(free?-0.023:0.073)*(u+8.34)**2;
    let c=tone(free?warm:weathered,0.13+0.7*spot(-7.3,-3.21,5.2,5.1)
        +0.72*spot(-4.94,3.49,4.11,2.43)+0.51*spot(-8.7,7.62,4,2.23));
    c=light(c,40*bell(nose,1.02)*bell(v-2,4.4)+52*spot(-11.69,4.2,1.56,0.89)
        -68*spot(-9.74,5.51,1.95,0.6)-36*spot(-8.62,4.9,0.75,0.82)
        -35*spot(-2.38,6.3,1.54,2.33)-26*bell(ridge+1.98,0.37)*bell(u+5,4.24)
        -39*bell(lid-1.56,0.44)*bell(u+5,2.48)+21*spot(-5.22,3.2,2.3,0.56));
    c=mix(c,0x260f15,1.45*bell(lid,1.68)*bell(u+5.74,3.12)+1.3*bell(lip,0.58)*bell(u+8.67,3));
    const arch=bell(ridge,0.86)*bell(u+5.41,3.82);
    c=mix(c,light(free?0xbdb4ab:0x743d29,-31*ridge+16*sin(2.3*u)),1.58*arch);
    const iris=hypot((u+6.75)*0.84,lid*1.12);
    if(free){
        c=mix(c,0xffefd4,1.14*bell(lid,0.67)*bell(u+5.99,2.08));
        c=mix(c,0x273033,1.48*bell(iris,0.92));
        c=light(c,121*spot(-7.12,0.36,0.38,0.37));
    }else{
        c=mix(c,0xda160e,0.63*spot(-6,0.6,3.45,2.15));
        c=mix(c,0xff1311,1.41*bell(lid,0.81)*bell(u+5.94,2.25));
        c=mix(c,0xffd384,1.42*bell(iris,0.78));
    }
    if(v>6.02&&v<8.61&&u<-3.96){
        const hair=v-6.59-0.046*(u+9.6)**2;
        c=mix(c,tone(locks,0.74-0.24*hair+0.14*cos(u*3)),1.32*bell(hair,0.97));
    }
    return c;
}

// Source crop changes during the double reach and while falling.
const offsets=new Map([[8,[6,0]],[9,[0,6]],[23,[1,0]],[24,[6,0]],[25,[1,0]]]);
const fallen=new Map([[11,[36,17,0,1]],[12,[39,16,0,1]],[13,[55,17,-0.43,0.903]],
    [27,[29,57,0.6,-0.8]],[28,[36,71,0.26,-0.966]],[29,[59,126,0,-1]]]);

export function horance(source,n,free){
    const base=liche(source,n,519),front=n>=16&&n<=26;
    // Single light pixels in the dark fabric are small tears. Shade the
    // bone behind them more deeply than the larger exposed areas.
    const {w,h,pixels}=source;
    const ivoryAt=(x,y)=>{
        if(x<0||x>=w||y<0||y>=h)return false;
        const c=pixels[y*w+x];
        return c===15||(c>=118&&c<=123);
    };
    const [dx,dy]=offsets.get(n)??[0,0];
    const [cx,cy,s,c]=fallen.get(n)??[18.25+4*dx,19.25+4*dy,Math.SQRT1_2,Math.SQRT1_2];
    const cloth=free?ash:silk;
    return (i,j)=>{
        const old=base(i,j);
        if(old<0)return -1;
        const x=(i+0.5)/2-cx,y=(j+0.5)/2-cy;
        const u=c*x-s*y,v=s*x+c*y,r=abs(u);
        const weave=0.063*(noise(u*1.54,v*1.23)-0.5);
        // The outer hood follows the RLE edge. Keep its pointed peak
        // above the parted white hair and the shadow inside its lining.
        const edge=hypot((u+1.34)/16.87,(v+0.72)/20.08);
        const inner=hypot((u+2.46)/13.19,(v-0.79)/16.58);
        if(edge<1.16){
            const shade=0.17+0.44*bell(u+4.77,11.17)*bell(v+10.61,9.26)
                +0.22*bell(r-12.5,2.74)+0.057*sin(u*1.22+v*0.56)+weave;
            let cap=tone(cloth,shade);
            if(front){
                const ink=profile(u,v,free);
                if(ink>=0)return ink;
                if(inner<1.01)return light(0x110f1b,11*inner);
                cap=light(cap,54*bell(inner-1.09,0.061)-37*bell(inner-1.21,0.065));
            }else{
                const ridge=u-0.14*v-0.017*v*v;
                cap=light(cap,34*bell(ridge+1.15,0.91)-27*bell(ridge,1.1)
                    +23*bell(v-10+0.028*u*u,1.64));
            }
            return mix(old,cap,clamp((1.16-edge)*7.3));
        }
        const fold=u+2.31*sin(0.23*u+0.084*v)+0.59*cos(v*0.29+u*0.34);
        const pleat=sin(0.54*fold)+0.28*cos(fold*1.44);
        const l=((old>>16)*3+(old>>8&255)*5+(old&255))/2295;
        // Preserve the position of the moving fingers and bones. Break up
        // the ivory patches with shadow between the digits and at the cuff.
        let ink=mix(old,tone(cloth,0.026+1.41*l+weave+0.107*pleat),0.69*clamp((0.68-l)*4));
        const ivory=clamp((l-0.44)*5);
        if(ivory>0){
            const hand=v<76,reach=n%16===8||n%16===9;
            const axis=hand&&reach?v+0.16*u:u+0.23*v;
            const groove=bell(sin(axis*(hand?1.52:1.36)),0.47);
            const bone=tone([0x493032,0xb99777,0xfff0cd],1.68*l-0.57-0.25*groove
                +0.065*cos(2.62*v)+weave);
            const a=i>>3,b=j>>3;
            const exposed=ivoryAt(a-1,b)||ivoryAt(a+1,b)||ivoryAt(a,b-1)||ivoryAt(a,b+1);
            ink=mix(ink,exposed?bone:mix(0x2e2430,bone,0.32),ivory);
        }
        // Worn braid under the clasp, drawn in the same local coordinates
        // as the hood so the lining falls with him during the last poses.
        const panel=u+1.7+0.045*(v-30)+1.4*sin((v-30)*0.124);
        const opening=abs(panel)-(2.8+0.062*(v-31));
        const hem=clamp((v-29)/7)*clamp((95-v)/13);
        const creases=26*bell(sin(0.32*fold),0.39)-12*bell(sin(0.32*fold+0.68),0.52);
        const seam=front?(52+11*cos(2.43*v))*bell(opening,0.75)
            -26*bell(opening+1.16,0.81)-12*bell(panel,2.22):0;
        ink=light(ink,(1-ivory)*(hem*(creases+seam)+7*weave));
        const collar=v-29.4+0.033*u*u;
        if(r<22&&abs(collar)<7.77){
            const thread=abs(collar+2.43)-2.95;
            ink=mix(ink,tone(cloth,0.39+0.19*cos(collar*0.68)+weave),bell(collar+2,6.97));
            if(abs(thread)<0.91)ink=tone(pewter,0.5+0.19*cos(u*1.31)-0.17*thread);
            if(abs(collar+2.34)<1.43&&cos(0.78*u+collar)>0.07)ink=light(ink,36);
        }
        if(front){
            const clasp=hypot(u+1.7,(v-28.7)*0.85);
            if(clasp<4.58)return clasp>2.53?tone(pewter,0.57+0.24*cos(clasp*3.84)-0.054*(v-28)):
                light(free?0x507580:0x7d1221,146*oval(u+2.55,v-27.65,0.88,1.06));
        }
        return ink;
    };
}
