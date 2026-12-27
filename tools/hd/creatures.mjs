// SPDX-License-Identifier: GPL-2.0-or-later
import {gremlin,emp,mongbat,headless} from './forest-creatures.mjs';
import {slug,slime,corpser,splash} from './caverns.mjs';
import {wisp,gazer} from './apparitions.mjs';

const brushes=new Map([
    [513,gremlin],[784,emp],[661,mongbat],[491,slug],[529,slime],
    [499,corpser],[534,wisp],[514,headless],[511,gazer],
    [479,emp],[288,splash]
]);
// Named emps use 479. The separate slime splash has only 24 slots.
export const creatureFrames=new Map(Array.from(brushes.keys(),id=>[id,id===288?24:32]));
export function creature(source,id,n) {
    return brushes.get(id)(source,n);
}
