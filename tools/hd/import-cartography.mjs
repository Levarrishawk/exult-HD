// SPDX-License-Identifier: GPL-2.0-or-later
// The cloth chart and the Exult minimaps use different coordinate systems.
// Register each painting to the shoreline of its own source frame.
import {sharp} from './import-plates.mjs';
import {decodeFrame,flex,fingerprint} from './pack-io.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [dir,dest,game]=process.argv.slice(2);
assert(game,'Expected MASTERS SAMPLES BG_DIRECTORY');
const file=name=>readFileSync(join(game,'STATIC',name));
const world=file('SHAPES.VGA'),map=flex(file('SPRITES.VGA'),22);
const flx=readFileSync(new URL('../../data/bg/BGmap.shp',import.meta.url));
const item=(id,n)=>decodeFrame(flex(world,id),n);
mkdirSync(dest,{recursive:true});
const {min,max,abs,hypot,floor,round}=Math;
const clamp=(n,m=1)=>min(m,max(0,n));
function store(key,f,hash,data){
    assert.equal(fingerprint(f.data).toString(16),hash,key);
    assert.equal(data.length,f.w*f.h*64*4);
    writeFileSync(join(dest,key+'-'+hash+'.rgba'),data);
}
function at(grid,w,x,y){
    const i=floor(y)*w+floor(x),u=x-floor(x),v=y-floor(y);
    return (grid[i]*(1-u)+grid[i+1]*u)*(1-v)+(grid[i+w]*(1-u)+grid[i+w+1]*u)*v;
}
function soften(a,w,count){
    const b=a.slice();
    for(let iter=0;iter<count;iter++)for(let step of [1,w]){
        for(let p=w;p<a.length-w;p++)b[p]=.25*(a[p-step]+a[p+step])+.5*a[p];
        a.set(b);
    }
    return a;
}
function ornaments(x,y){
    return x>82&&x<158&&y>98&&y<111||hypot(x-174,y-24)<13.6||
        x>156&&x<192&&y>21&&y<28||x>171&&x<177&&y>5&&y<44;
}
const blue=(rgb,p)=>rgb[p+2]>rgb[p]+28&&rgb[p+2]>rgb[p+1]+8;
function registration(src,raw,cloth){
    const {w,h,pixels}=src,W=w*8;
    const target=new Float32Array(w*h),observed=target.slice(),dx=target.slice(),dy=target.slice();
    const edge=cloth?5:2;
    for(let i=0;i<target.length;i++){
        const x=i%w,y=floor(i/w),k=pixels[i];
        if(min(x,y,w-1-x,h-1-y)<edge||cloth&&ornaments(x+.5,y+.5))continue;
        target[i]=+(k!==255&&!(k>=75&&k<=87));
        for(let u=0;u<8;u++)for(let v=0;v<8;v++)
            if(!blue(raw,4*((8*y+v)*W+8*x+u)))observed[i]+=1/64;
    }
    // Relax offsets from coarse to fine. Only the painted surface moves.
    // Neither the original game coordinates nor the sextant cross move.
    for(let passes of [7,2,0]){
        const t=soften(target.slice(),w,passes),a=soften(observed.slice(),w,passes);
        for(let iter=0;iter<9;iter++){
            for(let i=0;i<t.length;i++){
                const x=i%w,y=floor(i/w);
                if(min(x,y,w-1-x,h-1-y)<edge||cloth&&ornaments(x+.5,y+.5))continue;
                const u=max(1,min(w-2.1,x+dx[i])),v=max(1,min(h-2.1,y+dy[i]));
                const gx=at(a,w,u+.8,v)-at(a,w,u-.8,v),gy=at(a,w,u,v+.8)-at(a,w,u,v-.8);
                const diff=t[i]-at(a,w,u,v);
                const scale=1.15*diff/(gx*gx+gy*gy+diff*diff+.025);
                dx[i]=max(-3,min(3,dx[i]+scale*gx));
                dy[i]=max(-3,min(3,dy[i]+scale*gy));
            }
            soften(dx,w,1);soften(dy,w,1);
        }
    }
    return {target,dx,dy};
}

async function paint(src,cloth,light){
    const {w,h,pixels}=src,W=w*8,H=h*8;
    const name=cloth?'britannia0':'minimap1';
    const raw=await sharp(join(dir,name+'.png')).resize(W,H,{fit:'fill'}).ensureAlpha().raw().toBuffer();
    const result=Buffer.from(raw),{target,dx,dy}=registration(src,raw,cloth);
    const snow=Float32Array.from(pixels,k=>+(k>=118&&k<=125||k===198||k===199||k===75||k===77));
    const points=[];
    for(let r=1;r<=26;r++)for(let j=0;j<16;j++)points.push([round(r*Math.cos(j*Math.PI/8)),round(r*Math.sin(j*Math.PI/8))]);
    let corrections=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        const p=(y*W+x)*4,i=(y>>3)*w+(x>>3),u=(x+.5)/8,v=(y+.5)/8;
        if(pixels[i]===255){result.fill(0,p,p+4);continue;}
        if(min(u,v,w-u,h-v)<(cloth?4.8:2)){
            if(!cloth)result.fill(0,p,p+3);
            continue;
        }
        if(cloth&&ornaments(u,v))continue;
        const a=u-.5,b=v-.5;
        const q=at(target,w,a,b),land=q>.5;
        const sx=round(x+8*at(dx,w,a,b)),sy=round(y+8*at(dy,w,a,b));
        let k=(sy*W+sx)*4;
        // Keep the original one-cell islands and narrow water channels.
        // Along the boundary retain the irregular ink edge of the master.
        if(land===blue(raw,k)&&abs(q-.5)>.21){
            corrections++;
            let found=false;
            for(const [i,j] of points){
                const xx=sx+i,yy=sy+j;
                if(min(xx,yy,W-xx,H-yy)<(cloth?38:17))continue;
                const test=(yy*W+xx)*4;
                if(blue(raw,test)!==land){k=test;found=true;break;}
            }
            if(!found){
                const water=cloth?[15,63,164]:[11,90,175];
                const c=land?[119,124,51]:water;
                for(let j=0;j<3;j++)result[p+j]=c[j];
                continue;
            }
        }
        const frost=light&&land ? .68*at(snow,w,a,b):0;
        for(let j=0;j<3;j++)result[p+j]=round(raw[k+j]*(1-frost)+frost*(j===2?248:225));
    }
    console.log(name,light?'pale':'standard',corrections,'coast samples aligned');
    return cloth?letter(result,W,H):result;
}

// Restore the actual Britannian title and direction marks. These are
// letters traced from sprite 22, independent of the printed decoration.
async function letter(data,width,height){
    const north='M144 23V59M132 39L156 49';
    const west='M21 147V179M39 147V179M21 147L39 158M21 167L39 179';
    const east='M252 179V147L261 159L270 147V179';
    const south='M136 270V289L152 282V303';
    const marks=[north,west,east,south].join('');
    // Sample adjacent uninterrupted sea for the four narrow label slots.
    for(const [x,y,w,h,delta] of [[124,16,41,46,-50],[14,140,29,47,52],[246,140,33,47,47],[125,264,39,45,55]]){
        for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
            const k=(j+32)*width+i+1248;
            const t=x===14||x===246?k+delta*width:k+delta;
            data.copy(data,4*k,4*t,4*t+4);
        }
    }
    const glyphs={
        B:'M0 52V0L24 13L0 26L24 39Z',
        R:'M0 52V0L25 14L0 28L27 52',I:'M0 0V52',
        T:'M14 52V0M0 14L14 0L28 14',
        A:'M0 52V0L24 16M0 22L24 39',
        N:'M13 0V52M0 17L26 35'
    };
    const title=[143,185,231,249,294,339,383,429,452].map((x,i)=>
        '<path transform="translate('+x+' 30)" d="'+glyphs['BRITANNIA'[i]]+'"/>').join('');
    const svg='<svg width="'+width+'" height="'+height+'" fill="none" stroke-linejoin="round" stroke-linecap="round">'+
        '<g transform="translate(1248 32)"><path d="'+marks+'" stroke="#311604" stroke-width="10"/>'+
        '<path d="'+marks+'" stroke="#eca830" stroke-width="6"/><path transform="translate(-1 -1)" d="'+marks+'" stroke="#fff3a5" stroke-width="2.3"/></g>'+
        '<g transform="translate(656 778)" stroke="#fff0a3" stroke-width="9">'+title+'</g>'+
        '<g transform="translate(656 776)" stroke="#421e0d" stroke-width="6.7">'+title+'</g></svg>';
    return sharp(data,{raw:{width,height,channels:4}}).composite([{input:Buffer.from(svg)}]).raw().toBuffer();
}

const src=decodeFrame(map,0),master=await paint(src,true,false);
store('sprite22_0',src,'9b91c10b',master);
for(let n=0;n<2;n++){
    const s=decodeFrame(flx,n);
    store('chart0_'+n,s,n?'d21e81f1':'1bcfa9ed',await paint(s,false,n===0));
}
// Folded inventory-size chart, preserving the one-pixel left bearing.
const cloth=await sharp(master,{raw:{width:1592,height:1600,channels:4}})
    .resize(118,118,{fit:'fill',kernel:'lanczos3'}).extend({left:9,top:9,bottom:1,right:1,background:'#00000000'}).raw().toBuffer();
store('178_0',item(178,0),'f87f8232',cloth);
for(const [n,left,top,width,height] of [[0,85,98,1165,886],[1,78,90,1153,935]]){
    const rgba=await sharp(join(dir,'650_'+n+'.png')).extract({left,top,width,height})
        .resize(94,78,{fit:'fill'}).extend({left:9,right:1,top:9,bottom:1,background:'#00000000'}).raw().toBuffer();
    store('650_'+n,item(650,n),n?'2231da5f':'9dacf2c',rgba);
}

// Map the chart's painted materials onto the orrery's three visible
// hemispheres. Keep its original land masks, fixed spindle and four holds.
function planet(f){
    const W=176,out=Buffer.alloc(W*W*4);
    const land=Float32Array.from(f.pixels,k=>+(k>=54&&k<=57));
    for(let y=0;y<W;y++)for(let x=0;x<W;x++){
        const a=(x-63.5)/63.7,b=(y-63.5)/63.7,r=a*a+b*b;
        const p=(y*W+x)*4;
        if(r>1){
            const s=x-y;
            if(x+y>128&&abs(s)<9&&x+y<342){
                const edge=Math.exp(-(((s-3)/3.6)**2));
                out[p]=44+139*edge;out[p+1]=40+120*edge;out[p+2]=39+98*edge;out[p+3]=255;
            }
            continue;
        }
        const z=Math.sqrt(1-r),light=clamp(z*.82-.33*a-.46*b);
        const t=at(land,22,max(0,x/8-.44),max(0,y/8-.44));
        const u=Math.asin(a/Math.hypot(a,z)),v=Math.asin(b);
        const c=clamp((t-.4+.043*Math.sin(u*38+v*17)*Math.sin(33*v))*9);
        const sx=round(338+114*u),sy=round(292+85*v);
        const glint=86*Math.exp(-((a+.34)**2+(b+.52)**2)/.032);
        for(let j=0;j<3;j++){
            const peak=master[(sy*1592+sx)*4+j];
            const green=[95,118,37][j]*.55+peak*.69;
            const sea=[19,52,153][j]+6*Math.sin(49*v+Math.cos(u*19));
            const shoreline=[39,108,102][j]*Math.exp(-(((t-.29)/.1)**2));
            const color=(green*c+(1-c)*sea+shoreline)*(.34+.73*light)+glint;
            out[p+j]=round(clamp(color*(1-.75*r**28),255));
        }
        out[p+3]=255;
    }
    return out;
}
for(let frame=0;frame<12;frame++){
    const f=item(765,frame);
    store('765_'+frame,f,['a641e3aa','f5242e35','d9c69ff8'][frame>>2],planet(f));
}

