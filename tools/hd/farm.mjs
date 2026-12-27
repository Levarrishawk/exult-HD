// SPDX-License-Identifier: GPL-2.0-or-later
import {horse} from './horses.mjs';
import {pet} from './pets.mjs';
import {livestock} from './livestock.mjs';
import {coop} from './farmstead.mjs';
import {crop} from './crops.mjs';

export const farmFrames=new Map([
    [727,32],[476,32],[796,32],[495,32],[496,32],
    [500,32],[970,32],[498,32],[423,28],[210,4]
]);
export function farmBrush(source,id,n) {
    if(id===727 || id===476 || id===796) return horse(source,id,n);
    if(id===495 || id===496) return pet(source,id,n);
    if(id===500 || id===970 || id===498) return livestock(source,id,n);
    if(id===423) return crop(source,n);
    if(id===210) return coop(n);
    throw new Error('Unknown farm shape '+id);
}
