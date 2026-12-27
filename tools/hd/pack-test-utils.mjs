// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate test fixture. Serpent Isle takes its pack as the second argument.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {decodeCompanion} from './test-image-utils.mjs';
export {components} from './test-image-utils.mjs';

const pack=process.argv[2] ?? '.hd-work/Trinsic/pack';
export const read=f=>readFileSync(join(pack,f));
export const entries=new Map(read('frames.txt').toString().trim().split(/\r?\n/).slice(2)
    .map(line=>[line.split(' ').slice(0,2).join('_'),line]));

export function image(key) {
    return decodeCompanion(read('color/'+key+'.png'),key);
}
