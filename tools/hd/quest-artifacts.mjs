// SPDX-License-Identifier: GPL-2.0-or-later
// Serpent Isle's carried artifacts and display-map sprites. The overlay
// painter supplies the locator cross after painting the map.
import {bell,clamp,grain,noise} from './husbandry.mjs';
import {light,mix} from './portraits.mjs';
import {relief} from './relief.mjs';

const {abs,atan2,cos,floor,hypot,max,min,PI,round,sin}=Math;
const repeat=(v,p)=>v-p*round(v/p);
const live=(palette,c)=>({slot:c,color:palette.readUIntBE(3*c,3)});
const ramp=(a,b,c,t)=>t<.5?mix(a,b,t*2):mix(b,c,t*2-1);

// Keep the plotted ink anchored at every source sample. Between marks,
// reconstruct the edges on the 8x grid. A torn corner borrows only the
// colour of its own side of the tear, never the transparent palette entry.
function dyes(src,palette,colors) {
    const {w,h,pixels}=src;
    const ink=Array.from({length:255},(_,c)=>colors(c,palette.readUIntBE(c*3,3)));
    const at=(x,y,c)=>ink[pixels[max(0,min(h-1,y))*w+max(0,min(w-1,x))]]??ink[c];
    return (i,j,c)=>{
        const x=(i-3.5)/8,y=(j-3.5)/8,u=floor(x),v=floor(y);
        const a=clamp((x-u-.5)*1.24+.5),b=clamp((y-v-.5)*1.24+.5);
        return mix(mix(at(u,v,c),at(u+1,v,c),a),mix(at(u,v+1,c),at(u+1,v+1,c),a),b);
    };
}

const gold=[0x3d1e11,0xfff8c1,0xfff1b3,0xffdf78,0xfac351,0xebb13f,0xd59837,0xc48937,
    0xaa6a2a,0x89491f,0x72381b,0x592a16,0x492010,0x371912,0x251111];
const sea=[0xb7ebee,0x97dce6,0x75cbd8,0x52b4c7,0x3499b2,0x1c84a6,0x176b90,0x145379,0x0d405f,0x072f4f];
const greens=[0x9ca965,0x81944d,0x617b42,0x506639,0x364d30];
const ice=[0xf7fbff,0xe2effc,0xc8e0f5,0xabcbe7];
function islandInk(c,base) {
    if(c<gold.length)return gold[c];
    if(c>=73&&c<=82)return sea[c-73];
    if(c>=168&&c<=172)return greens[c-168];
    if(c>=196&&c<=199)return ice[c-196];
    if(c>=118&&c<=131)return ramp(0xf3edd7,0x999483,0x37363d,(c-118)/13);
    return base;
}
// Brass scale divisions on the sea chart. The two rulers have
// different starting ticks and meet at the four corner bosses.
function ruler(x,y,rim) {
    const u=min(x,201-x)-10.5,v=min(y,200-y)-10.5;
    // Stop both sequences at the corner. The bottom tick in the old
    // vertical ruler overlaps the horizontal border by three pixels.
    const a=u<4?u:repeat(x-19.5,16);
    const b=v<9?v:repeat(y-10.5,16);
    const d=abs(a)+abs(b);
    if(d<3.46&&(abs(u)<4||abs(v)<4)) {
        if(d>3.12)return 0x462417;
        const facet=(abs(a)>abs(b)?a:b)/max(.1,d);
        return light(0xd89831,75*bell((d-2.61)/.16)-64*facet+68*bell(d/.74));
    }
    if(rim<7.85) {
        const patina=8*sin((x+y)*.36)+6*sin(5*rim)+7*(noise(x,y)-.5);
        const bevel=bell((rim-1.27)/.36)+bell((rim-5.16)/.45);
        const wood=ramp(0x301610,0x965127,0xca8738,rim/7.45);
        return light(wood,patina+55*bevel-69*bell((rim-4.32)/.34)-33*bell((rim-7.62)/.25));
    }
    const t=min(abs(u),abs(v));
    if(t<1.91)return light(0xe7b952,47*bell((t-.81)/.35)-135*bell(t/.41)-117*bell((t-1.74)/.32));
    return null;
}

function rose(x,y) {
    const r=hypot(x,y),a=atan2(y,x);
    const local=repeat(a,PI/4),u=r*sin(local),v=r*cos(local);
    const point=round(a*4/PI)%2===0?11.7:9.5;
    const edge=abs(u)-(point-v)*.315;
    const sheen=cos(a+2.34);
    if(r<3.27)return light(0xe7ae45,29*sheen+51*bell((r-2.76)/.13)-74*bell((r-1.97)/.16));
    if(r<3.65||abs(edge)<.24)return 0x34171a;
    if(edge<0)return light(u>0?0xf5ce71:0x9c5620,24*sheen-18*abs(u));
    const mark=bell(sin(a*24)/.21)*clamp((r-9.64)*2);
    const plate=ramp(0x331413,0x996132,0xeeb361,1.14-r*.071);
    return light(plate,23*sheen+70*mark+82*bell((r-11.62)/.21)-46*bell((r-12.28)/.31));
}

function island(src,palette) {
    const draw=dyes(src,palette,islandInk);
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const base=draw(i,j,c),fibre=grain(i,j)-.5;
        const swell=noise(x*.32,y*.38)-.5;
        const rim=min(x,y,src.w-x,src.h-y);
        if(rim<14) {
            const trim=ruler(x,y,rim);
            if(trim!==null)return trim;
        }
        if(hypot(x-35.5,y-147.5)<12.6)return rose(x-35.5,y-147.5);
        if(c>=73&&c<=82) {
            const wave=sin(5.8*y+2.6*swell+1.4*sin(x*.51)+.23*x);
            const glint=clamp((wave-.55)*2.4)*noise(x*.91,y*1.8);
            return light(base,12*fibre+14*swell+glint*22+5*wave);
        }
        if(c<15) {
            const scroll=y<28&&x>21&&x<151;
            const gleam=scroll?19*bell((y-16.76)/.38)-25*bell((y-25.83)/.42):0;
            const letter=scroll&&c===0?mix(base,0x2d170b,.29):base;
            return light(letter,gleam+10*fibre+9*swell+7*sin(.57*x+.33*y));
        }
        if(c>=168&&c<=172) {
            const leaf=noise(x*1.8,y*1.7)-.5;
            return light(base,leaf*37+12*fibre+16*swell);
        }
        const fold=noise((x-y*.4)*.74,(y+x*.48)*.58)-.5;
        const ridge=19*bell((fold+.053)/.061)-17*bell(fold/.052);
        return light(base,14*fibre+23*fold+12*swell+ridge);
    };
}

const vellum=[0x2a170e,0,0,0,0,0,0,0xe4bc76,0xd9ac6a,0xc79557,
    0xb38249,0x956337,0x794625,0x5e341e,0x382117];
function parchment(src,palette) {
    const darkPath=src.id===57;
    const draw=dyes(src,palette,(c,base)=>{
        if(c===0||c>=7&&c<=14)return vellum[c];
        if(darkPath&&c>=26&&c<=30)return mix(0x993921,0x38121c,(c-26)/4);
        if(c===30)return 0x321916;
        if(c===23)return 0xc32b1a;
        return base;
    });
    return (i,j,c)=>{
        if(c===255)return -1;
        if(c>=224)return live(palette,c);
        const x=(i+.5)/8,y=(j+.5)/8;
        const paper=draw(i,j,c);
        const stain=noise(x*.063,y*.071)-.5,wrinkle=noise(x*.4,y*.41)-.5;
        const fibre=11*(noise(x*.82,y*4.2)-.5)+7*(noise(x*3.9,y*.57)-.5);
        const edge=min(x,y,src.w-x,src.h-y);
        // The Dark Path and Hawk sheets are folded in thirds. Preserve
        // the asymmetrical folds of Silverpate's damaged chart.
        const crease=src.id===58?0:min(abs(repeat(x,105)),abs(repeat(y,63.6)));
        const relief=src.id===58?0:13*bell((crease-.85)/.53)-19*bell(crease/.56);
        const ink=c===0||c>=13&&c<=30;
        const pigment=mix(paper,darkPath?0x54151a:0x2a1b17,ink?.12:0);
        return light(pigment,(fibre+24*stain+12*wrinkle+10*(grain(i,j)-.5)
            +relief-24*bell(edge/3.1))*(ink?.47:1));
    };
}

export function questChart(src,palette) {
    if(src.n!==0)return null;
    if(src.id===22)return {sample:island(src,palette),surface:'solid'};
    if(src.id>=57&&src.id<=59)
        return {sample:parchment(src,palette),surface:'solid',highColors:src.id===58};
    return null;
}

// Compass frame zero points north. Keep the dial fixed while turning the
// arrow, with a wide vermilion head and a narrower counterweight.
function compass(n) {
    const angle=n*PI/4,dx=sin(angle),dy=-cos(angle);
    return (i,j,c)=>{
        const x=(i+.5)/8-5.5,y=(j+.5)/8-5.5,r=hypot(x,y);
        if(r>5.24)return -1;
        const a=atan2(y,x),sun=cos(a+2.29),grit=grain(i,j)-.5;
        if(r>4.02) {
            const bevel=bell((r-4.56)/.39),stamp=sin(32*a);
            const rim=ramp(0x301812,0xcf882e,0xffec96,bevel*(.81+.23*sun));
            return light(rim,7*grit+13*stamp*bevel+44*bell((r-4.16)/.08));
        }
        const t=x*dx+y*dy,u=x*dy-y*dx;
        if(r<.62)return light(0x8a481d,122*bell(hypot(x+.2,y+.2)/.25)-56*r);
        if(t>0&&t<3.66&&abs(u)<(t>1.84?.61*(3.66-t):.29))
            return light(u<0?0xfa4f35:0x9d1622,29*bell(u/.13));
        if(t<0&&t>-3.37&&abs(u)<.49+.11*t)return u<0?0x9b2528:0xee7751;
        const tick=abs(sin(16*a)),long=abs(sin(4*a))<.19;
        if(r>3.87||r>(long?2.8:3.42)&&tick<.46)return 0x57351c;
        const shadow=bell((u+.23)/.42)*bell(t/3.1);
        return light(0xf2ead1,-18*cos(8*a)*bell((r-2.1)/1.4)-58*shadow+10*grit-23*bell((r-3.86)/.3));
    };
}

function harp(src,palette) {
    const metal=relief(src,palette),side=src.n===0;
    return (i,j,c)=>{
        const s=metal(i,j);
        if(!s||s.edge>.78)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=side?x-y*.83-2.2:x-3,v=side?y-4:y-4.6;
        if(c>=120&&c<=129) {
            const string=repeat(u-.48,1);
            const back=mix(0x342317,0x876840,clamp(v/5));
            return mix(back,light(0xe3d9bc,35*cos(v*1.6+u)),bell(string/.17));
        }
        const gold=ramp(0x2e1911,0xc67d21,0xffe48a,s.lum/184);
        const twist=sin(6*y+2*x)+.62*sin(5*x-1.6*y);
        return light(gold,14*twist+.63*s.slope-26*s.edge+28*bell((v+.27)/.28));
    };
}

function spellbook(src,palette) {
    const model=relief(src,palette);
    return (i,j,c)=>{
        const s=model(i,j);
        if(!s||s.edge>.78)return -1;
        const x=(i+.5)/8,y=(j+.5)/8,pit=noise(3.4*x,3.1*y)-.5;
        if(src.n>=1&&src.n<=4) {
            // Open books are held at different heights. The last
            // three drawings are the darker variant of the binding.
            const crimson=src.n===1;
            if(x>1&&x<5.48&&y>1.35&&y<6.63) {
                const v=y-.39*bell((x-4.8)/1.17);
                const paper=crimson?0xf4cc91:0xcac3a7;
                const line=bell(repeat(v,.86)/.078)*clamp((x-1.4)*(4.92-x));
                return light(paper,8*pit-53*line-48*bell((x-1.43)/.3)-63*s.edge);
            }
            const edge=bell((x-5.7)/.17)+bell((y-x*.82-5.61)/.19);
            return light(mix(s.color,crimson?0x8c1922:0x2e263b,.48),.55*s.slope+13*pit-40*s.edge+64*edge);
        }
        const u=x-4.6,v=y-4.64,r=hypot(u,v);
        if(x<8.94&&y<8.98) {
            const inset=min(x,y,9-x,9-y);
            const corner=hypot(abs(u)-3.06,abs(v)-3.06);
            const ring=abs(r-2.16);
            // Raised brass corners and the loop on the binding.
            if(corner<.63||ring<.22||abs(u)<.17&&v>-.34&&v<3)
                return light(0xe9ad49,46*cos(3.4*corner)+26*pit-18*v);
            const leather=mix(0x39111c,0xbb2431,clamp(inset*1.47));
            return light(leather,32*pit+33*bell((inset-.69)/.12)-27*bell((ring-.32)/.16));
        }
        if(c===103||c===110||c===95)
            return light(0xc99d63,18*sin(12*(x>9?x:y))+19*pit-39*s.edge);
        return light(mix(s.color,0x611326,.36),.51*s.slope+14*pit-31*s.edge);
    };
}

// The first cloth map carries the island in miniature. The three other
// folded charts have separate ink and fold patterns.
function folded(src,palette) {
    const draw=dyes(src,palette,src.n===0?islandInk:
        (c,base)=>c===0||c>=7&&c<=14?vellum[c]:base);
    return (i,j,c)=>{
        if(c===255)return -1;
        const x=(i+.5)/8,y=(j+.5)/8,t=min(x,16-x,y,16-y);
        const thread=6*cos(8*x)+5*cos(8*y)+8*(grain(i,j)-.5);
        const crease=repeat(x+.13*sin(y),5.33);
        const fold=17*bell((crease+.36)/.27)-21*bell(crease/.25);
        return light(draw(i,j,c),thread+fold+13*bell((t-.85)/.24)-19*bell(t/.6));
    };
}

// Longitudinal and transverse blade coordinates, in Classic pixels.
// The short poses end at the wielder's hand. The two diagonal Black
// Sword frames include the grip beyond the curved quillons.
function blade(src,palette) {
    const {id,n,w,h}=src,dark=id===806,wood=id===520,model=relief(src,palette);
    const diagonal=n===1||dark&&n===0;
    const end=dark?(diagonal?25.6:20.7):wood?(n===0?17.35:n===1?18: min(20,max(w,h)-1.5)):
        n===0?19.5:n===1?15.4:18.1;
    return (i,j,c)=>{
        if(c>=224&&c!==255)return live(palette,c);
        const s=model(i,j);
        if(!s||s.edge>.78)return -1;
        const x=(i+.5)/8,y=(j+.5)/8;
        const u=diagonal?(x-y)*Math.SQRT1_2:n===3?y-h/2:x-w/2;
        const v=diagonal?(x+y)*Math.SQRT1_2:n===3?w-x:n===4||wood&&n===0?h-y:y;
        const grit=grain(i,j)-.5;
        if(wood) {
            const grainline=sin(10*u+.43*sin(v*.63)+.38*sin(7*u-v*.6));
            const timber=ramp(0x30180c,0xab6125,0xedbd67,s.lum/185);
            const wrap=v>end+1?sin(6*v)*18:0;
            return light(timber,grainline*13+wrap+8*grit-32*s.edge+.49*s.slope);
        }
        if(v<end) {
            const k=abs(u),fraction=v/end;
            const width=dark?1.46:n===0?1.54:.66;
            const lip=bell((k-width*min(1,.2+v*.22))/.17);
            const ridge=bell((u+.04)/.17);
            const shine=bell((fraction-.7+.12*u)/.16);
            const face=dark?mix(0x0c0c1b,0x413d55,fraction):mix(0x424654,0xc4cbd2,fraction);
            const d=(u<0?21:-8)+lip*80+ridge*49+shine*33+8*grit;
            const fuller=dark?27*bell((k-.69)/.13):0;
            const metal=light(face,d-fuller);
            return mix(light(metal,-38*s.edge),0x121118,clamp((k-width-.12)*1.6+.71*s.edge));
        }
        if(dark) {
            const gem=hypot(u,v-(diagonal?29.7:23.45));
            if(gem<1.28)return light(mix(0x79e1ff,0x1c2278,gem/.93),54*bell((gem-.91)/.09));
            const ring=bell(repeat(v,.87)/.15);
            const iron=mix(0x14101e,0x99919a,s.lum/148);
            const barb=bell((abs(u)-3.2)/.36)*bell((v-end-1)/2.3);
            return light(iron,.64*s.slope+26*ring+10*grit-25*s.edge+54*barb);
        }
        if(c>=24&&c<=29)return light(0x8f2129,24*sin(7*v)+9*grit);
        const grip=light(s.color,.61*s.slope+14*grit-27*s.edge);
        return c>=5&&c<=13?mix(grip,0xffc15b,.37):grip;
    };
}

// Estimate the head and grip from the two material ramps for each
// throwing pose. Their connecting axis turns the bevel with the axe.
function axe(src,palette) {
    const {w,pixels}=src,model=relief(src,palette);
    function centre(lo,hi) {
        let x=0,y=0,n=0;
        for(const [p,c] of pixels.entries())if(c>=lo&&c<=hi){
            x+=p%w+.5;y+=floor(p/w)+.5;n++;
        }
        return [x/n,y/n];
    }
    const [hx,hy]=centre(118,132),[tx,ty]=centre(210,216);
    const angle=atan2(ty-hy,tx-hx),dx=cos(angle),dy=sin(angle);
    return (i,j,c)=>{
        // Cut the rotating gold flashes into the haft as small studs.
        if(c>=224&&c!==255) {
            const d=hypot((i&7)-3.5,(j&7)-3.5);
            if(d<3.28)return live(palette,c);
            return d<3.88?0x6e421c:0x372314;
        }
        const s=model(i,j);
        if(!s||s.edge>.78)return -1;
        const x=(i+.5)/8-hx,y=(j+.5)/8-hy;
        const u=dx*y-dy*x,v=dx*x+dy*y,grainline=sin(u*8+.4*sin(v*.72));
        if(c>=210&&c<=216||c>=143&&c<=145) {
            const haft=mix(0x42231b,0xe3b57c,s.lum/199);
            return light(haft,14*grainline-27*s.edge+29*bell(repeat(v,3.1)/.15));
        }
        const bevel=sin(.91*abs(u)+.3*v+.35*sin(v));
        const edge=abs(u)-5.35-.21*v;
        const inscribed=bell((edge+.94)/.11)*clamp(1-s.edge);
        const nick=bell((v-.14*abs(u)+.47)/.16);
        const reflection=bell((v+.77-.29*abs(u))/.61);
        const metal=ramp(0x191928,0x787980,0xe9f2ff,s.lum/211);
        const gleam=31*bell(edge/.34)-41*inscribed+19*nick;
        return light(metal,gleam+14*bevel+43*reflection+8*(grain(i,j)-.5)+.55*s.slope-32*s.edge);
    };
}

// The three shared book poses otherwise come from a different binding.
export const repaintBook=(id,n)=>id===761&&n>=2&&n<=4;

export function questArtifact(src,palette) {
    const {id,n}=src;
    if(n<0)return null;
    if(id===178&&[0,2,3,4].includes(n))return {sample:folded(src,palette),surface:'solid'};
    if(id===506&&n<2)return {sample:harp(src,palette),surface:'solid'};
    if(id===761&&n<=5)return {sample:spellbook(src,palette),surface:'solid'};
    if(id===988&&n<8)return {sample:compass(n),surface:'solid'};
    if([520,535,806].includes(id)&&n<5)return {sample:blade(src,palette),surface:'solid'};
    if(id===552&&(n<=4||n>=8&&n<24))return {sample:axe(src,palette),surface:'solid',highColors:true};
    return null;
}
