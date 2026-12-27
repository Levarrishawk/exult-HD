// SPDX-License-Identifier: GPL-2.0-or-later
// Palette-index brushes for a few specific Trinsic materials. Each frame has
// a deterministic seed so animation and scrolling never change the texture.
const {round, floor, min, max, abs, sin, cos, sqrt, hypot} = Math;
const tone = (v, lo, hi) => min(hi, max(lo, round(v)));
export function brush(seed) {
    return () => {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        return (seed >>> 0) / 4294967296;
    };
}

// Round the most exposed corners without growing outside an original RLE run.
function silhouette({pixels,w,h}, x,y) {
    const u = x >> 2, v = y >> 2;
    const empty = (a,b) => a < 0 || b < 0 || a >= w || b >= h || pixels[b*w+a] === 255;
    const a = x%4 < 2 ? -1 : 1, b = y%4 < 2 ? -1 : 1;
    return empty(u+a,v) && empty(u,v+b) && abs(x%4-1.5) + abs(y%4-1.5) >= 2;
}

// 819 leans away from the viewer. Work along the projected stave axis and
// around its curved cross-section. The two metal hoops follow that contour.
export function barrel(source, n, seed) {
    const random = brush(seed);
    return (x,y,c) => {
        if (silhouette(source,x,y)) return 255;
        const dx = x - 26.5, dy = (y - 24.5)*1.09;
        const r = hypot(dx,dy);
        const u = (dx+dy)/Math.SQRT2, v = (dx-dy)/Math.SQRT2;
        const grain = (a,b) => sin(a*2.8 + sin(b*0.28 + a*0.7)) + 0.4*cos(0.42*b+1.3*a);
        const fleck = (random()-0.5)*0.8;
        if (r < 17.8) {
            const plank = (v+60)%8;
            if (r > 16.2 || (u < -8 && r > 13)) return tone(13-u*0.1,10,15);
            if (n === 1) return tone(12 + grain(v,u) + fleck,9,15);
            if (plank < 1.1) return 42;
            if (plank < 2) return 32;
            return tone(35 + grain(v,u)*0.65 + fleck + sin(floor(v/8))*0.7,32,39);
        }
        if (r < 23.1) {
            if (r < 19) return 40;
            if (r > 22) return 39;
            const joint = abs(sin(Math.atan2(dy,dx)*9)) < 0.19;
            return tone(34.3 + (joint ? 3 : 0) + fleck + u*0.045,32,40);
        }
        const radius = 23 + 1.7*sin(max(0,u-16)*0.073);
        const t = u - sqrt(max(0,radius*radius - v*v));
        if (t < 0 || abs(v) > radius || t > 44) return c === 0 ? 0 : 44;
        const angle = Math.asin(min(1,max(-1,v/radius)));
        const a = angle * 22;
        const light = cos(angle-1.04);
        const hoop = min(abs(t-8),abs(t-35.5));
        if (hoop < 3.6) {
            if (hoop > 2.6) return 131;
            if (abs(a%13) < 1 && hoop < 1.1) return 122;
            return tone(129 - 4*light + fleck + (hoop < 1.5 ? 0 : -1),121,131);
        }
        const gap = (a+90)%9;
        if (gap < 1 || hoop < 4.5) return 44;
        const wear = grain(a,t)*0.7 + sin(floor(a/9)*2.3) + fleck - (gap < 2 ? 1.5 : 0);
        if (angle < -0.55) return tone(184 + wear - light,182,188);
        return tone(41 - 5*light + wear,33,43);
    };
}

// A square timber post in the original oblique projection. End grain is
// concentric. Long fibers run down both faces, parallel to the silhouette.
export function post(source, n, seed) {
    const random = brush(seed);
    return (x,y,c) => {
        if (silhouette(source,x,y)) return 255;
        if (!c) return 0;
        const fleck = random()-0.5;
        if (x < 36 && y < 36) {
            const r = hypot((x-14)*1.2,y-22) + sin(y*0.29)*0.75;
            const split = y > 24 && abs(x-19-0.32*y-sin(y*0.65)) < 0.7;
            const bevel = min(x,y) < 6 ? -1.2 : max(x,y) >= 34 ? 1.4 : 0;
            return tone(139.4 + cos(r*1.46)*0.72 + fleck + bevel + (split ? 2.5 : 0),137,143);
        }
        const s = x-y;
        const fiber = s + 0.58*sin((x+y)/19) + sin(s*0.2);
        const streak = cos(fiber*1.87) + 0.53*sin(fiber*0.57+(x+y)*0.02);
        const bevel = abs(s) < 2 ? -1.65 : abs(s)>27 ? 1.25 : 0;
        return tone((s > 0 ? 112.2 : 115.2) + streak*0.77 + fleck + bevel,109,117);
    };
}

// Follow the original stone courses and terracotta joints. Interpolate only
// within each material, retaining the abrupt changes between lit and shaded
// planes. Add fine chips along steep changes of height.
export function masonry(source, n, seed, roof = false) {
    const random = brush(seed);
    const {w,h,pixels} = source;
    const shade = c => {
        if (c === 255 || !c) return -1;
        if (roof) return c === 10 ? 5 : c >= 182 ? c-176.5 : c === 46 ? 13 : c-134;
        return c >= 209 ? c-208 : c >= 148 ? c-148 : c-118;
    };
    const levels = Array.from(pixels,shade);
    function read(i,j,c) {
        if (i<0 || j<0 || i>=w || j>=h) return c;
        const t = levels[j*w+i];
        if (t < 0) return c;
        return abs(c-t)>3.8 ? c*0.80 + t*0.20 : t;
    }
    function sample(u,v,c) {
        const i = floor(u), j = floor(v), a = u-i, b = v-j;
        return (read(i,j,c)*(1-a)+read(i+1,j,c)*a)*(1-b)
             + (read(i,j+1,c)*(1-a)+read(i+1,j+1,c)*a)*b;
    }
    return (x,y,c) => {
        if (!c) return 0;
        const base = shade(c);
        const fleck = random(), pit = random();
        const u = (x-1.5)/4 + 0.13*sin(y*0.57) + 0.12*(fleck-0.5);
        const v = (y-1.5)/4 + 0.11*cos(x*0.52) + 0.12*(pit-0.5);
        const surface = sample(u,v,base);
        const edge = sample(u+0.28,v+0.28,base) - sample(u-0.28,v-0.28,base);
        const pock = pit<0.047 ? 1.2 : pit>0.965 ? -1.1 : 0;
        const texture = 0.26*cos(x*0.75+y*1.2)+0.87*(fleck-0.5) + pock;
        if (roof) {
            const value = surface*0.93 + base*0.07 + edge*0.53 + texture*0.54;
            if (value < 5.7 && c>=182) return tone(176.5+value,181,184);
            if (value < 5.65) return 10;
            return tone(134+value,139,147);
        }
        const value = surface*0.94 + base*0.06 + edge*0.46 + texture*0.72;
        if (c >= 209) return tone(208+value,209,222);
        if (c < 148) return tone(118+value,120,133);
        return tone(148+value,148,163);
    };
}
