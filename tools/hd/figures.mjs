// SPDX-License-Identifier: GPL-2.0-or-later
// Brushes use the original dye, skin, hair and metal ramps. The direction
// of the light and the detail on a given pose do not depend on frame order.
import {headArt, mix, light, rgb, turnedHead} from './portraits.mjs';
import {crown,dress,partyMember,sleeve} from './companions.mjs';
const {abs, min, max, round, sin, cos, exp} = Math;
const clamp = (a,lo,hi) => min(hi,max(lo,a));
// A ramp starts with its lightest color. For example 162 is the darkest
// limestone shade, while 163 is the pale start of the grass ramp.
const ramps = [[1,14],[16,30],[31,46],[47,58],[59,73],[74,87],[88,101],
    [102,117],[118,133],[134,147],[148,162],[163,177],[178,191],[192,199],[209,223]];
const ramp = Array.from({length:256}, (_,c) => ramps.find(([lo,hi]) => lo<=c && c<=hi) || [c,c]);
const weight = Array.from({length:16}, (_,i) => {
    const x = (i%4-1.5)/4, y = ((i>>2)-1.5)/4;
    const kernel = [];
    for (let v=-1; v<=1; ++v) for (let u=-1; u<=1; ++u) {
        const r2 = (u-x)**2 + (v-y)**2;
        if (r2 < 1.16) kernel.push([u,v,(1.16-r2)**2]);
    }
    return kernel;
});

// Resolve material boundaries first. Interpolate the shade only within the
// winning ramp, so a face, collar or buckle cannot bleed into a neighbor.
export function contour({w,h,pixels}, brush, taper = true) {
    const at = (x,y) => x<0 || x>=w || y<0 || y>=h ? 255 : pixels[y*w+x];
    const weights = new Float64Array(256);
    return (x,y,original) => {
        const i=x>>2, j=y>>2, kernel=weight[(y&3)*4+(x&3)];
        const own = ramp[original][0];
        let best = own, high = 0;
        for (const [u,v,k] of kernel) {
            const c = at(i+u,j+v), group = ramp[c][0];
            // Allow a fine taper on outside corners. The original RLE
            // coverage always bounds the silhouette, including its holes.
            const bias = c===255 ? (taper ? 1.36 : 0) : c===0 ? 0.83 : 1;
            const score = weights[group] += k*bias;
            if (score>high) { high=score; best=group; }
        }
        let total=0, sum=0, slope=0, nearest=original, top=0;
        for (const [u,v,k] of kernel) {
            const c = at(i+u,j+v), group = ramp[c][0];
            weights[group]=0;
            if (group!==best) continue;
            if (k>top) { nearest=c; top=k; }
            total+=k;
            sum+=k*c;
        }
        if (best===0 || best===255 || best===15) return best;
        const mean = sum/total;
        for (const [u,v,k] of kernel) {
            const c = at(i+u,j+v);
            if (ramp[c][0]===best) slope+=k*(c-mean)*(u+v);
        }
        const [lo,hi]=ramp[best];
        const value = mean*0.91+nearest*0.09;
        return clamp(round(brush(x,y,lo,value,slope/total,nearest)),lo,hi);
    };
}

// Each output pixel receives four samples. Reconstruct the outer silhouette
// separately from the internal material boundaries. The wider footprint for
// the silhouette rounds the old pixel corners without blurring cloth into skin.
const footprints = Array.from({length:64}, (_,i) => {
    const x=(i%8-3.5)/8, y=((i>>3)-3.5)/8;
    const taps=[];
    let total=0, fine=0;
    for(let v=-2;v<=2;v++) for(let u=-2;u<=2;u++) {
        const r2=(u-x)**2+(v-y)**2;
        const border=Math.exp(-r2/1.09);
        total+=border;
        const thin=Math.exp(-r2/0.49);
        fine+=thin;
        taps.push({u,v,border,thin,area:Math.exp(-r2/0.86),wash:Math.exp(-r2/2.15),detail:Math.exp(-r2/0.43)});
    }
    for(const tap of taps) {
        tap.border/=total;
        tap.thin/=fine;
    }
    return taps;
});

// Interpolate each material continuously, using the source colors as
// anchors. Keep sharp highlights on steel and quieter shadows in cloth.
function material(palette,group,value,relief) {
    const [lo,hi]=ramp[group];
    const t=clamp(value,lo,hi), a=Math.floor(t), b=min(a+1,hi);
    const ink=i=>rgb(palette[i*3],palette[i*3+1],palette[i*3+2]);
    let color=mix(ink(a),ink(b),t-a);
    if (group===118) {
        const dark=0x14141a, mid=0x6c6d71, pale=0xd2d5d1;
        const d=clamp((132-value)/14,0,1);
        color=d<0.42?mix(dark,mid,d/0.42):mix(mid,pale,(d-0.42)/0.58);
        color=mix(color,0xfffaef,0.95*exp(-(((value-118.4)/1.12)**2)));
        const bevel=exp(-(((value-121.3)/0.56)**2))*20-exp(-(((value-126.9)/0.66)**2))*14;
        return light(color,clamp(29*relief,-37,38)+bevel);
    }
    if(group===31) {
        color=mix(color,mix(0x402214,0xe59a38,(45-t)/7),0.43);
    } else if(group===178) {
        color=mix(color,mix(0x552919,0xe6aa79,(188-t)/9),0.38);
    } else if(group===16) {
        color=mix(color,mix(0x390e20,0xde392b,(28-t)/6),0.36);
    } else if(group===1) {
        color=mix(color,mix(0x754117,0xf9d469,(10-t)/7),0.46);
    }
    return light(color,clamp((group===16?1:12)*relief,-18,20));
}

const bell=(x,w)=>exp(-((x/w)**2));

export function figure(source,id,n,palette,resident,variant) {
    const {w,h}=source;
    const avatar=id===721 || id===989, party=!resident && partyMember(id);
    const rear=n<16;
    const head=party ? crown(id,n) :
        !resident && id===319 && n>=16 && n<=26 ? [0,n===21?8:n===24?4:0] : undefined;
    const wideArms=avatar && [14,15,30,31].includes(n);
    const reaches=[1,3,4,5,6,7,8,9,21,24].includes(n);
    const portrait=head && (!rear || source.pixels.some(c=>c!==255)) && headArt(id,rear,variant);
    const [originX,originY]=head ?? [0,id===720 && n===2?4:0];
    const pixels=source.pixels.map((c,i)=>{
        if(resident && c!==255)return resident.dye((i%w)*4+2,Math.floor(i/w)*4+2,c);
        if (party && c!==255) {
            const x=(i%w)*4+2-originX, y=Math.floor(i/w)*4+2-originY;
            const u=(x-y)*Math.SQRT1_2, v=(x+y)*Math.SQRT1_2;
            // Iolo's coat uses four palette ramps for one fabric. Resolve
            // those dyes before sampling so the folds shade continuously.
            if(id===465) {
                if(c===34||c===35)return c+102;
                if(c>=109&&c<=117)return c+27;
                if(c>=178 && c<=191 && (v>=84 || (v>=75 && abs(u)<11)))return 138+(c-180)*0.55;
            }
            if(id===489 && rear && portrait && v<38 && c>0 && c<10)return 143;
            // Julia's deeper ochre folds use the same brown as her hair.
            // Katrina's skirt continues into a second, cooler shadow ramp.
            if(id===454 && (c===185||c===186) && portrait && v>=74)return c-143;
            if(id===452 && c>=217 && c<=223)return 113+(c-217)*0.57;
            if(id===452 && c===33)return 105;
            if(portrait && (id===454||id===452) && v<59 && abs(u)<20 && c>=178 && c<=190) {
                if(id===452)return 153;
                if(rear && v>40)return 186;
                return v<46?153:187;
            }
            if(id===490 && rear && portrait && v>36 && v<62 && abs(u)<17 && c>=178 && c<=190)
                return 113;
            // Continue the collar into the old hair, before interpolation.
            // The long outer locks overlap the lifted arm in some poses.
            if(portrait && v<65 && (id===989||id===490) &&
                ((c>0 && c<15) || (c>=48&&c<=50) || (c===15 && v<36))) {
                if(u>19 && v<39 && !(wideArms||reaches))return 255;
                if(id===490)return min(116,111+abs(u)*0.26);
                return min(29,24+abs(u-5)*0.18);
            }
        }
        // Treat white glints in the hair as the pale end of the gold ramp.
        if((avatar || id===490) && (c===15 || (c>=48 && c<=50))) {
            // A stride can move the crown by several logical pixels. Follow
            // the nearby gold instead of using a fixed band across the head.
            const row=Math.floor(i/w), col=i%w;
            let gold=0;
            for(let y=max(0,row-2); y<=min(h-1,row+2); ++y)
                for(let x=max(0,col-2); x<=min(w-1,col+2); ++x) {
                    const neighbor=source.pixels[y*w+x];
                    if((neighbor>0 && neighbor<10) || (neighbor>=48 && neighbor<=50)) ++gold;
                }
            if(gold<3) return c===15 ? 118 : c;
            return c===15 ? 1 : c-47;
        }
        // Remap the isolated out-of-ramp accents to the surrounding dye.
        if(id===489 && c===250) return 70;
        if(id===487 && (c===208 || c===223))return 116;
        return c===15 ? 118 : c;
    });
    const area=new Float64Array(256);
    const mass=new Float64Array(256);
    const lightSide=new Float64Array(256);
    const shade=new Float64Array(256);
    const broad=new Float64Array(256);
    const wash=new Float64Array(256);
    const volume=new Float64Array(256);
    const used=new Uint8Array(25);
    return (sx,sy) => {
        const x=(sx-0.5)/2-originX,y=(sy-0.5)/2-originY;
        const across=(x-y)*Math.SQRT1_2, down=(x+y)*Math.SQRT1_2;
        if (portrait && down<56 && abs(across)<21) {
            const c=portrait(x,y);
            if(c!==-1) return c;
        }
        // In the two arms-up poses the original, larger head hid the
        // shoulder. Continue the sleeve behind the smaller profile.
        if (portrait && wideArms && n!==15 && x>-4 && x<17 && y>16 && y<42) {
            const along=(x+1)*0.80+(y-24)*0.60;
            const width=5.1+clamp(along/9,0,1);
            const side=(y-24)*0.80-(x+1)*0.60;
            const d=Math.hypot(side,max(0,-along,along-16));
            if (d<width) {
                if (d>width-0.89) return 0x19171c;
                return mix(0x26232a,0x999ea4,0.86*bell(side+1.9,2.6)*bell(along+1,8.9));
            }
        }
        if (!resident && !party && !head && n<=2 && id!==720 && down<43 && abs(across)<29) {
            const scale=clamp((43-down)/10,0,1)*clamp((26-abs(across))/9,0,1)
                *clamp((36-x)/7,0,1);
            sx+=round((across*0.22+(down-39)*0.21)*Math.SQRT2*scale);
            sy+=round((-across*0.22+(down-39)*0.21)*Math.SQRT2*scale);
        }
        const i=sx>>3, j=sy>>3;
        const taps=footprints[(sy&7)*8+(sx&7)];
        let covered=0,thin=0,count=0;
        for (let k=0;k<taps.length;k++) {
            const t=taps[k], a=i+t.u, b=j+t.v;
            if(a<0 || b<0 || a>=w || b>=h) continue;
            const c=pixels[b*w+a];
            if(c===255) continue;
            covered+=t.border;
            thin+=t.thin;
            const group=c===133 ? 0 : ramp[c][0];
            if(area[group]===0) used[count++]=group;
            area[group]+=t.area;
            wash[group]+=t.wash*c;
            volume[group]+=t.wash;
            mass[group]+=t.detail;
            broad[group]+=t.area*c;
            lightSide[group]+=t.area*(t.u+t.v);
            shade[group]+=t.detail*c;
        }
        // Keep a slender dark contour where the artist placed an outline.
        // Allow the curve to run through a formerly transparent inside corner.
        // Preserve narrow tips which have little surrounding mass.
        covered=max(covered,thin-0.095);
        let best=0, high=0, value=0, ink=0, relief=0, direction=0;
        for(let k=0;k<count;k++) {
            const g=used[k];
            if(g===0) ink=area[g];
            const score=area[g]*(g===0 ? 0.52 : 1);
            if(score>high) {
                high=score;
                best=g;
                value=shade[g]/mass[g];
                const local=broad[g]/area[g];
                relief=local-value;
                const wide=wash[g]/volume[g];
                if(party || resident) {
                    value=g===118?0.38*value+0.47*local+0.15*wide:0.28*local+0.72*wide;
                } else if(g===16 || g===88) value=0.84*wide+0.16*local;
                else if (g===118) value=value*0.57+local*0.43;
                else value=value*0.46+local*0.35+wide*0.19;
                direction=lightSide[g]/area[g]-((sx&7)+(sy&7)-7)/8;
            }
            wash[g]=volume[g]=area[g]=mass[g]=shade[g]=broad[g]=lightSide[g]=0;
        }
        if (resident) {
            const c=resident.profile((sx+0.5)/2,(sy+0.5)/2,covered);
            if(c!==undefined)return c;
        }
        if (covered<0.575) return -1;
        if (portrait && party) {
            const scale=id===489?0.79:1;
            const u=across/scale, v=down/scale;
            // Keep the raised forearms either side of the hair. Restore the
            // edge of the hood behind the cheek, inside the old head mask.
            const raised=wideArms || (u>0 && reaches) || (u<0 && [17,19,20,22,23,25].includes(n));
            const left=id===490?24:18.5, right=id===989||id===490?21.5:19.5;
            const blouse=id===454||id===452;
            const extent=id===489?20:blouse?22:id===460?23:u<0?left:right;
            const outside=abs(u)>extent || (wideArms && v<4);
            // In the dress poses the far shoulder meets the former hair
            // contour. Keep the sleeve intact behind the new hairline.
            const forearm=raised && outside && (u>0 || !(blouse||id===460));
            const shoulder=forearm ? -Infinity : blouse ? 35+0.003*u*u : 34+0.008*u*u;
            if (v<shoulder) return -1;
            if (v<shoulder+0.85 && abs(u)>9) return 0x211817;
            if(v<51 && abs(u)<21) {
                const hair=id===721||id===488?best===1:id===465?best===118:id===487?best===148:false;
                if(hair || (v<41 && abs(u)<10)) {
                    const cloth=avatar?0x932030:id===490?0x5b3c30:0x904824;
                    return mix(0x301815,cloth,min(1,(v-34)/11)*(1-0.32*bell(u,9)));
                }
            }
        }
        if (!party && portrait && down<55 && x>=-2 && y>=-2 && abs(across)<34) {
            // Cap the cutout at the original hairline. Preserve the raised
            // arms, even when the same palette slots also occur in the hair.
            const farArm = [17,19,21,22,23,24,25,30,31].includes(n);
            const left = farArm ? 46+across : 57+across;
            const right = [17,21,24,25,30,31].includes(n) ? 54-across : 69-across;
            const shoulder=min(left,right,36+max(0,abs(across)-8)*0.46);
            if (down<shoulder) return -1;
            if (down<shoulder+1 && abs(across)>9) return 0x1e1513;
        }
        if(best===0 || covered<0.66) return 0x161317;
        if(party && !portrait) {
            const ink=turnedHead(id,n,(sx+0.5)/8,(sy+0.5)/8,best,variant);
            if(ink!==-1)return ink;
        }
        const rim=ink/(high+ink);
        value+=rim*rim*5.9+clamp((0.825-covered)*6,0,1)*4.6;
        // Slot 73 is the pale start of blue, adjacent to the darkest green.
        if(party && best===59)value=min(value,72);
        let color=material(palette,best,value,relief);
        if(party && best===118 && (avatar || id===488 || id===462)) {
            // A broad, cool sky reflection with a narrow warm highlight
            // above it. Keep the two sides of the plate rim distinct.
            color=mix(color,0x34415a,0.32*bell(value-126,2.85));
            color=light(color,18*bell(value-122.5,0.6)-14*bell(value-124,0.88));
        }
        const lip=bell(high-1.94,0.28);
        if(id===460 && best===59)color=mix(color,mix(0x14200e,0x709136,(72-value)/5.5),0.72);
        if(id===452 && best===102)color=mix(color,mix(0x312320,0xc6a994,(116-value)/11),0.56);
        const sheen=party || resident ? (best===118?0.58:0.29) : best===118 ? 1 : 0.53;
        color=light(color,sheen*clamp(direction*110,-47,56)*lip);
        if(resident)return resident.costume((sx+0.5)/2,(sy+0.5)/2,best,color,value,high);
        if (portrait && party) color=dress(id,n,across,down,best,color);
        if (id===465) color=sleeve(n,(sx+0.5)/8,(sy+0.5)/8,color);
        if (portrait && down<50 && abs(across)<17) {
            color=mix(color,0x361c15,0.5*exp(-(((down-39)/5.8)**2+(across/11.4)**2)));
        }
        return color;
    };
}
