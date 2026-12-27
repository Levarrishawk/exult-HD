// SPDX-License-Identifier: GPL-2.0-or-later
import {skeleton,liche} from './bones.mjs';
import {ghost} from './ghosts.mjs';
import {reaper} from './reaper.mjs';

// Each actor has two banks of 16 poses. Exult supplies the reflected
// views, and build.mjs skips all unused slots in either direction.
const brushes=new Map([
    [528,skeleton],[337,ghost],[299,ghost],[317,ghost],
    [354,liche],[519,liche],[524,reaper]
]);
export const undeadFrames=new Map(Array.from(brushes.keys(),id=>[id,32]));
export function undead(src,id,n) {
    return brushes.get(id)(src,n,id);
}
