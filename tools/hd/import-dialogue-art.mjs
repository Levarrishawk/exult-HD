// SPDX-License-Identifier: GPL-2.0-or-later
// Import the local painted portrait sheets into the existing BG asset
// pipeline. Only this one-time import needs Sharp. The game and the
// regular builder read the registered samples without an image library.
import {createRequire} from 'node:module';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const sharp=createRequire(import.meta.url)('sharp');
const dir=process.argv[2],dest=process.argv[3]??new URL('../../.hd-work/portrait-art/',import.meta.url);
assert(dir,'Usage: node tools/hd/import-dialogue-art.mjs SHEET_DIRECTORY [OUTPUT_DIRECTORY]');
const party=[
    // Shape, pose, width, height, source hash, left, top, right, bottom (exclusive).
    [0,0,41,52,'4d644f6c',53,39,425,508],
    [0,1,41,52,'605886bf',531,39,903,508],
    [1,0,51,51,'69988247',968,42,1425,507],
    [3,0,43,59,'548f75f0',49,552,428,1080],
    [4,0,41,48,'e31de3ed',526,606,909,1048],
    [23,0,43,59,'39763bec',1006,552,1385,1081]
];
const avatars=['28cf96e','562d9599','8e936402','b2d5e78a','ecb4ecf7','769c208a'].map((hash,i)=>{
    const left=26+464*(i%3),top=i<3?20:586;
    return [5000,5-i,41,52,hash,left,top,left+412,i<3?546:1111];
});
const companions=[
    [2,0,41,52,'8c0b954b',50,43,392,499],
    [5,0,45,47,'ab355629',496,65,890,479],
    [8,0,44,63,'6d10a2e9',28,562,410,1112],
    [9,0,41,52,'3739e8bd',499,591,879,1059],
    [10,0,51,51,'971b07',939,595,1389,1053]
];
const expressions=[
    [2,1,41,52,'d774b235',87,75,686,876],
    [7,0,43,59,'3eef2dd5',882,27,1560,907]
];
const trinsic=[
    ['trinsic-east',1380,1140,[
        [11,0,41,52,'e320b9d1',26,16,426,555],
        [12,0,41,52,'dfe0dde5',486,16,886,555],
        [13,0,41,52,'777b1e8f',946,16,1346,555],
        [14,0,41,52,'3a395e46',26,585,426,1125],
        [16,0,41,52,'73c69b2b',486,585,886,1125],
        [17,0,41,52,'6082806',946,585,1346,1125]
    ]],
    ['trinsic-west',1380,1140,[
        [18,0,41,52,'7a537a2',25,16,424,556],
        [19,0,41,52,'4e387949',485,16,884,556],
        [20,0,41,52,'b633ce05',945,16,1345,556],
        [21,0,41,52,'b773c56',26,586,425,1126],
        [22,0,41,52,'d9595da3',485,586,884,1126],
        [236,0,41,52,'b227070a',945,585,1345,1126]
    ]],
    ['trinsic-road',1254,1254,[
        [233,0,40,40,'7689d175',70,42,574,553],
        [234,0,40,40,'ef071e26',697,42,1201,553],
        [235,0,40,40,'9db066ba',70,669,574,1206],
        [258,0,45,48,'c3c6caef',673,626,1212,1209]
    ]]
];

// Flood from the outer gutter to preserve gray stone and silver inside.
// The top of Julia's frame also has enclosed gaps below the wings.
function maskGutter(rgba,w,h,id){
    const stack=[0];
    if(id===8||id===83){
        for(const [x,y] of [[.27,.195],[.65,.195]])stack.push(Math.floor(h*y)*w+Math.floor(w*x));
    }
    while(stack.length){
        const k=stack.pop(),p=4*k;
        if(!rgba[p+3])continue;
        const r=rgba[p],g=rgba[p+1],b=rgba[p+2];
        if(g<72||g>133||Math.max(r,g,b)-Math.min(r,g,b)>15)continue;
        rgba[p+3]=0;
        if(k%w)stack.push(k-1);
        if(k%w<w-1)stack.push(k+1);
        if(k>=w)stack.push(k-w);
        if(k+w<w*h)stack.push(k+w);
    }
}

// Spark changes expression inside an open conversation. Register both
// poses to the same painted hair, gold frame, jewels and collar.
function registerExpression(samples,base,w,h){
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const r=((x/w-.49)/.38)**2+((y/h-.571)/.21)**2;
        if(r<=.75)continue;
        const p=4*(y*w+x),mix=Math.min(1,(r-.75)*4);
        for(let c=0;c<4;c++)samples[p+c]=Math.round(mix*base[p+c]+(1-mix)*samples[p+c]);
    }
}

// The court trio have individually painted surrounds, including the
// points of Chuckles' hat that cross the rim. The other sheets contain
// six unframed paintings each in reading order.
const regalia=['britain-regalia',1886,834,[
    [24,0,43,59,'1fcf3bd9',42,8,583,808],
    [25,0,43,59,'eebdbf9b',671,8,1212,808],
    [26,0,43,59,'eb49a6c5',1300,8,1841,808]
]];
const britain=[
    ['britain-audience',1441,1092,[
        [64,0,'e2616f75'],[65,0,'6fd14674'],[71,0,'299db054'],
        [70,0,'31637951'],[66,0,'853d822d'],[69,0,'61060fef']
    ]],
    ['britain-nursery',1440,1092,[
        [31,0,'3c65641'],[32,0,'99625aaa'],[33,0,'7aea4dd8'],
        [34,0,'690e1718'],[67,0,'fe1581f2'],[68,0,'fe5284e2']
    ]],
    ['britain-household',1440,1092,[
        [72,0,'7b05f47b'],[73,0,'b878e4c'],[41,0,'99fcc57c'],
        [43,0,'aa01b80a'],[42,0,'9727e7eb'],[237,0,'12b383d8']
    ]],
    ['britain-theatre',1440,1092,[
        [27,0,'5bae1800'],[28,0,'77346d26'],[28,1,'194bf20'],
        [29,0,'a45634a7'],[30,0,'3f2f8f3d'],[40,0,'9443055']
    ]],
    ['britain-music',1439,1093,[
        [37,0,'11098c37'],[38,0,'b7ad549f'],[39,0,'3d662476'],
        [44,0,'29b0ec8b'],[46,0,'b3cc6c82'],[47,0,'1c6e2321']
    ]],
    ['britain-market',1439,1093,[
        [35,0,'a29b49ab'],[36,0,'45da4ab8'],[45,0,'faa835f0'],
        [49,0,'6ebc9a0f'],[50,0,'db79aae8'],[51,0,'a536e168']
    ]],
    ['britain-craft',1440,1092,[
        [52,0,'a6ac062c'],[53,0,'ab9f1686'],[54,0,'8cfbe988'],
        [55,0,'a3b7fb97'],[56,0,'20e8aaa6'],[57,0,'8a9819fa']
    ]],
    ['britain-harbour',1439,1093,[
        [58,0,'e4440b0a'],[59,0,'c8f68d44'],[60,0,'cd7fd1d7'],
        [61,0,'a55facf'],[62,0,'68f9cc58'],[63,0,'951deb4a']
    ]]
];

// Margareta's red scarf reaches the upper crossbar. Owings and
// Malloy have their own cave surrounds. All three are complete paintings.
const camp=['cm-camp',1909,824,[
    [239,0,42,42,'864ce7aa',67,151,578,660],
    [83,0,44,63,'4a20b613',678,10,1216,807],
    [243,0,42,42,'29ed2328',1329,151,1839,660]
]];
// The three empty slots use revised artwork from the closeup sheet.
const coast=[
    ['cm-cove',1457,1079,[
        [74,0,'d697e37f'],null,[76,0,'95e4e2b5'],
        [77,0,'9afbdf0e'],[78,0,'97fa0ac8'],[79,0,'8e812c9e']
    ]],
    ['cm-minoc',1457,1079,[
        [80,0,'fc20bd2f'],[81,0,'5cd58112'],null,
        [84,0,'3ede41e7'],[96,0,'759d8500'],[87,0,'6b158619']
    ]],
    ['cm-craft',1457,1079,[
        [85,0,'4e320992'],[86,0,'e63cca4b'],[88,0,'e9a6e9dd'],
        [90,0,'23cbb37'],null,[91,0,'1a5495b1']
    ]],
    ['cm-guild',1457,1079,[
        [92,0,'3db55b00'],[94,0,'e917e234'],[95,0,'f5c085f9'],
        [97,0,'e7d4ece9'],[89,0,'7c72ee52'],[99,0,'b5662b31']
    ]],
    ['cm-closeups',2060,763,[
        [75,0,'2274106b'],[82,0,'8f1c81e2'],[93,0,'dbae8c66']
    ]]
];

const forestFrames=[
    ['yew-cave',1774,887,[
        [255,0,42,42,'efaf6ae9',49,47,841,841],
        [241,0,42,42,'67485484',936,47,1728,841]
    ]],
    ['yew-deep',1774,887,[
        [109,0,42,42,'e18a8cd5',33,29,852,850],
        [110,0,42,42,'b5917369',921,29,1740,850]
    ]],
    // The wisp's rings cross the branches, so keep its own surround.
    ['yew-wisp',1254,1254,[
        [256,0,51,52,'88170f73',58,15,1197,1122]
    ]]
];
// The six revised expressions on the detail sheet replace the null slots.
const forest=[
    ['yew-grove',1484,1060,[
        [102,0,'627c2c45'],[108,0,'37196e0e'],[105,0,'c1d967ba'],
        [106,0,'7dadd477'],null,null
    ]],
    ['yew-abbey',1484,1060,[
        [111,0,'711e874'],[114,0,'ac3b9303'],[242,0,'d14f6e3'],
        null,[238,0,'66b8a033'],[104,0,'b87ea426']
    ]],
    ['yew-outlaws',1211,1299,[
        [115,0,'d3723ecf'],null,
        null,null
    ],2],
    ['yew-emps',1211,1299,[
        [6,0,'5c346b2f'],[98,0,'e70a34f8'],
        [100,0,'7e6b5805'],[101,0,'5bd65fb5']
    ],2],
    ['yew-detail',1484,1060,[
        [117,0,'316356e2'],[112,0,'bb5c0ed2'],[245,0,'39a89cf6'],
        [116,0,'4870112e'],[103,0,'a8abc94b'],[113,0,'96fb72d']
    ]]
];

const jhelom=[
    ['jhelom-library',1514,1039,[
        [119,0,'2919f16a'],[125,0,'14175670'],[126,0,'d257d8be'],
        [127,0,'1a866e2e'],[121,0,'5983798a'],[120,0,'18d7d5fc']
    ]],
    ['jhelom-town',2141,734,[[124,0,'8d448a0f'],null,[123,0,'2e97f93']]],
    // Only Ophelia uses the revised pose.
    ['jhelom-town-alt',2141,734,[null,[122,0,'b127ba7a'],null]]
];

const islandFrames=[
    ['islands-harbour',1254,1254,[
        [246,0,39,40,'dd1341ac',53,50,572,589],
        [129,0,39,40,'27462c07',680,50,1199,589],
        [130,0,39,40,'38dbde8b',53,677,572,1216],
        [131,0,39,40,'ecabbfc4',680,677,1199,1216]
    ]],
    ['islands-mages',1173,1341,[
        [150,0,35,41,'579c2f77',84,89,498,594],
        [153,0,35,43,'d9c3d167',662,82,1097,593],
        [152,0,35,43,'2363e30c',80,747,508,1266],
        [159,0,35,40,'77e94010',664,754,1094,1266]
    ]],
    ['islands-twins',1659,948,[
        [248,0,41,43,'7238b491',72,102,737,852],
        [249,0,37,43,'700ee418',939,102,1580,852]
    ]],
    ['islands-town-study',1437,1094,[
        [118,0,35,36,'62d58426',62,98,394,461],
        [160,0,36,40,'ab592218',522,66,861,461],
        [161,0,35,39,'f738bd49',992,69,1337,461],
        [162,0,36,41,'c7ed366',65,581,397,1000],
        [163,0,35,36,'20e47acc',527,615,871,1000],
        [164,0,39,46,'ef05cad9',984,573,1354,1022]
    ]],
    ['islands-fields',1437,1095,[
        [165,0,35,36,'db034787',62,96,397,483],
        [155,0,40,44,'678d6bd5',512,59,865,485],
        [157,0,35,49,'1c7206',995,58,1341,496],
        [158,0,39,44,'87b6fcab',49,573,407,1013],
        [156,0,37,43,'62b16271',509,572,869,1014],
        [250,0,35,43,'59cc9898',989,572,1346,1014]
    ]]
];
const magincia=[
    ['islands-gaze',1536,1024,[
        [132,0,'c8d15322'],
        [133,0,'85fe489f'],
        [134,0,'370b7407'],
        [135,0,'a642def2'],
        [136,0,'db86df8e'],
        [137,0,'77c2610a']
    ]]
];

// Import Feridwyn and Jehanne first for the shared stonework.
const pawsHold=[
    ['paws-mill',1497,1051,[
        [167,0,49,52,'ede24a6c',540,30,959,491],
        [166,0,48,52,'f4c1fb0c',40,30,460,491],
        [168,0,49,52,'4cf5b363',1039,30,1459,491],
        [169,0,49,52,'e1001f5e',40,556,460,1018],
        [170,0,49,52,'cd35438b',540,556,959,1018],
        [171,0,49,52,'f7369ab7',1039,556,1459,1018]
    ]],
    ['paws-trade',1223,1286,[
        [172,0,48,52,'e207c247',48,37,561,611],
        [173,0,49,52,'8e4d664b',663,37,1176,611],
        [174,0,49,52,'a696ce17',48,674,561,1250],
        [175,0,49,52,'30ba7ff7',663,674,1176,1250]
    ]],
    ['paws-farm',1233,1275,[
        [176,0,49,52,'4c8cdedb',54,36,565,605],
        [177,0,49,52,'8dace7a3',666,36,1177,605],
        [178,0,49,52,'f165e404',54,667,565,1238],
        [179,0,49,52,'a6d7de05',666,667,1179,1238]
    ]],
    ['paws-court',1163,1353,[
        [194,0,40,49,'edf5f43d',53,45,527,638],
        [201,0,40,49,'6af4757d',634,45,1109,638],
        [200,0,40,49,'25f9264f',53,718,527,1312],
        [192,0,40,49,'191bbd66',634,718,1109,1312]
    ]],
    ['paws-guard',1424,1105,[
        [195,0,40,49,'1333111d',44,31,431,514],
        [196,0,40,49,'6e1b8b28',511,31,901,514],
        [193,0,40,49,'d52c4609',983,31,1378,514],
        [199,0,40,49,'a3c1171a',43,576,431,1060],
        [198,0,40,49,'567a2286',515,576,900,1059],
        [197,0,40,49,'b669a0f4',983,576,1379,1059]
    ]],
    ['paws-leonardo',1268,1241,[
        [267,0,42,42,'9e17bced',118,87,1147,1148]
    ]]
];

// Draxinusom and Ansikart supply the common frames. Use the mine
// sheet for Lap-Lem and the later gaze study for four Vesper portraits.
const terfinVesper=[
    ['terfin-throne',1136,1385,[
        [180,0,41,50,'f3c5ab29',101,97,1035,1275]
    ]],
    ['terfin-elders',1426,1103,[
        [181,0,41,50,'bb38a67e',46,36,431,502],
        [182,0,41,50,'5bfe1b7b',520,37,906,502],
        [183,0,41,50,'d5fadda7',996,36,1381,502],
        [184,0,41,50,'d35797ee',46,589,431,1056],
        [185,0,41,50,'ad26d5d2',521,589,906,1056],
        [189,0,41,50,'89312aff',997,589,1381,1055]
    ]],
    ['terfin-isle',1164,1351,[
        [186,0,41,50,'abe7d501',53,49,530,626],
        [187,0,41,50,'faa83ec2',633,49,1110,626],
        [188,0,41,50,'bf36afce',53,722,530,1301],
        [190,0,41,50,'559cc033',633,722,1111,1301]
    ]],
    ['terfin-gaze',1411,1114,[
        [215,0,52,41,'33219cff',737,30,1363,495],
        [218,0,52,41,'731afcf6',51,552,677,1019],
        [219,0,52,41,'d04f4a35',738,552,1363,1019],
        [214,0,52,41,'af634355',51,30,677,495]
    ]],
    ['terfin-mine',1142,1377,[
        [203,0,52,41,'ac0e84ec',45,35,535,424],
        [204,0,52,41,'2a3e2c86',604,34,1095,424],
        [205,0,52,41,'28eff634',45,487,536,876],
        [211,0,52,41,'b2f360d5',604,487,1095,876],
        [206,0,52,41,'23dd76b0',45,939,535,1329],
        [207,0,52,41,'ef476e30',604,939,1096,1328]
    ]],
    ['terfin-town',1142,1377,[
        [208,0,52,41,'9a7e3404',40,39,529,422],
        [209,0,52,41,'a989383f',611,39,1100,422],
        [210,0,52,41,'dc7d6f31',40,492,529,876],
        [212,0,52,41,'40c0a5bf',611,492,1100,876],
        [213,0,52,41,'47e65053',40,945,529,1330]
    ]],
    ['terfin-east',1142,1377,[
        [216,0,52,41,'cb3371a9',600,37,1090,426],
        [217,0,52,41,'d38cbff6',46,482,535,871]
    ]]
];

function terfinWindow(samples,frame){
    const out=Buffer.from(frame);
    // The inner gold molding curves around the bottom two corners only.
    for(let y=30;y<370;y++){
        const edge=40-Math.floor(Math.sqrt(1600-Math.max(0,y-330)**2));
        const x=31+edge;
        const start=((y+11)*340+x+6)*4;
        samples.copy(out,(y*328+x)*4,start,start+(328-2*x)*4);
    }
    return out;
}

// Cross sections of the inside edges of the braces, posts and boulders
// in Ansikart's frame, in sample coordinates [row,left,right).
const mineOpening=[
    [39,162,260],[63,134,289],[103,88,329],[178,87,331],
    [198,87,335],[201,96,335],[210,104,336],[238,113,337],
    [247,114,326],[256,114,323],[265,124,320],[279,128,310],
    [289,130,303],[302,131,301],[328,132,302]
];
function vesperWindow(samples,frame,id){
    const out=Buffer.from(frame);
    let section=1;
    for(let y=mineOpening[0][0];y<328;y++){
        if(y===mineOpening[section][0])section++;
        const [top,l,r]=mineOpening[section-1],[bottom,ll,rr]=mineOpening[section];
        const t=(y-top)/(bottom-top);
        let left=Math.round(l+(ll-l)*t),right=Math.round(r+(rr-r)*t);
        // The miners' lamps cover opposite braces.
        if(id===204&&y<115)right=334;
        if(id===211&&y<115)left=87;
        const start=(y*416+left)*4;
        samples.copy(out,start,start,start+(right-left)*4);
    }
    // Feather the light across the shared timber without copying a
    // rectangular patch of the other painting's wood or outer silhouette.
    if(id===204||id===211){
        const [x,y,step,len]=id===204?[334,78,1,75]:[86,84,-1,62];
        for(let j=-7;j<=7;j++)for(let i=0;i<len;i++){
            const p=((y+j)*416+x+i*step)*4;
            const a=Math.min(1,(len-i)/16,(8-Math.abs(j))/4);
            for(let c=p;c<p+3;c++)out[c]+=Math.round(a*Math.max(0,samples[c]-out[c]));
        }
    }
    return out;
}

function pawsWindow(samples,frame,id,w){
    const out=Buffer.alloc(w*416*4);
    // Thurston lacks the rightmost column, Morfin the leftmost.
    const start=id===172?8:0;
    for(let y=0;y<416;y++){
        const row=y*392*4,dest=y*w*4;
        frame.copy(out,dest,row+start*4,row+(start+w)*4);
        // Fenn's hand and cup project across the sill.
        const cup=id===175&&y>=365;
        if(y<78||(!cup&&y>=365))continue;
        const left=cup?60:63,right=cup?225:328;
        samples.copy(out,dest+(left-start)*4,row+left*4,row+right*4);
    }
    return out;
}

function holdWindow(samples,frame,guard){
    const out=Buffer.from(frame);
    // The guard sheet has a slightly wider, higher arch. Fit the
    // paintings into Jehanne's opening, including the tips of the horns.
    for(let y=62;y<346;y++){
        const dx=Math.floor(123*Math.sqrt(1-(Math.max(0,176-y)/115)**2));
        const p=(y*320+159-dx)*4;
        const q=guard?((y-7)*310+154-dx)*4:p;
        samples.copy(out,p,q,q+dx*8);
    }
    return out;
}

// Buccaneer's Den uses one knotted surround, except for the three
// cave mouths. Preserve Sullivan's extra column in his own painting.
const denFrames=[
    ['den-port',1136,1385,[
        [226,0,41,53,'49544f13',51,45,517,646],
        [227,0,41,53,'3dcdbb15',619,45,1086,646],
        [228,0,41,53,'66a79ed1',51,737,517,1338],
        [229,0,41,53,'ac10f77c',619,737,1086,1338]
    ]],
    ['den-baths',1136,1385,[
        [221,0,41,53,'1e8c6ebf',51,46,517,647],
        [223,0,41,53,'2a4f6014',618,46,1085,647],
        [222,0,41,53,'67b0c52e',51,737,517,1338],
        [224,0,41,53,'4a4d41ad',618,737,1085,1338]
    ]],
    ['den-games',1136,1385,[
        [231,0,41,53,'682c80d4',48,43,517,648],
        [230,0,41,53,'337cdacf',618,43,1088,648],
        [232,0,41,53,'71138ae',48,734,517,1340],
        [225,0,41,53,'f5d87179',618,734,1088,1339]
    ]],
    ['den-prison',1158,1358,[
        [220,0,43,42,'cc56c5e1',48,103,532,585],
        [240,0,42,42,'1948d4ff',623,103,1109,584],
        [154,0,42,42,'6c160495',47,771,534,1265],
        [251,0,41,53,'b78f70fa',641,722,1096,1315]
    ]]
];

async function denWindow(sheet,file,x,y,frame){
    // Register the painted interiors to Blacktooth's inner bevel. The
    // sides of the games table portraits have a step above the sill.
    const games=file==='den-games';
    const [dx,dy,width,height]=file==='den-prison'?[55,55,346,445]
        :games?[61,71,349,438]
        :file==='den-baths'?[57,65,352,442]:[58,68,350,434];
    const painting=await sheet.clone().extract({left:x+dx,top:y+dy,width,height})
        .resize(250,games?318:309,{fit:'fill'}).raw().toBuffer();
    const mounted=Buffer.from(frame);
    for(let row=0;row<309;row++){
        const inset=Math.max(0,row-270);
        if(games){
            // The pendants dip below that step. Keep their tips and
            // ease the raised shoulders of the painting down to the rail.
            for(let col=inset;col<250-inset;col++){
                const mid=Math.min(1,Math.max(0,(51-Math.abs(col-125))/26));
                const sy=row+9*mid*Math.max(0,(row-242)/66);
                const start=Math.min(316,Math.floor(sy));
                const src=4*(start*250+col),frac=sy-start;
                const dest=4*((row+46)*328+39+col);
                for(let c=0;c<4;c++)mounted[dest+c]=Math.round(
                    painting[src+c]*(1-frac)+painting[src+1000+c]*frac);
            }
            continue;
        }
        painting.copy(mounted,4*((row+46)*328+39+inset),
            4*(row*250+inset),4*((row+1)*250-inset));
    }
    return mounted;
}

// Horance supplies the skulls and the bat-wing arch. Trace the opening
// once at the resolution of the master so all 13 faces share one frame.
const skaraPair='skara-horance';
const skaraInsets=[
    ['skara-spirits',1122,1402,[
        [285,0,'dd61abf4'],[146,0,'af52fe8d'],[143,0,'6947cf82'],[145,0,'8ea9f685']
    ],2],
    ['skara-lovers',1122,1402,[
        [142,0,'fc602471'],[142,1,'a80b3113'],[144,0,'10b1acd0'],[144,1,'2c566486']
    ],2],
    ['skara-town',1942,809,[
        [140,0,'70ed8b93'],[147,0,'91ef0041'],[247,0,'83f9528c']
    ],3]
];

async function importSkara(){
    const sheet=sharp(join(dir,skaraPair+'.png')).ensureAlpha();
    const meta=await sheet.metadata();
    assert.deepEqual([meta.width,meta.height],[1536,1024],skaraPair);
    const raw={width:658,height:925,channels:4};
    const padded={width:666,height:933,channels:4};
    const data=await sheet.clone().extract({left:53,top:23,width:padded.width,height:padded.height})
        .raw().toBuffer();
    maskGutter(data,padded.width,padded.height,141);
    const frame=await sharp(data,{raw:padded}).extract({left:4,top:4,width:raw.width,height:raw.height})
        .raw().toBuffer();
    const opening=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="500" height="632">
        <path transform="translate(-135 -216)" fill="white"
          d="M136 802 V319 Q136 299 161 298 L164 293 Q161 270 192 265
             Q225 232 253 247 Q287 207 365 230 L374 257 Q382 269 389 259
             Q399 270 405 255 L414 230 Q493 209 523 247 Q545 230 582 264
             Q612 271 610 296 Q635 299 634 323 L635 803
             Q597 799 582 819 L560 843 Q550 851 535 842
             Q515 829 487 829 H292 Q263 829 244 842 Q227 851 215 841
             L196 819 Q178 799 136 802 Z"/>
    </svg>`);
    async function register(id,n,hash,cell){
        const mounted=Buffer.from(frame);
        if(cell){
            const inset=cell.ensureAlpha().composite([{input:opening,blend:'dest-in'}]);
            await mount(inset,mounted,raw,135-57,216-27,500,632);
        }
        const samples=await sharp(mounted,{raw}).resize(328,448,{fit:'fill'}).raw().toBuffer();
        savePortrait(id,n,hash,samples);
    }
    await register(141,0,'ed5970c2');
    await register(141,1,'9db5406d',sheet.clone().extract({left:892,top:215,width:500,height:632}));
    for await(const {id,n,hash,cell} of paintings(skaraInsets)){
        // Leave room below the central skull. Only the first few rows
        // contain uninterrupted sky above the scythe and hair.
        const top=id===285?47:id===146||id===143?22:38;
        const painting=await cell.resize(500,632-top,{fit:'fill'}).png().toBuffer();
        const sky=await sharp(painting).extract({left:0,top:0,width:500,height:id===285?9:3})
            .resize(128,top,{fit:'fill'}).png().toBuffer();
        const reflected=await sharp(sky).flip().resize(500,top,{fit:'fill'}).png().toBuffer();
        const inset=await sharp(painting).extend({top})
            .composite([{input:reflected,left:0,top:0}]).png().toBuffer();
        await register(id,n,hash,sharp(inset));
    }
}

// Four cave mouths and the Sultan's pointed arch are complete paintings.
const outlying=[
    ['outlying-caves',1254,1254,[
        [15,0,42,42,'8b565512',47,28,587,573],
        [48,0,42,42,'82dbe4c0',663,28,1203,573],
        [107,0,42,42,'95256e17',48,655,587,1204],
        [151,0,42,42,'b31f34c6',663,655,1204,1204]
    ]],
    ['outlying-sultan',1181,1332,[
        [191,0,45,52,'2e301c29',112,117,1061,1214]
    ]]
];

// The gaze study replaces the first Iriale and Cosmo paintings.
// Ian is a full-bleed inset for the same battlements as Jehanne.
const destard=[
    ['destard-camp',1254,1254,[
        [138,0,42,42,'d83981c3',671,44,1209,589],
        [244,0,42,42,'1b1221d0',44,671,582,1216]
    ]],
    ['destard-depths',1774,887,[
        [252,0,42,42,'8ae37374',43,43,844,844],
        [254,0,42,42,'dc92c877',931,43,1731,844]
    ]],
    ['destard-gaze',1774,887,[
        [128,0,42,42,'3e1bbd3c',51,39,836,837],
        [253,0,42,42,'1bcc6ec2',939,39,1724,837]
    ]],
    ['destard-ian',1161,1354,[
        [202,0,40,49,'5b58b455',0,0,1161,1354]
    ]]
];

// Three samples of clearance on each side keep neighboring paintings
// out of the resampling kernel, even where a seam is slightly off center.
async function* paintings(sheets){
    for(const [name,width,height,entries,cols=3] of sheets){
        const sheet=sharp(join(dir,name+'.png'));
        const meta=await sheet.metadata();
        assert.deepEqual([meta.width,meta.height],[width,height],name);
        const rows=entries.length/cols;
        assert(Number.isInteger(rows),name);
        for(const [i,entry] of entries.entries()){
            if(!entry)continue;
            const [id,n,hash]=entry;
            const col=i%cols,row=Math.floor(i/cols);
            const left=Math.round(col*width/cols)+3,top=Math.round(row*height/rows)+3;
            const cell=sheet.clone().extract({left,top,
                width:Math.round((col+1)*width/cols)-left-3,
                height:Math.round((row+1)*height/rows)-top-3});
            yield {id,n,hash,cell,sheet,left,top};
        }
    }
}

async function mount(inset,mounted,raw,left,top,width,height){
    // Blend only inside the opening. A full composite rounds RGB
    // values on partially transparent edges of the original surround.
    const input=await inset.raw().toBuffer();
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const src=4*(y*width+x),dst=4*((top+y)*raw.width+left+x);
        const alpha=input[src+3]/255;
        for(let c=0;c<3;c++)
            mounted[dst+c]=Math.round(input[src+c]*alpha+mounted[dst+c]*(1-alpha));
    }
}

// The New Magincia insets share Alagner's walnut frame and green
// backing. The inside is nearly square with two clipped top corners.
async function importMagincia(walnut){
    const raw={width:312,height:320,channels:4};
    const opening=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="262" height="259">
        <path fill="white" d="M0 7 L7 0 H255 L262 7 V259 H0 Z"/>
    </svg>`);
    for await(const {id,n,hash,cell} of paintings(magincia)){
        const mounted=Buffer.from(walnut);
        const inset=cell.resize(262,259,{fit:'fill'}).ensureAlpha()
            .composite([{input:opening,blend:'dest-in'}]);
        await mount(inset,mounted,raw,18,27,262,259);
        savePortrait(id,n,hash,mounted);
    }
}

// Jhelom shares Dupre's oval. Follow the inside of the gold rim at
// 8x and tuck the painting under the gem and the lower clasp.
async function importJhelom(dupre){
    const raw={width:328,height:384,channels:4};
    const opening=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="275" height="281"
        viewBox="26 70 275 281">
        <path fill="white" d="M115 70 L124 75 L201 75 L211 70
            C266 91 300 141 300 199
            C300 275 257 334 194 351
            Q193 342 189 342 H135 Q133 342 133 351
            C70 334 26 275 26 199 C26 141 61 91 115 70 Z"/>
    </svg>`);
    for await(const {id,n,hash,cell} of paintings(jhelom)){
        const mounted=Buffer.from(dupre);
        const inset=cell.resize(275,281,{fit:'fill'}).ensureAlpha()
            .composite([{input:opening,blend:'dest-in'}]);
        await mount(inset,mounted,raw,26,70,275,281);
        savePortrait(id,n,hash,mounted);
    }
}

// Trace the inner bark of Tseramed's oak at 8x, leaving the hanging
// leaves, roots and berries in front of each new painting.
async function importForest(oak){
    const raw={width:408,height:408,channels:4};
    const opening=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="250" height="284"
        viewBox="80 87 250 284">
        <path fill="white" d="M83 161 Q82 140 100 130
            C114 124 110 108 129 110 L139 105 Q152 117 152 101
            Q162 105 154 94 L158 91 Q162 95 165 92
            Q178 103 178 88 L186 87 Q179 102 193 88
            C190 99 202 102 205 89 L216 94 Q209 100 217 101
            Q220 106 226 99 Q228 101 233 98 Q231 110 236 106
            Q244 118 248 101 L250 98 Q256 110 263 101
            Q266 100 267 102 Q278 109 292 109
            Q275 105 292 109 C324 121 320 156 328 187
            L329 223 Q320 247 325 275 L321 307 Q312 318 311 332
            Q290 363 265 366 L238 371 L199 369 Q185 363 165 366
            Q138 365 119 357 L101 339 L90 319 Q86 304 88 276 L82 262
            C80 241 80 207 84 188 Q92 173 83 161 Z"/>
    </svg>`);
    for await(const {id,n,hash,cell} of paintings(forest)){
        const mounted=Buffer.from(oak);
        const inset=cell.resize(250,284,{fit:'fill'}).ensureAlpha()
            .composite([{input:opening,blend:'dest-in'}]);
        await mount(inset,mounted,raw,80,87,250,284);
        // Ben has one extra source column on the left of the frame.
        const pixels=id===116?await sharp(mounted,{raw}).extend({left:8,right:0,top:0,bottom:0,
            background:{r:0,g:0,b:0,alpha:0}}).raw().toBuffer():mounted;
        savePortrait(id,n,hash,pixels);
    }
}

// Cove and Minoc use the same lattice and winged crest as Jaana and
// Julia. Work in their registered 8x coordinates, retaining the gold
// tail that curls across the right edge of the Minoc opening.
async function importCoast(jaana,julia){
    const lattice={width:360,height:376,channels:4};
    const crest={width:352,height:504,channels:4};
    const curve=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="244" height="272">
        <path fill="white" d="M0 0 H244 V121 C235 133 230 148 230 167
            C230 187 236 198 244 209 V272 H0 Z"/>
    </svg>`);
    for await(const {id,n,hash,cell} of paintings(coast)){
        const cove=id<=80;
        const raw=cove?lattice:crest,mounted=Buffer.from(cove?jaana:julia);
        const [left,top,width,height]=cove?[45,45,267,281]:[57,128,244,272];
        const inset=cell.resize(width,height,{fit:'fill'}).ensureAlpha();
        if(!cove)inset.composite([{input:curve,blend:'dest-in'}]);
        await mount(inset,mounted,raw,left,top,width,height);
        // Seara's shorter tail leaves the actual opening and anchor unchanged.
        if(id===88){
            const tail=await sharp(mounted,{raw}).extract({left:0,top:436,width:352,height:68})
                .resize(352,60,{fit:'fill'}).raw().toBuffer();
            tail.copy(mounted,436*352*4);
        }
        savePortrait(id,n,hash,id===88?mounted.subarray(0,352*496*4):mounted);
    }
}

// Register each inset in the arch of Nystul's 541 x 800 master. The
// contour follows the inner lip, including the tip of the deer skull.
async function importBritain(surround){
    const frame={width:541,height:800,channels:4};
    assert.equal(surround.length,frame.width*frame.height*4);
    const opening=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="503">
        <path transform="translate(-71 -211)" fill="white"
          d="M72 714 V331 C72 249 155 210 256 212 Q263 226 270 218
             Q277 226 285 212 C403 212 469 252 469 331 L471 714 Z"/>
    </svg>`);
    for await(let {id,n,hash,cell,sheet,left,top} of paintings(britain)){
        // Reserve headroom under the arch using an empty strip of
        // backdrop from the same cell, between the horns or beside the ear.
        const headroom=id===65?39:id===71?18:id===66?19:0;
        if(headroom){
            const strip=await sheet.clone().extract(id===66
                ?{left:left+9,top,width:112,height:22}
                :{left:left+105,top,width:258,height:41})
                .resize(400,headroom,{fit:'fill'}).png().toBuffer();
            const padded=await cell.resize(400,503-headroom,{fit:'fill'})
                .extend({top:headroom}).composite([{input:strip,top:0,left:0}]).png().toBuffer();
            cell=sharp(padded);
        }else cell.resize(400,503,{fit:'fill',kernel:'lanczos3'});
        const inset=await cell.ensureAlpha().composite([{input:opening,blend:'dest-in'}]).png().toBuffer();
        const assembled=await sharp(surround,{raw:frame}).composite([{input:inset,left:71,top:211}]).raw().toBuffer();
        const samples=await sharp(assembled,{raw:frame}).resize(43*8,59*8,{fit:'fill',kernel:'lanczos3'}).raw().toBuffer();
        savePortrait(id,n,hash,samples);
    }
}
// All Forge of Virtue originals share the temple. Register the two
// expressions and the full-bleed paintings in the first sage's opening.
const forgeSheets=[
    ['forge-forms',2103,748,[
        [286,2,'572c8edb'],[286,3,'84a9b601'],[293,0,'aa6cc2e6']
    ]],
    ['forge-shrines',2103,748,[
        [287,0,'f7cde5be'],[287,1,'556f64dc'],[287,2,'f6f670ef']
    ]],
    ['forge-brothers',1717,916,[
        [288,0,'3fa89495'],[289,0,'a973802']
    ],2],
    ['forge-daemon',1214,1295,[
        [290,0,'236b8e0a'],[290,1,'4e9c558a'],[291,0,'46e2952f'],[292,0,'49a9ee2e']
    ],2]
];
async function importForge(){
    const sage=sharp(join(dir,'forge-sage.png')).ensureAlpha();
    const {width,height}=await sage.metadata();
    assert.deepEqual([width,height],[1679,937],'forge-sage');
    const padded={width:716,height:815,channels:4};
    const raw=await sage.clone().extract({left:63,top:62,width:716,height:815}).raw().toBuffer();
    maskGutter(raw,padded.width,padded.height,286);
    const temple=await sharp(raw,{raw:padded}).extract({left:4,top:4,width:708,height:807})
        .resize(416,472,{fit:'fill'}).raw().toBuffer();
    savePortrait(286,0,'7234ab15',temple);
    // Keep the skullcap, ears, collar and beard silhouette still in dialogue.
    const stern=await sage.clone().extract({left:907,top:66,width:708,height:807})
        .resize(416,472,{fit:'fill'}).raw().toBuffer();
    const expression=Buffer.from(temple);
    for(let y=185;y<360;y++)for(let x=120;x<296;x++){
        const r=((x-208)/88)**2+((y-272)/87)**2;
        if(r>=1)continue;
        const mix=Math.min(1,(1-r)*4),p=4*(416*y+x);
        for(let c=p;c<p+3;c++)expression[c]=Math.round(temple[c]*(1-mix)+stern[c]*mix);
    }
    savePortrait(286,1,'a19e2080',expression);
    for await(const {id,n,hash,cell} of paintings(forgeSheets)){
        const painting=await cell.ensureAlpha().resize(252,263,{fit:'fill'}).raw().toBuffer();
        assert.equal(painting.length,252*263*4);
        const mounted=Buffer.from(temple);
        // Follow the stepped capitals and footings of the two columns.
        for(let y=130;y<393;y++){
            const lip=y<142?14:y<150?150-y+2:y<160?3:y<363?0:
                y<375?Math.round((y-363)*.6):y<380?10:12;
            const from=4*((y-130)*252+lip),to=4*(y*416+81+lip);
            painting.copy(mounted,to,from,from+4*(252-2*lip));
        }
        savePortrait(id,n,hash,mounted);
        // The original Bollux reunion explicitly displays Arcadion’s close-up.
        if(id===290&&n===1)savePortrait(289,1,hash,mounted);
    }
}

// The Black Gate scene uses 273–276 in speaker order. Elizabeth's gaze
// comes from the second sheet. The master for Shando was filed with the Hold.
const gate=[
    ['gate-cabal',1199,1312,[
        [273,0,46,51,'4e167325',62,64,538,586],
        [274,0,46,51,'c8890cee',660,64,1137,586],
        [275,0,46,51,'5a1a0726',62,720,538,1242]
    ]],
    ['gate-gaze',1199,1312,[
        [276,0,46,51,'56e4c1c7',661,720,1138,1242]
    ]],
    ['gate-voices',2016,780,[
        [259,0,41,52,'68206998',96,77,571,713],
        [284,0,43,50,'bee214be',751,92,1265,698],
        [283,0,51,51,'bcb2b35e',1372,81,1985,699]
    ]],
    ['gate-hydra',1774,887,[
        [280,0,42,42,'4e8a0192',117,101,770,766],
        [281,0,42,42,'2bed5d74',1004,101,1657,766]
    ]]
];
const hasGate=gate.some(([name])=>existsSync(join(dir,name+'.png')));
// These pairs have identical full source frames. Keep both filenames so
// the importer, pack builder and engine still verify each slot separately.
const gateCopies=new Map([[284,148],[273,261],[274,262],[275,264],[276,263],
    [280,265],[281,266],[267,282]]);
function savePortrait(id,n,hash,samples){
    const name='face'+id+'_'+n+'-'+hash+'.rgba';
    writeFileSync(dest instanceof URL?new URL(name,dest):join(dest,name),samples);
    imported++;
    if(hasGate&&gateCopies.has(id))savePortrait(gateCopies.get(id),n,hash,samples);
}

const sheets=[['party',1434,1097,party],['avatars',1392,1130,avatars]];
if(existsSync(join(dir,'companions.png'))||existsSync(join(dir,'expressions.png')))
    sheets.push(['companions',1405,1120,companions],['expressions',1641,959,expressions]);
if(trinsic.some(([name])=>existsSync(join(dir,name+'.png'))))
    sheets.push(...trinsic);
const hasBritain=[regalia,...britain].some(([name])=>existsSync(join(dir,name+'.png')));
if(hasBritain)sheets.push(regalia);
const hasCoast=[camp,...coast].some(([name])=>existsSync(join(dir,name+'.png')));
if(hasCoast){
    assert(existsSync(join(dir,'companions.png')),'Cove and Minoc need the Jaana and Julia surrounds');
    sheets.push(camp);
}
const hasForest=[...forestFrames,...forest].some(([name])=>existsSync(join(dir,name+'.png')));
if(hasForest){
    assert(existsSync(join(dir,'companions.png')),'Yew needs the Tseramed surround');
    sheets.push(...forestFrames);
}
const hasJhelom=jhelom.some(([name])=>existsSync(join(dir,name+'.png')));
const hasIslands=[...islandFrames,...magincia].some(([name])=>existsSync(join(dir,name+'.png')));
if(hasIslands)sheets.push(...islandFrames);
if(pawsHold.some(([name])=>existsSync(join(dir,name+'.png'))))sheets.push(...pawsHold);
if(terfinVesper.some(([name])=>existsSync(join(dir,name+'.png'))))sheets.push(...terfinVesper);
if(denFrames.some(([name])=>existsSync(join(dir,name+'.png'))))sheets.push(...denFrames);
if(outlying.some(([name])=>existsSync(join(dir,name+'.png'))))sheets.push(...outlying);
if(destard.some(([name])=>existsSync(join(dir,name+'.png')))){
    assert(existsSync(join(dir,'paws-court.png')),'Ian needs the Serpent’s Hold battlements');
    sheets.push(...destard);
}
if(hasGate){
    assert(existsSync(join(dir,'paws-leonardo.png')),'Shando needs the original painting for face 267');
    sheets.push(...gate);
}
let ruby,mine,knotwork;
let lintel,battlements;
let spark,surround,jaana,julia,oak,dupre,walnut,imported=0;
mkdirSync(dest,{recursive:true});
for(const [file,sw,sh,frames] of sheets){
    const sheet=sharp(join(dir,file+'.png')).ensureAlpha();
    const meta=await sheet.metadata();
    assert.deepEqual([meta.width,meta.height],[sw,sh],file);
    for(const [id,n,w,h,hash,x,y,right,bottom] of frames){
        if(id===202){
            // Line up the full painting with the inner arch at (36, 62).
            const painting=await sheet.clone().resize(246,284,{fit:'fill'})
                .extend({left:36,top:62,right:38,bottom:46}).raw().toBuffer();
            savePortrait(id,n,hash,holdWindow(painting,battlements,false));
            continue;
        }
        if(file.startsWith('den-')&&w===41&&id!==226){
            savePortrait(id,n,hash,await denWindow(sheet,file,x,y,knotwork));
            continue;
        }
        const width=right-x,height=bottom-y;
        const padded={width:width+8,height:height+8,channels:4};
        const data=await sheet.clone().extract({left:x-4,top:y-4,width:padded.width,height:padded.height}).raw().toBuffer();
        maskGutter(data,padded.width,padded.height,id);
        const crop=sharp(data,{raw:padded}).extract({left:4,top:4,width,height});
        if(id>=181&&id<=190){
            // Fill the king's slightly larger opening without a second resample.
            const painting=await crop.resize(340,422,{fit:'fill'}).raw().toBuffer();
            savePortrait(id,n,hash,terfinWindow(painting,ruby));
            continue;
        }
        if(id>=166&&id<=179){
            const painting=await crop.resize(392,416,{fit:'fill'}).raw().toBuffer();
            if(id===167)lintel=painting;
            savePortrait(id,n,hash,pawsWindow(painting,lintel,id,w*8));
            continue;
        }
        if(id>=192&&id<=201){
            const guard=file==='paws-guard';
            const painting=await crop.resize(guard?310:320,guard?386:392,{fit:'fill'}).raw().toBuffer();
            if(id===194)battlements=painting;
            savePortrait(id,n,hash,holdWindow(painting,battlements,guard));
            continue;
        }
        // Use the same padded flood fill on both sides of the antlers.
        if(id===24)surround=await crop.clone().raw().toBuffer();
        // Let different widths of hats and instruments occupy the original
        // canvases without changing the relative proportions of the twins.
        const fit=file==='islands-twins'?'contain':'fill';
        const samples=await crop.resize(w*8,h*8,{fit,kernel:'lanczos3',
            background:{r:0,g:0,b:0,alpha:0}}).raw().toBuffer();
        assert.equal(samples.length,w*h*256);
        if(id===226)knotwork=samples;
        if(id===180)ruby=samples;
        if(id===215)mine=samples;
        if(id>=203&&id<=219){
            savePortrait(id,n,hash,vesperWindow(samples,mine,id));
            continue;
        }
        if(id===2&&n===0)spark=samples;
        if(id===2&&n===1)registerExpression(samples,spark,w*8,h*8);
        if(id===4)dupre=samples;
        if(id===5)jaana=samples;
        if(id===8)julia=samples;
        if(id===10)oak=samples;
        if(id===246)walnut=samples;
        if(id>=129&&id<=131){
            // Keep the same moulding on the four framed paintings.
            for(let y=0;y<h*8;y++)for(let x=0;x<w*8;x++){
                if(x>=18&&x<280&&y>=27&&y<286)continue;
                const p=(y*w*8+x)*4;
                walnut.copy(samples,p,p,p+4);
            }
        }
        savePortrait(id,n,hash,samples);
    }
}
if(hasBritain)await importBritain(surround);
if(hasCoast)await importCoast(jaana,julia);
if(hasForest)await importForest(oak);
if(hasJhelom)await importJhelom(dupre);
if(hasIslands)await importMagincia(walnut);
if(existsSync(join(dir,'forge-sage.png'))||forgeSheets.some(([name])=>existsSync(join(dir,name+'.png'))))
    await importForge();
// The Guardian fills a separate, unframed conversation layer. Preserve
// the artist's alpha for subpixel coverage at the edges of the jaw.
if(existsSync(join(dir,'guardian.png'))){
    const guardian=sharp(join(dir,'guardian.png'));
    const {width,height,hasAlpha}=await guardian.metadata();
    assert.deepEqual([width,height,hasAlpha],[1145,1374,true],'guardian');
    const head=await guardian.resize(119*8,142*8,{fit:'fill'}).raw().toBuffer();
    savePortrait(277,0,'5e90923a',head);
}
if([skaraPair,...skaraInsets.map(([name])=>name)].some(name=>existsSync(join(dir,name+'.png'))))
    await importSkara();
console.log('Imported '+imported+' portrait paintings.');
