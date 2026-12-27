// SPDX-License-Identifier: GPL-2.0-or-later
import {troll,cyclops} from './giant-kin.mjs';
import {golem} from './golems.mjs';
import {harpy} from './harpies.mjs';

// Gharl and Grod use 861, which also has six additional gestures.
// Iskander uses 380. Both versions of each creature share a brush.
const brushes=new Map([
    [533,troll],[861,troll],[501,cyclops],[380,cyclops],
    [1015,golem],[532,harpy],[753,harpy]
]);
export const giantsFrames=new Map(Array.from(brushes.keys(),id=>[id,32]));
export function giant(src,id,n,frame) {
    // Shared poses register exactly, except for the two folded rests.
    // Borrow only material boundaries. The stone shape owns its mask,
    // tones, offsets and animation even when an arm crosses a wing.
    const guide=id===753&&n%16!==0?frame(532,n):null;
    return brushes.get(id)(src,n,id,guide);
}
