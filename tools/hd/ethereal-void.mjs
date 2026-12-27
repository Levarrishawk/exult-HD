// SPDX-License-Identifier: GPL-2.0-or-later
// BG 48.0–3. Ray lengths are in 4x screen pixels. The sheet repeats on the
// chunk grid, so a given star never shifts when scrolling or changing light.
export const voidTiles = 4;
const bell = x => Math.exp(-x*x);

// The original blue ramp runs from dark navy at 87 to blue-white at 73.
// Integrate the sharp points before quantizing. Keep index 0 pure black.
function blue(v) {
    if (v < .047) return 0;
    if (v < 1) return Math.min(87, 79 + Math.round(8.65*(1-v)));
    return Math.max(73, 79 - Math.round(6*(v-1)));
}

export function etherealVoid({pixels, w, h}, frame) {
    if (w !== 8 || h !== 8 || frame < 0 || frame > 3) throw Error('Unexpected Void tile');
    const large = frame === 0;
    const points = [];
    for (const [i,slot] of pixels.entries()) {
        // The two crosses each have one bright center. The other frames
        // contain isolated sparks. Keep every original spark in its cell.
        if (!slot || (frame < 2 && slot > 76)) continue;
        points.push({x:(i%8)*4+2, y:Math.floor(i/8)*4+2, slot});
    }
    if (points.length !== [1,1,2,3][frame]) throw Error('Unexpected Void centers');

    function light(dx, dy, slot, phase) {
        const x = Math.abs(dx), y = Math.abs(dy);
        const r = Math.hypot(x,y);
        if (frame >= 2) {
            const bright = slot === 80;
            return ((bright ? 1.55 : 1.15)*bell(r/(bright ? 1.26 : 1.11))
                + .14*bell(r/1.87)) * phase;
        }
        const u = Math.max(x,y), v = Math.min(x,y);
        const core = (large ? 1.10 : .93)*bell(r/(large ? 2.28 : 1.88));
        const halo = (large ? .74 : .66)*bell(r/(large ? 6.65 : 4.55));
        const reach = (large ? 13.5 : 9.5) * (y>x ? phase : 2-phase);
        const ray = Math.max(0,1-u/reach);
        const cross = (large ? .82 : .65)*ray*bell(v/(.70+.62*ray));
        const diagonal = large ? .49*bell((u-v)/.92)*bell((u-3.9)/3.1) : 0;
        return (core+halo+cross+diagonal)*phase;
    }

    return (x,y) => {
        const variant = (x>>5) + voidTiles*(y>>5);
        let value = 0;
        for (const p of points) {
            const dx = (x&31)+.5-p.x, dy = (y&31)+.5-p.y;
            const phase = .92 + ((variant*11+p.x+3*p.y)&15)*.01;
            for (const a of [-.25,.25]) for (const b of [-.25,.25])
                value += .25*light(dx+a,dy+b,p.slot,phase);
        }
        return blue(value);
    };
}
