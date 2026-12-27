// SPDX-License-Identifier: GPL-2.0-or-later
// Local Black Gate paperdoll clothing, accessories and personal gear.
// Sheet coordinates are in source pixels. Destinations are in Exult's
// unscaled paperdoll coordinates, relative to each equipment anchor.
import {clamp,paperdollLayers} from './paperdoll-layers.mjs';

const sheets={
    bands:[2170,725,[
        [34,229,414,461],
        [463,229,844,461],
        [893,229,1275,461],
        [1324,248,1705,445],
        [1754,228,2136,461]
    ]],
    clothes:[1414,1113,[
        [61,97,298,444],
        [390,95,652,505],
        [740,95,1003,505],
        [1089,74,1370,505],
        [61,626,300,1011],
        [383,621,658,1062],
        [732,621,1007,1062],
        [1081,604,1382,1068]
    ]],
    gear:[1681,935,[
        [53,31,367,433],
        [477,34,786,433],
        [860,175,1209,316],
        [1284,51,1633,402],
        [18,505,381,891],
        [437,509,804,885],
        [845,452,1172,890],
        [1250,543,1664,817]
    ]],
    mantles:[1366,1152,[
        [77,36,361,459],
        [540,35,824,459],
        [1004,35,1297,460],
        [27,543,435,690],
        [479,543,886,689],
        [930,546,1339,688],
        [38,906,424,1011],
        [493,908,873,1009],
        [942,904,1330,1010]
    ]],
    pendants:[1480,1062,[
        [34,31,334,321],
        [407,31,703,320],
        [778,31,1075,322],
        [1147,31,1445,306],
        [36,376,333,658],
        [407,377,704,658],
        [778,378,1074,658],
        [1148,377,1447,658],
        [36,705,333,995],
        [407,706,704,999],
        [777,707,1075,1000],
        [1149,706,1445,1012]
    ]],
    sleeves:[1572,1001,[
        [84,122,187,389],
        [301,109,454,309],
        [619,91,759,395],
        [791,80,980,405],
        [1174,75,1518,421],
        [76,610,192,895],
        [299,600,446,800],
        [599,578,757,901],
        [790,576,981,910],
        [1172,574,1525,933]
    ]],
    tails:[1347,1168,[
        [30,51,309,342],
        [379,74,636,282],
        [713,52,994,343],
        [1061,173,1147,242],
        [1233,173,1319,243],
        [14,421,320,754],
        [365,450,640,690],
        [695,425,1004,759],
        [1058,563,1153,637],
        [1230,565,1320,638],
        [28,882,308,1094],
        [374,893,638,1090],
        [697,829,976,1132],
        [1027,913,1326,1028]
    ]]
};
const {layer,finish}=await paperdollLayers(process.argv.slice(2),
    Object.entries(sheets).map(([id,[w,h]])=>[id,w,h,id==='gear'?199:0]),
    [181,179,184,203,198,199,197,208,180,196,170,204,15]);
const cell=(sheet,i)=>sheets[sheet][2][i];
const local=[0,0],head=[46,22],legs=[57,66],feet=[46,99];
function part(id,n,sheet,i,box,anchor=local,opts){
    const p=layer(id,n,anchor);
    p.rect(sheet,cell(sheet,i),box,opts);
    p.save();
}

// The panel draws the hanging cloth behind the body. The front folds
// and clasp are separate layers above the shoulders and hood.
for(const [i,id] of [181,179,8].entries()){
    part(id,0,'mantles',i,i===2?[33,34,85,101]:[38,34,79,98],[46,33],{light:.84});
    for(const m of [0,1]){
        const clasp=layer(id,1+m);
        const [l,t,r,b]=cell('mantles',i+(m?3:6));
        clasp.draw('mantles',[m?35:39,l,52,(l+r)/2,69,r],[m?26:30,t,m?38:40,b]);
        clasp.save();
    }
}

// The chain and pendant occupy one layer. Keep the pendant on the
// sternum in the three-quarter view, a little left of the midpoint.
for(const [n,i] of [0,4,5,6,7,1,3,8,9,10,2].entries()){
    const p=layer(203,n,local);
    const [l,t,r,b]=cell('pendants',i);
    const bottom=n===5?3:n===0?2:1;
    p.draw('pendants',[-2.5,l,5,(l+r)/2,15,r],[-15,t,bottom,b]);
    p.save();
}

// Frame 4 contains an unrelated line of palette transforms at the far
// edge of the canvas. Only the 3x3 finger ornament belongs to the ring.
// The ordinary and wedding rings share the same six silver settings.
const fingers=[[-7.5,7.5],[-5.9,-2.65],[-20,16.5],[12.85,-.72],[-40.25,11.7],[-5.9,-2.65]];
for(const [i,id] of [120,198,122,147,148].entries()){
    for(const [n,[x,y]] of fingers.entries()){
        const band=layer(id,n,local);
        const angle=[.72,-.92,.8,-1,-.45,-.92][n];
        const c=Math.cos(angle),s=Math.sin(angle);
        band.stamp('bands',cell('bands',i),(u,v)=>{
            const dx=u-x,dy=v-y;
            const scale=n===3 ? .84 : 1;
            return [.5+(c*dx+s*dy)/(3.35*scale),.5+(c*dy-s*dx)/(2.36*scale)];
        });
        band.save();
    }
}

// A row records the target height, then the source height in percent,
// then pairs of target x and source x in percent. Interpolate between
// successive fittings so the cloth follows both knees and both ankles.
function fit(p,sheet,i,rows,keep){
    function horizontal(row,x){
        let j=4;
        while(j+2<row.length&&row[j]<x)j+=2;
        const t=(x-row[j-2])/(row[j]-row[j-2]);
        return row[j-1]+t*(row[j+1]-row[j-1]);
    }
    p.stamp(sheet,cell(sheet,i),(x,y)=>{
        if(keep&&!keep(x,y))return;
        if(y<rows[0][0]||y>=rows.at(-1)[0])return;
        let j=1;
        while(rows[j][0]<y)++j;
        const a=rows[j-1],b=rows[j],t=(y-a[0])/(b[0]-a[0]);
        return [((1-t)*horizontal(a,x)+t*horizontal(b,x))/100,
            ((1-t)*a[1]+t*b[1])/100];
    });
}

// Fit both cuts to the six Avatar bodies. Clothing frame zero is the
// female cut. The belt and bare arms are separate original layers.
for(const m of [0,1]){
    for(const color of [0,1]){
        const hood=layer(184,2*color+m,head);
        const [l,t,r,b]=cell('gear',color);
        hood.draw('gear',[43,l,51,l+(r-l)*.41,m?63:62,r],[m?12:14,t,m?36:38,b]);
        hood.save();
    }
    const belt=layer(54,m,local);
    belt.rect('tails',cell('tails',13),[m?-10:-8,m?-6:-5,10,m?2:3]);
    belt.save();
    part(208,m,'tails',10+m,m?[46,52,69,67]:[48,47,69,64],legs);
    const shoes=layer(199,m,feet);
    // Pull the toe boxes over the original feet without broadening the heels.
    fit(shoes,'tails',3+5*m,[
        [m?99:98,0,35,0,52,100],[103,35,40.6,36,52,100],
        [105,48,38.7,32,51.2,94],
        [106.5,59,36.3,24,51,89],
        [108,72,35.6,10,48,69],
        [110,86,35.6,4,46,54],
        [112,100,35,0,52,100]
    ]);
    fit(shoes,'tails',4+5*m,[
        [m?99:98,0,62,0,m?80:82,100],
        [103,35,m?64:66,6,m?74:75.5,63],
        [105,47,m?64:66,5,m?76:77,68],
        [106.5,57,m?65:66.5,8,77.4,74],
        [108,70,m?65.8:67.6,24,78.6,87],
        [109.5,81,m?67:69,41,78.9,95],
        [112,100,68,42,79,99]
    ]);
    shoes.save();
    for(const j of [0,1,2]){
        const pants=layer(197,2*j+m,legs);
        const index=5*m+j;
        const knee=j===1;
        const e=m?0:1;
        const q=m?0:1.1;
        const waist=[
            [54,0,47,31,67,74],
            [60,14,43,22,m?70:72,knee?81:m?75:73],
            [65,knee?22:m?24:21,40,18,56,45,m?71.7:72.6,knee?84:m?78:74]
        ];
        fit(pants,'tails',index,knee?[...waist,
            [70,34,38,15,55,46,57,54,71,m?90:86],
            [76,53,38,6,53,38,58,61,71,m?94:91],
            [81,73,39,4,51,28,60,68,70,97],
            [86,91,38,6,50,24,61,77,71,98],
            [88,100,39,7,49,20,62,78,74,97]
        ]:[...waist,
            [70,m?34:26,37.4,11,56.5,43,57,52,m?72.3:74.6,m?82:79],
            [76,m?42:36,36.4,4,53.8,m?34:32,58.6,55,m?71:73,81],
            [81,m?51:48,39.5,3,51.8,m?26:21,60,61,m?69:71,81],
            [86,61,39.3,5,50,m?26:20,62,67,m?71:73,87],
            [92,72,39+e,9,51-q,m?28:22,62.5+e,73,74+e,91],
            [99,85,41,12,50-q,m?29:22,66+e,80,73+e,95],
            [m?105:103,100,41,13,50-q,m?29:22,66+e,85,73+e,98]
        ]);
        pants.save();
    }

    // The two dresses have blank sleeve frames. Exult draws bare arms.
    for(const [i,id] of [180,196,170,204].entries()){
        const top=layer(id,m);
        const start=m?27:id===204?30:29;
        if(i===0){
            fit(top,'clothes',4*m,[
                [start,0,40,0,65,100],
                [34,19,m?39:42,m?8:13,66,m?92:86],
                [42,42,m?39:42,m?16:20,67,m?79:76],
                [49,60,m?42:44,11,67,82],
                [54,76,43,7,69,91],
                [m?65:64,95,41,0,70,100]
            ]);
        }else if(i===3){
            fit(top,'clothes',4*m+i,[
                [start,0,35,0,79,100],
                [40,16,39,19,70,81],
                [54,31,40,19,71,84],
                [68,47,36,12,74,90],
                [85,70,38,12,76,95],
                [98,84,39,11,50,30,66,70,76,96],
                [102,89,40,12,50,30,66,72,m?74:75.5,86],
                [106,94,37,5,51,29,66,72,78,93],
                [109,98,35,0,52,30,65,71,79,96],
                [111,99.5,35,0,52,30,65,71,79,97]
            ]);
        }else{
            fit(top,'clothes',4*m+i,[
                [start,0,34,0,78,100],
                [35,12,m?39:42,m?24:22,66,76],
                [42,22,m?39:41,m?24:29,67,m?73:68],
                [49,28,m?42:45,m?28:32,68,m?72:65],
                [54,31,44,30,68,70],
                [60,41,40,25,71,77],
                [66,50,37,20,72,81],
                [76,64,36,14,73,86],
                [85,77,35,10,75,92],
                [m?97:100,100,34,0,78,100]
            ]);
        }
        top.save();
    }

    // The sleeve cutouts terminate at the wrist. The red shoulders on
    // the costume belong over the tunic but under headgear and weapons.
    for(const [id,start] of [[180,0],[204,5]]){
        const open=layer(id,2+m);
        const metal=id===204;
        fit(open,'sleeves',start,[
            [m?29:31,0,m?32:35,0,m?46:49,100],
            [35,18,m?36:39,35,m?45:48,88],
            [43,43,m?35:36,26,45,90],
            [50,65,34,23,m?45:42,97],
            [56,81,31,10,m?41:39,77],
            [61,100,30,0,39,97]
        ],(x,y)=>y<57.7+.54*(x-33));
        fit(open,'sleeves',start+1,[
            [m?28:30,0,55,0,76,100],
            [34,20,56,4,m?74:70,59],
            [40,48,61,24,m?78:74,91],
            [44,63,m?65:63,metal?48:41,m?79:75,97],
            [48,76,61,metal?33:16,m?76:73,87],
            [51,86,61,metal?25:13,m?70:67,68],
            [53,100,61,metal?22:10,69,62]
        ],(x,y)=>x>62.8+.42*(y-49)-.3*Math.cos(y-49));
        open.save();
        const two=layer(id,4+m);
        fit(two,'sleeves',start+2,[
            [31,0,m?36:39,0,49,100],
            [37,25,m?36:39,5,46,54],
            [44,46,m?37:40,9,46,61],
            [50,63,m?38:41,22,48,80],
            [55,82,m?40:44,32,50,94],
            [59,100,41,35,52,100]
        ]);
        fit(two,'sleeves',start+3,[
            [m?29:31,0,47,0,m?71:69,100],
            [37,23,59,44,m?70:68,96],
            [43,43,59,46,m?70:68,96],
            [49,61,m?57:55,33,m?68:66,86],
            [55,79,51,15,m?65:62,73],
            [59,91,50,6,m?60:57,44],
            [60,100,49,0,58,39]
        ],(x,y)=>y<57+.52*(x-53));
        two.save();
        const pole=layer(id,6+m);
        fit(pole,'sleeves',start+4,[
            [m?29:32,0,m?33:36,0,m?68:66,100],
            [35,17,m?35:39,10,m?44:47,29,m?55:57,66,m?68:66,98],
            [40,32,m?34:37,5,m?44:46,27,m?49:53,56,m?65:63,94],
            [45,44,m?34:37,6,44,26,m?45:48,43,m?58:60,80],
            [49,53,m?33:35,6,44,31,m?54:55,70],
            [54,65,32,3,40,25,m?47:49,51],
            [57,74,32,3,38,24,42,42],
            [61,100,32,3,37,20]
        ]);
        pole.save();
    }
}

// Belt pouch and bedroll. The two bedroll frames sit on opposite shoulders.
part(89,0,'gear',3,[0,0,13,14]);
part(9,0,'gear',4,[-18,-4,6,21]);
part(9,1,'tails',12,[-3,-3,21,22]);
part(15,0,'gear',7,[-19,-18,10,1]);
// Hand-held torches show the fingers in front of the shaft. Reverse the
// unlit one at the belt and fit its grip under a keeper.
for(const [id,lit] of [[113,false],[63,true]]){
    for(const n of [0,1]){
        const x=n?-27:-24,y=n?15:4;
        const grip=(u,v)=>n?u+v< -4||u+v>2.5:u+v< -10||u+v> -4.4;
        part(id,n,'gear',lit?6:5,[x,y-(lit?36:27),n?1:4,y],local,{keep:grip});
    }
}
const torch=layer(113,2,local);
torch.stamp('gear',cell('gear',5),(x,y)=>[(26-x)/27,(y+8)/27]);
torch.rect('gear',[1067,221,1148,304],[7,-2,11,5]);
torch.save();
finish();
