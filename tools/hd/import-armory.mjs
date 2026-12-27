// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate hand, belt, quiver and back layers. All positioning is relative
// to the slot anchor in Paperdoll_gump. The engine still owns the pose and
// the item mask. Each row below indexes an isolated painting on its sheet.
import {paperdollLayers} from './paperdoll-layers.mjs';

const sheets={
    belts:[2172,724,[[114,11,279,705],[415,14,596,705],[720,15,909,692],[1034,33,1137,499],[1311,33,1415,510],[1550,13,1748,701],[1870,6,2045,709]]],
    edges:[2170,725,[[47,63,236,618],[331,92,484,600],[598,59,759,595],[918,98,985,596],[1147,68,1296,600],[1387,101,1594,598],[1654,86,1867,598],[1972,97,2105,584]]],
    focus:[2172,724,[[117,28,277,694],[453,17,625,694],[856,17,944,699],[1167,17,1364,695],[1544,35,1687,688],[1855,21,2133,676]]],
    impact:[1794,877,[[85,14,320,381],[506,16,614,380],[842,13,956,379],[1094,44,1329,371],[1525,14,1689,379],[78,451,326,834],[441,431,671,841],[787,442,1001,839],[1115,439,1350,839],[1428,448,1771,838]]],
    misc:[1574,999,[[120,21,268,318],[502,21,708,306],[905,34,1075,305],[1294,23,1481,320],[113,366,280,632],[496,352,701,629],[895,388,1084,585],[1226,356,1512,632],[44,669,355,969],[477,665,674,968],[868,665,1110,970],[1253,665,1496,970]]],
    missiles:[1530,1028,[[169,21,237,322],[547,21,619,322],[902,24,997,322],[1273,20,1366,322],[153,353,252,649],[532,354,633,648],[921,370,988,599],[1291,359,1358,601],[134,690,260,993],[461,694,673,995],[840,692,1053,997],[1211,725,1457,984]]],
    ranged:[2001,786,[[146,21,279,756],[540,21,678,755],[834,139,1174,670],[1230,138,1571,670],[1732,18,1855,713]]],
    shafts:[2170,725,[[126,28,254,710],[490,28,620,710],[827,25,981,710],[1196,15,1335,710],[1569,17,1683,710],[1905,9,2075,710]]],
    staves:[2170,725,[[160,17,209,704],[491,17,592,704],[802,16,991,704],[1167,22,1402,704],[1545,27,1764,704],[1935,22,2055,704]]],
    steel:[2170,725,[[60,44,217,633],[312,42,502,634],[593,44,765,634],[864,45,1036,634],[1138,42,1306,633],[1408,46,1580,633],[1670,45,1859,633],[1942,49,2129,633]]],
    wards:[1928,815,[[104,24,378,386],[584,24,862,386],[1067,24,1343,386],[1547,24,1826,386],[62,428,418,790],[544,430,901,791],[1027,430,1383,791],[1509,430,1865,791]]]
};
const {layer,finish}=await paperdollLayers(process.argv.slice(2),
    Object.entries(sheets).map(([name,[w,h]])=>[name,w,h]),
    [207,104,62,192,41,182,67,177,200,193,201,172,191,42,173,205,183,43,174,175,202,206,194,195]);

// The weapons are painted as whole objects. The interruptions in each
// handle follow the fixed fist positions of the three original arm poses.
const fist=(x,y)=>x+y < -10 || x+y > -4.4;
// Limit the cutout to the knuckles for looping cords and wide handles.
// A diagonal cut across a whole whip would sever the return of the lash.
const grasp=(x,y)=>((x+3.2)/2.6)**2+((y+3.3)/3.1)**2>1;
const both=(x,y)=>x+y < 2.5 || x+y > 15;
const pole=(x,y)=>x < y/3-8 || y < -12.6 || y > -1.8;
const off=(x,y)=>x+y < -3.6 || x+y > 2.9;
const fingers=(x,y)=>x+y < 21 || x+y > 28;
const art=(name,cell)=>sheets[name][2][cell];
// The same riveted hanger carries the loose belt items in the archive.
// Reuse the sling fitting behind them, with the retaining ring in front.
const hooks=new Map([[77,10],[201,16],[29,12],[66,11],[50,11],[81,12],
    [172,14],[12,11],[118,12],[42,12],[134,12],[78,12],[192,9],[16,9],
    [98,13],[112,10],[32,12],[202,12],[205,10]]);
function mount(id,n){
    const part=layer(id,n,[0,0]);
    const u=n===1&&hooks.get(id);
    if(u)part.rect('misc',[477,665,609,743],[id===172||id===205?0:-4,id===205?-1:-2,u,5]);
    return {...part,save(){
        if(u)part.rect('misc',[589,693,643,759],[u-1.8,1,u+1.8,5.4]);
        part.save();
    }};
}
function piece(id,n,name,cell,[x,y,r,b],keep){
    const part=mount(id,n);
    part.rect(name,art(name,cell),[x,y,r,b],{keep});
    part.save();
}
// Position the centerline from tip to pommel. A negative width mirrors
// handed heads, such as a scythe reversed on the back. The pivot is the
// lateral location of the handle on asymmetrical paintings.
function shaft(id,n,name,cell,[x,y,u,v],width,axis=.5,keep){
    const part=mount(id,n);
    const dx=u-x,dy=v-y,length=Math.hypot(dx,dy);
    part.stamp(name,art(name,cell),(i,j)=>{
        if(keep&&!keep(i,j))return;
        const a=i-x,b=j-y;
        return [axis+(a*dy-b*dx)/(length*width),(a*dx+b*dy)/(length*length)];
    });
    part.save();
}

// The same three reverses serve all six shields. Use only the occupied
// region of the large padded frames in the Black Gate archive.
for(const [id,n,cell,box] of [
    [34,0,0,[-8,-13,22,23]], [37,0,1,[-8,-13,22,23]],
    [75,0,2,[-8,-13,22,23]], [99,0,3,[-11,-4,19,32]],
    [117,0,4,[-9,-12,22,19]], [104,0,5,[-10,-13,21,18]],
    [104,1,6,[-11,-2,20,29]], [207,0,7,[-11,-2,20,29]]
])piece(id,n,'wards',cell,box);

// Blades. A basket hilt can overlap the knuckles on the outside.
for(const [id,cell,size,width,axis] of [
    [76,1,33,11,.5], [41,2,33,10,.5], [67,3,31,11,.5],
    [110,4,32,10,.5], [48,5,33,10,.5], [109,6,33,11,.5], [97,7,33,11,.5]
])shaft(id,0,'steel',cell,[-size,-size,2.5,2.5],width,axis,fist);
shaft(139,0,'steel',0,[-27.5,-45.5,22.5,4.5],19,.5,both);
for(const [id,cell,size,width,axis] of [
    [173,0,33,11,.5], [177,1,16,8,.5], [36,2,15,8,.5],
    [191,3,16,4,.5], [95,4,16,8,.5], [193,5,17,10,.5]
])shaft(id,0,'edges',cell,[-size,-size,2,2],width,axis,fist);
shaft(193,1,'edges',5,[-19,-7,-1,12],10,.5,off);
shaft(172,0,'edges',6,[-16,-13.5,-2,0],10,.5,fist);

shaft(172,1,'edges',6,[26,2,4,8],12,.5);

// Scabbards sit over the belt but behind the near arm.
for(const id of [107,109,97,76,110,48,41,173,67]){
    const curved=id===67;
    shaft(id,1,'belts',curved?2:[107,109,97,76].includes(id)?0:1,
        curved?[-1,-11,20,39]:[2,-11,26,47],14,curved?.47:.5);
}
for(const id of [35,177,36,95,191]){
    shaft(id,1,'belts',id===36?4:3,[-9.5,id===191?-3:-5,-7,id===191?16:15],6);
}
shaft(193,2,'belts',0,[0,-9,19,23],10);
shaft(139,1,'belts',5,[-10,-13,40,37],19);
shaft(108,1,'belts',6,[-10,-12,40,37],17);

// Axes, hammers, morning star, club and mace.
for(const [id,cell,held,stowed,width,axis] of [
    [77,0,[-18,-18,2,2],[19,-3,0,20],19,.5],
    [201,1,[-22,-19,1,1],[25,2,0,23],11,.82],
    [29,2,[-23,-21,3,3],[25,-7,-2,16],11,.5],
    [66,4,[-18,-18,2,2],[20,-4,0,19],12,.5],
    [50,5,[-17,-17,2,2],[21,1,1,17],16,.52]
]){
    shaft(id,0,'impact',cell,held,width,axis,fist);
    shaft(id,1,'impact',cell,stowed,width,axis);
}
// Tilt the handle toward the palm while the chain hangs vertically.
for(const n of [0,1]){
    const part=mount(81,n);
    part.stamp('impact',art('impact',3),(x,y)=>{
        if(!n&&!grasp(x,y))return;
        const v=n?(y+3)/29:(y+18)/26;
        const dx=n?23-x:x+25;
        const grip=n?11+12*v:12+11*v;
        const u=dx<9?dx/20:dx>grip ? .85+(dx-grip)/17:.45+.4*(dx-9)/(grip-9);
        return [u,v];
    });
    part.save();
}
for(const [id,cell,width] of [[53,6,21],[51,7,20],[5,8,31],[83,9,34]]){
    const x=id===5?-13:-11;
    shaft(id,0,'impact',cell,[x,x-18,22,4],width,.5,both);
    shaft(id,1,'impact',cell,[26,22,-9,-12],width);
}

// Long weapons slope across the body in the hand. Most turn farther
// when stowed. Keep the handle behind the two closed hands.
for(const [id,name,cell,width,axis,y,sy] of [
    [103,'staves',0,5,.5,-64,-16], [43,'staves',1,8,.5,-45,-18],
    [175,'staves',2,24,.5,-53,-12], [174,'staves',3,25,.065,-64,-15],
    [93,'staves',4,25,.07,-64,-15], [84,'staves',5,14,.5,-62,-18],
    [183,'shafts',0,14,.26,-51,-14], [52,'shafts',1,14,.26,-51,-14],
    [91,'shafts',2,17,.35,-54,-15], [100,'shafts',3,12,.5,-59,-15],
    [44,'shafts',4,11,.86,-46,-20], [49,'shafts',5,20,.61,0,-18]
]){
    const straight=id===43||id===44;
    // The spear leaves the other hand free for a shield.
    if(id===103)shaft(id,0,name,cell,[-23,y,13,46.6],width,axis,grasp);
    else if(id!==49)shaft(id,0,name,cell,[-3.8+y/3,y,12.4,id===43?45:46.6],width,axis,pole);
    shaft(id,1,name,cell,straight?[id===43?6:2,sy,34,72]:[sy*.67+1,sy,54,80],
        (id===174||id===93)?-width:width,axis);
}

// Wands and blowgun are worn diagonally with the finial high on the right.
for(const [id,cell,length,width,axis] of [
    [118,0,26,9,.5],[42,1,25,10,.5],[134,2,21,5,.5],
    [78,3,23.5,10,.5],[12,4,18.6,7,.78]
]){
    shaft(id,0,'focus',cell,[-length,-length,1.3,1.3],width,axis,grasp);
    shaft(id,1,'focus',cell,[length-2,15.8-length,0,17],width,axis);
}
piece(205,0,'focus',5,[-13,-8,1,35],grasp);
piece(205,1,'focus',5,[0,-1,18,21]);
piece(102,0,'misc',0,[-9,-9,4,11],grasp);
piece(102,1,'misc',9,[-4,-3,20,22]);
for(const [id,cell] of [[62,1],[115,5]]){
    piece(id,0,'misc',cell,[-27,-11,3,54],grasp);
    piece(id,1,'misc',cell===1?10:11,[-4,-3,28,30]);
}
for(const [id,cell] of [[192,2],[16,4]]){
    piece(id,0,'misc',cell,[id===192?-9:-12,-16,0,3],grasp);
    piece(id,1,'misc',cell,[0,id===192?-3:-5,15,14]);
}
// The hawk has separate back anchors for the two body types.
piece(182,0,'misc',3,[-12,-30,4,0]);
piece(182,1,'misc',3,[-2,-7,14,23]);
piece(182,2,'misc',3,[-3,-9,13,21]);
piece(200,0,'misc',6,[-7,-9,1,1]);
for(const n of [1,2])piece(200,n,'misc',6,[2,1-n,12,13-n]);
piece(98,0,'misc',7,[-25,-22,4,6],grasp);
piece(112,0,'misc',8,[-16,-13,4,5],grasp);
for(const [id,cell,x,y] of [[98,7,29,28],[112,8,24,21]]){
    const part=mount(id,1);
    part.stamp('misc',art('misc',cell),(u,v)=>[u/x,((id===98?16:14)-v)/y]);
    part.save();
}

// The bow hand sits left of the bowstring. The stowed version retains
// its unbroken grip. Load the projectile only when Exult asks for it.
for(const [id,cell] of [[17,0],[69,1]]){
    shaft(id,0,'ranged',cell,[-15,-42,13,30],14,.52,grasp);
    shaft(id,1,'ranged',cell,[5,-9,36,64],14,.77);
}
for(const [id,cell] of [[32,2],[202,3]]){
    shaft(id,0,'ranged',cell,[-26,-26,3,3],34,.5,grasp);
    shaft(id,1,'ranged',cell,[20,-10,-6,22],32);
}
shaft(194,0,'ranged',4,[-9,-38,3,44],10,.5,grasp);
shaft(194,1,'ranged',4,[-9,-2,49,60],11);

for(const [id,cell,x,y] of [
    [3,0,26,-16],[68,1,25,-17],[65,2,23,-20],[21,3,21,-22],
    [206,4,23,-17],[101,5,24,-19],[132,6,27,-16],[133,7,26,-17]
]){
    shaft(id,0,'missiles',cell,[x+1,y+1,44,1],cell<6?5:4,.5,fingers);
    // Frame 1 is an empty 1x1 when the last projectile is in the hand.
    piece(id,2,'missiles',8,[11,-9,16,3]);
    piece(id,3,'missiles',9,[8,-9,19,4]);
    piece(id,4,'missiles',10,[8,-11,19,4]);
}
piece(195,0,'missiles',11,[9,-3,17,3]);
finish();
