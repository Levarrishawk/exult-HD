// SPDX-License-Identifier: GPL-2.0-or-later
const {min,max,exp}=Math;
const sat=x=>max(0,min(1,x));

// A coverage kernel across the original pixel grid keeps the diagonal
// silhouettes smooth. Compute the local relief from the same samples
// so a change of source cell cannot introduce a square lighting step.
const kernels=Array.from({length:64},(_,k)=>{
    const u=((k&7)-3.5)/8,v=((k>>3)-3.5)/8,taps=[];
    let total=0;
    for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
        const d=(x-u)**2+(y-v)**2;
        if(d>5.3)continue;
        const weight=exp(-1.82*d);
        taps.push({x,y,weight,delta:x+y-u-v});
        total+=weight;
    }
    for(const t of taps)t.weight/=total;
    return taps;
});
export function relief({pixels,w,h},palette){
    return (i,j)=>{
        let a=0,r=0,g=0,b=0,drift=0,dot=0;
        for(const tap of kernels[(i&7)+8*(j&7)]){
            const x=(i>>3)+tap.x,y=(j>>3)+tap.y;
            if(x<0||y<0||x>=w||y>=h)continue;
            const p=pixels[y*w+x];
            if(p===255)continue;
            const off=3*p,t=tap.weight;
            const rr=t*palette[off],gg=t*palette[off+1],bb=t*palette[off+2];
            a+=t;r+=rr;g+=gg;b+=bb;
            drift+=t*tap.delta;
            dot+=(rr+2*gg+bb)*.25*tap.delta;
        }
        if(a<.399)return;
        const lum=(r+g+g+b)*.25/a;
        const color=(Math.round(r/a)<<16)|(Math.round(g/a)<<8)|Math.round(b/a);
        return {color,lum,edge:sat((.82-a)*2.43),slope:2.6*(dot-lum*drift)/a};
    };
}
