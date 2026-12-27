// SPDX-License-Identifier: GPL-2.0-or-later
import {clamp,paperdollLayers} from './paperdoll-layers.mjs';
const {layer,finish}=await paperdollLayers(process.argv.slice(2),[
    ['heads0',2172,724],['heads1',2172,724],['bodies',1254,1254],['arms',2172,724],
    ['armsf',2172,724],['harness',2089,753],['kit',1762,893],['blades',2171,724]
],[4,128]);
const head=[46,22],hand=[34,65];

const faces=[
    [[86,28,673,644],[803,20,1374,644],[1517,22,2092,646]],
    [[96,26,655,658],[825,14,1348,659],[1580,29,2026,662]]
];
for(const m of [0,1]){
    for(const tone of [0,1,2]){
        const id=m?128:4,face=faces[m][tone],full=layer(id,tone*2,head);
        const w=m?[17.5,14.2,12.3][tone]:17.5;
        const mid=m?51.3:51;
        full.rect('heads'+m,face,[mid-w/2,m?12:14,mid+w/2,m?(tone?29:30.8):32.5]);
        full.save();
        // Keep the eyes at the original helmet opening. The narrow frame
        // suppresses hair that would otherwise extend past the cheek guards.
        const covered=layer(id,tone*2+1,head);
        covered.rect('heads'+m,face,[mid-w/2,m?15:17.5,mid+w/2,m?29.5:32.5],
            {keep:(_,v)=>v>(m?17.5:20.5)});
        covered.save();
        const base=layer(m+13,tone);
        // Seat the ankles inside the boot shafts, with clearance for the
        // toes. Use the same stance with boots removed.
        const stance={tone,skin:true,shift:(v,u)=>{
            const right=(m?1.85:1.1)*clamp((v-59)/9)*clamp((95-v)/10)-.52*clamp((v-99)/8);
            const left=m?1.35*clamp((v-54)/11)+1.55*clamp((v-102)/6):1.4*clamp((v-100)/7);
            return left+(right-left)*clamp((u-51)/9);
        }};
        if(m)base.draw('bodies',[34,35,47,200,57,338,70,517,79,610],
            [27,38,53,394,65,579,83,784,101,1075,110.6,1209],stance);
        else base.draw('bodies',[36,644,47,810,58,966,69,1111,79,1232],
            [28,34,53,373,63,546,82,782,101,1075,110.6,1218],stance);
        base.save();
        const arm=[7,130,131][tone],name=m?'arms':'armsf';
        const armArt={tone,light:m?.95:.94};
        const open=layer(arm,m);
        open.rect(name,m?[19,137,244,606]:[24,137,277,606],m?[27,31,44.5,66]:[27,32,44,66],
            {...armArt,shift:v=>m?0:3.1*clamp((45-v)/11)});
        open.rect(name,m?[399,109,687,461]:[432,119,691,455],m?[56,29,79,54.5]:[56,31,74.8,54.5],armArt);
        open.save();
        const both=layer(arm,m+2);
        // The plate-arm frame starts two pixels below the male shoulder.
        // Keep the wrist fixed while fitting the shoulder under the rim.
        both.rect(name,m?[834,108,1297,618]:[862,115,1282,625],m?[36,31.5,70,66]:[39,31,68,66],armArt);
        both.save();
        const staff=layer(arm,m+4);
        staff.rect(name,m?[1496,106,2082,613]:[1488,116,2096,614],m?[24,29,67,66]:[25,32,65,66],armArt);
        staff.save();
    }
    const chest=layer(57,m);
    if(m)chest.draw('harness',[37,70,48,206,65,487,72,585],[26,29,53,491,67,716]);
    else chest.draw('harness',[40,794,48,906,64,1200,71,1281],[29,40,53,490,66,717]);
    chest.save();
    const legs=layer(60,m,[57,66]);
    // Widen the upper thigh behind the pouch. The gaps between the
    // hanging leather strips must reveal the leggings beneath.
    const thigh=[34,1434,49,1632,57,1760,69,1968,77,2065],seams=[55,41,67,214,83,483,99,716];
    legs.draw('harness',thigh,seams,{shift:v=>-3.6*clamp((68-v)/4),keep:(u,v)=>u>42&&u<53&&v<68});
    legs.draw('harness',thigh,seams);
    legs.save();
    const boots=layer(58,m,[46,99]);
    boots.rect('kit',[17,491,215,849],[36,m?83:82,52,111]);
    boots.rect('kit',[353,500,556,853],[62,m?83:82,79,111]);
    boots.save();
    const helmet=layer(59,m,head);
    helmet.rect('kit',[657,21,1043,404],m?[43,11,61,27]:[43,14,60,30]);
    helmet.save();
    const belt=layer(10,m,[57,55]);
    belt.rect('kit',[1205,168,1692,289],[m?47:49,51,67,56]);
    belt.save();
    for(const a of [0,1,2]){
        const shoulders=layer(57,2+m+2*a);
        const x=m?[32,33,32][a]:[35,36,35][a],t=m?25:27;
        const end=m?[77,73,71][a]:[73,71,70][a];
        shoulders.rect('kit',[600,577,746,783],[x,t+3,x+12,t+21]);
        shoulders.rect('kit',[891,535,1120,771],[end-17,t,end,t+18]);
        shoulders.save();
    }
}
const pack=layer(6,0,[68,22]);
pack.rect('kit',[88,12,483,407],[51,21,74,44]);pack.save();
const shield=layer(20,0,[68,44]);
shield.rect('blades',[1660,126,2124,601],[58,31,89,62]);shield.save();
const dagger=layer(35,0,hand);
dagger.rect('kit',[1243,484,1590,825],[18,49,37,68],{keep:(x,y)=>x+y<90||x+y>94});
dagger.save();
const sword=layer(107,0,hand);
sword.rect('blades',[42,110,514,600],[1,32,37,68],{keep:(x,y)=>x+y<90||x+y>96});
sword.save();
const great=layer(108,0,hand);
great.rect('blades',[574,108,1051,602],[6,19,58,70],{keep:(x,y)=>x+y<101||x+y>115});great.save();
const pole=layer(49,0,hand);
pole.rect('blades',[1236,72,1474,626],[2,0,48,112],{keep:(x,y)=>y<52.3||y>63.3});pole.save();
finish();
