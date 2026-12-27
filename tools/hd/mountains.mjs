// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate mountains, foothills and loose stone. All distances below
// are in the original shape coordinates, including the irregular cutouts.
import {clamp,noise,grain,bell} from './husbandry.mjs';
import {mix,rgb,light} from './portraits.mjs';
const {min,max,abs,floor,round}=Math;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
const ramp=(a,b,c,t)=>t<0.5?mix(a,b,2*t):mix(b,c,2*t-1);

// Bits for a snowy pass across the north, east, south and west edges.
// Each entry describes one quartet in NW, SW, NE, SE order. Frames
// 180.12 and 969.12 are empty markers, not the start of another set.
export const mountainGroups=new Map([
    [180,[10,3,9]],[182,[6,12,13]],[183,[7,11,14]],
    [324,[15]],[969,[0,4,5]],[983,[8,2,1]]
]);
export const cliffs=new Set([195,196,197,395,396,931,959]);
export const stones=new Set([163,203,316,331,341,342,343,634]);

// The lower two frames of the second 180 quartet are stored east first.
const part=(id,n,k)=>id===180&&n===4&&k%2?4-k:k;
function quartet(frame,id,n){
    const pixels=new Uint8Array(128*128);
    for(let k=0;k<4;k++){
        const source=frame(id,n+part(id,n,k));
        // 969.1 has one extra scanline containing just one painted pixel.
        // Leave its registration and coverage to the individual frame.
        for(let y=0;y<64;y++)
            pixels.set(source.pixels.subarray(64*y,64*y+64),((k&1)*64+y)*128+(k>>1)*64);
    }
    return pixels;
}
const ice=c=>c===15||c>=73&&c<=78||c>=192&&c<=199;
const luma=(pal,c)=>(3*pal[c*3]+6*pal[c*3+1]+pal[c*3+2])/2550;

// A continuous grid of triangular planes. The two axes along a fault
// can be skewed independently. Using integral periods lets the chisel
// marks continue on the next panel without a mirrored or blurred edge.
function facet(x,y,n=0,m=0) {
    const i=floor(x),j=floor(y),s=x-i,t=y-j;
    const a=n?i-n*floor(i/n):i,b=m?j-m*floor(j/m):j;
    const u=a+1===n&&n?0:a+1,v=b+1===m&&m?0:b+1;
    return s+t<1?(1-s-t)*grain(a,b)+s*grain(u,b)+t*grain(a,v)
        :(s+t-1)*grain(u,v)+(1-s)*grain(a,v)+(1-t)*grain(u,b);
}

// The rock faces share a broken bedding plane. A sharp change in
// value on either side of a crack suggests depth even at game size.
function schist(x,y,rough,scale=1){
    const u=(x-y*0.5)/scale,v=(y+0.5*x)/scale;
    const base=facet(u/16,v/16,4,4);
    const chip=facet(u/3.2+base*2.4,v/6.4+rough*0.28,20,10)-0.5;
    const plane=facet(u/8+chip*0.36+base*1.8,v/8+chip*0.32,8,8);
    const cut=plane-0.48+0.046*rough;
    const joint=facet(u/16+chip*0.36,v/3.2+plane*0.72+rough*0.12,4,20)-0.49;
    const rim=29*bell((cut+0.048)/0.031)-40*bell(cut/0.029);
    const shelf=19*bell((joint-0.084)/0.043)-32*bell(joint/0.04);
    const slope=clamp(0.55+chip+0.65*(base-0.5));
    return 38*(base-0.5)+33*chip+27*cut+(cut>0?-9:9)
        +rim*(0.57+0.42*base)+slope*(shelf+(joint<0?-6:6))+rough*25;
}

function snowTone(t){
    return t<0.57?ramp(0x323984,0x6675cc,0x9daff1,t/0.57)
        :ramp(0x9daff1,0xd4ddff,0xfffefd,(t-0.57)/0.43);
}
function iceLevel(palette,c){
    if(c===15)return 1;
    return clamp((palette[c*3]-34)/220);
}

// Prepare separate relief fields for rock, snow and snow coverage.
// A compatible pair of edges shares a strip of original artwork from
// the all-open or all-closed quartet. A narrow, uneven transition
// avoids straight lines where a snowdrift crosses into the next set.
function fields(src,mask,passes,crags,palette){
    const amount=new Float32Array(16384),snow=new Float32Array(16384),rock=new Float32Array(16384);
    for(let k=0;k<src.length;k++){
        const x=k%128,y=k>>7;
        const dx=min(x,127-x),dy=min(y,127-y);
        const side=dx<dy?(x<64?8:2):(y<64?1:4);
        const border=min(dx,dy)<9;
        const usePass=(mask&side)&&max(dx,dy)>5;
        const peer=(usePass?passes:crags)[k],ink=src[k]===255?peer:src[k];
        const a=border?smooth((min(dx,dy)-2)/(3+noise(x/6,y/7)*4)):1;
        const p=ice(peer)?1:0,q=ice(ink)?1:0;
        amount[k]=lerp(p,q,a);
        snow[k]=lerp(p*iceLevel(palette,peer),q*iceLevel(palette,ink),a);
        rock[k]=lerp((1-p)*luma(palette,peer),(1-q)*luma(palette,ink),a);
    }
    // Erode the square corners where the original pieces were cut.
    // Filter the premultiplied values and their weights together so
    // that light from a white drift never bleeds into bare stone.
    for(const channel of [amount,snow,rock]){
        const src=channel.slice();
        for(let y=0;y<128;y++)for(let x=0;x<128;x++){
            const k=y*128+x;
            const near=min(abs(x-63.5),abs(y-63.5));
            const strength=0.22+0.58*smooth((6-near)/5);
            let total=0;
            for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
                total+=src[((x+i)&127)+128*((y+j)&127)]*(3-abs(i))*(3-abs(j));
            }
            channel[k]=lerp(src[k],total/81,strength);
        }
    }
    return {amount,snow,rock};
}

// The fixed objects at cave mouths can substitute an individual panel
// from another quartet. Use their common 32-pixel placement grid for
// the narrow strip of exposed stone at the foot and sides of the snow.
function bedrock(x,y){
    const chip=facet(x*1.25,y*1.25,40,40)-0.5;
    const split=facet((x-y*0.5)/8,y/16,2,2)-0.5;
    const vein=facet((x-y*0.5)/4+chip*0.32,y/8+split*0.64,4,4)-0.5;
    const shelf=facet(x/8+split,(y+x*0.25)/4+chip*0.36,4,2)-0.5;
    const ridge=28*bell((vein+0.12)/0.09)-34*bell(vein/0.063);
    const grit=facet(x*3.25,y*3.25,104,104)-0.5;
    const notch=facet((x-y*0.5)/2+vein,(x+y)/4+0.3*chip,8,8)-0.47;
    const v=54*split+63*vein+38*chip+ridge+39*shelf-23*bell(shelf/0.052)
        +28*grit+24*notch+21*bell((notch+0.081)/0.042)-23*bell(notch/0.047);
    return light(0x8b898b,v);
}

function join(c,x,y,mask){
    // Do not overlay a border on snow or on the internal cuts of the
    // quartet. Those surfaces already share the reconstructed field.
    const corner=max(min(x,128-x),min(y,128-y));
    const dist=min(corner,mask&1?128:y,mask&2?128:128-x,mask&4?128:128-y,mask&8?128:x);
    if(dist>8)return c;
    const patch=facet((x-y)/8,(x+y)/16,8,4)-0.5;
    const fleck=facet(x/2,y/2,32,32)-0.5;
    return mix(c,bedrock(x,y),smooth(1-dist/(4.1+4.4*patch+2.1*fleck)));
}

function summit(src,mask,passes,crags,palette,open){
    const {amount,snow,rock}=fields(src,mask,passes,crags,palette);
    return (i,j,ink)=>{
        if(ink===255)return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        // Vary the path of the ridges inside each quartet. At the four
        // borders only the common periodic field remains.
        const room=smooth(min(x,y,128-x,128-y)/17);
        const offset=room*mask*0.107;
        const fold=facet(x/16+offset,y/16+offset,8,8)-0.5;
        const ridge=facet(x/6.4+fold*1.56,y/4+fold*0.7,20,32)-0.5;
        const chip=facet(x/1.6+ridge*0.6,y/1.6,80,80)-0.5;
        const grit=facet(x*3.25,y*3.25,416,416)-0.5;
        const u=x+(2.5+room*1.9)*fold+1.24*ridge+0.51*chip+0.17*grit-0.5;
        const v=y+2.19*ridge-(1.8+room*1.7)*fold+0.49*chip+0.17*grit-0.5;
        const ix=floor(u),iy=floor(v),fx=u-ix,fy=v-iy;
        const a=(iy&127)*128,b=((iy+1)&127)*128,c=ix&127,d=(ix+1)&127;
        // A displaced sample can cross the open side of a quartet
        // whose opposite side is closed. Read the common snow field
        // there, never the rock from the far side of this mountain.
        const edge=min(mask&1?y:128,mask&2?128-x:128,mask&4?128-y:128,mask&8?x:128);
        const cross=smooth(1-edge/3.75);
        const lookup=f=>lerp(lerp(f[a+c],f[a+d],fx),lerp(f[b+c],f[b+d],fx),fy);
        const sample=(local,peer)=>cross?lerp(lookup(local),lookup(peer),cross):lookup(local);
        const f=sample(amount,open.amount);
        let stone,drift;
        if(f<0.68){
            const t=sample(rock,open.rock)/(1-f);
            const relief=schist(x+fold*6+offset*2,y+ridge*2,grit);
            stone=light(ramp(0x141526,0x79787c,0xf1eee8,(t-0.47)*1.13+0.47),
                relief+25*chip-21*bell((f-0.35)/0.22));
        }
        if(f>0.32){
            const t=sample(snow,open.snow)/f;
            const a=facet((x+y)/6.4+fold*1.6+chip*0.18,(y-x)/16,20,8);
            const lip=facet((y-x/2)/3.2+ridge*0.9+chip*0.3,(x+y)/16,20,8)-0.53;
            const fracture=clamp((a-0.35)*2.2);
            const facetLight=0.135*fold+0.106*ridge+0.14*(a-0.5)+0.047*chip;
            const rim=0.108*bell((lip+0.078)/0.056)-0.148*bell(lip/0.039);
            const k=((iy-1)&127)*128+((ix-1)&127);
            const shadow=lerp(amount[k],open.amount[k],cross);
            drift=light(snowTone(t+facetLight+fracture*rim+0.039*bell((f-0.64)/0.21)
                -0.1*(1-shadow)),
                13*grit+8*chip+12*(a>0.52?0.5:-0.5));
        }
        const color=f<=0.32?stone:f>=0.68?drift:mix(stone,drift,smooth((f-0.32)/0.36));
        return join(color,x,y,mask);
    };
}

// SI changes one corner in an otherwise shared mountain. Reconstruct
// the field from all four local frames to keep the snow line continuous.
export function summitField(frame,pixels,mask,palette){
    const passes=quartet(frame,324,0),crags=quartet(frame,969,0);
    const open=fields(passes,15,passes,crags,palette);
    return summit(pixels,mask,passes,crags,palette,open);
}

export function summitCorner(frame,id,n,palette){
    const start=n&~3,mask=mountainGroups.get(id)[start/4];
    const draw=summitField(frame,quartet(frame,id,start),mask,palette);
    const k=part(id,start,n-start);
    return (i,j,c)=>draw(i+(k>>1)*512,j+(k&1)*512,c);
}

export function paintHighlands(paint,frame,palette){
    const passes=quartet(frame,324,0),crags=quartet(frame,969,0);
    const open=fields(passes,15,passes,crags,palette);
    // In the original map the lintels use 983.1 and 983.7 side by
    // side and even repeat 983.7. Borrow the edge of the through pass
    // where the inner cut of either quartet becomes an outside edge.
    const through=summit(quartet(frame,180,0),10,passes,crags,palette,open);
    for(const [id,groups] of mountainGroups)for(const [group,mask] of groups.entries()){
        const n=group*4;
        const draw=summit(quartet(frame,id,n),mask,passes,crags,palette,open);
        for(let k=0;k<4;k++){
            const ox=(k>>1)*512,oy=(k&1)*512;
            paint(id,n+part(id,n,k),()=>(i,j,c)=>{
                const x=i+ox,y=j+oy;
                let color=draw(x,y,c);
                if(c===255)return color;
                const dx=abs(x+0.5-512),dy=abs(y+0.5-512);
                if(id===983&&n<8&&dx<56&&y>512){
                    const weight=smooth(1-dx/52)*smooth((y-512)/34);
                    color=mix(color,through((x+512)%1024,y,c),weight);
                }
                if((id===983&&n<8||id===180&&n===0||id===182&&n===0)
                    &&dy<48&&(mask&(ox?2:8))){
                    const weight=smooth(1-dy/48)*smooth(min(i,511-i)/40);
                    color=mix(color,through(i,y,c),weight);
                }
                return color;
            },1,2);
        }
    }
    // Earlier roadside, shore and cave passes already register the
    // remaining rocks and cliff faces. Keep their manifest positions.
    for(const [id,first,last] of [[195,8,11],[203,10,11],[342,3,3],[634,0,2]])
        for(let n=first;n<=last;n++)
            paint(id,n,(s,f,seed)=>(id===195?cliffBrush:stoneBrush)(s,id,f,seed,palette),1,2);
}

// Use a common edge kernel for loose stones and the cliff foot. The
// short kernel keeps the silhouette and markings crisp. The longer one
// recovers the shapes of the large facets under the original dithering.
function reliefGuide({pixels,w,h},palette,material){
    const mat=Uint8Array.from(pixels,c=>c===255?0:c===0?1:material(c));
    const r=Float32Array.from(pixels,c=>palette[3*c]);
    const g=Float32Array.from(pixels,c=>palette[3*c+1]);
    const b=Float32Array.from(pixels,c=>palette[3*c+2]);
    const weights=new Float64Array(7);
    return (x,y)=>{
        const i=floor(x),j=floor(y);
        weights.fill(0);
        let cover=0,total=0,rr=0,gg=0,bb=0,base=0,local=0;
        for(let l=j-1;l<=j+2;l++)for(let k=i-1;k<=i+2;k++){
            const d=(k-x)**2+(l-y)**2;
            if(d>4)continue;
            const a=(1-d*0.25)**7;
            total+=a;
            const p=max(0,min(h-1,l))*w+max(0,min(w-1,k)),m=mat[p];
            if(!m)continue;
            cover+=a;
            weights[m]+=a;
            if(m!==2)continue;
            const t=(1-d*0.25)**3;
            rr+=t*r[p];gg+=t*g[p];bb+=t*b[p];
            base+=t;local+=a*(r[p]+2*g[p]+b[p]);
        }
        if(cover<total*0.39)return;
        const color=base?rgb(rr/base,gg/base,bb/base):0x7e7b78;
        const fine=weights[2]>0.12?(local/weights[2]-(rr+2*gg+bb)/base)*0.25:0;
        return {color,fine,alpha:cover/total,line:weights[1]/cover,
            moss:weights[3]/cover,snow:weights[4]/cover,red:weights[5]/cover,purple:weights[6]/cover};
    };
}

export function cliffBrush(source,id,n,seed,palette){
    const opening=id===197||id===931||id===959;
    const guide=reliefGuide(source,palette,c=>c===66||c>=163&&c<=177||c>=200&&c<=203?3:
        id===195&&n>=8&&ice(c)?4:c>=141&&c<=144?5:2);
    const east=id===395?n===4||n===5:id===396?n<4:id===959||id===195&&(n===4||n===5||n===11);
    const ox=(seed&127)-source.left,oy=((seed>>>8)&127)-source.above;
    return (i,j,index)=>{
        // Never soften away a black cutaway or paint over the floor
        // exposed through a square infill block.
        if(index===0&&!opening)return 0;
        if(index===255&&id===196)return -1;
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=x+ox,v=y+oy;
        const crack=facet(u/6,v/7)-0.5;
        const fleck=facet(1.3*u,1.3*v)-0.5;
        const grit=noise(3*u,3*v)-0.5;
        const s=guide(x-0.5+0.41*crack+0.27*fleck,y-0.5+0.35*crack-0.21*fleck);
        if(!s||index===255&&!opening&&(s.line>0.17||s.alpha<0.55))return -1;
        const face=east?v:u,up=east?u:v;
        const split=facet((face-0.69*up)/8,up/16)-0.5;
        const a=face+split*4+crack*1.85+fleck*0.32;
        const b=up+2.1*crack;
        const plates=schist(a,b,grit,0.84);
        const ledge=facet((a-0.59*b)/18,(b+0.21*a)/4+crack*0.45)-0.48;
        const lip=34*bell((ledge+0.062)/0.055)-48*bell(ledge/0.043);
        const band=clamp(0.7+crack);
        const l=(s.color>>8)&255;
        const tone=ramp(0x100f19,0x807e7e,0xf1eee4,0.45+1.13*(l/255-0.47));
        let c=light(tone,plates+0.68*s.fine+band*lip+32*split+24*fleck);
        if(s.moss>0){
            const moss=ramp(0x253117,0x6d8136,0xd1d97a,0.49+0.53*crack+0.67*fleck+0.58*grit);
            c=mix(c,light(moss,lip*0.34),smooth((s.moss-0.16+0.3*fleck)*2.8));
        }
        if(s.red>0)c=mix(c,light(0x693617,plates+22*fleck),smooth(s.red*1.6));
        if(s.snow>0)c=mix(c,light(snowTone(ice(index)?iceLevel(palette,index):0.78),plates*0.46),
            smooth((s.snow-0.22)*2.2));
        // Five lifts put the top panels 20 logical pixels up and left.
        // Match the same bedrock on both sides of a flush infill edge.
        const dx=x-source.left+19,dy=y-source.above+19;
        if(id!==195||n<8){
            // The infill is 52 pixels wide on 32-pixel centers. Other
            // pieces can cover its first or last 20 pixels on either axis.
            const distance=a=>abs(a-32*round(a/32));
            const dist=min(distance(dx),distance(dy),distance(dx-20),distance(dy-20));
            const border=smooth(1-dist/(4.2+2.4*crack+fleck));
            const face=id===196?0.62:0.16;
            const shared=lerp(face,1,border);
            c=mix(c,bedrock(dx,dy),shared*(1-s.moss)*(1-s.red));
        }
        // At a cave entrance the dark ink is a narrow contour, not
        // one of the isolated black squares that hides the map below.
        if(opening){
            const lip=smooth((s.line-0.05)*1.55);
            return mix(c,light(0x231e23,plates*0.31),lip);
        }
        return mix(c,0x14121b,s.line);
    };
}

export function stoneBrush(source,id,n,seed,palette){
    const veined=id===342&&n===3;
    const guide=reliefGuide(source,palette,c=>veined&&c>=23&&c<=29?5:veined&&c>=89&&c<=97?6:2);
    const size=min(source.w,source.h);
    const scale=clamp(size/48)*0.66+0.26;
    const upright=id===634;
    // Both versions of the small stone share a pose and fracture lines.
    if(id===203&&n>=10)seed=203;
    return (i,j)=>{
        const x=(i+0.5)/8,y=(j+0.5)/8;
        const u=(x-0.38*y)/scale+(seed&127),v=y/scale+((seed>>>8)&127);
        const fleck=facet(x*1.42,y*1.42)-0.5,grit=noise(x*3.6,y*3.6)-0.5;
        const plane=facet(u/9.5,v/13)-0.5;
        const fold=facet(u/2.85+plane,v/4.5)-0.5;
        const s=guide(x-0.5+scale*(0.39*fold+0.21*fleck),y-0.5+scale*(0.28*fold+0.2*fleck));
        if(!s||s.alpha<0.48)return -1;
        const cut=facet(u/7+fold*0.49,v/17+plane*0.58+fleck*0.065)-0.55;
        const ledge=facet(u/17+fold*0.42,(v+0.26*u)/6+0.24*plane)-0.51;
        const density=clamp(0.58+plane+0.42*fold);
        const edge=37*bell((cut+0.074)/0.049)-52*bell(cut/0.052);
        const shelf=28*bell((ledge-0.088)/0.053)-38*bell(ledge/0.053);
        const relief=(cut<0?8:-8)+32*plane+26*fold+16*fleck+25*grit
            +(0.35+0.65*density)*edge+(upright?0.24:0.75)*density*shelf;
        const base=light(s.color,s.fine*0.83+relief*(size<11?0.72:0.93));
        const side=clamp(0.5+0.56*(x/source.w-y/source.h)+plane*0.22);
        let c=mix(base,0x211c25,0.12*(1-side));
        if(veined){
            const line=s.red+s.purple;
            const depth=clamp((line-0.23)*1.41+0.18*fold+0.14*grit);
            const vein=ramp(0x490e14,0x9c111a,0xfc4631,depth+0.54*fold+0.29*fleck);
            const purple=light(0x8a187c,relief);
            c=light(c,29*bell((line-0.09)/0.05)-36*bell((line-0.22)/0.12));
            c=mix(c,mix(vein,purple,smooth(s.purple*1.7)),smooth((line-0.14)*2.23));
        }
        return mix(c,0x18141b,clamp(0.93*s.line+0.46*smooth((0.82-s.alpha)*3)));
    };
}
