// SPDX-License-Identifier: GPL-2.0-or-later
// Register the local paintings against the original paperdoll layers. All
// destinations are measured in unscaled paperdoll coordinates, before the
// inventory's x offset. Keep the game's own ordering, anchors and clipping.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sharp} from './import-plates.mjs';
import {decodeFrame,flex,fingerprint} from './pack-io.mjs';

export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
export async function paperdollLayers([dir,dest,game],sizes,imports){
    assert(dir&&dest&&game,'Expected MASTERS SAMPLES SI_DIRECTORY');
    mkdirSync(dest,{recursive:true});
    const paper=readFileSync(join(game,'STATIC','PAPERDOL.VGA'));
    const extra=readFileSync(new URL('../../data/bg/bg_paperdol.vga',import.meta.url));
    const sheets={};
    for(const [name,w,h,alphaFloor=0] of sizes){
        const {data,info}=await sharp(join(dir,name+'.png')).raw().toBuffer({resolveWithObject:true});
        assert.deepEqual([info.width,info.height,info.channels],[w,h,4],name);
        // Some sheets include a faint wash outside the painted objects.
        if(alphaFloor)for(let i=3;i<data.length;i+=4)if(data[i]<alphaFloor)data[i]=0;
        sheets[name]={data,w};
    }
    const records=[];
    const origin=[46,33];
    function layer(id,n,[x,y]=origin){
        const f=decodeFrame(flex(imports.includes(id)?extra:paper,id),n);
        const {w,h,left,above}=f;
        const hash=fingerprint(f.data).toString(16);
        const width=w*8,height=h*8,data=Buffer.alloc(width*height*4);
        // Each knot contains one logical coordinate and one master coordinate.
        // Linear interpolation preserves the folds between joints.
        function project(knots,t){
            if(t<knots[0]||t>=knots.at(-2))return -1;
            for(let i=2;i<knots.length;i+=2)if(t<=knots[i])
                return knots[i-1]+(t-knots[i-2])/(knots[i]-knots[i-2])*(knots[i+1]-knots[i-1]);
        }
        function draw(name,X,Y,options={}){
            const {data:src,w:stride}=sheets[name];
            const {shift=()=>0,tone=0,skin=false,keep=()=>true,light=1,enchanted=false}=options;
            for(let j=0;j<height;j++){
                const v=y-above+(j+.5)/8,sy=project(Y,v);
                if(sy<0)continue;
                for(let i=0;i<width;i++){
                    const u=x-left+(i+.5)/8,offset=shift(v,u),sx=project(X,u-offset);
                    if(sx<0||!keep(u,v))continue;
                    // Average in premultiplied color to exclude invisible matte.
                    let r=0,g=0,b=0,a=0;
                    const dx=(project(X,u-offset+.045)-project(X,u-offset-.045))*.25;
                    const dy=(project(Y,v+.045)-project(Y,v-.045))*.25;
                    for(let xx of [-1,1])for(let yy of [-1,1]){
                        const k=4*(Math.floor(sx+(Math.abs(dx)<4?dx:0))+stride*Math.floor(sy+(Math.abs(dy)<4?dy:0)));
                        const alpha=src[k+3];
                        a+=alpha;r+=alpha*src[k];g+=alpha*src[k+1];b+=alpha*src[k+2];
                    }
                    if(a<460)continue;
                    r/=a;g/=a;b/=a;
                    // The three original bodies share clothing. Tint the skin
                    // separately so the linen, thigh straps and pouch stay put.
                    if(tone){
                        let amount=1;
                        if(skin){
                            const thigh=clamp((v-62+Math.min(6,Math.abs(u-56)*.55))/4);
                            const neck=clamp((35-v)/4);
                            const fabric=clamp((b-.50*g-2)/15);
                            amount=Math.max(thigh,neck,fabric);
                            // The pouch and straps are part of the body sprite.
                            if(v>62&&u<54&&v<81)amount*=clamp((r-85)/75);
                        }
                        const hi=clamp((g-150)/95);
                        const k=amount*(tone===1?.24:.50)*(1-.24*hi);
                        r*=1-k;g*=1-1.19*k;b*=1-1.09*k;
                    }
                    // The original magic gauntlets and vambraces have blue
                    // glints in the brightest parts of the steel.
                    if(enchanted){
                        const shine=clamp((g-135)/80);
                        r*=.89-.12*shine; g*=1+.09*shine; b=b*1.17+34*shine;
                    }
                    const p=4*(j*width+i);
                    data[p]=clamp(Math.round(r*light),0,255);
                    data[p+1]=clamp(Math.round(g*light),0,255);
                    data[p+2]=clamp(Math.round(b*light),0,255);data[p+3]=255;
                }
            }
            return {draw,save};
        }
        function rect(name,[a,b,c,e],[l,t,r,bt],opts){
            return draw(name,[l,a,r,c],[t,b,bt,e],opts);
        }
        // A weapon can be drawn at a different angle in each slot. Sample
        // directly from the master to avoid a second resampling of thin edges.
        function stamp(name,[l,t,r,b],map){
            const {data:src,w:stride}=sheets[name];
            assert(l>=0&&t>=0&&r<=stride&&b*stride*4<=src.length,name);
            for(let j=0;j<height;j++)for(let i=0;i<width;i++){
                let red=0,green=0,blue=0,alpha=0;
                for(const dy of [.25,.75])for(const dx of [.25,.75]){
                    const uv=map(x-left+(i+dx)/8,y-above+(j+dy)/8);
                    if(!uv)continue;
                    const [u,v]=uv;
                    if(u<0||u>=1||v<0||v>=1)continue;
                    const k=4*(Math.floor(l+u*(r-l))+stride*Math.floor(t+v*(b-t)));
                    const a=src[k+3];
                    alpha+=a;red+=a*src[k];green+=a*src[k+1];blue+=a*src[k+2];
                }
                if(alpha<440)continue;
                const p=(j*width+i)*4;
                data[p]=Math.round(red/alpha);
                data[p+1]=Math.round(green/alpha);
                data[p+2]=Math.round(blue/alpha);
                data[p+3]=255;
            }
        }
        function save(){
            const key='doll'+id+'_'+n;
            assert(data.some(Boolean),key);
            writeFileSync(join(dest,key+'-'+hash+'.rgba'),data);
            records.push({id,n,w,h,left,above,hash});
        }
        return {draw,rect,stamp,save};
    }

    function finish(){
        records.sort((a,b)=>a.id-b.id||a.n-b.n);
        writeFileSync(join(dest,'frames.json'),JSON.stringify(records,null,2)+'\n');
        console.log('Registered',records.length,'paperdoll layers');
    }
    return {layer,finish};
}
