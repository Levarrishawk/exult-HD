// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate household furniture. Draw at display size, with two samples
// along each axis. The game still places, sorts and reflects each object.
import {mix, light} from './portraits.mjs';

export const furnitureFrames = new Map([
    [696,17],[1011,18],                  // bed frames, quilts and turned covers
    [873,28],[897,14],[697,4],           // chairs, joined seats and lectern
    [633,6],[890,4],[971,4],[847,15],    // tables and counters
    [333,1],[964,5],[1000,3],[1001,1],[1002,2],[1003,1],[1018,1],
    [283,2],[407,2],[406,2],[416,1],[679,1],[858,4],[919,4]
]);

const {abs,cos,exp,floor,hypot,max,min,sin}=Math;
const mod=(x,p)=>x-p*floor(x/p);
const bell=(x,w)=>exp(-((x/w)**2));
const clamp=x=>min(1,max(0,x));
const ink=0x24150f;
const brass=0xc88c3d;
const grain=(x,y,f)=>f.hash(floor(x),floor(y))-0.5;
// Positive on the inside. A single continuous distance around a corner
// keeps the bevel and embroidery the same width on both sides.
function box(x,y,w,h,r=0) {
    const a=max(-x,x-w)+r,b=max(-y,y-h)+r;
    return r-hypot(max(0,a),max(0,b))-min(0,max(a,b));
}
function moulding(d) {
    return 30*bell(d-2.5,1)-29*bell(d-5.2,1)-37*bell(d,1.55);
}
function stud(c,x,y,r=2.6) {
    const d=hypot(x,y);
    if(d>r+1) return c;
    if(d>r) return 0x402414;
    return light(brass,93*bell(hypot(x+r*0.34,y+r*0.43),r*0.46)-38*(x+y)/r-35*(d/r)**3);
}
function cloth(c,x,y,f) {
    return light(c,10*grain(x,y,f)+2.2*sin(2.1*x+1.45*y)+1.7*sin(2.2*y-1.4*x));
}
function marble(x,y,base,f) {
    const cloud=f.noise(x/18,y/17)-0.5;
    const seam=sin((x+y*0.67)/10+cloud*3+0.53*f.noise(x/5,y/6));
    return light(base,37*cloud+13*grain(x,y,f)+23*bell(seam-0.56,0.09)-12*bell(seam-0.4,0.18));
}

// Narrow turned supports follow the original diagonal projection. The
// taper varies along the leg without moving the point touching the floor.
function leg(x,y,sx,sy,length,r,c,f) {
    const z=(x-sx+y-sy)*0.5, across=(x-sx-y+sy)*0.7071;
    if(z<0||z>length) return -1;
    const bead=bell(z-0.35*length,2)+bell(z-length+3.8,2.1);
    const width=r*(0.89-0.23*z/length)+1.64*bead;
    const edge=width-abs(across);
    if(edge<0) return -1;
    if(edge<1.28 || z>length-1.2) return ink;
    return light(f.timber(c,z,across,7,0.7),23*bead-27*across/width-18*bell(edge,2.7)
        -21*bell(z-length+6.5,1)-15*bell(z-length*0.47,1.2));
}

const covers=[0x963f89,0xa91f2d,0xb3611f,0xaba32e,0x233f9a,0x487133,0x986337];
function bed(x,y,n,f) {
    // In this local view the head is always at the top. Frame 0 stays
    // on the ground while frame 3..16 is painted one lift above it.
    if(n===0 || n===2) {
        const cot=n===2, w=cot?96:104,h=cot?156:163;
        const z=max(0,x-w,y-h),u=x-z,v=y-z;
        const d=box(u,v,w,h,4.8);
        if(!z && d>0) {
            if(cot) {
                const a=mod(u+v,12),b=mod(u-v,12);
                const rope=sin((a+(floor((u-v)/12)%2)*6)*0.53);
                const c=cloth(0xbd8c5d,u,v,f);
                return d<4 ? f.timber(0x733a19,u,v,6) :
                    light(c,12*rope+7*sin(b*1.05)-23*bell(b-2,1.2)-31*bell(d-3,2));
            }
            const dx=mod(u-4,32)-16,dy=mod(v-44,32)-16;
            const r=hypot(dx,dy);
            const tuft=(v>44&&v<140)?bell(r,7.1):0;
            let c=cloth(0xdbd7b8,u,v,f);
            c=light(c,-41*tuft+13*tuft*cos((dx+dy)*0.68)+7*sin(0.13*v)
                -52*bell(d,4.2)-23*bell(v-37,5.4));
            if(v<42) {
                const a=mod(u,52);
                const p=box(a-1.7,v-1.6,48.5,35.4,6.2);
                if(p>=0) {
                    const crease=cos(a*0.59+v*0.28)+sin(v*0.39-a*0.24);
                    return light(cloth(0xece2ca,a,v,f),-54*bell(p,4)+15*bell(p-2.1,0.8)
                        +10*crease*bell(p-4,5.2)+5*sin(v*0.17));
                }
            }
            return d<1.45 ? ink : c;
        }
        if(z>0 && z<=7 && min(u,v)>1) return light(f.timber(0x73411e,u+v,z,5),-6*z+10);
        const a=leg(x,y,8,h-3,18,6,0x74401d,f);
        if(a>=0) return a;
        const b=leg(x,y,w-4,9,18,6,0x74401d,f);
        return b>=0?b:leg(x,y,w-5,h-4,18,6,0x74401d,f);
    }
    const folded=n%2===0, family=floor((n-3)/2);
    // Lift and anchor of the turned cover leave 48 pixels of mattress clear.
    const v=y+(folded?48:0),u=x;
    // The top and both hanging edges must meet before displacing the
    // outer hem, otherwise small gaps expose the white mattress below.
    const z=max(0,u-103,v-161);
    const a=u-z,b=v-z;
    const hem=1.25*sin((a+b)*0.22)+1.65*sin(0.14*(a+b)+family);
    let edge=min(a,b,16.5-z+hem*0.74);
    if(a<5 && b<5) edge=min(edge,5-hypot(5-a,5-b));
    const turn=b-46-0.48*a-7*sin(a/15);
    if(folded) edge=min(edge,turn+3);
    if(edge<0) return -1;
    if(edge<1.24) return ink;
    const t=b+0.84*sin(a/11);
    const drift=a+1.5*sin(t*0.088+a*0.031)+0.65*sin(t*0.14);
    const q=mod(drift+0.4*t,26)-13,k=mod(drift-0.4*t,26)-13;
    const valley=abs(a-53-10*sin(t*0.054));
    const fold=0.4+0.6*bell(t-126,28);
    let shade=fold*(6.3*sin(drift*0.26)+4.1*cos(drift*0.49)-19*bell(valley,4.3))
        +7.4*sin(0.081*t+0.06*a)+2.2*cos(t*0.25);
    const wrinkle=a-25-0.44*(t-63)-5*sin(t/17+family);
    shade+=(13*bell(wrinkle+3,3)-23*bell(wrinkle,2.4))*bell(t-66,26);
    shade+=(-23*bell(a-84+0.42*(t-128),3.2)+9*bell(a-80+0.42*(t-128),4))*bell(t-140,28);
    let c=covers[family];
    if(family===5 || family===6) {
        const warp=mod(drift,23),weft=mod(t,24);
        if(warp<7 || weft<7) c=mix(c,family===5?0xc28427:0x562d1c,0.64);
        if(abs(warp-4)<0.85 || abs(weft-4)<0.85) c=mix(c,0xf7c776,0.57);
        if(warp<1.6 || weft<1.6) shade-=21;
    } else {
        // Soft quilting in the dye colour, with a double stitched hem.
        shade+=4.5*cos(q*0.2416)+4.5*cos(k*0.2416)-6*bell(abs(q)-12,1.2)-6*bell(abs(k)-12,1.2);
    }
    const seam=folded ? turn : t-37;
    if(seam<0 || (folded && seam<12)) {
        if(folded) c=mix(0xe5cdab,c,0.22);
        else {
            const p=box(a-2,t-1.8,99,33.8,5.2);
            shade+=10-29*bell(p,4.1)+14*bell(p-2,1.2);
        }
    }
    const line=folded?seam-11:seam;
    const trim=min(a-6,97-a,153-b,abs(line)-4);
    if(abs(trim)<0.77 || (abs(trim-2.25)<0.61 && mod(a+b,4)<2.4))
        c=mix(c,0xf7cc86,family===5?0.41:0.6);
    if(family<5 && !folded && t>20 && t<29) {
        const leaf=abs(mod(a-2.5,14)-7)+abs(t-24.5);
        if(abs(leaf-3.1)<0.97 && a>14 && a<89) c=mix(c,0xffdd97,0.62);
    }
    shade+=23*bell(line+1.9,2.1)-35*bell(line-1,2.2)-25*bell(edge,4);
    if(folded) shade+=19*sin(turn*0.45)*bell(turn-7,16);
    shade+=11*bell(min(103-u,161-v)-3.6,2.1)-24*bell(edge,2.7);
    if(z>0) shade+=(-32-z+8*cos((a+b)*0.34))*clamp(z*0.46);
    return light(cloth(c,u,v,f),shade);
}

// Item 873 groups four facings of each design. Exult projects a vertical
// post down and to the right. Draw the near rail last so the seat and legs
// can be seen through the back of an open chair.
function chair(x,y,n,f) {
    const style=n>>2,reverse=n%4===0||n%4===3;
    // SI adds ivory upholstery with gold piping in the final four slots.
    const wood=[0x91542d,0x75401d,0x78431f,0x46251a,0x75401d,0x83542e,0x6c341c,0x67412a][style];
    const dye=[0,0xa9242c,0x233d98,0x88401d,0x832c6a,0x956632,0x891b24,0xc3b9a7][style];
    const upholstered=style!==0 && style!==5;
    const back=style===3 ? 4 : 0;
    function seat(a,b,w,h) {
        const edge=box(a,b,w,h,3.5);
        if(edge<0) return -1;
        if(edge<1.65) return ink;
        if(!style) {
            const q=mod(a,w/4);
            return light(f.timber(0x996137,b,a,19+floor(a*4/w)),
                moulding(edge)*0.48-36*bell(q-1,0.83)+14*bell(q-2.4,0.68));
        }
        const dx=a-w/2,dy=b-h/2;
        const d=hypot(dx,dy);
        if(style===5) {
            if(d<w*0.2) return d<w*0.16 ? 0x21150d : 0x56331f;
            return light(f.timber(0xa6733a,a,b,54),moulding(edge)+23*bell(d-w*0.24,1));
        }
        let c=cloth(dye,a,b,f);
        if(abs(edge-4.4)<1.08) c=0xd2a154;
        if(style===6 || style===3) {
            const tuft=hypot(mod(a,14)-7,mod(b,14)-7);
            c=light(c,-25*bell(tuft,2.5)+9*bell(tuft-3,2));
        }
        return light(c,12-49*bell(edge,3.3)-13*bell(a,8)-16*bell(b,7));
    }
    function rail(along,across,width) {
        const d=width-abs(across);
        if(d<0) return -1;
        if(d<1.33) return ink;
        return light(f.timber(wood,along,across,23),22*bell(across+1.8,2.2)-20*bell(d,1.7));
    }
    if(reverse) {
        const z=y-back, a=x-z;
        const wide=style===6 ? 50 : 45;
        // Top rail, two side posts and the carved central splat.
        if(z>=0 && z<52) {
            const post=rail(z,a-(a<wide/2?6:wide-5),5.65+bell(z-10,2));
            if(z<11 && a>=0 && a<wide) {
                const cap=rail(a,z-5.3,5.3);
                return cap<0 ? ink : stud(cap,min(a,wide-a)-5,z-5,1.65);
            }
            if(post>=0) {
                const tip=z+0.48*(a-(a<wide/2?6:wide-5));
                if(tip<49) return tip>47?ink:light(post,19*bell(tip-44,1.3)-22*bell(tip-42,1));
            }
            if(a>6 && a<wide-5) {
                if(z>=32 && z<=39) return rail(a,z-35.5,3.65);
                if(z<32) {
                    const dx=a-wide/2;
                    if(upholstered) {
                        const trim=min(a-6,wide-5-a,z-10,32-z);
                        return light(f.timber(wood,a,z,47),moulding(trim)*0.7+8*cos(a*0.38));
                    }
                    if(abs(dx)<4+4*bell(z-21,4)) return rail(z,dx,4+4*bell(z-21,4));
                }
            }
        }
        const top=seat(x-34,y-back-1,40,34);
        if(top>=0) return top;
        const foot=leg(x,y,71,4+back,18,4.6,wood,f);
        if(foot>=0) return foot;
        return leg(x,y,70,32+back,18,4.8,wood,f);
    }
    const a=x-30, b=y-28;
    const rise=style===3?5:0;
    let result=leg(x,y,31,67,23,4.6,wood,f);
    if(result<0) result=leg(x,y,62,67,20,4.7,wood,f);
    if(result<0) result=leg(x,y,63,31,17,4.5,wood,f);
    const z=max(0,a-36,b-42);
    if(z>0 && z<6 && min(a,b)>=z) result=light(wood,-8*z);
    const cushion=seat(a,b,36,42);
    if(cushion>=0) result=cushion;
    const height=x-rise, t=y-height;
    if(height>=0 && height<=36 && t>=0 && t<=42) {
        if(height<=8) {
            const c=rail(t,height-4.2,4.3);
            if(c>=0) return stud(c,min(t,42-t)-5,height-4.2,1.6);
        }
        const post=rail(height,t-(t<21?5:37),5.1);
        if(post>=0) return post;
        if(t>5 && t<37 && height>6) {
            if(upholstered) return seat(height-4,t-4,34,34);
            if(style===5 || height<14 || height>29 || abs(t-21)<5) {
                const v=min(t-5,37-t,height-6,36-height);
                return light(f.timber(wood,t,height,25),moulding(v)*0.65);
            }
        }
    }
    return result;
}

// The assembled counter has no dividing line at shared edges. Frame 9
// joins 6 and 12 in the tavern. End pieces and corner pieces expose
// different combinations of the top, front and right hand return.
function counter(x,y,n,f) {
    const left=n!==1 && n!==2, right=n!==1;
    const top=n!==9 && n!==12, bottom=n!==6 && n!==9;
    const z=max(0,x-64,y-64),u=x-z,v=y-z;
    // Test the projected face, not the sprite row. Its lower triangle
    // interlocks with the next section at every depth of the return.
    if(min(u,v)<0 || z>=32 || (x>y ? x>=64&&!right : y>=64&&!bottom)) return -1;
    if(z>0) {
        const t=x>y?v:u, d=min(t,64-t,z,32-z);
        return light(f.timber(0x80512e,t,z,18),moulding(d)-23*bell(z,7)-17*(y>=x));
    }
    const d=min(left?u:96,right?64-u:96,top?v:96,bottom?64-v:96);
    if(d<1.68) return ink;
    if(d<10) return light(f.timber(0x956034,u+v,d,11),moulding(d));
    return light(f.timber(0x792e16,u,v,54,0.66),-25*bell(d-10,2)+12*bell(d-12,1));
}

// The same top can be a writing surface, an inlaid dining table or a
// rough workbench. Coordinates are measured before the diagonal return.
function tableTop(x,y,w,h,id,n,f) {
    const round=id===633 && (n===2 || n===4);
    const clothTop=id===633 && n===3;
    const d=round?min(w,h)*0.5-hypot(x-w*0.5,y-h*0.5):box(x,y,w,h,clothTop?22:5);
    if(d<0) return -1;
    if(d<1.8) return ink;
    const a=min(x,w-x),b=min(y,h-y);
    if(clothTop) {
        const u=x+2*sin(y*0.07),v=y+sin(x*0.13);
        const band=(mod(u,15)<7.5)+(mod(v,15)<7.5);
        return light(cloth([0xe6d7bc,0xc98272,0xad2c31][band],u,v,f),-32*bell(d,6));
    }
    if(round) {
        let c=n===2 ? marble(x,y,0x778752,f) : f.timber(0x8d5123,x+y,x-y,29);
        if(d<6.3) c=n===2 ? 0x735030 : 0xcfaa68;
        return light(c,moulding(d));
    }
    const rustic=(id===890 && n%2===1) || (id===633 && n===1) || id===1000 && !n;
    if(rustic) {
        const boards=id===633 ? 3 : 4;
        const ply=floor(y/h*boards),v=mod(y,h/boards);
        const gray=id===890 && n===3;
        const base=gray?0x645c58:id===1000?0x935d25:0x865329;
        let c=f.timber(base,x,y,ply+14,1.27);
        c=light(c,8*sin(5*ply)-38*bell(v-1,1.13)+18*bell(v-3,1.2)-31*bell(d,2));
        return f.pin(c,a-6,min(v,h/boards-v)-5,1.25);
    }
    if(id===1000 && n===2) return light(marble(x,y,0xb6aaa1,f),moulding(d));
    const writing=id===407;
    const inset=writing?13:id===633?17:10;
    const solid=id===1001 || id===1003 || id===1018;
    const trim=solid?0x754a33:writing?0x925b2c:0x945123;
    if(d<inset || solid) {
        let c=f.timber(trim,a<b?y:x,d,6,0.88);
        if(!solid && abs(d-inset+2.4)<0.96) c=brass;
        if(solid) c=f.timber(trim,x,y,32,0.78);
        return light(c,moulding(d)-18*bell(d-inset+0.1,1.2)+(solid?0:7));
    }
    const dx=a-inset,dy=b-inset;
    if(writing) {
        const patina=f.noise(x/12,y/12)-0.5;
        let c=light(0x235431,patina*18+13*grain(x,y,f)-32*bell(d-inset,3.3));
        if(abs(d-inset-4)<0.65 || abs(d-inset-6)<0.47) c=0xbc9450;
        return stud(c,dx-6,dy-6,2.52);
    }
    const dyed=id===633 || (id===890 && n===2);
    const u=x-w/2,v=y-h/2;
    const weave=mod(u+v,21),weft=mod(u-v,21);
    let c;
    if(dyed) {
        const dye=n===5?0x253f8c:0x8d2023;
        c=cloth(dye,x,y,f);
        const line=min(weave,weft,21-weave,21-weft);
        c=light(c,9*sin((u+v)*0.3)+8*cos((u-v)*0.3)-16*bell(line,1.1));
        if((abs(dx-4)<0.7 || abs(dy-4)<0.7) || (id===633 &&
            abs(abs(u)+abs(v)-9)<1.25)) c=mix(c,brass,0.92);
    } else {
        const check=mod(floor(x/11)+floor(y/11),2);
        c=f.timber(check?0x75401c:0x875126,check?x:y,check?y:x,22,0.68);
        if(abs(d-inset-3.2)<0.82) c=0xc48339;
    }
    return stud(light(c,-28*bell(d-inset,2.5)),dx-4,dy-4,2);
}

function drawer(u,z,w,h,c,f) {
    const d=box(u-2,z-0.7,w-4,h-1.4,1.75);
    if(d<0) return 0x311b12;
    const x=min(u,w-u),y=z-h/2;
    let face=light(f.timber(c,u,z,63,0.87),moulding(d)*0.72-18*bell(z-h,2));
    if(w>64) {
        const lock=hypot(u-w/2,y);
        if(lock<3) return lock<1.45 ? ink : brass;
    }
    const dx=w>64 ? x-w*0.14 : u-w/2;
    if(abs(dx)<6 && abs(y)<3.1) face=0x50301a;
    return stud(face,dx,y,2.8);
}
function cabinet(x,y,id,n,f) {
    const night=id===406, desk=id===407;
    const w=night?32:desk?152:id===679?128:160;
    const h=night?32:desk?96:id===679?40:32;
    const depth=night?32:desk?28:44;
    const z=max(0,x-w,y-h),u=x-z,v=y-z;
    if(z<=0) {
        if(desk) return tableTop(x,y,w,h,id,n,f);
        const d=box(u,v,w,h,3);
        if(d<0) return -1;
        if(d<1.4) return ink;
        const grain=f.timber(0x905632,u,v,9);
        return light(grain,moulding(d)+10*bell(d-7,0.96));
    }
    if(z>depth || min(u,v)<0) return -1;
    const side=x-w>y-h, t=side?v:u,span=side?h:w;
    if(min(t,span-t,depth-z)<1.7) return ink;
    if(z<5) return light(f.timber(0x7b4220,t,z,4),moulding(z)-8);
    if(desk && !side) {
        const end=min(t,span-t);
        if(end>38) return z<11 ? 0x472716 : -1;
        if(!n) return drawer(end,z-5,38,22,0x835126,f);
    }
    if(night && side===(n===0)) return drawer(t,mod(z-5,13.5),span,13.5,0x855032,f);
    if(!night && !desk && !side) return drawer(t,mod(z-5,13),span,13,0x814628,f);
    const edge=min(t,span-t,z-5,depth-z);
    return light(f.timber(0x68371c,t,z,14),moulding(edge)-10*side);
}
function shelf(x,y,n,f) {
    const w=151;
    if(x>w && abs(y-19-x+w)<4 && x<w+15) return light(n===0 ? brass : 0x664328,8*cos(y));
    const d=box(x,y,w,39,4);
    if(d<0) return -1;
    if(d<1.5) return ink;
    const c=n<2 ? marble(x,y,n===0?0x788753:0xa49586,f)
        :f.timber(n===2?0x75421d:0x87532b,x,y,n*11);
    const face=light(c,moulding(d)*0.83-31*clamp((y-31)/4));
    if(n===3) return f.pin(face,min(x,w-x)-8,19-y,1.4);
    return face;
}

function table(x,y,w,h,id,n,f) {
    const round=id===633 && (n===2 || n===4);
    const z=max(0,x-w,y-h),u=x-z,v=y-z;
    const top=tableTop(x,y,w,h,id,n,f);
    if(top>=0) return top;
    const gray=id===890 && n===3;
    const c=gray?0x4c4341:0x693918;
    if(!round && z>0 && z<=9 && min(u,v)>1) {
        const t=x>w?v:u;
        return light(f.timber(c,t,z,6),moulding(z)-9);
    }
    if(round) {
        const s=hypot(x-w/2-4,y-h/2-4);
        if(s<w/2 && x+y>w) return light(c,16*cos(s*0.83)-15);
        // Start each foot under the disc, leaving open space between
        // the three legs. The rectangular tops use corner posts instead.
        const a=leg(x,y,w*0.88,h*0.29,35,8,c,f);
        if(a>=0) return a;
        const b=leg(x,y,w*0.29,h*0.88,35,8,c,f);
        return b>=0 ? b : leg(x,y,w*0.81,h*0.81,42,8,c,f);
    }
    for(const [sx,sy] of [[w-6,h-6],[8,h-6],[w-6,8]]) {
        const a=leg(x,y,sx,sy,32,7.8,c,f);
        if(a>=0) return a;
    }
    return -1;
}

// Original masks are essential for the puzzle-piece joins of the pews,
// polished slabs, stone bed carving and the projecting counter corners.
function carved(source,palette,id,n,f) {
    const sample=f.surface(source,palette);
    const rock=(id===897 && (n<2 || (n>=6 && n<=9))) ||
        ((id===696 || id===1011) && n===1);
    const glass=id===964 || id===333 || id===1002;
    return (i,j)=>{
        // The source surface expects 4x display coordinates, including
        // at shared edges between sections of a longer table.
        const x=(i+.5)*.5,y=(j+.5)*.5;
        const s=sample(x,y);
        if(!s) return -1;
        const {lum,color,edge,slope}=s;
        const shade=-24*edge+0.23*slope+10*grain(x,y,f);
        if(lum<15) return mix(ink,color,0.48);
        if(rock) return light(mix(marble(x,y,0x908073,f),color,0.68),shade+0.22*(lum-117));
        if(glass && abs((color>>16)-(color&255))<12) {
            const reflection=sin((x+y)*0.057+0.6*f.noise(x/47,y/47));
            return light(mix(0x424346,color,0.42),shade*0.42+23*max(0,reflection)**8
                +7*reflection+13*bell(reflection-0.83,0.045));
        }
        const vertical=id===697 ? n<2 : id===897 && [4,5,12,13].includes(n);
        const a=vertical?y:x, b=vertical?x:y;
        const wood=mix(0x905329,color,0.67);
        return light(f.timber(wood,a,b,id%87,0.85),shade-11*bell(lum-30,15));
    };
}

export function furniture(source,id,n,palette,f) {
    const bedding=id===696 || id===1011;
    if(id===897 || id===697 || id===333 || id===964 || id===1002 || (bedding && n===1)
        || (id===847 && ![0,1,2,6,9,12].includes(n)))
        return carved(source,palette,id,n,f);
    const flip=id===696 || id===283 || id===679 || id===858 || id===971
        || (id===873 && (n%4===2 || n%4===3));
    const width=(flip?source.h:source.w)*4;
    const height=(flip?source.w:source.h)*4;
    return (i,j)=>{
        const x=((flip?j:i)+0.5)*0.5, y=((flip?i:j)+0.5)*0.5;
        if(bedding) {
            if(n===17) {
                const d=box(x,y,width,height,5);
                if(d<0) return -1;
                const check=(mod(x,14)<7)+(mod(y,14)<7);
                return light(cloth([0x69411d,0x985722,0x916732][check],x,y,f),moulding(d));
            }
            return bed(x,y,n,f);
        }
        if(id===873) return chair(x,y,n,f);
        if(id===847) return counter(x,y,n,f);
        if(id===919 || id===858) return shelf(x,y,n,f);
        if(id===407 || id===283 || id===406 || id===416 || id===679)
            return cabinet(x,y,id===283?407:id,n,f);
        return table(x,y,width-30,height-30,id===971?890:id,n,f);
    };
}
