// SPDX-License-Identifier: GPL-2.0-or-later
import {deer,canine} from './woodland.mjs';
import {smallMammal} from './burrows.mjs';
import {flight} from './flight.mjs';
import {wetlandAnimal} from './wetland-animals.mjs';
import {arachnid} from './arachnids.mjs';

// The source archives have 32 slots for each of these actors. Slots
// without any opaque pixels are skipped by paint(), as for the farm.
export const wildlifeFrames=new Map([
    502,510,477,537,811,521,478,523,716,493,494,517,509,492,530,865,706
].map(id=>[id,32]));

export function wildlife(source,id,n) {
    switch(id) {
    case 502:return deer(source,n);
    case 510:case 477:case 537:return canine(source,id,n);
    case 811:case 521:case 478:case 523:return smallMammal(source,id,n);
    case 716:case 493:case 494:case 517:return flight(source,id,n);
    case 492:case 509:case 530:return wetlandAnimal(source,id,n);
    case 865:case 706:return arachnid(source,id,n);
    default:throw new Error('Unexpected wildlife shape '+id);
    }
}
