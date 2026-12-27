// SPDX-License-Identifier: GPL-2.0-or-later
// Render the same Victorian Std lettering and hand-drawn VII as both intros.
// Only the title and HD Remaster rows of the closing card belong in the selector.
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {sharp} from './import-plates.mjs';

const W=1920,H=1080;
function titleCoverage() {
    // Use the cinematic typesetter at its native 3x sampling rate. No video,
    // background plate or game-specific subtitle is part of the output.
    const typeset=[
        'from lettering import typeset',
        'from PIL import Image, ImageDraw',
        'import sys',
        'atlas=Image.new("L",(1920*3,1080*3))',
        'typeset(ImageDraw.Draw(atlas),"closing",1920)',
        'sys.stdout.buffer.write(atlas.tobytes())'
    ].join('\n');
    return execFileSync(process.env.HD_PYTHON || 'python.exe',['-B','-c',typeset],
        {cwd:join(import.meta.dirname,'intro'),windowsHide:true,maxBuffer:W*H*10});
}

// CPU equivalent of intro/film.glsl closingTitle(). Distances and slope
// samples are in 1080p film coordinates, independent of the menu resolution.
const clamp=x=>Math.min(1,Math.max(0,x));
const glow=(d,w)=>2**(-((d/w)**2));
async function line(atlas,y0,height,width,subtitle) {
    const raw={width:W*3,height:H*3,channels:1};
    const mask=await sharp(atlas,{raw}).extract({left:0,top:y0*3,width:W*3,height:height*3})
        .greyscale().raw().toBuffer();
    const stride=W*3;
    const sample=(x,y)=>{
        const u=Math.floor(x),v=Math.floor(y),dx=x-u,dy=y-v,i=v*stride+u;
        return ((mask[i]*(1-dx)+mask[i+1]*dx)*(1-dy)+
                (mask[i+stride]*(1-dx)+mask[i+stride+1]*dx)*dy)/255;
    };
    const k=3*(subtitle ? .55 : 1);
    const rgba=Buffer.alloc(mask.length*4);
    for(let i=0;i<mask.length;++i) {
        if(!mask[i])continue;
        const x=i%stride, y=Math.floor(i/stride), pos=y0+(y+.5)/3;
        const bevel=sample(x+1.6*k,y+2.4*k)-sample(x-1.6*k,y-2.4*k);
        const h=subtitle?(pos-723)/47:(pos-315)/217;
        const t=clamp((h-.06)/.68),mix=t*t*(3-2*t);
        const bottom=glow(h-.91,.22), gleam=glow(h-.32,.11);
        rgba[4*i]=Math.round(255*clamp(.48+(.076-.48)*mix+.28*bottom+.22*gleam+.35*bevel));
        rgba[4*i+1]=Math.round(255*clamp(.79+(.30-.79)*mix+.32*bottom+.19*gleam+.35*bevel));
        rgba[4*i+2]=Math.round(255*clamp(1+(.79-1)*mix+.19*bottom+.095*gleam+.24*bevel));
        rgba[4*i+3]=mask[i];
    }
    const cut=await sharp(rgba,{raw:{width:stride,height:height*3,channels:4}})
        .trim({threshold:1}).png().toBuffer();
    return sharp(cut).resize({width}).png().toBuffer();
}

export async function wordmark() {
    const atlas=titleCoverage();
    const title=await line(atlas,280,280,1792,false);
    const subtitle=await line(atlas,700,100,752,true);
    const wings=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1792" height="96" viewBox="0 0 1792 96">
      <defs>
        <linearGradient id="brass" x2="0" y2="1">
          <stop stop-color="#d49440"/><stop offset=".42" stop-color="#fff3bd"/>
          <stop offset=".58" stop-color="#e6ba70"/><stop offset="1" stop-color="#70401e"/>
        </linearGradient>
        <linearGradient id="ray"><stop stop-color="#894721" stop-opacity="0"/>
          <stop offset=".8" stop-color="#f5cb85"/><stop offset="1" stop-color="#ae672e"/></linearGradient>
        <g id="wing">
          <path d="M25 48H469" stroke="url(#ray)" stroke-width="2"/>
          <path d="M140 48L332 44L402 48L332 52Z M442 48L465 39L488 48L465 57Z" fill="url(#brass)"/>
          <path d="M408 48L423 36L438 48L423 60Z" fill="#102452" stroke="#d4a460" stroke-width="2"/>
          <path d="M415 48L423 43L431 48L423 53Z" fill="#81c8ff"/>
        </g>
      </defs>
      <use href="#wing"/><use href="#wing" transform="translate(1792 0) scale(-1 1)"/>
    </svg>`);
    return [{input:title,left:384,top:835},{input:wings,left:384,top:1225},{input:subtitle,left:904,top:1230}];
}
