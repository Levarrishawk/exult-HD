// SPDX-License-Identifier: GPL-2.0-or-later
import {light,mix} from './portraits.mjs';
import {surface,clamp,oval,bell,fract,noise,nap,eye,finish} from './husbandry.mjs';
const {hypot,abs,sin,cos}=Math;

// Cheek, muzzle, withers and croup in the original frame. The last
// number marks which side of the face is visible as the head turns.
// Do not infer these from the canvas centre: a step can change all
// four extents and a horse looking right can still be walking north.
const gait={
    0:[9,9,11.2,2.6,22,19,23,41,1],
    1:[9,9,9.7,2.6,21,23,20,47,1],
    2:[9,9,9.7,2.6,21,24,20,47,1],
    3:[10,9,17.7,3.3,18,21,17,44,-1],
    7:[9,9,11.2,2.6,21,17,27,37,1],
    8:[8,18,10.2,11.6,24,24,35,44,1],
    9:[9,18,11.2,11.6,24,24,29,45,1],
    11:[20,7,28,8,13,21,12,44,-1],
    13:[13,8,2.7,8.8,18,27,34,33,1],
    14:[17,6,23,7,14,21,12,43,-1],
    15:[19,7,26.5,10,13,21,12,43,-1],
    16:[10,39.5,11,46.5,26,33,27,10,-1],
    17:[10,43,9,51.5,27,37,26,13,-1],
    18:[10,43,9,51.5,27,39,26,14,-1],
    19:[9,43,14,49,24,37,22,10,-1],
    23:[11,15,9,24.5,24,30,36,11,-1],
    24:[11,11,9,19.4,24,23,36,10,-1],
    25:[11,17,9,25.5,24,31,36,11,-1],
    27:[10,47,17,51,14,34,15,11,-1],
    29:[29,51,41.5,49.5,25,33,12,23,1],
    30:[10,47,17,49,14,34,15,11,-1],
    31:[14,47,22.5,48,14,34,15,11,-1]
};
const harness=[
    gait[0],[10,43,12,51,26,36,27,11,-1],null,gait[0],
    gait[0],[10,43,12,51,26,36,27,11,-1],[10,43,12,51,26,36,27,11,-1],gait[1],
    null,null,null,null,gait[0],null,[10,46,12,54,26,39,27,13,-1],gait[0]
];
function landmarks(id,n) {
    if(id===796) return harness[({2:1,8:0,9:1,10:1,11:3,13:6})[n]??n];
    if(id===476) {
        if(n===11) n=14;
        if(n===27) n=30;
    }
    return gait[({12:3,28:19})[n]??n];
}
const coat=1,outline=2,hair=3,tack=4,hoof=5;
function material(c,smith) {
    if(c===0) return outline;
    if(c>=102 && c<=117) return coat;
    if(c>=141 && c<=147) return tack;
    if(c>=155 && c<162 || c>=118 && c<=132 && (!smith || c!==130)) return hoof;
    if(c<47 || c>=182 && c<=191 || smith && (c===162 || c===133 || c===130 || c>=222)) return hair;
    return outline;
}
// Match the long strokes of the mane to the arch of the neck. A second,
// shorter fan of locks follows the direction of the swinging tail.
function locks(x,y,dir,smith,s) {
    const a=x*cos(dir)+y*sin(dir),b=y*cos(dir)-x*sin(dir);
    const flow=b+0.48*sin(0.78*a+0.21*b)+0.12*sin(1.4*a+b)+0.07*a;
    const curl=noise(a*0.23,flow*1.15);
    const strand=noise(a*0.52,flow*4.3);
    const shine=bell((curl-0.69)/0.18)*bell((sin(a*0.88+b*0.3)-0.74)/0.52);
    const tone=smith?mix(0x1b171b,0x635452,0.72*curl+0.3*strand):
        mix(0x291510,0xa34618,0.21*clamp((191-s.shade)/8)+0.71*curl);
    return light(tone,(strand-0.5)*42+shine*(smith?29:42)-18*s.boundary);
}
function leather(x,y,s) {
    const depth=clamp((147-s.shade)/5);
    const d=fract((x+0.22*y)/1.53);
    let c=mix(0x3a2014,0x955424,depth);
    c=light(c,11*noise(x*3,y*3)+22*bell((s.boundary-0.5)/0.26)-25*s.boundary);
    if(d<0.46 && s.boundary>0.42 && s.boundary<0.68) c=mix(c,0xffc479,0.43);
    return c;
}
function face(c,t,v,len,near,draft) {
    const p=t/len,across=v*near;
    // Separate the pale blaze from the warm, softly rounded muzzle.
    const crown=v+0.6*near+0.23*sin(0.9*t);
    const blaze=clamp(0.82+0.21*sin(1.45*t)+0.59*bell(t/2)-abs(crown));
    if(p<0.87) c=mix(c,0xe8cfb1,0.72*blaze*clamp((t+2)*0.7));
    const nose=t-len;
    c=light(c,19*oval(t-1,across-1.2,2,1.6)-18*oval(t-3,across-2.1,1.8,0.65));
    if(p>0.57) {
        const pad=oval(nose+0.4,v,2.75,2.9);
        c=mix(c,light(draft?0xb68e77:0xd9b89c,nap(t,v)-6*v),0.87*pad);
        const nostril=hypot((nose+0.4)*1.18,(across-1.08+0.23*nose)*1.6);
        c=light(c,33*bell((nostril-1)/0.31));
        c=mix(c,0x351f1b,clamp((0.91-nostril)*4));
        c=light(c,-53*bell((nose-1.08-0.13*v*v)/0.22)*bell((across-0.26)/1.96));
    }
    return c;
}
export function horse(source,id,n) {
    const smith=id===476,draft=id===796;
    const [ax,ay,mx,my,wx,wy,bx,by,near]=landmarks(id,n);
    const len=hypot(mx-ax,my-ay),dx=(mx-ax)/len,dy=(my-ay)/len;
    const neck=Math.atan2(wy-ay,wx-ax);
    const tail=by>wy?(n===2||n===7?2.42:0.63):-0.33;
    const sample=surface(source,c=>material(c,smith));
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const s=sample(i,j);
        if(!s) return -1;
        const fore=hypot(x-wx,y-wy)<hypot(x-bx,y-by);
        const a=fore?x-wx:x-bx,b=fore?y-wy:y-by;
        let c;
        if(s.mat===hair) c=locks(a,b,fore?neck:tail,smith,s);
        else if(s.mat===tack) c=leather(x-wx,y-wy,s);
        else if(s.mat===hoof) c=light(0x605453,15*nap(a,b)/8-23*s.boundary);
        else if(s.mat===outline) c=0x251914;
        else {
            const t=(x-ax)*dx+(y-ay)*dy,v=(y-ay)*dx-(x-ax)*dy;
            const value=clamp((116.95-s.shade)/11.9);
            c=value<0.5?mix(0x2e1c17,0x996249,value*2):mix(0x996249,0xe1b79b,2*value-1);
            // Fine hair runs around the shoulder and hindquarter. Retain
            // the old planes of light, soften the stippled transitions.
            const r=hypot(a*0.92,b*1.15);
            const arc=bell((r-(fore?6.25:6.9))/0.77)*bell((a-3.1)/4.5);
            const tuft=nap(a+0.027*b*b+0.23*sin(b*0.52),b+0.15*a);
            c=light(c,tuft+16*oval(a+2,b+1,3.2,3.6)-23*arc+
                13*bell((r-4.95)/0.76)*bell((a+3.2)/3.24)-9*s.slope);
            if(t>-3.4 && t<len+3 && abs(v)<4.2) c=face(c,t,v,len,near,draft);
        }
        if(fore) {
            const u=(x-ax)*dx+(y-ay)*dy,d=(y-ay)*dx-(x-ax)*dy;
            const brow=u-(draft?1.94:0.56),across=d*near-(draft?1.24:1.63);
            c=eye(c,brow,across,1.09);
            if(draft && s.mat===tack && hypot(u+0.5,d*near-2.1)<0.81) {
                c=light(0xc68c48,-28*(u+0.5)-32*(d*near-2.1));
            }
        }
        return finish(c,s);
    };
}
