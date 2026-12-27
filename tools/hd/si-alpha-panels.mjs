// SPDX-License-Identifier: GPL-2.0-or-later
// Silver Seed reading and inventory art. All positions are local SI
// coordinates. The caller applies the exact original SI sample masks.
import {sharp,sheets,fit} from './import-plates.mjs';

export const panels=[
    ['gump',27,0,'e77731bf','Book',307,148],
    ['gump',46,0,'b32e8339','Brass plaque',290,103],
    ['gump',48,0,'6c08c01f','Body',139,105],
    ['button',41,0,'a6208cd4','Peace',25,20],
    ['button',41,1,'4d03b88c','Combat',22,23],
    ['pointer',0,49,'2e500d40',"Can't get there",30,20]
];
const paper=sheets('.hd-work/readables/masters');
const body=sheets('.hd-work/containers/masters');

async function readable(id){
    if(id===27){
        // The binding is the same width as BG. The paper here rises
        // two rows higher at the top, then meets the shared bottom edge.
        return fit(await paper('32',1806,871),[[0,0],[127,28],[959,166],[1806,307]],
            [[9,0],[114,19],[871,148]]);
    }
    if(id===46){
        // Widen only the writing field. Retain the mounting screws,
        // their round highlights and the bevel at the original scale.
        return fit(await paper('51',1779,884),[[0,0],[185,28],[302,41],[1662,277],[1779,290]],
            [[0,0],[884,103]]);
    }
    // SI's only two changed source pixels extinguish the eye glints.
    // Mask out the corresponding sparks in the *master* coordinates.
    const raw=await (await body('body',1444,1089)).raw().toBuffer();
    for(const [cx,cy] of [[655,253],[822,251]]){
        for(let y=cy-15;y<=cy+15;y++)for(let x=cx-15;x<=cx+15;x++){
            const t=Math.min(1,Math.max(0,(Math.hypot(x-cx,y-cy)-9)/6));
            const p=(y*1444+x)*4;
            for(let c=0;c<3;c++)raw[p+c]=Math.round(raw[p+c]*t+(7-3*c)*(1-t));
        }
    }
    return fit(sharp(raw,{raw:{width:1444,height:1089,channels:4}}),
        [[19,0],[311,31],[446,44],[1253,122],[1426,139]],[[15,0],[452,44],[886,87],[1070,105]]);
}

const stops=colors=>colors.split(' ').map((c,i,list)=>
    '<stop offset="'+i/(list.length-1)+'" stop-color="#'+c+'"/>').join('');
const gradient=(name,colors,dir='x2="0" y2="1"')=>
    '<linearGradient id="'+name+'" '+dir+'>'+stops(colors)+'</linearGradient>';
const gold=gradient('gold','86510d ffffba f9b637 8e4206 fdb52d');
const pearl=gradient('pearl','e8d7ad fffdf0 f6f6f4 b4b5bd 655e5a');
const wing=`<g stroke="#5e5047" stroke-width=".14" fill="url(#pearl)" stroke-linejoin="round">
<path d="M11.8 4.8C9 1.8 9.4 1.1 7.7 1.8Q4.1 3 1 6.8Q1.9 7 4.5 5.4L2.4 7.75Q3.7 7.7 6 5.7L4.7 7.4Q6.1 7.3 7.4 5.75Q7.3 7.5 10.9 6Z"/>
<path d="M11.3 5Q9 3 8.6 2.5Q6.4 2.5 3.8 4.8L6.6 4L5.65 5.3L7.7 4.65L7.3 5.65L8.95 5.3L9 6L11.4 5.9"/>
<path d="M10 4.9Q8.6 3 8 3.6L9.4 5.6" stroke="#f9f7ed" fill="none"/>
</g>`;
const peace=`<defs>${pearl}${gold}
${gradient('green','d3f476 609b25 134718')}
</defs>
<g stroke-linejoin="round" stroke-linecap="round">
<path d="M5.2 9.5Q10 13.2 19.4 12.6" stroke="url(#gold)" stroke-width=".51" fill="none"/>
<path fill="url(#green)" stroke="#163515" stroke-width=".16" d="M7.7 11.1Q6.6 9.2 4.5 9.1Q5 11 7.7 11.1Q6.2 11 6 12.9Q7.5 12.6 7.7 11.1L11 12Q8 13 7.7 11.8Q7.6 13 9 13.5Q10.7 13.1 11 12L15 12.6Q18.8 11 18.7 13Q16.8 13.6 15 12.6Q16.8 13.2 16.7 15Q14.7 14 15 12.6"/>
<path d="M11.55 7.8L10.1 11.7L9 11.9L10.4 11.9L10.7 12.5M13.65 8.3L13.3 11.7L12.5 12.4L13.8 12.1L14.2 12.9" stroke="url(#gold)" stroke-width=".65" fill="none"/>
<g>${wing}<g transform="translate(25 0) scale(-1 1)">${wing}</g></g>
<path fill="url(#pearl)" stroke="#685040" stroke-width=".18" d="M12 2.9Q10.3 4.2 10.45 6Q10.45 8.65 13.8 8.6Q16 9 17.7 11.3L17.45 10.2L19.25 9.7L18.55 9.1L20.15 8.45Q14.6 8.65 13.7 4.65L13.45 2.8Q15.15 .32 12.5 .72Q11 1 12 2.9Z"/>
<path d="M13.2 4.2Q11.3 6.4 16.2 8.15Q14 6 13.2 4.2" fill="#fffef5" stroke="#ada69c" stroke-width=".12"/>
<path d="M12 2.1L9.75 2.75L11.9 3.1Z" fill="url(#gold)" stroke="#69350d" stroke-width=".16"/>
<circle cx="12.5" cy="1.85" r=".42" fill="#683715"/><circle cx="12.46" cy="1.83" r=".29"/><circle cx="12.39" cy="1.71" r=".11" fill="white"/>
</g>`;
const combat=`<defs>${gold}
${gradient('fire','610013 e50009 ff3311 f36b08 ffa000 ffd947 f84d18 b7040a 49000a')}
${gradient('blade','563c33 969cb4 ffffff f0ebd6 c9cbd2 414965 848a95 fde8bf','x2="1" y2="0"')}
${gradient('gem','fecc84 ed2911 680527 db4239')}
</defs>
<g stroke-linejoin="round">
<path fill="url(#fire)" stroke="#660014" stroke-width=".28" d="M9.3 18Q2 18 1 10.7L3.6 12.4Q2.7 10.4 3.1 8.7L4.2 10Q4.8 8.2 2.5 5.2Q6 6.4 6.4 10.2L7 7L9.4 11Q14.6 9.7 11.6 4.5Q15.5 6.9 14.2 11.5L15.3 9.3L15.6 11.6L18.6 8.9Q16.5 17.6 9.3 18Z"/>
<path fill="#ffdb40" d="M9.4 16.5Q4.8 16 4 11L6 12.6Q6.6 10.6 5.1 8.5Q6.6 9.1 8 12.6L11 12.2L13.5 8.5L13.1 12L15.9 11.4Q14 16 9.4 16.5"/>
<path fill="#fff6bb" d="M4.9 12.7L8 13.3L6.7 10.7L11.5 13L12.5 11.8L12.7 13.2L14.6 12.5Q10 17 4.9 12.7"/>
<path fill="url(#blade)" stroke="#372133" stroke-width=".36" d="M7.6 15V2.1L9.5 .32L11.45 2.1V15Z"/>
<path d="M9.5 1V14.8M8 3L9.5 1.3" stroke="#fff" stroke-width=".2"/>
<path fill="#632420" stroke="#301520" stroke-width=".3" d="M8.6 15H10.4V20.5H8.6Z"/>
<path d="M8.6 16.4L10.4 16.9M8.6 17.4L10.4 17.9M8.6 18.4L10.4 18.9" stroke="#d69827" stroke-width=".4"/>
<path fill="url(#gold)" stroke="#48200a" stroke-width=".25" d="M3.85 14.7L4.8 13.6L7.7 14.6L9.5 13.35L11.2 14.6L14 13.55L15.2 14.8L11.2 16.3L9.5 17L7.6 16.3ZM9.5 18.55L11.4 20.4L9.5 22.3L7.6 20.4Z"/>
<path fill="url(#gem)" stroke="#621621" stroke-width=".15" d="M9.5 14L10.85 15.3L9.5 16.45L8.2 15.3ZM9.5 19.25L10.7 20.4L9.5 21.65L8.35 20.4Z"/>
<path d="M9 15L9.55 14.6M9 20.15L9.6 19.83" stroke="white" stroke-width=".25"/>
</g>`;

// Layout on the retail three-line mask, with the 15,9 cursor hotspot.
const warning=`<defs>
${gradient('ruby','ffce93 ff5756 f5293b b9091a fe6b51')}
<path id="message" d="M7.65 .6H5.9Q4.52 .6 4.52 2.52Q4.52 4.48 5.9 4.48H7.65
M9.48 4.7V1.95Q9.48 .55 11.5 .55Q13.55 .55 13.55 1.95V4.7M9.65 2.96H13.5
M15.6 4.7V.55L19.5 4.52V.4M21.5 .3L21.28 1.55M23.4 .55H27.7M25.55 .62V4.65"/>
<path id="get" d="M11.7 .6H10Q8.55 .6 8.55 2.55Q8.55 4.5 10 4.5H12.45V2.55H10.85
M18.7 .55H14.55V4.5H18.72M14.61 2.5H18.5M20.35 .55H24.7M22.5 .6V4.7"/>
<path id="there" d="M1.3 .55H5.7M3.5 .6V4.66M7.55 .3V4.7M11.5 .3V4.7M7.7 2.55H11.5
M17.75 .55H13.55V4.5H17.72M13.6 2.48H17.51
M19.55 4.7V.55H22.4Q23.52 .55 23.52 1.69Q23.5 2.8 22.27 2.8H19.7M22.1 2.8L23.53 4.63
M29.62 .55H25.55V4.5H29.66M25.55 2.5H29.35"/>
</defs>
<g stroke-linejoin="round" stroke-linecap="round" stroke="url(#ruby)" stroke-width=".88" fill="none">
<use xlink:href="#message"/><use y="7" xlink:href="#get"/><use y="14" xlink:href="#there"/>
</g>`;

export async function panelArt([kind,id,n,,,w,h]){
    const drawing=kind==='pointer'?warning:n?combat:peace;
    const input=kind==='gump'?await readable(id):sharp(Buffer.from(
        '<svg xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w*8+'" height="'+h*8+
        '" viewBox="0 0 '+w+' '+h+'">'+drawing+'</svg>'));
    return input.flatten({background:kind==='pointer'?'#220508':'#1b0c08'}).ensureAlpha().raw().toBuffer();
}
