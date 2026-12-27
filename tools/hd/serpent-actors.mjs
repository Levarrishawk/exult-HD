// SPDX-License-Identifier: GPL-2.0-or-later
// The offstage actors, changes of form and alternate skins in SI.
import {light,mix} from './portraits.mjs';
import {bell,clamp,nap,noise,surface} from './husbandry.mjs';
import {profileFor} from './residents.mjs';
import {serpentPortrait} from './monitor-residents.mjs';
import {architectureBrush} from './architecture.mjs';
import {relief} from './relief.mjs';
import {remainsBrush} from './remains.mjs';

const {abs,cos,hypot,sin,SQRT1_2}=Math;
export const storyResidents=new Map([[149,669],[55,660]]);
const honey=[0x633211,0xe6ad48,0xfff5bf],brown=[0x180e11,0x46251b,0x9d6239];
const dark=[0x090916,0x251b23,0x57404a],silver=[0x4a3840,0xbfa9a5,0xfff3da];
const fair=[0x5b2b21,0xd58a65,0xffe3be],umber=[0x351510,0x955332,0xe7a566];
const bronze=[0x28120f,0x733820,0xca8051];
const tone=([lo,mid,hi],v)=>v<.5?mix(lo,mid,v*2):mix(mid,hi,2*v-1);
// The short sets have gaps in their attack cycles. They also have
// different hotspots from the extended Avatar sets in avatar_data.txt.
const skins=new Map([
    [229,[fair,brown]],[891,[umber,dark]],[893,[bronze,brown]],
    [921,[fair,honey]],[930,[fair,honey,true]],
    [1030,[bronze,brown]],[1031,[bronze,brown,true]],
    [1032,[umber,dark]],[1033,[umber,dark,true]],
    [1034,[fair,honey]],[1035,[fair,honey,true]]
]);

// Crown centres in the unreflected poses. Shift with the swing of
// the arm, not the feet. In the falls the head turns into the ground.
const hood={3:[5.7,6],9:[6,9],10:[6,5],14:[14,12],15:[11,5],
    30:[11,12],31:[12,6]};
const man={3:[4.7,5.6],5:[4.7,5.6],6:[4.7,8.6],9:[4.7,9.6],
    14:[11.6,6],15:[4.7,12],21:[4.7,5.6],24:[4.7,5.6],30:[12.6,9],31:[7,5]};
const woman={5:[4.8,6.8],6:[4.8,9.8],9:[4.8,10.8],14:[12.6,5],15:[5,11],
    25:[8.5,4.8],30:[12.5,4.8],31:[8.5,4.8]};
const bane={9:[4.1,10],14:[13,11],15:[10,4.5],30:[10,11],31:[10,4.5]};

function furHood(x,y,back,traits) {
    const a=x+.8,b=y-27,r=hypot(a+.13*b,(b-.02*a*a)*.95);
    const rim=r+.51*sin(2.36*a+.84*b)+.33*cos(2.4*b);
    if(rim>18.6)return -1;
    const hair=nap(a*.36,b*.31);
    if(back||b<-7||a>6||rim>14) {
        if(rim>16.4&&(!back||b<-5)||!back&&rim>12.2&&a<9)
            return light(mix(0x846f68,0xfff6e6,.71-.019*a-.024*b),hair*2.4-32*bell((rim-18)/.85));
        const seam=abs(a+.21*b+1-.018*b*b);
        return light(mix(0x37201e,0xaa5a2c,.86-.015*a-.024*b),
            hair-43*bell(seam/.8)+29*bell((seam-1.4)/.64)-34*bell((r-15)/2)
            +13*cos(.67*a+.11*b)*bell((b-12)/6));
    }
    const face=serpentPortrait(traits,x,y,false);
    return face<0?light(0x64402c,hair):face;
}

function storyFigure(src,npc) {
    const {id,n}=src,back=n<16,gwen=id===669,changed=id===660;
    const [skin,hair,long]=skins.get(id)??(gwen?[fair,silver]:[[0x421336,0xd55b89,0xffceb8],[0x712955,0xe986a5,0xffcfae]]);
    const [x0,y0]=gwen?hood[n]??[5.8,5.8]:changed?bane[n]??[4.2,4.35]:
        (long?woman:man)[n]??[long?4.9:4.7,4.8];
    const traits={skin,hair,long,width:(long||gwen||changed) ? .98 : 1.04,height:1,age:gwen,bald:changed,
        lip:changed?0x8c1d53:0x9d4331,part:long?-3:2,iris:npc===55?0x516e81:npc===149?0x59878b:0x4c3730};
    const fallen=n%16>=11&&n%16<=13;
    const head=profileFor('si-story-'+id+'-'+(npc??0),back,(u,v,rear)=>{
        if(gwen)return furHood(u,v,rear,traits);
        if(changed&&rear) {
            const d=hypot(u,v-27);
            if(d>13.5)return -1;
            return light(tone(skin,.83-.44*(d/13.5)**2),6*cos(u*1.37+v*.24)-1.9*u-.65*v);
        }
        return serpentPortrait(traits,u,v,rear);
    });
    // Separate the warm hood lining, white fur, boots and tan leather.
    // In the skin variants black hair shares an index with the outline.
    const cloth=surface(src,c=>{
        if(!c||c===133)return 2;
        if(gwen)return c>=102&&c<=113?3:c>=178&&c<=184?4:1;
        if(changed)return c>=73&&c<89?3:c>=89&&c<102?4:1;
        if(c===15||c===48||c===49||c===50||hair===honey&&c<=13||c>=109&&c<118||c>=132&&c<=147)return 3;
        return 1;
    },c=>{
        // Resolve each dye to its own value scale before interpolating.
        // Several unrelated ramps meet at the cuffs and shoulders.
        if(gwen) {
            if(c>=102&&c<=113)return (114-c)/12;
            if(c>=178&&c<=184)return (187-c)/9;
            if(c>=185)return (194-c)/11;
            if(c>=31&&c<=46)return (48-c)/12;
            return c<15?(16-c)/14:.25;
        }
        if(changed) {
            if(c>=73&&c<=78)return (79-c)/6;
            if(c>=89&&c<=97)return (99-c)/10;
            if(c>=178)return (191-c)/11;
            return c<16?.95:c<=21?(25-c)/11:.3;
        }
        if(c===15||c===48||c===49||c===50)return .98;
        if(c>=109&&c<=117)return (118-c)/6;
        if(c>=132&&c<=147)return .12;
        if(c<15)return hair===honey?(13-c)/11:(15-c)/8;
        if(c>=39&&c<=46)return (47-c)/9;
        return c>=178?(188-c)/10:.35;
    });
    return (i,j)=>{
        const x=(i+.5)/8-x0,y=(j+.5)/8-y0;
        const u=(x-y)*SQRT1_2,v=(x+y)*SQRT1_2,r=abs(u);
        const s=cloth(i,j);
        if(!s)return -1;
        const {mat,shade,edge,boundary}=s;
        const fold=cos(1.78*u+.63*sin(.73*v)),fibre=nap(u+.27*sin(v),v);
        let c;
        if(!fallen&&r<5.1&&v<6) {
            const ink=head(4*u,26+4*v);
            if(ink>=0)return mix(ink,0x211421,.59*edge);
        }
        if(mat===2&&!gwen)c=0x1c131b;
        else if(gwen) {
            const front=u-(back ? .06 : .16)*v;
            const sleeve=abs(front)>4.7,hem=v-20.6+.095*front*front;
            if(mat===2)c=0x311c1a;
            else if(mat===3)c=light(tone(silver,shade),(npc?1.96:1.66)*fibre);
            else if(mat===4)c=tone(fair,shade);
            else {
                const leather=v>22&&!fallen?[0x241316,0x63351e,0xb7773d]:[0x341817,0x884422,0xd99b4f];
                c=light(tone(leather,shade),9*fold+fibre*(npc ? .84 : .62)-7*boundary);
            }
            if(!fallen&&v>4&&!sleeve) {
                const sash=v-11.2+.055*front*front,opening=abs(front+.45);
                if(!back&&v<20&&opening<.64)c=light(0x4b241d,45*opening+fibre);
                if(abs(sash)<.86)c=light(0x47241c,35*bell((sash+.48)/.18));
                if(!back&&abs(sash)<.91&&abs(front)<1.3)c=light(0xc9914d,52*fold-47*sash);
                if(npc&&abs(abs(sash)-.7)<.14&&cos(8*front)>-.45)c=0xf0c477;
                if(abs(hem+.13*sin(6*u))<.83)
                    c=light(back?0x9f6339:0xe6cab1,1.97*fibre-45*hem-22*abs(hem));
                const pin=hypot(u+.6,v-6.4);
                if(!back&&npc&&pin<1.05)c=light(pin<.63?0x286d79:0xe8b356,65*(6.4-v));
            }
        } else if(changed) {
            // Keep the lilac, rose and ivory bands distinct from normal skin.
            c=tone(mat===3?[0x292356,0x6657bc,0xaca1ee]:mat===4?
                [0x451438,0x9b3676,0xed88ba]:skin,shade);
            const strand=u+.54*sin(v*.74+u*.37);
            c=light(c,9*cos(7*strand)-17*boundary+5*fold);
            if(npc)c=mix(c,0xffcecb,.32*bell((strand+1.1)/.3)*bell((v-7)/9));
        } else if(mat===3) {
            const lock=u+.37*sin(v*.87);
            c=light(tone(hair,shade),
                12*sin(5.5*lock)+fibre);
        } else {
            c=light(tone(skin,shade),-10*boundary+3*fold);
        }
        return mix(c,0x20141c,.86*edge);
    };
}

export function storyActor(src,npc) {
    if(npc!==undefined&&storyResidents.get(npc)!==src.id)return null;
    if(!skins.has(src.id)&&src.id!==669&&src.id!==660)return null;
    if(src.n<0||src.n>=32)return null;
    return storyFigure(src,npc);
}

// These are the SI-only falls. Other frames in the same shapes have
// existing regional paintings or exact matches in the Black Gate pack.
const bodies=new Map([
    [400,[3,7,8,10,30]],[402,[2,3,6,7,9,12,13,14,15,16,17,19,22,23,25,31]],
    [414,[4,5,6,7,14,22,23,28,29,30,31]],[762,[1,2,8,10,11,15,17,18,21,22,23,24,29]],
    [778,[3,8,10]],[892,[2,6,8,9,10,11,13,14,16,19,21,22,23,28,29,30,31]]
]);
const hides=new Map([
    ['scale',['762.1','762.22','762.24','778.8','892.6','892.21','892.28']],
    ['armour',['400.30','402.3','402.7','402.9','402.17','414.28','414.29','414.30','414.31']],
    ['fur',['762.2','762.10','762.11','762.17','762.29','778.3','892.16','892.23','892.30']],
    ['shell',['778.10','892.2']],['gel',['762.15','892.8','892.22']]
]);
const live=(palette,c)=>({slot:c,color:palette.readUIntBE(3*c,3)});
function fallen(src,palette) {
    const {id,n,pixels}=src;
    // The hooded figure in the ice is also Gwenno's final fall.
    if(id===400&&n===8)return {actor:true,sample:storyFigure({...src,id:669,n:13})};
    let finish='cloth';
    for(const [kind,keys] of hides)if(keys.includes(id+'.'+n))finish=kind;
    const translucent=pixels.some(c=>c>=238&&c!==255);
    const draw=remainsBrush(src,id,n,palette,noise,finish,238);
    return {surface:translucent?'spirit':'solid',sample:(i,j,c)=>
        c>=224&&c<238?live(palette,c):draw(i,j)};
}

function worm(src,palette) {
    const draw=relief(src,palette);
    return (i,j)=>{
        const s=draw(i,j);
        if(!s)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const ring=cos(5.3*(y+.42*x+.2*sin(1.36*x)));
        const gloss=bell((s.slope-38)/33);
        return mix(light(mix(s.color,0xe53724,.24),14*ring+44*gloss+.36*s.slope),0x300f1c,.84*s.edge);
    };
}

// The bird is painted into the shut cage. Its face, wing and feet
// sit behind the brass grid. Opening the door moves the frame origin
// five pixels in each direction, keeping the cage itself stationary.
function birdCage(src,palette) {
    const brass=relief(src,palette);
    const shut=src.n===1;
    return (i,j,c)=>{
        const x=(i+.5)/8+19-src.left,y=(j+.5)/8+23-src.above;
        const bar=a=>a-.5-2*Math.round((a-.5)/2);
        const u=bar(x-1),v=bar(y-1);
        const wire=d=>light(0xb88442,66*bell((d+.1)/.085)-92*abs(d)-35*d);
        if(shut&&x>1.88&&x<11.08&&y>1.98&&y<15.06) {
            if(abs(u)<.23||abs(v)<.2)return wire(abs(u)<.23?u:v);
            if(y<=6.9)return -1;
        }
        if(shut&&x>1.88&&x<18.8&&y>6.9&&y<18.1) {
            // Through the lattice only, keeping the door posts in front.
            if(abs(u)<.23&&x<17||x<12&&abs(v)<.2||abs(x-11.55)<.48)
                return wire(abs(x-11.55)<.48?(x-11.55)*.61:abs(u)<.23?u:v);
            const head=hypot((x-6.3)/3.14,(y-9.97)/2.72);
            const dx=x-11.64,dy=y-12.1;
            const wing=hypot((.88*dx+.48*dy)/5.34,(.88*dy-.48*dx)/3.04);
            const quill=sin(4.74*(y-.53*x+.053*dx*dx));
            const eye=hypot(x-5.99,y-9.49);
            const bill=hypot((x-4.24+.32*(y-11))/1.77,(y-11.46)/1.56);
            if(eye<.7)return eye<.47?hypot(x-5.82,y-9.28)<.17?0xffffff:0x140f0d:0xffd878;
            if(bill<1&&x<5.3)return light(0xe69c18,47*(11.4-y)-50*bill);
            if(head<1)return light(mix(0xc5e958,0x327135,head),6*quill-17*(y-10));
            if(wing<1)return light(mix(0x80c33c,0x155031,wing),11*quill-5*dy);
            if(y>15&&c<15)return light(0xda992a,18*quill);
            if(c<73)return c?0x37501f:0x211917;
            if(x<11.08&&y<15.06)return -1;
        }
        if(c===255)return -1;
        const s=brass(i,j);
        const wood=light(tone([0x381e11,0xa46a32,0xffda86],c===181 ? .64 :(146-c)/10),
            6*cos(11*(x+.19*y))+(s?.slope??0)*.2);
        return light(wood,21*bell((u+.2)/.17)+19*bell((v+.24)/.17)-29*bell((u-.36)/.18));
    };
}

export function storyShape(src,palette) {
    const {id,n}=src;
    if(id===838&&(n===0||n===1))return {sample:birdCage(src,palette),surface:'solid'};
    if(bodies.get(id)?.includes(n))return fallen(src,palette);
    if(id===512&&n>=0&&n<6)return {sample:worm(src,palette)};
    if(id===987&&n>=6&&n<10)return {sample:architectureBrush(src,n-5,src.hash,992,palette),surface:'solid'};
    if(id===987&&n>=11&&n<16)return {sample:figureInScene(src,palette),surface:'solid'};
    return null;
}

// Preserve the animation's own moving highlights and the fades baked
// into the vision. Anchor strokes to its hotspot as the bounds change.
function figureInScene(src,palette) {
    const draw=relief(src,palette);
    return (i,j,c)=>{
        if(c>=224&&c<238)return live(palette,c);
        const s=draw(i,j);
        if(!s)return -1;
        const x=(i+.5)/8-src.left,y=(j+.5)/8-src.above;
        const bright=clamp(s.lum/90),metal=src.id===36||src.id===53;
        const grain=nap(x+.29*y+.27*sin(y),y);
        const glint=bell((s.slope-61)/29);
        const seam=cos(4.9*(x+.67*y+.2*sin(y)));
        let ink=light(s.color,.37*s.slope+bright*(grain*.55+(metal?26:9)*glint+4*seam));
        if(src.id===36)ink=mix(ink,0xa1daff,.17*bright);
        return mix(ink,0x120f18,.7*s.edge*bright);
    };
}

export function storySprite(src,palette) {
    const {id,n}=src;
    if(id===48&&n>=0&&n<10) {
        const paint=remainsBrush(src,id,n,palette,noise,'scale',238);
        return {surface:'spirit',sample:paint};
    }
    if(n>=0&&(id===36&&n<10||id===50&&n<24||id===53&&n<15))
        return {sample:figureInScene(src,palette)};
    return null;
}
