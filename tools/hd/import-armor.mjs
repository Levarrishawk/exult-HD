// SPDX-License-Identifier: GPL-2.0-or-later
// Armor paintings for the Black Gate inventory. Coordinates below are in
// the original paperdoll's logical space, with each slot anchored by Exult.
import {clamp,paperdollLayers} from './paperdoll-layers.mjs';
const {layer,finish}=await paperdollLayers(process.argv.slice(2),[
    ['chests',2172,724],['helms',2172,724],['skirts',2170,725],
    ['extras',1034,1520],['plated',2172,724],['mail',2170,725],['paws',2100,749]
],[74,106,171,176,178]);

const head=[46,22],legs=[57,66],feet=[46,99],hands=[68,44];
const sleeves=[
    [[38,92,193,299],[391,47,664,270],[795,94,946,296],
        [1144,45,1380,264],[1540,95,1698,299],[1845,50,2100,299]],
    [[41,467,196,675],[391,404,672,640],[789,468,948,678],
        [1136,408,1376,642],[1540,471,1698,678],[1846,412,2106,684]]
];

for(const m of [0,1]){
    // Torso, waist, hem. The belt is a separate layer. The original
    // antique cuirass is sleeveless and has six empty 1x1 arm frames.
    const fit={shift:(y,x)=>m && x<56?-2.9*clamp((y-37)/9)*clamp((61-y)/6)*clamp((56-x)/10):0};
    for(const [id,box] of [
        [22,[40,60,409,633]], [92,[472,62,843,634]], [1,[904,46,1285,641]],
        [85,[1331,53,1703,640]], [2,[1765,49,2136,642]]
    ]){
        const chest=layer(id,m);
        const [l,t,r,b]=box;
        const left=id===1||id===22||id===92?41:m?37:40;
        const right=m?72:id===1?72:70;
        chest.draw('chests',[left,l,56,l+(r-l)*.5,right,r],
            [m?26:29,t,53,id===2?478:411,m?64:63,b],fit);
        chest.save();
    }

    // Two separate shoulders for each weapon grip.
    for(const a of [0,1,2]){
        const n=2+2*a+m;
        for(const [i,id] of [22,92].entries()){
            const cap=layer(id,n),row=sleeves[i];
            const x=m?34:37,t=m?27:30;
            cap.rect('mail',row[2*a],[x,t+2,x+11,t+18]);
            const r=m?[77,73,68][a]:[73,71,70][a];
            cap.rect('mail',row[2*a+1],[r-19,a===1&&!m?29:t,r,t+16]);
            cap.save();
        }
        for(const id of [85,2]){
            const arms=layer(id,n),metal={enchanted:id===2};
            if(a===0){
                arms.rect('plated',[70,130,277,601],m?[30,29,46,60.5]:[30,30,46,60.5],
                    {...metal,shift:y=>m?0:4.8*clamp((48-y)/12),keep:(x,y)=>y<57.4+(x-32)*.48});
                arms.rect('plated',[400,114,672,460],m?[57.5,29,79,53]:[57,30,76,53],
                    {...metal,shift:y=>m?1.65*clamp((43-y)/5):0,keep:(x,y)=>x>61.3+(y-50)*.6});
            }else if(a===1){
                arms.rect('plated',[772,138,1028,578],m?[34,31,51.4,61]:[36,30,50.5,59],
                    {...metal,shift:y=>m?0:3.4*clamp((45-y)/11)});
                arms.rect('plated',[1029,103,1330,577],m?[45,31,72,62]:[45,30,69,59],
                    {...metal,shift:y=>(m?1.8:2.4)*clamp((59-y)/5)+(m?0:1.7*clamp((y-47)/5)*clamp((60-y)/5))});
            }else{
                const x=[m?31:30,1560,44,1750,m?67:70,2080],y=[m?29:31,108,54,460,62,620];
                // Keep the upper arm beneath the crossing forearm.
                if(!m)arms.rect('plated',[70,130,277,601],[35,31,48,61],{...metal,keep:(x,y)=>y<43});
                arms.draw('plated',x,y,{...metal,shift:(v,u)=>u<52?(m?1.5:5.8)*clamp((46-v)/8):0});
            }
            arms.save();
        }
    }
    for(const [id,l,r] of [[26,24,518],[87,1106,1603],[72,1650,2145]]){
        const pants=layer(id,m,legs);
        // The outer edge of the upper thigh lies behind the attached pouch.
        // Carry the same material underneath the pouch up to the waist.
        const waist=[m?56:55,101,66,213,82,409,99,613];
        pants.draw('skirts',[m?34:35,l,41,l+122,56,l+246,69,r-102,76,r],
            waist,{keep:(x,y)=>x>=40&&x<50&&y<68});
        pants.draw('skirts',[m?34:35,l,46,l+122,55,l+246,69,r-102,76,r],waist);
        pants.save();
    }
    const greaves=layer(178,m,legs);
    greaves.rect('extras',[569,1196,735,1467],[36,77,51,99]);
    greaves.rect('extras',[782,1196,972,1469],[59,77,76,99]);
    greaves.save();
    const magic=layer(73,m,feet);
    magic.rect('extras',[28,107,204,396],[36,m?85:86,52,111]);
    magic.rect('extras',[314,106,501,403],[61,m?85:86,79,111]);
    magic.save();
    const swamp=layer(106,m,feet);
    swamp.rect('extras',[532,146,738,392],[35,m?89:88,51,112]);
    swamp.rect('extras',[829,149,1014,394],[62,m?89:88,79,112]);
    swamp.save();

    const coif=layer(24,m,head);
    coif.rect('helms',[61,155,396,554],m?[40,13,64,40]:[41,15,62,41],{shift:()=>-.5});
    coif.save();
    for(const [id,box] of [
        [31,[539,169,772,550]],[30,[917,167,1241,554]],
        [74,[1360,166,1686,555]],[171,[1787,155,2131,558]]
    ]){
        const helm=layer(id,m,head);
        const l=id===31?(m?43:42):38;
        helm.rect('helms',box,[l,m?6:8,id===31?(m?60:59):65,m?32:34]);
        helm.save();
    }
    for(const [n,box] of [[0,[151,668,375,779]],[2,[651,668,878,783]],[4,[156,1177,377,1291]]]){
        const neck=layer(176,n+m,[46,m?44:47]);
        neck.rect('extras',box,[m?44:45,m?27:29,m?61:60,m?34:36]);
        neck.save();
    }
}

// Both body types use the same two-handed, polearm and one-handed gloves.
// Keep the hands on separate layers from the weapon and the vambraces.
for(const id of [47,25,70]){
    const metal={enchanted:id===70},leather=id===47;
    const one=layer(id,0,hands);
    one.rect('paws',leather?[40,122,244,322]:[39,490,245,700],[26,54,38.5,66.8],metal);
    one.rect('paws',leather?[412,4,666,182]:[416,368,677,547],[55,44,70,55],metal);
    one.save();
    const two=layer(id,1,hands);
    two.rect('paws',leather?[874,96,1200,296]:[868,458,1213,677],[40,52,58,66],metal);
    two.save();
    const pole=layer(id,2,hands);
    pole.rect('paws',leather?[1517,16,1787,323]:[1515,384,1784,702],[24,47,38,66],metal);
    pole.save();
}
finish();
