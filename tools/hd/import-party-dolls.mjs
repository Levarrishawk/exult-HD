// SPDX-License-Identifier: GPL-2.0-or-later
// Register the Black Gate companion portraits with the two existing head
// frames. Exult draws the equipped helmet separately over the second frame.
import {paperdollLayers} from './paperdoll-layers.mjs';

// Head shape, painted bounds, uncovered placement and helmet placement.
const heads=[
    [125,[57,29,401,407],[43,12,60.3,31],[44.7,16.4,60.7,31]],      // Iolo
    [126,[454,29,782,382],[43.7,12,59.4,29.2],[44.9,15.2,58.45,28.2]], // Shamino
    [124,[855,24,1214,398],[44,12,60.5,29],[44.2,16,58.8,30]],      // Dupre
    [185,[23,424,415,820],[40.8,13.5,60.8,34.5],[44,16.8,56.8,32.2]],  // Jaana
    [186,[853,428,1226,824],[43,14,61,35.7],[43.5,16.9,60.8,34.6]],   // Julia
    [187,[42,830,411,1222],[44,14,61,34],[43.5,17.2,61.4,34.1]],   // Katrina
    [188,[474,433,756,779],[44.4,12,58.6,29.5],[43.8,14.8,57.6,29.4]], // Sentri
    [190,[433,828,803,1196],[44,12,60,29],[45.3,14.8,59.3,29]],      // Tseramed
    [189,[864,836,1226,1192],[44,13,60,29],[44.5,14,58.8,29]]        // Spark
];
// These three need a second painting to tuck the hair under a helm.
// Otherwise a bandanna, a pointed hood or a cap would show through.
const tucked=new Map([
    [126,[111,44,622,629]],
    [185,[838,23,1325,632]],
    [190,[1544,20,2061,623]]
]);
const {layer,finish}=await paperdollLayers(process.argv.slice(2),
    [['portraits',1254,1254],['uncovered',2172,724]],heads.map(([id])=>id));
for(const [id,source,open,covered] of heads){
    const female=[185,186,187].includes(id);
    const face=layer(id,0,[46,22]);
    // Seat the narrow jaw under the brim over the center of the neck.
    face.rect('portraits',source,open,{
        shift:v=>id===190?-.9*Math.max(0,Math.min(1,(v-19)/6)):0
    });
    face.save();
    const under=layer(id,1,[46,22]);
    // Recess the temples inside the helmet. The body layer ends in a
    // square neck and leaves gaps at the cheek guards on narrower faces.
    const cx=female?50.9:51.5,cy=female?25.6:23;
    under.rect('portraits',[130,875,247,930],[cx-6,cy-5,cx+6,cy+6.5],{
        light:.37,
        keep:(u,v)=>Math.abs(u-cx)<6-.27*Math.max(0,v-cy-2)
            && (female?v<30.45+.65*Math.max(0,51-u):v<25.6+.78*Math.abs(u-cx))
    });
    under.rect(tucked.has(id)?'uncovered':'portraits',tucked.get(id)??source,covered,{
        keep:(u,v)=>v>cy-5 && Math.abs(u-cx)<6-.38*Math.max(0,v-cy-1)
            && (id===125||v<cy+6.5-.42*Math.abs(u-cx))
    });
    under.save();
}
finish();
