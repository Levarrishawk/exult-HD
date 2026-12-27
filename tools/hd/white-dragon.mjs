// SPDX-License-Identifier: GPL-2.0-or-later
// Castle of the White Dragon, the Bane chambers and the ruined forest road.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';

const {abs,cos,floor,min,round,sin}=Math;
const repeat=(x,p)=>x-p*round(x/p);
const cut=(d,w=.16)=>28*bell((d+.25)/w)-38*bell(d/w);
const tone=(t,lo,hi)=>Math.max(lo,min(hi,round(t)));

// The four triangles form a pale marble floor with dark diamond inlays.
// Work in quarter pixels so the diagonals meet at the tile corners.
function marble(n) {
    return (i,j)=>{
        const x=i&31,y=j&31;
        const d=[x-y,x+y-31,31-x-y,y-x][n-4];
        if(abs(d)<1)return 14;
        const fleck=grain(i,j)-.5;
        const vein=sin(.12*i-.17*j+2.7*noise(i/19,j/19)+.55*fleck);
        const depth=1.6*bell((vein-.86)/.12)+1.5*fleck+.8*sin(.32*i+.24*j);
        if(d>0)return tone(119.4+depth-(d<=2?1:0),118,122);
        return tone(143.4+depth+(d>=-2?1.7:0),141,147);
    };
}

// Shape 10 is called sand in TEXT.FLX. This bank is actually a gold
// border around a charcoal runner, including its mitred corners.
function border({pixels}) {
    const gold=(x,y)=>pixels[(y&7)*8+(x&7)]!==132;
    return (i,j,c)=>{
        if(c===132)return c;
        const x=(i>>2)&7,y=(j>>2)&7,u=i&3,v=j&3;
        const shine=+(u===0&&!gold(x-1,y)) + +(v===0&&!gold(x,y-1));
        const shade=+(u===3&&!gold(x+1,y)) + +(v===3&&!gold(x,y+1));
        return tone(8.5+.36*(c-8)+.75*sin(.8*(i+j))+.9*(grain(i,j)-.5)
            -2*shine+2*shade,6,11);
    };
}

export function dragonTile(src) {
    const {id,n}=src;
    if(id===24&&n>=4&&n<=7)return {tiles:8,sample:marble(n)};
    if(id===10&&n>=17&&n<=29)return {tiles:4,sample:border(src)};
    return null;
}

const ruins=new Set(['253_5','253_6','253_7','273_4','308_4','344_10','348_8','348_9','348_10','362_8']);
const emblems=new Set(['293_8','849_8','409_14','785_4','292_21','897_15']);

function stonework(src,palette,ruin) {
    const {id,n,left,above}=src,model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const x=(i+.5)/8-left,y=(j+.5)/8-above;
        const pits=noise(.69*x,.71*y)-.5;
        let rgb=s.color,detail=9*(grain(i,j)-.5);
        if(ruin) {
            // Broken masonry has a warm core and damp, mossy joints.
            const v=y+.19*x+.48*pits,row=floor(v/4.2);
            const joint=min(abs(repeat(v,4.2)),abs(repeat(x+.24*y+4.3*row+pits,9.4)));
            const moss=clamp(2.9*(noise(.19*x,.28*y)-.56)+.49*bell(joint/.64));
            rgb=mix(rgb,0x48532c,.53*moss);
            detail+=cut(joint-.25)+25*pits+10*noise(2*x,2*y);
        } else if(id===193) {
            // The dais repeats every four world tiles. Its projecting
            // edges have different source origins on the corner frames.
            const diamond=abs(x+19)+abs(y+19);
            const inlay=min(abs(diamond-8.5),abs(diamond-15.5));
            const vein=sin(.61*x+.4*y+2.9*noise(.2*x,.28*y)+.48*pits);
            detail+=cut(inlay-.38)-18*bell((vein-.74)/.095)+19*pits;
        } else if(id===241) {
            const u=n===1||n===2?x-y:n===3?y:x;
            detail+=13*cos(3.2*u+.3*sin(y))+.62*cut(repeat(x+y,6));
        } else if(id===293||id===849) {
            const u=id===293?y-x:x-y,v=x+y;
            detail+=9*sin(5.7*u)+7*sin(4.9*v)+11*cos(.86*u);
            if(c>0&&c<=13)rgb=mix(rgb,0xffce72,.44*bell(repeat(v,2.45)/.28));
        } else if(id===409) {
            // The white dragon head is mounted above a dark wood plaque.
            const row=round((y-.29*x)/2.36);
            const u=repeat(x+.3*y+1.6*row,3.2);
            if(c===15||c>=118&&c<=132)detail+=.83*cut(y-.29*x-2.36*row+.27*u*u);
            else detail+=12*sin(2.1*x+.6*y);
        } else {
            const u=id===785?x-y:x+.47*y;
            detail+=cut(repeat(u+.25*pits,5.6))+.55*cut(repeat(y,7.4))+14*pits;
            if(id!==785&&c>=70&&c<=86)rgb=mix(rgb,0x3576ac,.26);
        }
        return light(rgb,detail+.69*s.slope-25*s.edge);
    };
}

// These three bodies are unique to the possessed companions. Use the
// shared pose table so a scripted shape change has the same treatment
// as an NPC draw. Keep both indices of Shamino's cycling outline live.
function bane(src,palette) {
    const {id,n,left,above}=src;
    // Head offsets measured against the south-facing standing frame.
    // Skip the falls and the back views, where the face turns away.
    const facing=n>=16&&(n<=26||id===880&&n>=30);
    const eyeX=id===880?(n===31?11.5:4.5):7.5;
    const eyeY=id===880?5.5:id===317&&(n===21||n===24)?7.5:6.5;
    const iris=id===880?0xffbb34:id===906?0x83ff79:0x72e3ff;
    const model=relief(id===317?{...src,pixels:src.pixels.map(c=>c>=224?255:c)}:src,palette);
    return (i,j,c)=>{
        if(c>=224&&c<255)return {slot:c,color:palette.readUIntBE(3*c,3)};
        const s=model(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-left,y=(j+.5)/8-above;
        const u=x-y,v=x+y;
        const thread=sin(6.2*u)+.72*sin(5.38*v);
        let rgb=s.color,detail=6*(grain(i,j)-.5);
        if(c!==255)rgb=mix(rgb,palette.readUIntBE(3*c,3),.19);
        if(c>=118&&c<=131||c===15) {
            if(id===906) {
                // Dupre's overlapping steel plates and bright rolled edges.
                const seam=repeat(v+.056*u*u,3.7);
                rgb=mix(rgb,light(0x7b94b4,s.lum-139),.35);
                detail+=.78*cut(seam)+34*bell((seam-1.14)/.46);
            } else {
                detail+=12*sin(3.94*x+.72*y+noise(x,y))+9*thread;
            }
        } else if(id===317&&c>=154&&c<=161) {
            const row=round(v/2.1),w=repeat(u+1.31*row,2.62);
            detail+=cut(v-row*2.1+.46*w*w)+9*cos(3*w);
        } else if(c>=59&&c<=72) {
            // Leaf-green folds and the alternating panels of Iolo's motley.
            rgb=mix(rgb,id===880?0x25994b:0x2c743b,.23);
            detail+=9*thread+16*sin(1.86*u+.28*v);
        } else if(c>=18&&c<=30) {
            rgb=mix(rgb,id===906?0xb51128:0xe42c1b,.16);
            detail+=8*thread+13*cos(1.45*u+.21*v);
            if(id===906)detail+=13*sin(3*x+.6*y+noise(x,y));
        } else if(c>=41&&c<=45||c>=109&&c<=117) {
            detail+=14*noise(2.1*u,.49*v)+.6*cut(repeat(v,3.8));
        } else if(c>=178&&c<=191) {
            detail+=8*sin(2.9*u+.48*v)+9*noise(.8*x,2*y);
        } else if(c>0&&c<14) {
            detail+=39*bell(repeat(u+.36*v,3.1)/.49);
        }
        rgb=light(rgb,detail+.71*s.slope-26*s.edge);
        if(facing) {
            const a=(i+.5)/8-eyeX,b=(j+.5)/8-eyeY;
            const lid=b+.29*a;
            const r=a*a+2.3*lid*lid;
            if(r<3) {
                rgb=mix(rgb,0x260f11,clamp(1.9-1.45*r));
                rgb=mix(rgb,iris,clamp(1.38-3.2*r));
                rgb=mix(rgb,0xfffceb,.95*bell((a+.16)/.17)*bell((b+.08)/.16));
            }
            if(id!==906&&abs(a)<1.64&&abs(lid+.75)<.44)
                rgb=mix(rgb,0x301e1c,.76*bell((lid+.75)/.27));
            if(id===880&&b>1.6&&b<4.6&&abs(a-.54)<2.54&&c>=180&&c<=190)
                rgb=light(rgb,21*sin(5.7*a+1.8*b+noise(a,b)));
        }
        return rgb;
    };
}

export function dragonShape(src,palette) {
    const {id,n}=src;
    if(id===317||id===880||id===906)
        return {sample:bane(src,palette),actor:true};
    const key=id+'_'+n,ruin=ruins.has(key);
    if(ruin||emblems.has(key)||id===193&&n>=10&&n<=14||id===241&&n<=4)
        return {sample:stonework(src,palette,ruin),surface:id===193?'ground':'solid'};
    return null;
}
