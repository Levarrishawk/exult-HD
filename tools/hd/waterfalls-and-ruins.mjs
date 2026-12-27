// SPDX-License-Identifier: GPL-2.0-or-later
// One spring, two rock faces and a plunge pool. Measure everything from
// the NW corner of the raised spring in original screen pixels.
import {summitField} from './mountains.mjs';
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {relief} from './relief.mjs';
import {light,mix} from './portraits.mjs';

const {abs,hypot,min,max,round,sin,cos}=Math;
const repeat=(x,p)=>x-p*round(x/p);
const cut=(d,w=.21)=>33*bell((d+.27)/w)-42*bell(d/w);
const tone=(v,lo,hi)=>min(hi,max(lo,round(v)));
const glint=c=>c>=224&&c<=231;

function cascade(frame,palette) {
    const w=148,h=212,pixels=Buffer.alloc(w*h,255),origins=new Map();
    function put(src,x,y) {
        origins.set(src,[x,y]);
        for(let j=0;j<src.h;j++)for(let i=0;i<src.w;i++) {
            const c=src.pixels[j*src.w+i];
            if(c!==255)pixels[(y+j)*w+x+i]=c;
        }
    }
    // 941 is in row order. The neighbouring summits use column order.
    // Use their snow field along the open north and east edges.
    for(let k=0;k<4;k++)put(frame(941,k+1),64*(k&1),64*(k>>1));
    const crown=Buffer.alloc(128*128);
    for(let i=0;i<crown.length;i++) {
        const c=pixels[(i>>7)*w+(i&127)];
        crown[i]=glint(c)?127:c;
    }
    const summit=summitField(frame,crown,3,palette);
    // Five lifts move the top 20 pixels NW of the ground. The two
    // sloping pieces have different hot spots and interlocking cutouts.
    for(let n=8;n<=9;n++) {
        const f=frame(395,n);
        put(f,20+63+32*(n-8)-f.left,20+159-f.above);
    }
    for(let k=0;k<32;k++)for(const id of [84,110])
        put(frame(id,k),20+(id===110?64:0)+8*(k&7),180+8*(k>>3));

    // Interpolate water, foam and vegetation independently of daylight
    // RGB. In the original palette the pool and the snow share blues.
    const bed=Buffer.from(palette),masks=Buffer.alloc(768);
    for(let c=0;c<255;c++) {
        if(glint(c)) {
            masks.writeUIntBE(0xffff00,3*c,3);
            bed.writeUIntBE(0x304a55,3*c,3);
        } else if(c>=77&&c<=84)masks[3*c]=255;
        else if(c>=164&&c<=175||c===201||c===202||c===69)masks[3*c+2]=255;
    }
    const rock=relief({w,h,pixels},bed),field=relief({w,h,pixels},masks);
    function paint(i,j,c,flat) {
        if(c===255)return -1;
        // At an isolated tip the coverage kernel can fall below its
        // cutoff. Sample the same source cell at its centre in that case.
        const x=(i+.5)/8,y=(j+.5)/8;
        const cx=(i&~7)+4,cy=(j&~7)+4;
        const mask=(field(i,j)??field(cx,cy)).color,below=y>=128;
        const s=rock(i,j)??rock(cx,cy);
        const water=(below?mask>>16:mask>>8&255)/255,foam=(mask>>8&255)/255;
        const moss=(mask&255)/255;
        const grit=grain(i,j)-.5,pit=noise(.72*x,.85*y)-.5;
        const fold=noise(x*.15,y*.21)-.5;
        if(flat) {
            // Elliptical ripples widen as the two jets meet. Use the
            // coast ramp so the outflow meets the stream one tile south.
            const d=hypot((x-82)*.46,y-178);
            const rim=sin(2.28*d+1.65*fold+.54*pit);
            const froth=clamp(.72*foam+.52*bell(d/13)+.11*rim+.21*pit);
            if(glint(c)&&((i&7)===5&&(j&7)===3||rim+.54*pit>1.02))return c;
            if(water+.18*pit+.09*grit>.46) {
                const wave=noise(x*.32,y*2.3)-.5;
                return tone(82.5-8.3*froth-2.6*wave-1.6*pit-.62*rim+.9*grit,73,85);
            }
            const grainy=grit*1.3+2.1*pit+fold;
            if(moss+.3*pit>.47)return tone(170-(s.lum-82)*.053-grainy,166,175);
            if(y<186&&s.lum>95)return tone(160+(s.lum-112)*.065+grainy,154,165);
            return tone(143.4-(s.lum-65)*.046-grainy,140,147);
        }
        // Carry the lower ledges past the horizontal cut through an
        // uneven band, narrowing to zero at the edges of the two feet.
        const blend=below?1:clamp((y-119+5*fold+1.8*pit)/8)*clamp(min(x-32,101-x)/6);
        let stone;
        if(blend>0) {
            const drift=2.7*fold+.8*pit;
            const ledge=repeat(y+.38*x+drift,5.6),split=repeat(x+.42*y+.69*drift,11.2);
            const lichen=mix(s.color,0x738f33,clamp(moss+.3*pit)*.31);
            stone=light(lichen,cut(ledge,.28)+.65*cut(split,.24)+25*pit+9*grit+.45*s.slope);
        }
        if(blend<1) {
            const cap=summit(i,j,c);
            const earth=clamp(((s.color>>16)-(s.color&255)-16)/53);
            const ridge=mix(cap,light(s.color,32*pit+14*grit),.47*earth);
            stone=blend?mix(ridge,stone,blend):ridge;
        }
        if(water<.012&&!glint(c))return stone;

        // Break the vertical sheets into strands. The broad, horizontal
        // glints at the spring turn down the cliff and fan out into spray.
        const fall=clamp((y-25)/13),jet=clamp((y-78)/18);
        const u=x-jet*(.18*(y-82)+2.7*sin(.085*y))+1.06*fold+.28*pit;
        const strand=noise(u*2.2,y*.27)-.5;
        const thread=sin(u*3.54+1.7*sin(y*.26)+3.4*strand);
        const riffle=sin(3.8*y+.39*x+4.4*fold+1.6*pit);
        const crest=(1-fall)*(.62*riffle+1.25*(noise(x*.35,y*2.1)-.5))+fall*(.45*thread+1.28*strand);
        const splash=bell((y-178)/4)+.71*bell((y-83)/4)+.47*bell((y-143)/4);
        if(glint(c)&&((i&7)===4&&(j&7)===4||crest+.36*pit>.66))
            return {slot:c,color:palette.readUIntBE(c*3,3)};
        const sheen=clamp(.45+.31*crest+.56*pit+.29*fold+.14*grit+.33*splash);
        const base=mix(0x155077,0x60bfd7,sheen*1.56);
        const flow=mix(base,0xf2ffff,clamp((sheen-.34)*1.8));
        const wet=mix(stone,0x15354c,.72*bell((water-.23)/.18));
        const spray=clamp(1.36*water-.15+.18*pit+.16*strand+.12*grit);
        return mix(wet,flow,spray);
    }
    return src=>{
        const [x,y]=origins.get(src);
        if(src.flat)return {tiles:1,tint:true,sample:(i,j,c)=>paint(8*x+2*i+1,8*y+2*j+1,c,true)};
        return {surface:'ground',sample:(i,j,c)=>paint(8*x+i,8*y+j,c,false)};
    };
}

// The two surviving runs of bars also have ground-level copies. Use
// the same coordinates and materials at both elevations.
function ironwork(src,palette) {
    const model=relief(src,palette),vertical=src.id===359||src.id===904;
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=((vertical?j:i)+.5)/8,y=((vertical?i:j)+.5)/8;
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const grit=grain(i,j)-.5,pit=noise(x*1.2,y*1.4)-.5;
        if(y<13.5&&x-y<32) {
            // Round bars run down the diagonal projection. The cross
            // rails continue behind them and catch a thin line of sky.
            const bar=repeat(x-y-2.5,8.6),rail=repeat(y-4,6.1);
            const gleam=bell((bar+.44)/.46)+.67*bell((rail+.39)/.27);
            const iron=mix(0x100f14,0xbfc4ca,clamp((s.lum-9)/162));
            return light(iron,gleam*49+18*pit+11*grit-23*s.edge+.37*s.slope);
        }
        const joint=repeat(y-14,2.97),seam=repeat(x-y+4.5*round((y-14)/2.97),9);
        const brick=mix(s.color,0x9b4221,clamp(((s.color>>16)-(s.color&255))/132)*.41);
        return light(brick,.85*cut(joint,.16)+.59*cut(seam,.22)+25*pit+14*grit-18*s.edge);
    };
}

function boards(src,palette) {
    const model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=i/8,y=j/8,s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const grainline=y+.25*noise(x*.57,y*2.7),nail=hypot(x-7.3,repeat(y-2.1,6.4));
        if(x>8)return light(s.color,17*(noise(x*2,y*.7)-.5)+.45*s.slope);
        const plank=mix(0x4f2d19,0xc89061,(s.lum-29)/110);
        return light(plank,7*sin(10*grainline)+cut(repeat(y,6.4),.2)-49*bell(nail/.38)
            +36*bell((nail-.38)/.11)+11*(grain(i,j)-.5));
    };
}

// The four removable panels occupy two heights. Unskew the opening
// around the arch's centre line before painting the light within it.
// The separate pool of red light on the ground is a palette transform.
function redArch(src,palette) {
    const {n,left,above}=src,low=n<11?20:0;
    const ox=low+(n%2===0?32:0)+52-left,oy=low+27-above;
    const model=relief(src,palette);
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=ox+(i+.5)/8,y=oy+(j+.5)/8,u=x-y-27;
        const grit=grain(8*ox+i,8*oy+j)-.5,pit=noise(x,y)-.5;
        const rim=max(abs(u)-28,9+.012*u*u-y);
        if(c===23||c===25) {
            const v=1.47*(y-31);
            const r=hypot(u,v),angle=.075*r+.74*(noise(u*.095,v*.095)-.5);
            const a=u*cos(angle)-v*sin(angle),b=v*cos(angle)+u*sin(angle);
            const cloud=noise(a*.103,b*.124)-.5,wisp=noise(a*.27,b*.34)-.5;
            const flame=sin(.69*r+5.7*cloud+1.6*wisp);
            const veil=clamp(.55+.95*cloud+.31*wisp+.12*flame+.09*grit-.009*r);
            const ember=mix(0x680d25,0xf51d30,veil);
            const core=bell((r+4*cloud)/11),flare=bell((rim+1.65+.85*cloud)/1.04);
            const glow=.43*core+.63*flare+.56*bell((flame-.93)/.15)*clamp(cloud+.26);
            return mix(ember,0xffb482,glow+.23*clamp((y-38)/6));
        }
        const s=model(i,j);
        if(!s)return palette.readUIntBE(3*c,3);
        const top=y<8,bed=repeat(y-8,5),joint=repeat(top?x:u+7*round((y-8)/5),top?8:14);
        const edge=top?cut(y-7.9):cut(bed);
        const base=mix(s.color,top?0x847c74:0x403937,.47);
        const stone=light(base,edge+cut(joint)+22*pit+15*grit);
        return mix(stone,0xff5825,.58*bell((rim+pit)/2.3)*clamp((y-6)/3));
    };
}

function bramble(src,palette) {
    const model=relief(src,palette),{pixels,w,h}=src;
    return (i,j,c)=>{
        const s=model(i,j);
        // A single clear cell between crossing thorns must stay open.
        if(!s||s.edge>.78)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const branch=x-.67*y+.26*noise(x,y);
        const hue=mix(s.color,0x673717,.26);
        let color=light(hue,12*sin(6*branch)+9*cos(11*branch)+.43*s.slope-20*s.edge);
        // Each red mark seeds a pointed, folded leaf. A narrow midrib
        // separates the lit tip from the burgundy underside.
        for(let v=max(0,(j>>3)-1);v<=min(h-1,(j>>3)+1);v++)
            for(let u=max(0,(i>>3)-1);u<=min(w-1,(i>>3)+1);u++) {
                const ink=pixels[v*w+u];
                if(ink<18||ink>26)continue;
                const turn=grain(u,v)*4.4-2.2,dx=x-u-.5,dy=y-v-.5;
                const along=dx*sin(turn)+dy*cos(turn),across=dx*cos(turn)-dy*sin(turn);
                const edge=abs(across)*1.78+along*along*.57;
                if(edge>1)continue;
                const leaf=mix(0x8f1422,0xf65330,.39*grain(v,u)+.36*(across<0)+.24*(ink<=20));
                color=light(leaf,58*bell(across/.072)-34*edge-24*along-28*s.edge);
            }
        return color;
    };
}

export function ruinShape(src,palette) {
    const {id,n}=src;
    if(id===320&&(n===6||n===7))return {sample:bramble(src,palette)};
    if(id===152&&n>=9&&n<=12)return {surface:'solid',sample:redArch(src,palette)};
    if(id===441&&n===17)return {surface:'solid',sample:boards(src,palette)};
    if(id===346&&n===7||id===359&&n===8||id===899&&n===9||id===904&&n===12)
        return {surface:'solid',sample:ironwork(src,palette)};
    return null;
}

export function waterfall(frame,palette) {
    let draw;
    return src=>{
        const {id,n}=src;
        if(!((id===84||id===110)&&n<32||id===395&&(n===8||n===9)||id===941&&n>=1&&n<=4))
            return null;
        draw??=cascade(frame,palette);
        return draw(src);
    };
}
