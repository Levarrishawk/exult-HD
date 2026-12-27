// SPDX-License-Identifier: GPL-2.0-or-later
import {mix,light} from './portraits.mjs';
import {relief} from './relief.mjs';

const seq=(count,start=0)=>Array.from({length:count},(_,i)=>start+i);
export const miscFrames=new Map([
    [198,seq(4)],[231,seq(32)],[233,seq(2)],[249,seq(3)],[269,seq(3,13)],
    [292,seq(8,16)],[311,seq(14)],[312,[0]],[329,seq(16)],[336,[16]],[338,[16]],
    [363,[0]],[364,[0]],[379,[1,2,4,5,6,7,9,10]],[409,seq(14)],[440,seq(8)],
    [581,seq(24)],[730,seq(3)],[742,seq(2)],[769,seq(2)],[772,[0]],[793,seq(9)],
    [795,[0]],[822,seq(3)],[823,seq(4)],[827,seq(4)],[837,seq(16)],[848,seq(7,3)],
    [850,seq(7)],[860,[0]],[947,[0]],[987,seq(5)],[992,seq(5)],[997,seq(16)],
    [998,[6,7]],[1010,seq(4)],[1013,seq(5)],[1021,seq(8)]
]);
// The red registration blocks between the two stocks are literal single-ink assets.
export const seatMarker=(id,n)=>id===292&&n>=16&&n<=23&&n!==18&&n!==22;
export function miscSurface(id,n){
    if(id===269||seatMarker(id,n))return;
    if(id===440||id===198)return 'spirit';
    if(id===1021||id===1010)return 'glass';
    if(id===338)return 'lit';
    return 'solid';
}

const {abs,cos,exp,floor,hypot,max,min,sin,sqrt}=Math;
const sat=x=>min(1,max(0,x));
const bell=(x,w)=>exp(-(x*x)/(w*w));
const repeat=(x,p)=>x-p*Math.round(x/p);
function bead(c,x,y,r){
    const d=hypot(x,y)/r;
    if(d>1.3)return c;
    const lens=light(0x25160d,31*bell(d-.81,.15)+188*bell(hypot(x/r+.28,y/r+.35),.27));
    return mix(c,lens,sat(5*(1.26-d)));
}

// Fit the painted surface in board coordinates. Both orientations share the
// same eight stages, including the unpainted linen and first blue wash.
function easel(x,y,n,c,noise,timber,pin){
    if(n>=8)[x,y]=[y,x];
    const stage=n&7, u=(x-2.25-.36*(y-3))/10.9, v=(y-3)/8;
    const edge=min(u,1-u,v,1-v);
    if(edge<0){
        const rail=y<14||y>21&&y<23;
        const t=rail?x:y, s=rail?y:x-(y>14?.64:.35)*y;
        const trim=pin(timber(c,t*4,s*4,10,.85),(x-10.7)*4,(y-12.52)*4,1.35);
        return light(trim,26*bell(y-12.13,.17)-30*bell(y-13.46,.21)+26*bell(edge+.035,.019));
    }
    const weave=5*sin(31*x)+4*cos(26*y)+17*(noise(x*5,y*6)-.5);
    let paint=light(0xedd5be,-14*v);
    // Keep the sky above the roof when the stand faces the other wall.
    const a=(n<8?u:1-v)+.017*sin(32*v),b=(n<8?v:u)+.018*sin(29*u);
    if(stage&&min(a+.025*stage,b+.04*stage,1.06-a,1.05-b)>.19-.041*stage){
        paint=mix(0x797aca,0xdbdaea,b*1.6);
        const ridge=.58-.22*abs(sin(a*7.7+.2));
        if(b>ridge)paint=mix(0x8180a6,0xcac1b0,sat((b-ridge)*4));
        if(stage>1&&hypot(a-.6,b-.39)<.165)paint=0xf6867e;
        if(stage>2&&b>.68+.06*sin(7*a))
            paint=mix(0x577e3b,0xb8d95b,.47+.28*sin(32*a+21*b)+.28*cos(47*b));
        if(stage>3&&b>.54&&abs(a-.48)<.19&&b<.78)paint=a<.55?0xe9baa5:0xa46359;
        if(stage>4&&b<.57&&b>.36+abs(a-.48)*.82)paint=b<.525?0xbd3732:0x65222c;
        if(stage>5&&b>.61&&b<.79&&abs(a-.46)<.048)paint=0x492c32;
        if(stage===7){
            if(abs(a-.2)<.017&&b>.34&&b<.82)paint=0x4f3525;
            if(hypot((a-.2)*1.3,b-.37)<.2)paint=mix(0x344735,0x889855,noise(x*3,y*2));
            if(hypot(a-.76,b-.22)<.08)paint=0xffdfac;
        }
    }
    return light(paint,weave-60*bell(edge,.04)-14*u+10*sin(38*b+5*a));
}

const rockEye=[[25.5,5.5],[26.5,5.5],[26.5,5.5],[22.5,5.5],[16.5,3.5]];
function horse(x,y,n,c,s,timber){
    const [a,b]=rockEye[n],dx=x-a,dy=y-b;
    const tilt=[0,.36,.62,-.39,-.73][n];
    const t=dx*cos(tilt)+dy*sin(tilt),v=dy*cos(tilt)-dx*sin(tilt);
    const enamel=s.lum>120&&abs((s.color>>16)-(s.color&255))<33;
    let color=timber(c,t*4,v*4,92,enamel?.24:.65);
    if(enamel)color=mix(color,0xfff4cc,.24*bell(v+.7,.6));
    if(t<0&&t>-4&&v<3.3)color=light(color,16*sin(9*t+2*v));
    if(t>3.7)color=mix(color,0x422319,bell(hypot(t-4.55,v-.05),.38));
    return bead(color,dx,dy,.57);
}

// The bedding and the occupant rock together. Keep a sleeping profile
// in the original three-pixel patch of skin at the head of the cot.
function sleeper(color,x,y){
    const r=hypot(x/1.82,y/2.01);
    if(r>1.23)return color;
    let flesh=light(0xda9268,38*bell(r,.74)-18*x-14*y-32*bell(r-1,.18));
    flesh=mix(flesh,0xcc6d4e,.48*bell(hypot(x-.36,y-.86),.55));
    const eyelid=hypot(.82*(y+.5),2.1*(x+.39-.24*cos(3*y)));
    flesh=mix(flesh,0x673423,.91*bell(eyelid,.316));
    flesh=mix(flesh,0x934327,.72*bell(hypot(x-.76,y+.07),.27));
    return mix(color,flesh,sat((1.2-r)*4));
}
function cradle(x,y,n,c,s,timber,occupied){
    const dx=x-(n?6.5:5.5),dy=y-[14.5,14.5,12.5,15.5,17.5][n];
    const sweep=[0,.12,.32,-.12,-.32][n];
    const a=x-6+(y-15)*sweep,b=y-[15,16,15.6,14,14.4][n]-(x-15)*sweep;
    const across=abs(b)<5.8;
    if(s.lum>95&&abs((s.color>>16)-(s.color&255))<33){
        const pleat=a+.29*b+.47*sin(.96*b);
        c=light(mix(c,0xfff2d9,.22),7*cos(b*12)+12*cos(pleat*3)-16*bell(pleat-2,.26));
    }else{
        const u=across?a:b,v=across?b:a+.039*b*b;
        c=timber(mix(c,0xb15b1a,.11),4*u,4*v,57,.77);
        if(a>6.9&&a<11.55&&abs(b)<3.23){
            const step=min(a-6.9,11.55-a,3.23-abs(b));
            c=light(c,38*bell(step-.59,.16)-36*bell(step-.88,.19)
                +47*bell(abs(a-9.22)+abs(b)-1.43,.21));
        }
    }
    return occupied?sleeper(c,dx,dy):c;
}

function textile(x,y,c,noise){
    const dx=x*3,dy=y*3;
    const rib=(floor(dx)+floor(dy))&1?dx:dy;
    return light(c,7.6*sin(6.283*rib)+16*(noise(dx*2,dy*2)-.5)+4*sin(y*4+x*2));
}
function toy(x,y,n,c,noise){
    c=textile(x,y,c,noise);
    if(!n){
        c=bead(c,x-5.12,y-3.92,.62);
        return light(c,-38*bell(y-5.6+.24*sin(x),.14)*bell(x-3,2.3));
    }
    if(y<7.5)return light(c,22*cos(6*x+2*sin(1.5*y+x)));
    const smile=bell(y-10.28+.4*(x-7.28)**2,.14)*bell(x-7.28,1.24);
    return bead(light(c,-64*smile),abs(x-7.28)-1.73,y-8.67,.52);
}

// Wall mounts share subjects but the two axes have different cropping.
// Give the fur a direction around the muzzle and the antlers a harder edge.
function trophy(x,y,n,id,c,s,noise,timber,p){
    if(id===409)[x,y]=[y,x];
    let grain=0;
    if(n===0||n===1||n===11){
        const plate=n===0||n===11;
        grain=(plate?11:6)*sin(8*x+2*y+2*sin(1.8*y))
            +24*bell(s.slope-54,26)-14*bell(s.slope+43,25);
        if(n===11)grain+=9*cos(5*y+2*sin(x*3));
    }else if(y<4.6||n>=6&&y<6&&x>10){
        return timber(c,x*4,y*4,71,.83);
    }else{
        const t=x+.12*y+.63*sin(y*.59+x*.46);
        grain=14*(noise(t*4,y*1.7)-.5)+7*cos(10*t+1.8*sin(2*y+3*t));
        if(s.lum>139)grain+=18*bell(s.slope-36,22);
        if(n===3||n===4)c=bead(c,x-10.85,y-18.64,.69);
    }
    if(n===2||n===5){
        // Restore the tiny blue glass eye and nostril on the ram and ox.
        const ox=n===5,u=x-(ox?15.5:13.5),v=y-19;
        const iris=hypot(u+.26*v,v*1.4);
        if(iris<1.02){
            c=mix(0x231514,0x5778b1,bell(iris-.57,.24));
            return light(c,181*bell(hypot(u+.26,v+.27),.22));
        }
        const lip=x-(ox?18.45:15.52);
        c=mix(c,0x351d18,.94*bell(hypot(lip-.3*(y-23.4),y-23.4),.46));
        if(y<18&&p>0&&p<=14){
            const t=ox?x+.48*y:y+1.24*sin(x*1.1);
            const ridge=repeat(t,1.21);
            grain+=24*bell(ridge-.23,.16)-23*bell(ridge,.15);
        }
        if(y>17.65&&x>8&&x<14)grain+=9*sin(9*(x-.69*y)+2*sin(3*y));
    }
    if(n===11){
        const eye=hypot((abs(x-10)-3.55)*.85,(y-20.5)*1.55);
        if(eye<1.25)c=mix(0x2b3817,0x9adf52,bell(eye,.63));
        if(abs(abs(x-10)-3.55)<.14&&eye<.8)c=0x080907;
    }
    if(n===0){
        const wing=id===311?y<20&&x<19:x<18&&y<24;
        if(wing&&s.lum>29){
            const t=id===311?x-.73*y:x+.37*y;
            const rib=repeat(t+.64*sin(.49*y+.18*x),1.68);
            grain+=23*bell(rib-.3,.2)-33*bell(rib,.19);
        }
    }
    return light(c,grain-.26*s.slope);
}

function blinker(x,y,base){
    const a=x-4,b=y-4,r=hypot(a,b);
    if(r>3.96)return -1;
    const shine=bell(hypot(a-1.23,b+1.56),.42);
    if(r>3.18)return light(0x1b181a,37*bell(r-3.51,.19)*sat(.46-.18*(a+b))-16*bell(r-3.93,.19));
    const lens=mix(0x150e1a,base,.38+.62*sat(1-(r/3.32)**2));
    return light(lens,18*bell(r-2.89,.16)-6*b+136*shine+28*bell(hypot(a+1.1,b+1.5),.86));
}
function platform(x,y,c,s,small,noise){
    const a=abs(x-(small?15:28)),b=abs(y-(small?15:28));
    const r=max(a,b,(a+b)*.7071);
    const stone=(noise(x*2.9,y*2.9)-.5)*19+13*(noise(x*.55,y*.56)-.5);
    const ring=r-(small?11.25:23.3);
    let t=stone+24*bell(ring-.35,.21)-29*bell(ring,.23);
    if(small&&r<10.6){
        const d=min(a,b,abs(a-b)*.7071);
        t+=r<2?0:26*bell(d-.56,.21)-37*bell(d-.17,.24);
    }
    if(!small)t+=7*sin(x*.4+.5*sin(.79*y))+14*bell(s.slope-21,15);
    return light(mix(c,0xb3a79f,.08),t);
}

// The masks carry transform 254 only. Limit the number of covered
// subsamples and feather the perimeter without tinting the ground twice.
function pool(id,n){
    const cx=id===198&&n===3?14.5:31.25,cy=id===198&&n===2?14.5:31.25;
    // Keep a stable threshold field for the eight flicker frames. The
    // clipped pools share the radius of a full circle, even at the wall.
    return (i,j,p)=>{
        if(p!==254)return -1;
        const x=i>>1,y=j>>1;
        const r=hypot((x+.5)/4-cx,(y+.5)/4-cy);
        const q=sat(1-r/31.2), falloff=q*q*(3-2*q);
        const threshold=(52.982*((.06711056*x+.00583715*y)%1))%1;
        const amount=1.67*falloff;
        if((i&1)+2*(j&1)>=floor(amount+threshold))return -1;
        return mix(0xbb8c55,0xffdb99,.37+.58*falloff);
    };
}

// Leave the original 252–254 transform bands in charge of refraction.
// Only lay fine facet edges and the moving points of light over the glass.
function crystal({w,h,pixels},id,palette){
    const sparks=[];
    const get=(x,y)=>x<0||y<0||x>=w||y>=h?255:pixels[y*w+x];
    for(let k=0;k<pixels.length;k++)if(pixels[k]<240)sparks.push([k%w+.5,(k/w|0)+.5,pixels[k]]);
    return (i,j,p)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(id===1021){
            for(const [u,v,k] of sparks){
                const a=x-u,b=y-v,r=hypot(a,b);
                if(r<.66||max(abs(a),abs(b))<1.42&&min(abs(a),abs(b))<.13)
                    return light(palette.readUIntBE(k*3,3),58*bell(r,.42));
            }
            const t=min(36.5,max(12.5,(x+y)*.5));
            const rim=hypot(x-t,y-t);
            if(abs(rim-11.2)<.16)return light(0x948dbc,44*cos((x+y)*.31));
            if(abs(rim-10.66)<.12)return 0xe4dcff;
        }else if(p===254){
            const a=i>>3,b=j>>3;
            if((x-a<.23&&get(a-1,b)===253)||(y-b<.23&&get(a,b-1)===253))
                return light(0xffe4ad,24*sin(.6*(x-y)));
        }
        return -1;
    };
}

// Respect both the winding string and the openwork in the kite.
function kite(x,y,n,c,s){
    if(n>=2&&(x>12.8||y>12.8||x>9.4&&y>9.4))
        return light(0x34251e,24*bell(s.edge-.23,.32)-28*s.edge);
    const t=n?x+y-13:x-y;
    const seam=abs(t);
    return light(c,29*bell(seam,.29)-22*bell(seam-.5,.21)
        +8*cos(7*(x+y))+14*bell(x+y-13,.26));
}

function runner(x,y,p,noise){
    if(p===0)return light(0x130d0a,3*sin(y*7));
    const twist=sin((x+y)*6.28+.47*sin(3*(x-y)));
    if(p===5||p===7)return light(p===5?0xe1b448:0xa9751c,20*twist+9*sin((x-y)*3));
    const a=abs(repeat(x,8)),b=abs(repeat(y,8));
    const flower=min(hypot(a-1,b),hypot(a,b-1));
    const thread=14*bell(a+b-3.83,.28)+20*bell(flower-.45,.24);
    return light(p===26?0x88111a:0x25222a,thread+4*twist+12*(noise(x*3,y*3)-.5));
}

export function miscBrush(source,id,n,{noise,timber,pin,palette}){
    const {w,h,pixels}=source;
    if(id===198||id===440)return pool(id,n);
    if(id===1010||id===1021)return crystal(source,id,palette);
    const sample=relief(source,palette);
    // Keep the broad relief at the silhouette, restoring tight pigment
    // boundaries inside the carved and painted objects.
    const sharp=[292,311,409,742,837,860,987,992,997,1013].includes(id);
    const get=(x,y)=>x<0||y<0||x>=w||y>=h?255:pixels[y*w+x];
    function detail(x,y,base){
        const u=floor(x),v=floor(y);
        const ink=(a,b)=>get(a,b)===255?base:swatch(get(a,b));
        const across=b=>mix(ink(u,b),ink(u+1,b),x-u);
        return mix(across(v),across(v+1),y-v);
    }
    const swatch=p=>palette.readUIntBE(p*3,3);
    const bulb=id===231?swatch(pixels[4*w+4]):0;
    return (i,j,p)=>{
        const x=(i+.5)/8,y=(j+.5)/8;
        if(id===231)return blinker(x,y,bulb);
        if(id===850)return p===255?-1:runner(x,y,p,noise);
        // The octagonal pads use both upper cycling ramps for their
        // inset gems. Fire and smoke use only the lower two ramps.
        if(p>=224&&p<255){
            const a=x-floor(x)-.5,b=y-floor(y)-.5;
            const glow=id===848||id===338;
            const streak=x-(id===848?y:0)+.41*sin(.91*y+1.4*x)+.26*sin(y*1.74);
            const live=glow?abs(repeat(streak,1.68))<.24:hypot(a,b)<(id===233?.5:.265);
            if(live)return {slot:p,color:swatch(p)};
        }
        const s=sample(i,j);
        // The cutaway tiles are solid rectangles. Do not round the four
        // corner samples away as we do on objects with a silhouette.
        if(!s)return id===793?swatch(p):-1;
        const {slope,edge,lum}=s;
        const bevel=22*bell(slope-49,26)-18*bell(slope+51,32);
        const grit=noise(x*3.89,y*3.89)-.5;
        let c=light(s.color,bevel+.15*(lum-90)-39*edge+10*grit);
        if(sharp){
            const fine=detail(x-.5,y-.5,s.color);
            c=mix(c,light(fine,.18*(lum-93)),.62*(1-edge));
        }
        if(id===848||id===769||id===338)c=light(c,23*bell(lum-167,60));
        switch(id){
        case 837:return easel(x,y,n,c,noise,timber,pin);
        case 987:case 992:return cradle(x,y,n,c,s,timber,id===987);
        case 1013:return horse(x,y,n,c,s,timber);
        case 742:return toy(x,y,n,c,noise);
        case 730:{
            const u=n===1?y:x,v=n===1?x:y;
            return u<7?sleeper(c,u-5.25,v-4.32):light(c,9*cos(v*4+u*3));
        }
        case 311:case 409:return trophy(x,y,n,id,c,s,noise,timber,p);
        case 233:case 364:return platform(x,y,c,s,id===233,noise);
        case 329:return kite(x,y,n,c,s);
        case 793:{
            // Dirt descending to black at the edges of the cutaway.
            const grain=25*(noise(.65*x,.73*y)-.5)+25*grit+7*cos(2*y-x+3*noise(x,y));
            return light(s.color,sat(lum/34)*(grain-.45*slope));
        }
        case 312:case 363:{
            const u=id===312?x:y,v=id===312?y:x;
            const d=min(u,v,25-u,40-v),rib=repeat(v+1.8*sin(1.57*u),4);
            const seam=22*bell(d-1.65,.19)-36*bell(d-2,.19)+12*bell(rib,.36);
            return textile(u,v,light(c,seam+16*bell(d-3.42,1.22)),noise);
        }
        case 249:return textile(x,y,light(c,11*cos(2*x-y+3*noise(x*.5,y*.5))),noise);
        case 822:case 827:{
            const u=x*.83+y*.55,v=y*.83-x*.55;
            const crease=repeat(v+.6*sin(u*.77),2.84);
            return textile(u,v,light(c,11*bell(crease-.33,.26)-19*bell(crease,.21)),noise);
        }
        case 823:
            if(n>=2)return timber(c,(n===2?y:x)*4,(n===2?x:y)*4,51);
            if(p>0&&p<118&&hypot(x%1-.5,y%1-.5)<.52)return light(swatch(p),55*bell(hypot(x%1-.32,y%1-.26),.23));
            return light(c,13*sin(4*x+2*y));
        case 379:{
            const u=w>h?x:y,v=w>h?y:x;
            const board=timber(c,u*4,v*4,37);
            if(min(w,h)!==5)return board;
            return pin(board,4*(min(u,max(w,h)-u)-4.5),4*(v-2.45),1.04);
        }
        case 860:
            if(p>=139&&p<=147||p===0)return timber(c,4*x,(y<7?y:y-x)*4,54);
            return textile(x-y,x+y,light(c,9*sin(5*(x-y))),noise);
        case 292:case 795:
            if(p>=170&&p<=175||p>=24&&p<=28)return textile(x,y,c,noise);
            return light(c,17*grit+12*noise(x,y)-6+8*cos(x*.7+2*noise(x,y)));
        case 581:{
            if(n===7)return timber(c,y*4,x*4,79);
            const glint=bell(lum-118,67)*bell(slope-80,44);
            return light(mix(c,0x5d6c79,.15),58*glint-.23*slope);
        }
        case 772:return light(mix(c,0xda850e,.23),42*bell(y+.24*x-4.6,.32)+34*bell(lum-201,35));
        case 947:return light(c,64*bell(x-2.07,.21)*bell(y-3,2.4));
        case 998:
            if(n===7)return light(c,22*grit-35*edge+14*sin(x*3+y*4));
            return light(c,64*bell(hypot(x%1-.38,y%1-.34),.3));
        case 769:return light(c,14*cos(.6*x+2.4*y)+24*bell(slope-60,20));
        case 848:{
            const flare=sin(4*(x-y)+1.7*sin(x*.84)+noise(x,y));
            const glass=lum>30&&((s.color>>16)>(s.color&255)+31);
            return light(c,(glass?32*flare:15*cos(3*(x-y)))-slope*.2);
        }
        case 336:case 338:case 997:{
            if(p>=138&&p<=147)return timber(c,(x+y)*3,(x-y)*3,17);
            const shine=bell(slope-65,29)*bell(lum-128,66);
            return light(c,56*shine+7*cos(6*(x-y))-.19*slope);
        }
        default:throw Error('Missing object material '+id+' '+n);
        }
    };
}
