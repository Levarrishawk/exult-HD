// SPDX-License-Identifier: GPL-2.0-or-later
// Check dialogue registration independently of the artwork generator.
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {components,image,read} from './pack-test-utils.mjs';

const faces=[
    [0,0,41,52,'4d644f6c'],[0,1,41,52,'605886bf'],
    [1,0,51,51,'69988247'],[3,0,43,59,'548f75f0'],
    [4,0,41,48,'e31de3ed'],[23,0,43,59,'39763bec'],
    [2,0,41,52,'8c0b954b'],[2,1,41,52,'d774b235'],
    [5,0,45,47,'ab355629'],[7,0,43,59,'3eef2dd5'],[8,0,44,63,'6d10a2e9'],
    [9,0,41,52,'3739e8bd'],[10,0,51,51,'971b07'],
    [11,0,41,52,'e320b9d1'],[12,0,41,52,'dfe0dde5'],
    [13,0,41,52,'777b1e8f'],[14,0,41,52,'3a395e46'],
    [16,0,41,52,'73c69b2b'],[17,0,41,52,'6082806'],
    [18,0,41,52,'7a537a2'],[19,0,41,52,'4e387949'],
    [20,0,41,52,'b633ce05'],[21,0,41,52,'b773c56'],
    [22,0,41,52,'d9595da3'],[236,0,41,52,'b227070a'],
    [233,0,40,40,'7689d175'],[234,0,40,40,'ef071e26'],
    [235,0,40,40,'9db066ba'],[258,0,45,48,'c3c6caef'],
    [24,0,43,59,'1fcf3bd9'],[25,0,43,59,'eebdbf9b'],[26,0,43,59,'eb49a6c5'],
    [64,0,43,59,'e2616f75'],[65,0,43,59,'6fd14674'],[71,0,43,59,'299db054'],
    [70,0,43,59,'31637951'],[66,0,43,59,'853d822d'],[69,0,43,59,'61060fef'],
    [31,0,43,59,'3c65641'],[32,0,43,59,'99625aaa'],[33,0,43,59,'7aea4dd8'],
    [34,0,43,59,'690e1718'],[67,0,43,59,'fe1581f2'],[68,0,43,59,'fe5284e2'],
    [72,0,43,59,'7b05f47b'],[73,0,43,59,'b878e4c'],[41,0,43,59,'99fcc57c'],
    [43,0,43,59,'aa01b80a'],[42,0,43,59,'9727e7eb'],[237,0,43,59,'12b383d8'],
    [27,0,43,59,'5bae1800'],[28,0,43,59,'77346d26'],[28,1,43,59,'194bf20'],
    [29,0,43,59,'a45634a7'],[30,0,43,59,'3f2f8f3d'],[40,0,43,59,'9443055'],
    [37,0,43,59,'11098c37'],[38,0,43,59,'b7ad549f'],[39,0,43,59,'3d662476'],
    [44,0,43,59,'29b0ec8b'],[46,0,43,59,'b3cc6c82'],[47,0,43,59,'1c6e2321'],
    [35,0,43,59,'a29b49ab'],[36,0,43,59,'45da4ab8'],[45,0,43,59,'faa835f0'],
    [49,0,43,59,'6ebc9a0f'],[50,0,43,59,'db79aae8'],[51,0,43,59,'a536e168'],
    [52,0,43,59,'a6ac062c'],[53,0,43,59,'ab9f1686'],[54,0,43,59,'8cfbe988'],
    [55,0,43,59,'a3b7fb97'],[56,0,43,59,'20e8aaa6'],[57,0,43,59,'8a9819fa'],
    [58,0,43,59,'e4440b0a'],[59,0,43,59,'c8f68d44'],[60,0,43,59,'cd7fd1d7'],
    [61,0,43,59,'a55facf'],[62,0,43,59,'68f9cc58'],[63,0,43,59,'951deb4a'],
    [74,0,45,47,'d697e37f'],[75,0,45,47,'2274106b'],[76,0,45,47,'95e4e2b5'],
    [77,0,45,47,'9afbdf0e'],[78,0,45,47,'97fa0ac8'],[79,0,45,47,'8e812c9e'],
    [80,0,45,47,'fc20bd2f'],[81,0,44,63,'5cd58112'],[82,0,44,63,'8f1c81e2'],
    [84,0,44,63,'3ede41e7'],[96,0,44,63,'759d8500'],[87,0,44,63,'6b158619'],
    [85,0,44,63,'4e320992'],[86,0,44,63,'e63cca4b'],[88,0,44,62,'e9a6e9dd'],
    [90,0,44,63,'23cbb37'],[93,0,44,63,'dbae8c66'],[91,0,44,63,'1a5495b1'],
    [92,0,44,63,'3db55b00'],[94,0,44,63,'e917e234'],[95,0,44,63,'f5c085f9'],
    [97,0,44,63,'e7d4ece9'],[89,0,44,63,'7c72ee52'],[99,0,44,63,'b5662b31'],
    [239,0,42,42,'864ce7aa'],[83,0,44,63,'4a20b613'],[243,0,42,42,'29ed2328'],
    [255,0,42,42,'efaf6ae9'],[241,0,42,42,'67485484'],[102,0,51,51,'627c2c45'],
    [108,0,51,51,'37196e0e'],[105,0,51,51,'c1d967ba'],[106,0,51,51,'7dadd477'],
    [117,0,51,51,'316356e2'],[112,0,51,51,'bb5c0ed2'],[111,0,51,51,'711e874'],
    [114,0,51,51,'ac3b9303'],[242,0,51,51,'d14f6e3'],[245,0,51,51,'39a89cf6'],
    [238,0,51,51,'66b8a033'],[104,0,51,51,'b87ea426'],[115,0,51,51,'d3723ecf'],
    [116,0,52,51,'4870112e'],[103,0,51,51,'a8abc94b'],[109,0,42,42,'e18a8cd5'],
    [110,0,42,42,'b5917369'],[6,0,51,51,'5c346b2f'],[98,0,51,51,'e70a34f8'],
    [100,0,51,51,'7e6b5805'],[101,0,51,51,'5bd65fb5'],[113,0,51,51,'96fb72d'],
    [256,0,51,52,'88170f73'],
    [119,0,41,48,'2919f16a'],[125,0,41,48,'14175670'],[126,0,41,48,'d257d8be'],
    [127,0,41,48,'1a866e2e'],[121,0,41,48,'5983798a'],[120,0,41,48,'18d7d5fc'],
    [124,0,41,48,'8d448a0f'],[122,0,41,48,'b127ba7a'],[123,0,41,48,'2e97f93'],
    [246,0,39,40,'dd1341ac'],[129,0,39,40,'27462c07'],[130,0,39,40,'38dbde8b'],
    [131,0,39,40,'ecabbfc4'],[132,0,39,40,'c8d15322'],[133,0,39,40,'85fe489f'],
    [134,0,39,40,'370b7407'],[135,0,39,40,'a642def2'],[136,0,39,40,'db86df8e'],
    [137,0,39,40,'77c2610a'],[150,0,35,41,'579c2f77'],[153,0,35,43,'d9c3d167'],
    [152,0,35,43,'2363e30c'],[159,0,35,40,'77e94010'],[248,0,41,43,'7238b491'],
    [249,0,37,43,'700ee418'],[118,0,35,36,'62d58426'],[160,0,36,40,'ab592218'],
    [161,0,35,39,'f738bd49'],[162,0,36,41,'c7ed366'],[163,0,35,36,'20e47acc'],
    [164,0,39,46,'ef05cad9'],[165,0,35,36,'db034787'],[155,0,40,44,'678d6bd5'],
    [157,0,35,49,'1c7206'],[158,0,39,44,'87b6fcab'],[156,0,37,43,'62b16271'],
    [250,0,35,43,'59cc9898'],
    [166,0,48,52,'f4c1fb0c'],[167,0,49,52,'ede24a6c'],[168,0,49,52,'4cf5b363'],
    [169,0,49,52,'e1001f5e'],[170,0,49,52,'cd35438b'],[171,0,49,52,'f7369ab7'],
    [172,0,48,52,'e207c247'],[173,0,49,52,'8e4d664b'],[174,0,49,52,'a696ce17'],
    [175,0,49,52,'30ba7ff7'],[176,0,49,52,'4c8cdedb'],[177,0,49,52,'8dace7a3'],
    [178,0,49,52,'f165e404'],[179,0,49,52,'a6d7de05'],[195,0,40,49,'1333111d'],
    [196,0,40,49,'6e1b8b28'],[193,0,40,49,'d52c4609'],[199,0,40,49,'a3c1171a'],
    [198,0,40,49,'567a2286'],[197,0,40,49,'b669a0f4'],[194,0,40,49,'edf5f43d'],
    [201,0,40,49,'6af4757d'],[200,0,40,49,'25f9264f'],[192,0,40,49,'191bbd66'],
    [267,0,42,42,'9e17bced'],
    [180,0,41,50,'f3c5ab29'],[181,0,41,50,'bb38a67e'],[182,0,41,50,'5bfe1b7b'],
    [183,0,41,50,'d5fadda7'],[184,0,41,50,'d35797ee'],[185,0,41,50,'ad26d5d2'],
    [186,0,41,50,'abe7d501'],[187,0,41,50,'faa83ec2'],[188,0,41,50,'bf36afce'],
    [189,0,41,50,'89312aff'],[190,0,41,50,'559cc033'],[203,0,52,41,'ac0e84ec'],
    [204,0,52,41,'2a3e2c86'],[205,0,52,41,'28eff634'],[206,0,52,41,'23dd76b0'],
    [207,0,52,41,'ef476e30'],[208,0,52,41,'9a7e3404'],[209,0,52,41,'a989383f'],
    [210,0,52,41,'dc7d6f31'],[212,0,52,41,'40c0a5bf'],[213,0,52,41,'47e65053'],
    [211,0,52,41,'b2f360d5'],[214,0,52,41,'af634355'],[215,0,52,41,'33219cff'],
    [216,0,52,41,'cb3371a9'],[217,0,52,41,'d38cbff6'],[218,0,52,41,'731afcf6'],
    [219,0,52,41,'d04f4a35'],
    [226,0,41,53,'49544f13'],[227,0,41,53,'3dcdbb15'],[228,0,41,53,'66a79ed1'],
    [229,0,41,53,'ac10f77c'],[231,0,41,53,'682c80d4'],[222,0,41,53,'67b0c52e'],
    [221,0,41,53,'1e8c6ebf'],[223,0,41,53,'2a4f6014'],[224,0,41,53,'4a4d41ad'],
    [230,0,41,53,'337cdacf'],[232,0,41,53,'71138ae'],[225,0,41,53,'f5d87179'],
    [220,0,43,42,'cc56c5e1'],[240,0,42,42,'1948d4ff'],[154,0,42,42,'6c160495'],
    [251,0,41,53,'b78f70fa'],
    [141,0,41,56,'ed5970c2'],[141,1,41,56,'9db5406d'],[285,0,41,56,'dd61abf4'],
    [146,0,41,56,'af52fe8d'],[142,0,41,56,'fc602471'],[142,1,41,56,'a80b3113'],
    [144,0,41,56,'10b1acd0'],[144,1,41,56,'2c566486'],[143,0,41,56,'6947cf82'],
    [145,0,41,56,'8ea9f685'],[140,0,41,56,'70ed8b93'],[147,0,41,56,'91ef0041'],
    [247,0,41,56,'83f9528c'],
    [15,0,42,42,'8b565512'],[48,0,42,42,'82dbe4c0'],[107,0,42,42,'95256e17'],
    [191,0,45,52,'2e301c29'],[151,0,42,42,'b31f34c6'],
    [128,0,42,42,'3e1bbd3c'],[138,0,42,42,'d83981c3'],[202,0,40,49,'5b58b455'],
    [244,0,42,42,'1b1221d0'],[252,0,42,42,'8ae37374'],[253,0,42,42,'1bcc6ec2'],
    [254,0,42,42,'dc92c877'],
    [259,0,41,52,'68206998'],[283,0,51,51,'bcb2b35e'],
    [284,0,43,50,'bee214be'],[280,0,42,42,'4e8a0192'],
    [281,0,42,42,'2bed5d74'],[282,0,42,42,'9e17bced'],
    [273,0,46,51,'4e167325'],[274,0,46,51,'c8890cee'],
    [275,0,46,51,'5a1a0726'],[276,0,46,51,'56e4c1c7'],
    [148,0,43,50,'bee214be'],[261,0,46,51,'4e167325'],
    [262,0,46,51,'c8890cee'],[263,0,46,51,'56e4c1c7'],
    [264,0,46,51,'5a1a0726'],[265,0,42,42,'4e8a0192'],
    [266,0,42,42,'2bed5d74'],
    [286,0,52,59,'7234ab15'],[286,1,52,59,'a19e2080'],
    [286,2,52,59,'572c8edb'],[286,3,52,59,'84a9b601'],
    [287,0,52,59,'f7cde5be'],[287,1,52,59,'556f64dc'],
    [287,2,52,59,'f6f670ef'],[288,0,52,59,'3fa89495'],
    [289,0,52,59,'a973802'],[289,1,52,59,'4e9c558a'],
    [290,0,52,59,'236b8e0a'],[290,1,52,59,'4e9c558a'],
    [291,0,52,59,'46e2952f'],[292,0,52,59,'49a9ee2e'],
    [293,0,52,59,'aa6cc2e6'],
    [277,0,119,142,'5e90923a'],
    ...['769c208a','ecb4ecf7','b2d5e78a','8e936402','562d9599','28cf96e']
        .map((hash,n)=>[5000,n,41,52,hash])
];
const [version,,...rows]=read('faces.txt').toString().trim().split(/\r?\n/);
assert.equal(version,'exult-bg-faces-4x-v1');
const records=new Set(rows);
assert.equal(records.size,rows.length);
const copies=new Map([[148,284],[261,273],[262,274],[263,276],[264,275],
    [265,280],[266,281],[282,267],['289.1',290]]);
const distinct=new Map();
const courtFrame=process.argv.includes('--painted')?image('face24_0'):null;
const lattice=courtFrame&&image('face5_0'),crest=courtFrame&&image('face8_0');
const oak=courtFrame&&image('face10_0');
const medallion=courtFrame&&image('face4_0');
const walnut=courtFrame&&image('face246_0');
const lintel=courtFrame&&image('face167_0'),battlements=courtFrame&&image('face194_0');
const ruby=courtFrame&&image('face180_0'),mine=courtFrame&&image('face215_0');
const knotwork=courtFrame&&image('face226_0');
const skulls=courtFrame&&image('face141_0');
const temple=courtFrame&&image('face286_0');
const halo=new Set([409,425,508,526,706,728,805,829,904,930,1003,1031,1032,1103,1132]);
const forest=new Set([102,108,105,106,117,112,111,114,242,245,238,104,115,116,103,6,98,100,101,113]);
for(const [id,n,w,h,hash] of faces){
    const key='face'+id+'_'+n;
    const anchor=id===277?[0,0]:[w-1,h-1];
    const row=[id,n,...anchor,hash,1,2,'rgb'].join(' ');
    const lit=id===277&&records.has(row+' lit');
    assert(lit||records.has(row),key+' registration');
    const pic=image(key),p=read(key+'.png'),start=p.indexOf('IDAT',33);
    // The court surround includes open space beside both antlers.
    // Amanda (48) has a Dagger Isle cave frame instead.
    const shared=courtFrame&&((id>=27&&id<=73&&id!==48)||id===237);
    const cove=lattice&&id>=74&&id<=80;
    const jhelom=medallion&&id>=119&&id<=127;
    const minoc=crest&&id>=81&&id<=99&&id!==83&&id!==98;
    assert.deepEqual([pic.w,pic.h],[8*w,8*h],key);
    assert.deepEqual([p.readUInt32BE(16),p.readUInt32BE(20),p[25]],[pic.w,pic.h,3],key);
    const data=inflateSync(p.subarray(start+4,start+4+p.readUInt32BE(start-4)));
    assert.equal(data.length,(pic.w+1)*pic.h);
    const inks=new Set();
    const fire=id===290||(id===289&&n===1),phases=new Set();
    const apparition=new Map([[248,0],[251,0],[253,0],[254,0]]);
    let live=0,visible=0,oldInk=0,leftIris=0;
    for(let y=0;y<pic.h;y++){
        assert.equal(data[y*(pic.w+1)],0);
        for(let x=0;x<pic.w;x++){
            const slot=data[y*(pic.w+1)+1+x],rgba=pic.pixel(x,y);
            assert.equal(rgba&255,slot===255?0:255,key+' mask');
            if(temple&&id>=286&&id<=293&&(x<81||x>=333||y<130||y>=393))
                assert.equal(rgba,temple.pixel(x,y),key+' temple surround');
            if(shared&&(x<42||x>=302||y<120||y>=426))
                assert.equal(rgba,courtFrame.pixel(x,y),key+' court surround');
            if(skulls&&((id>=140&&id<=147)||id===247||id===285)
                &&(x<37||x>=291||y<90||y>=402))
                assert.equal(rgba,skulls.pixel(x,y),key+' Skara Brae surround');
            if(cove&&(x<45||x>=312||y<45||y>=326))
                assert.equal(rgba,lattice.pixel(x,y),key+' Cove lattice');
            if(walnut&&id>=129&&id<=137&&(x<18||x>=280||y<27||y>=286))
                assert.equal(rgba,walnut.pixel(x,y),key+' New Magincia frame');
            if(lintel&&id>=166&&id<=179){
                const u=x+(id===172?8:0);
                const cup=id===175&&y>=365&&u>=60&&u<225;
                if(!cup&&(u<63||u>=328||y<78||y>=365))
                    assert.equal(rgba,lintel.pixel(u,y),key+' Paws frame');
            }
            if(battlements&&id>=192&&id<=202&&(x<36||x>=282||y<62||y>=346))
                assert.equal(rgba,battlements.pixel(x,y),key+' Hold frame');
            if(ruby&&id>=181&&id<=190&&(x<31||x>=297||y<30||y>=370))
                assert.equal(rgba,ruby.pixel(x,y),key+' Terfin frame');
            if(knotwork&&((id>=221&&id<=232)||id===251)
                &&(x<39||x>=289||y<46||y>=355||y-x>277||y+x>604))
                assert.equal(rgba,knotwork.pixel(x,y),key+' Den knotwork');
            if(mine&&id>=203&&id<=219){
                const lamp=id===204&&x>=334&&x<409&&Math.abs(y-78)<=7
                    ||id===211&&x>=25&&x<87&&Math.abs(y-84)<=7;
                if(!lamp&&(y<39||x<87||x>=337||y>302&&(x<130||x>=302)))
                    assert.equal(rgba,mine.pixel(x,y),key+' Vesper frame');
            }
            if(jhelom&&(x<26||x>=301||y<70||y>=351
                ||(x>=134&&x<190&&(y<73||y>=343))))
                assert.equal(rgba,medallion.pixel(x,y),key+' Jhelom medallion');
            if(minoc&&(id!==88||y<436)&&(x<57||x>=301||y<128||y>=400))
                assert.equal(rgba,crest.pixel(x,y),key+' Minoc crest');
            if(oak&&forest.has(id)){
                const u=x-(id===116?8:0);
                if(u<80||u>=330||y<87||y>=371)
                    assert.equal(rgba,u<0?0:oak.pixel(u,y),key+' oak frame');
            }
            if(slot===255)continue;
            visible++;
            inks.add(rgba>>>8);
            if(id===277){
                // The overlay must never collapse into an opaque rectangle,
                // even over the white-hot eyes or in the darkest shadows.
                if(slot>=224){
                    assert(apparition.has(slot),key+' unexpected blend');
                    if(lit)assert(rgba>>>8,key+' lost blend in pure black');
                    apparition.set(slot,apparition.get(slot)+1);
                }
                if(lit)assert.equal(slot<224,(x&1)===(y&1),key+' translucent coverage');
                continue;
            }
            if(slot>=224){
                // Millie's original has one stray palette command in the
                // bottom-right corner. Only the unpainted fallback repeats it.
                if(id===63&&!process.argv.includes('--painted')){
                    assert(slot===254&&(x>>3)===42&&(y>>3)===58,key+' corner ink');
                    continue;
                }
                const u=x>>3,v=y>>3;
                if(fire){
                    assert(slot>=232&&slot<=239&&x>=81&&x<333&&y>=130&&y<336,key+' fire ink');
                    if(temple){
                        assert((rgba>>>24)>230&&(rgba>>>8&255)<60,key+' painted fire');
                        assert(n===0?y<175||x<130||x>284:y<161,key+' flame outside the face');
                    }
                    phases.add(slot);
                    live++;
                    continue;
                }
                if(id===151){
                    assert.equal(slot,228,key+' iris ink');
                    if((u===19||u===26)&&v===21)oldInk++;
                    else{
                        const r=rgba>>>24,g=rgba>>>16&255,b=rgba>>>8&255;
                        const left=x>=142&&x<=154&&y>=151&&y<=160;
                        const right=x>=192&&x<=205&&y>=145&&y<=155;
                        assert((left||right)&&b>r+40&&b>g+20,key+' blue of the eye');
                        if(left)leftIris++;
                    }
                    live++;
                    continue;
                }
                // Paulette has three stray marks on the frame and two on her shoulder.
                if(id===145&&!skulls){
                    assert(slot===254&&((u===2&&v===8)||(v===38&&(u===30||u===31))
                        ||(v===55&&(u===2||u===38))),key+' original highlights');
                    oldInk++;
                    continue;
                }
                // The original has one row of transform ink above Lucky's head.
                if(id===228&&!courtFrame){
                    assert(slot===254&&v===6&&u>=5&&u<=35,key+' upper rail');
                    oldInk++;
                    continue;
                }
                // Draxinusom has five transform marks on the left gold rail.
                if(id===180&&!courtFrame){
                    assert(slot===254&&u===0&&[8,14,20,26,32].includes(v),key+' gold rail');
                    oldInk++;
                    continue;
                }
                // Garritt's shirt has six transform pixels at the collar.
                if(id===171&&!courtFrame){
                    assert(slot===254&&v===43&&[19,20,21,22,30,31].includes(u),key+' collar');
                    oldInk++;
                    continue;
                }
                if(id===246){
                    assert.equal(slot,245,key+' rim ink');
                    if(halo.has(v*100+u))oldInk++;
                    if(walnut){
                        const r=rgba>>>24,g=rgba>>>16&255,b=rgba>>>8&255;
                        assert(y>=27&&y<105&&r>g+25&&b>g+25,key+' rim light');
                    }
                    live++;
                    continue;
                }
                // De Snel's original has four transform pixels below the gem.
                if(id===119&&!medallion){
                    assert(slot===254&&v===9&&[13,14,26,27].includes(u),key+' gem edge');
                    oldInk++;
                    continue;
                }
                // Eight stray transform marks by Abraham's left frame rail.
                if((id===275||id===264)&&!courtFrame){
                    assert(slot===254&&u===5&&[10,16,17,19,23,26,31,35].includes(v),key+' frame rail');
                    oldInk++;
                    continue;
                }
                assert(id===23&&slot===247&&u>=13&&u<=18&&v>=47&&v<=50,key+' live ink');
                if((u===16&&v===48)||(u>=16&&u<=18&&v===49))oldInk++;
                const r=rgba>>>24,g=rgba>>>16&255,b=rgba>>>8&255;
                assert(r>g+40&&b>g+20,key+' live ink must be on the purple mantle');
                live++;
            }
        }
    }
    // An unflagged run can check a pack with any mix of paintings and fallbacks.
    if(id===119&&oldInk)assert.equal(oldInk,4*8*8,key+' original gem edge');
    if((id===264||id===275)&&oldInk)assert.equal(oldInk,8*8*8,key+' original rail');
    if(id===145&&oldInk)assert.equal(oldInk,5*8*8,key+' original highlights');
    if(id===171&&oldInk)assert.equal(oldInk,6*8*8,key+' original collar');
    if(id===180&&oldInk)assert.equal(oldInk,5*8*8,key+' original gold rail');
    if(id===228&&oldInk)assert.equal(oldInk,31*8*8,key+' original upper rail');
    if(fire){
        assert.equal(phases.size,8,key+' fire cycle');
        assert(live>=(n===0?1000:30)&&live<=(n===0?208:57)*64,key+' flame coverage');
    }else if(id===151){
        if(oldInk){
            assert(!courtFrame&&live===oldInk&&live===128,key+' original eye positions');
        }else{
            assert(leftIris>=8&&live-leftIris>=8&&live<=128,key+' both irises must cycle');
        }
    }else if(id===246){
        assert(live>0&&live<=halo.size*64,key+' hair highlights');
        if(live===halo.size*64)assert.equal(oldInk,live,key+' original rim coordinates');
    }else if(id===23){
        assert(live>0&&live<=256,key+' ribbon highlights');
        if(live===256)assert.equal(oldInk,256,key+' original ink coordinates');
    }else assert.equal(live,0,key);
    assert.equal(components(pic).length,1,key+' detached frame pixels');
    if(id===277){
        assert(visible>pic.w*pic.h*.65&&visible<pic.w*pic.h*.8,key+' apparition silhouette');
        if(inks.size===4&&!courtFrame){
            assert(!lit,key+' original palette only');
            assert.deepEqual([...apparition.values()],[1488,4919,5394,140].map(n=>n*64));
        }else{
            assert(lit,key+' missing emission');
            assert(inks.size>10000&&[...apparition.values()].every(n=>n>1000),key+' lost shading');
            for(const x of [294,650]){
                const eye=pic.pixel(x,368);
                assert((eye>>>24)>230&&(eye>>>16&255)>190,key+' luminous eyes');
            }
            const mouth=pic.pixel(476,735);
            assert((mouth>>>24)>220&&(mouth>>>16&255)>120,key+' fire behind teeth');
        }
    }else assert(visible>pic.w*pic.h*.55&&inks.size>1000,key+' coverage or lost shading');
    const picture=read('color/'+key+'.png');
    // A mixed pack can have a painting for only one of two identical sources.
    const original=copies.get(n===0?id:id+'.'+n)??id;
    const signature=picture.toString('base64');
    if(distinct.has(signature))assert.equal(distinct.get(signature),original+'.'+n,key+' duplicate');
    distinct.set(signature,original+'.'+n);
    if(courtFrame&&original!==id){
        const other='face'+original+'_'+n+'.png';
        assert(picture.equals(read('color/'+other)),key+' painted copy');
        assert(p.equals(read(other)),key+' indexed copy');
    }
}
if(courtFrame)assert.equal(distinct.size,faces.length-copies.size);
// Both original frames share a border. The alternate should change
// the expression without shifting the surrounding gems or tunic.
const spark=image('face2_0'),sad=image('face2_1');
let changes=0;
for(let y=0;y<spark.h;y++)for(let x=0;x<spark.w;x++){
    const a=spark.pixel(x,y),b=sad.pixel(x,y);
    if(a===b)continue;
    assert.equal(a&255,b&255,'Spark silhouette');
    // The fallback upscaler also picks up tiny differences along the
    // original inner rim. The painted set shares the entire surround.
    assert(x>=2*8&&x<39*8&&y>=4*8&&y<48*8,'Spark frame moved');
    if(process.argv.includes('--painted'))
        assert(x>3*8&&x<38*8&&y>7*8&&y<45*8,'Spark painted surround changed');
    changes++;
}
assert(changes>3000,'Spark expressions are too similar');
if(process.argv.includes('--painted')){
    // The side heads face away from each other. Check the tongues below
    // the jaw, the middle head's two blue eyes and the four silver pendants.
    const countIn=(pic,x,y,w,h,match)=>{
        let count=0;
        for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
            const p=pic.pixel(i,j);
            if((p&255)&&match(p>>>24,p>>>16&255,p>>>8&255))count++;
        }
        return count;
    };
    const red=(r,g,b)=>r>g+50&&r>b+60;
    const blue=(r,g,b)=>b>r+28&&b>g+14&&b>140;
    for(const x of [140,245]){
        assert(countIn(image('face288_0'),x,207,30,20,red)>40,'Adjhar’s red eyes');
        assert(countIn(image('face289_0'),x,207,30,20,blue)>40,'Bollux’s blue eyes');
    }
    for(const [id,x] of [[280,0],[282,168]]){
        const head=image('face'+id+'_0');
        assert(countIn(head,x,200,168,107,red)>650&&countIn(head,168-x,200,168,107,red)<150,
            'Hydra head orientation '+id);
    }
    const middle=image('face281_0');
    for(const x of [85,168])assert(countIn(middle,x,96,83,84,blue)>100,'Shanda’s eyes');
    for(const id of [273,274,275,276])
        assert(countIn(image('face'+id+'_0'),135,325,90,40,blue)>200,'Fellowship pendant '+id);
    // Lasher's gold horn crosses the upper left of the cave mouth.
    // The blue cycle belongs to his world sprite only.
    const lasher=image('face254_0');
    for(const [x,y] of [[37,35],[89,82],[150,133]]){
        const p=lasher.pixel(x,y);
        assert((p>>>24)>180&&(p>>>16&255)>(p>>>8&255)+50,'Lasher horn');
    }
    const pendant=image('face202_0').pixel(160,333);
    assert((pendant>>>8&255)>(pendant>>>24)+35,'Ian’s medallion above the sill');
    // Iskander's central iris and Martingo's turban jewel stay violet.
    for(const [id,x,y] of [[107,166,166],[191,181,192]]){
        const p=image('face'+id+'_0').pixel(x,y);
        const r=p>>>24,g=p>>>16&255,b=p>>>8&255;
        assert(b>r&&r>g+30,'Violet detail on face '+id);
    }
    // Check story order independently of the frame registrations. Horance
    // loses his red eye, while Trent and Rowena gain a lighter backdrop.
    const redEye=pic=>{
        for(let y=207;y<218;y++)for(let x=132;x<148;x++){
            const p=pic.pixel(x,y);
            if((p>>>24)>220&&(p>>>16&255)<85&&(p>>>8&255)<85)return true;
        }
        return false;
    };
    assert(redEye(skulls)&&!redEye(image('face141_1')),'Horance story states');
    for(const id of [142,144]){
        const dark=image('face'+id+'_0'),light=image('face'+id+'_1');
        assert((dark.pixel(74,141)>>>24)<50&&(light.pixel(74,141)>>>24)>145,
            'Skara Brae story order '+id);
    }
    for(const [id,x,y] of [[204,357,78],[211,60,84]]){
        const beam=image('face'+id+'_0').pixel(x,y);
        assert((beam>>>24)>240&&(beam>>>16&255)>205
            &&(beam>>>24)>(mine.pixel(x,y)>>>24)+40,'Lamp on post '+id);
    }
    const fenn=image('face175_0');
    const cup=fenn.pixel(180,393);
    assert((cup>>>8&255)>(cup>>>24)+40,'Fenn’s cobalt cup must overlap the sill');
    const jesse=image('face28_0'),costume=image('face28_1');
    let changed=0;
    for(let y=0;y<jesse.h;y++)for(let x=0;x<jesse.w;x++){
        if(jesse.pixel(x,y)===costume.pixel(x,y))continue;
        assert(x>=42&&x<302&&y>=120&&y<426,'Jesse frame moved');
        changed++;
    }
    assert(changed>10000,'Jesse costume missing');
}
console.log('Checked '+faces.length+' dialogue portraits including both Spark and Jesse frames.');
