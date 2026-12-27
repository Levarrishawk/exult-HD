// SPDX-License-Identifier: GPL-2.0-or-later
// Kissme's wings are part of the original frame, as are the separate
// stars and the blue aura. Keep those keyed to the archive coordinates.
import {light,mix} from './portraits.mjs';
import {surface,clamp,noise,oval} from './husbandry.mjs';
import {human,hairColor} from './cove-minoc.mjs';

const {sin,cos,abs,exp,hypot}=Math;
const bell=(x,w)=>exp(-((x/w)**2));
const tone=([a,b,c],t)=>t<0.5?mix(a,b,t*2):mix(b,c,2*t-1);
const amber=[0x421a09,0xb95a11,0xffc45c],skin=[0x572216,0xd58041,0xffddb0];
const m={skin,hair:amber,iris:0x2997c5,width:0.99,height:0.99,short:true,smile:true,
    lip:0xbf463a,part:2.6,wave:0.85,long:true};
const front=new Map([[16,[8.81,33.67]],[17,[6.3,33.86]],[18,[9.71,33.28]],[19,[8.76,33.19]],
    [23,[18.33,33.89]],[24,[22.53,34.48]],[25,[25.68,29.22]]]);

function face(u,v){
    const x=u*4.11,y=v*4.11+26;
    if(y>17&&y<26.25+0.84*sin(1.05*x)&&abs(x)<11)
        return light(hairColor(m,x,y,false),19*cos(2.86*x+0.4*y));
    let c=human(151,x,y,false,m);
    if(c<0)return c;
    const eye=oval(x+4.73,y-30.32,1.17,0.98);
    c=mix(c,0x168abb,1.16*eye);
    return light(c,201*oval(x+5.12,y-30,0.5,0.51)+13*oval(x+3.64,y-33.9,2.26,1.44));
}

function wing(p,x,y){
    const lightness=p.mat===8?0.56:p.mat===3?0.68+0.047*(76-p.shade):0.16+0.092*(131-p.shade);
    const gleam=noise(0.34*x+0.24*y,0.41*y);
    const iridescence=0.16*sin(0.62*x-0.28*y)+0.17*gleam;
    const texture=12*(noise(4.76*x,4.86*y)-0.48);
    const tint=mix(0x9279da,0x8bbbea,0.47+iridescence);
    const t=lightness+0.25*iridescence-0.13*p.boundary+0.048*p.slope;
    let c=tone([0x1a192b,tint,0xf9efff],t);
    // A narrow ridge follows each old vein where it meets a light cell.
    const ridge=bell(p.boundary-0.37,0.22);
    const veins=bell(sin(0.94*x+0.23*y+0.4*sin(y*0.42)),0.17);
    c=light(c,texture+31*ridge-20*bell(p.boundary-0.93,0.17)+12*sin(1.38*x+0.93*y)
        +veins*(p.mat===4?34:-35));
    return mix(c,0x141225,0.88*p.edge);
}

export function kissme(src,n,palette){
    const pos=front.get(n);
    const classify=k=>k===0?1:k===15?2:k>=224?9:
        k>=73&&k<=82||k===59||k===198?3:k>=123&&k<=133?4:
        k===12||k>=39&&k<=46?5:k>=32&&k<=38?6:k>=178&&k<192?7:8;
    const sample=surface(src,classify,k=>classify(k)===8?76:k);
    return (i,j,index)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const p=sample(i,j);
        if(!p)return -1;
        // Keep the aura indexed but round its contour along with the wings.
        if(p.mat===9){
            const slot=index===228||index===231?index:p.shade<229.5?228:231;
            return {slot,color:palette.readUIntBE(slot*3,3)};
        }
        let u=0,v=0;
        if(pos){
            const dx=x-pos[0],dy=y-pos[1];
            u=0.783*dx-0.622*dy;v=0.622*dx+0.783*dy;
            if(abs(u)<4.06&&v> -3.68&&v<4.38){
                const c=face(u,v);
                if(c>=0&&p.mat!==2&&p.mat!==9)return c;
            }
        }
        if(p.mat===2)return 0xfffafa;
        if(p.mat===3||p.mat===4||p.mat===8){
            if(p.mat!==4&&p.boundary<0.67&&(i&1)&&(j&1))return -1;
            return wing(p,x,y);
        }
        if(p.mat===1)return 0x21151b;
        const strand=x+0.52*sin(1.41*y+0.49*x)+0.21*cos(2.52*y+0.73*x);
        const grain=0.071*sin(6.15*strand)+0.044*sin(8.38*strand+1.01*y);
        let c;
        if(p.mat===5){
            const shine=0.27*bell(noise(x*0.26,y*0.38)-0.69,0.25);
            c=tone(amber,0.13+0.066*(45-p.shade)+shine+grain-0.091*p.slope);
        }else{
            const t=p.mat===6?0.38+0.092*(38-p.shade):0.18+0.079*(188-p.shade);
            c=tone(skin,t-0.16*p.slope-0.14*p.boundary);
            // Short golden tunic with a scalloped edge. Match the original
            // amber range and retain the gesture of both arms.
            if(pos&&v>3.5&&v<12.74+0.48*cos(3.4*u)&&abs(u)<3.14+0.12*(v-7.9)){
                const hem=v-12.07-0.47*cos(3.4*u);
                c=tone(amber,t+0.11*cos(3.49*u+0.71*sin(v))-0.16*bell(v-8.17,0.44));
                c=light(c,54*bell(hem,0.18)+32*bell(v-8.58,0.2));
            }
        }
        return mix(c,0x231321,0.82*p.edge);
    };
}
