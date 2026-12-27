// SPDX-License-Identifier: GPL-2.0-or-later
// Black Gate residents. Indexed by the original NPC number, including the
// Passion Play troupe on the road north of Trinsic. Body IDs are shared.
import {bareFace,light,mix,outline,steel} from './portraits.mjs';

export const residents=new Map([
    [11,319],[12,451],[13,720],[14,720],[16,318],[17,445],[18,455],
    [19,454],[20,462],[21,455],[22,452],[236,452],[233,468],[234,469],[235,468]
]);
const {abs,cos,exp,hypot,max,min,round,sin}=Math;
const bell=(d,r)=>exp(-((d/r)**2));
const satin=(d)=>24*bell(d+0.85,0.62)-35*bell(d,0.73)-11*bell(d-1.3,1.7);
const tone=(a,b,c,t)=>t<0.55?mix(a,b,t/0.55):mix(b,c,(t-0.55)/0.45);

// The source rectangles move with the raised arms. Offsets are in the
// 4x display plane, relative to the standard diagonal stance.
const offsets=new Map([
    [228,{1:[4,0],3:[0,4],5:[0,4],6:[0,16],9:[0,20],21:[0,4],24:[0,4]}],
    [229,{2:[-4,0],3:[-4,0],4:[-4,0],5:[-4,8],6:[0,20],9:[0,24],25:[4,0]}],
    [485,{1:[0,4],3:[0,8],5:[0,4],6:[0,16],9:[0,20],21:[0,4],24:[0,4]}],
    [460,{6:[0,8],9:[0,12],17:[-4,0],19:[-4,0],23:[-4,0],24:[-4,0],25:[-4,0],26:[-4,0]}],
    [461,{6:[0,8],9:[0,12],21:[-4,0]}],
    [482,{1:[0,8],3:[0,12],9:[0,20],19:[4,0],24:[0,8]}],
    [881,{1:[0,4],9:[0,24]}],
    [506,{3:[0,4],6:[0,16],7:[0,4],9:[0,20],19:[4,0],21:[0,4],22:[4,0],24:[0,4]}],
    [805,{1:[0,4],2:[0,4],3:[0,4],5:[0,4],6:[0,16],9:[0,20],21:[0,4],24:[0,4]}],
    [466,{9:[8,8],10:[4,0]}],
    [464,{3:[0,4],6:[0,16],9:[0,16]}],
    [304,{3:[0,4],5:[0,4],6:[0,16],9:[0,20],14:[4,0],15:[4,0],21:[0,4],24:[0,4]}],
    [317,{1:[0,4],2:[4,8],3:[0,8],9:[0,20],24:[0,4]}],
    [265,{1:[0,4],2:[0,4],3:[0,8],8:[4,0],9:[0,16],24:[0,4]}],
    [319,{9:[0,16],24:[0,4]}],
    [451,{0:[4,0],2:[4,4],9:[0,16],10:[8,0],24:[0,4]}],
    [720,{2:[0,4],3:[0,4],4:[4,0],6:[0,16],9:[0,12]}],
    [318,{3:[0,4],7:[4,0],9:[0,16],14:[32,28],15:[32,0],30:[28,20],31:[32,0]}],
    [445,{1:[0,4],3:[0,8],9:[0,16],14:[32,28],15:[32,0],30:[28,20],31:[32,0]}],
    [446,{1:[0,4],9:[0,16],14:[20,24],15:[16,0],30:[24,20],31:[24,0]}],
    [449,{7:[0,20],9:[0,36],10:[12,0],24:[0,28],25:[8,0],26:[4,0]}],
    [450,{7:[0,8],8:[0,4],9:[0,20],12:[0,8],14:[0,4],15:[0,24],23:[4,0],24:[20,0],28:[4,0],31:[8,0]}],
    [471,{9:[0,12]}],
    [458,{3:[0,4],5:[0,4],6:[0,16],9:[0,20],21:[0,4],24:[0,4]}],
    [455,{0:[4,0],2:[4,4],7:[4,0],8:[4,0],9:[0,16],10:[4,0],14:[4,0],15:[4,4],24:[0,4],30:[8,0]}],
    [456,{1:[0,4],9:[0,20]}],
    [457,{3:[0,4],5:[0,4],6:[0,16],9:[0,20],21:[0,4],24:[0,4]}],
    [454,{1:[0,4],9:[0,24],25:[8,0]}],
    [463,{1:[0,4],5:[0,8],6:[0,20],9:[0,24],20:[0,4],25:[4,4]}],
    [462,{1:[0,4],2:[0,4],3:[0,4],5:[0,4],6:[0,16],9:[0,20],21:[0,4],24:[0,4]}]
]);
offsets.set(468,offsets.get(451));
offsets.set(957,offsets.get(455));
offsets.set(475,offsets.get(462));
offsets.set(403,offsets.get(482));
offsets.set(448,offsets.get(318));
offsets.set(882,offsets.get(451));
offsets.set(452,offsets.get(454));
offsets.set(459,offsets.get(454));
offsets.set(469,offsets.get(454));

// Centers in source pixels for turned, leaning and fallen poses. In these
// views the crown is foreshortened, with the face turned away from us.
const centers=new Map([
    [228,[[7.5,4],[9.5,4],[11,4],[5.5,12],[7.3,16.8],[11,27.4]]],
    [229,[[7.5,5.5],[9.5,5.4],[12.5,5.4],[5.6,11.8],[6.8,16.4],[10,27.5]]],
    [485,[[7,4],[9,4],[11,4],[5.1,11.5],[7,16.6],[10.4,27.5]]],
    [460,[[7.5,5.7],[9,6.2],[11.5,6.2],[6.2,11],[6.2,17],[11.4,31.3]]],
    [461,[[7.5,5.7],[9,6.2],[11,6.2],[6.2,11],[6.2,16],[11.2,30.6]]],
    [957,[[8.5,4],[8.5,4],[10.5,4],[6.4,11.5],[7.5,15.2],[8.1,27.8]]],
    [475,[[7.4,4],[9.5,4],[11,4.5],[5.5,12],[7,16.8],[8,27.2]]],
    [482,[[7,5],[9,5],[14.2,5.1],[6,11],[6,16],[9.5,26.8]]],
    [881,[[8,5.6],[9.4,5.6],[14,5.8],[5,11.7],[5.2,16],[5.6,26.9]]],
    [506,[[7.4,5],[8,5],[14,5.2],[6,12],[7,16],[7.8,27.7]]],
    [805,[[7,4.7],[9,4.7],[10,4.8],[6.5,11.1],[6,17.4],[8.3,26.8]]],
    [882,[[8.5,4.6],[9,4.6],[12.5,5],[5,11.5],[6.2,16],[8.1,28]]],
    [466,[[8.5,4.5],[8.5,4.5],[12.5,5],[5,13],[6.7,22],[11,29]]],
    [464,[[7,4.2],[9,4.2],[11,4.2],[5.3,11.4],[6.2,16],[10.5,33.4]]],
    [304,[[7,3.6],[9,3.6],[11,3.9],[6,13],[7,15.5],[10.5,33]]],
    [317,[[7,4],[9,4],[11,4],[5,11.5],[7,15.5],[9.5,28]]],
    [265,[[7,4],[9,4],[11,4],[5,11],[7,16],[8,28]]],
    [319,[[7,3.6],[8.5,3.6],[11,3.6],[5,11.6],[7.5,16.5],[11,33.4]]],
    [451,[[9,3.5],[8.5,3.5],[11.5,3.5],[5,11.5],[6.8,16.5],[11.5,33.5]]],
    [720,[[7.5,4.5],[8.5,4.5],[11,4.5],[5.8,12.4],[6.4,17.2],[8.5,27.2]]],
    [318,[[7,5.2],[9,5.2],[15.5,5.2],[6,11.4],[7,16.7],[15.5,31.8]]],
    [445,[[7,5.2],[9,5.2],[16.5,5.2],[6,11.3],[7,15.6],[16.5,30.8]]],
    [446,[[7.5,5],[9,5],[15.5,5],[6.4,11],[7,15],[14.7,31]]],
    [449,[[8,4],[15,5.5],[16.5,4.5],[5,11.5],[13,14.5],[15.5,30.5]]],
    [450,[[4,4],[4,6],[10,4],[4,4],[5,4],[11,22]]],
    [471,[[4.5,3.5],[4.5,3.5],[7.5,3.5],[4,8],[4.5,10],[5.5,17]]],
    [458,[[7,4],[9,4],[11,4],[5.5,12],[7,16],[11.5,32.5]]],
    [455,[[8.5,4],[8.5,4],[11,4],[6.4,11.5],[8.5,16.2],[11,33]]],
    [456,[[7.5,5],[7.5,5],[16,6],[6,11],[7,15],[16,30]]],
    [454,[[7,6],[8,6],[16,7],[6,11],[7,14],[16,30]]],
    [463,[[7,5],[9,5],[16,5.5],[5.6,11.5],[6.5,16],[14.5,31]]],
    [462,[[7.5,4],[9.5,4],[11,4],[5.5,12.5],[7,17],[11,32]]],
    [468,[[9,3.5],[8.5,3.5],[11.5,3.5],[6,11.5],[8,16.5],[8.5,28.5]]],
    [469,[[7.5,6],[8,6],[15,6.5],[6.5,11],[7,14],[7,28.5]]]
]);
centers.set(452,centers.get(454));
centers.set(403,centers.get(482));
centers.set(448,centers.get(482));
centers.set(457,centers.get(462));
centers.set(459,centers.get(454));
const axes=[[0,1],[0,1],[-0.51,0.86],[0.75,-0.66],[0.26,-0.97],[0,-1]];
export function projection(id,n) {
    const p=n%16;
    // The seated actor stays upright through slots 11 and 12.
    if(p>=11&&p<=13&&(id!==450||p===13)) {
        const k=p-11+(n>=16?3:0);
        const [x,y]=centers.get(id)[k], [s,c]=axes[k];
        return {x:x*4,y:y*4+(k<=2?2:k===5?-2:0),s,c,turned:true};
    }
    const [a,b]=offsets.get(id)[n]??[0,0];
    if(id===471)return {x:a+14.5,y:b+14.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    if(id===460||id===461)return {x:a+(n<16?32.5:22.5),y:b+(n<16?18.5:28.5),s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    if(id===229)return {x:a+21.5,y:b+21.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    if(id===805)return {x:a+21.5,y:b+21.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    if(id===882&&n<16)return {x:a+19.5,y:b+16.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    if(id===466)return {x:a+20.5,y:b+21.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    if(id===457&&n>=16)return {x:a+22.5,y:b+22.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    if(id===445)return {x:a+19.5,y:b+16.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    if(id===446)return {x:a+(n<16?25.5:22.5),y:b+18.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
    return {x:a+18.5,y:b+18.5,s:Math.SQRT1_2,c:Math.SQRT1_2,turned:false};
}

// Root, local color and light from FACES.VGA. All panels share a light
// direction, including the cap, the linen and the two steel headdresses.
const hair=new Map([
    [11,[0x291712,0x512c18,0x936139]],     // Petre
    [12,[0x361b11,0x82421e,0xc88650]],     // Finnigan
    [13,[0x100f14,0x292024,0x51403c]],     // Gilberto
    [14,[0x291510,0x703414,0xb66a36]],     // Johnson
    [16,[0x271206,0x6a3411,0xb57539]],     // Klog
    [17,[0x5b3215,0xbf8131,0xfbd574]],     // Chantu
    [18,[0x211617,0x50332a,0x89614b]],     // Dell
    [19,[0x703219,0xd08a19,0xffdf72]],     // Apollonia
    [20,[0x321711,0x80451c,0xc38b4d]],     // Markus
    [21,[0x4e4441,0xa99e91,0xf2e7d5]],     // Gargan
    [22,[0x100e16,0x27212a,0x655765]],     // Caroline
    [236,[0x331a12,0x682d17,0x9f623b]],    // Ellen
    [233,[0x24110a,0x5d2e15,0xad6325]],    // Paul
    [234,[0x44130a,0x892f17,0xdd743b]],    // Meryl
    [235,[0x82501c,0xcd8c2e,0xffdf85]]     // Dustin
]);
const locks=outline(-12,29, -15,17,-6,14, 2,11,9,16, 16,20,13,32,
    14,39,16,43, 11,42,9,39, 9,43,6,46, 6,42,4,39, 6,30,2,31,
    0,33,-1,34, -1,26,-5,24, -9,23,-12,29);
const bob=outline(-12,28, -17,16,-6,14, 5,10,12,18, 16,25,12,34,
    11,39,6,37, 6,30,2,31, 1,32,0,34, -1,29,-3,26,
    -8,28,-11,25, -11,27,-12,28);
const tip=outline(-14,27, -14,17,-6,14, 2,10,10,16, 16,21,19,19,
    17,23,14,23, 14,27,12,31, 4,26,-3,24, -9,23,-14,27);
const tuft=outline(-13,27, -15,19,-7,15, -4,13,2,14, 10,12,13,20,
    17,22,15,25, 12,30,7,31, 7,27,3,29, -1,22,-7,23, -9,20,-13,27);
const mantle=outline(-15,36, -16,24,-12,19, -8,11,2,12, 15,12,15,26,
    14,35,19,46, 10,46,6,43, 2,49,-9,47, -14,47,-17,45, -14,40,-15,36);
const whiskers=outline(-11,36, -9,34,-6,36, -2,37,0,32, 5,32,3,38,
    1,44,-6,48, -10,50,-14,47, -15,43,-11,36);
const bulk=outline(-13,36, -9,34,-5,36, -2,37,1,30, 6,31,8,39,
    9,50,-3,52, -13,55,-18,49, -21,42,-13,36);
const bald=new Set([12,18,21]);
const women=new Set([19,22,236,234]);

function tresses(npc,x,y,back) {
    const [shadow,base,sun]=hair.get(npc);
    const part=x+(back?-1:5);
    const t=part-3.6*Math.tanh(part/3)*sin((y-17)*0.15)+0.65*sin(0.49*x+0.36*y);
    const waves=0.10*cos(t*1.32)+0.07*cos(t*2.85)+0.06*sin(t*0.67);
    const glow=bell(y-20-0.026*x*x-2*waves,5.3)*bell(x+2,12);
    const lock=bell(x-(back?0:9),back?12:5)*bell(y-32,11);
    const curls=npc===235||npc===233||npc===234||npc===18;
    const strands=curls?0.19*sin(1.7*x+sin(y*1.5))*cos(y*1.3)+0.06*sin(x+1.7*y):waves;
    return tone(shadow,base,sun,0.13+0.77*glow+0.36*lock+strands-0.32*bell(part,1.2)*bell(y-18,3.8));
}

// Side light on the brow, plaited lengths below the ear, and the line of
// the brim all slope with the skull. Never stamp the dialogue icon on it.
function head(npc,x,y,back) {
    const spot=(a,b,w,h)=>bell(x-a,w)*bell(y-b,h);
    const [root,base,sun]=hair.get(npc);
    const lady=women.has(npc);
    const dome=hypot(x/13,(y-26)/12.9);
    const shine=spot(-3,19,10,8);
    const nape=back && hypot(x/13.1,(y-28)/14.3)<1;
    const h=tresses(npc,x,y,back);
    const long=back && lady && y>24 && y<47+2*sin(x*1.4) && abs(x)<13+1.5*sin(y*0.5);
    const cap=back ? nape||long||dome<1 : (lady?locks:bob)(x,y);
    let c=back?-1:bareFace(x,y,lady);
    if(c>=0) {
        if(npc===233)c=mix(c,0x481d0e,0.53);
        if(npc===235)c=mix(c,0xbb874a,0.33);
        if(npc===21)c=mix(c,0x793117,0.25);
        if(npc===12||npc===18||npc===16||npc===17)c=light(c,13);
        if(lady)c=mix(c,npc===236?0xb42230:0x983735,1.18*spot(-8.5,37.4,2.5,0.89));
        if(npc===22||npc===17)c=mix(c,0x426499,spot(-7,31.3,1.05,0.79));
        if(npc===16||npc===21||npc===236||npc===235) {
            const smile=y-37.8+0.16*(x+8.5)**2;
            c=mix(c,0x541f13,bell(smile,1.1)*bell(x+8,3.1));
            c=mix(c,0xf6d4ab,bell(smile+0.25,0.51)*bell(x+8,2.75));
        }
    }
    if(npc===20||npc===236) {
        // Markus wears a mail hood around a steel brow plate. Ellen's
        // white wimple lies over the darker hair on the near shoulder.
        const seam=x-2.2+0.047*(y-31)**2;
        const hem=y-23-0.037*(x+7)**2;
        const edge=min(seam,-hem);
        const opening=!back && x>-13.2 && seam<0 && hem>0 && y<44;
        if(npc===20 && !back && hem<4.4 && hem>-4 && x>=-12.5 && seam<0) {
            const band=steel(x,y,false);
            if(band>=0)return band;
        }
        if(mantle(x,y) && !opening) {
            const rim=back?y-40+0.015*x*x:max(seam,-hem);
            const fold=0.38+0.49*shine+0.11*cos(x*0.62-y*0.23)+0.1*sin(x*0.7+y*0.09);
            if(npc===236) {
                let linen=tone(0x625057,0xc9bbac,0xfffaed,fold+0.2);
                if(!back && rim<2.7)linen=light(0xf7e8d8,satin(rim-2.4));
                return light(linen,-26*bell(y-44,2.2));
            }
            if(!back && rim<2.1)return tone(0x60281c,0xc85b35,0xf4bd84,0.54+0.3*sin(y*1.6+x*1.8));
            const mail=cos(2.6*x+2*sin(1.6*y))*cos(3.2*y);
            return light(tone(0x271c1e,0x634d43,0xbca48e,fold),22*mail+0.8*satin(rim-2.3));
        }
        if(npc===236 && opening && edge<0 && seam>-3 && y<39)return h;
    } else if(npc===14) {
        const helm=steel(x,y,back);
        if(helm>=0)return mix(helm,0x586eac,0.16+0.25*spot(6,24,6,8));
    } else if(npc===13) {
        const d=y-(back?29:25)+0.14*x-0.009*x*x;
        if(abs(d)<4.1 && abs(x)<14.2-0.015*(y-25)**2) {
            let linen=tone(0x665b65,0xb5b4ba,0xfffced,0.92-0.0028*(x+3)**2);
            linen=light(linen,satin(d+0.14*x-1)+0.66*satin(d-2.9)-28*bell(x+5,1.2));
            return mix(linen,0x963732,spot(9,23,2.7,1.35));
        }
        if(cap && (back || y<31 || x>4))return h;
    } else if(npc===11) {
        const brim=back?31-0.024*x*x:23+0.023*(x+4)**2;
        if(tip(x,y-0.95) || (back && dome<1 && y<brim) || (abs(x)<13.8 && abs(y-brim)<1.65)) {
            const d=y-brim;
            const fold=0.075*cos(1.1*y-0.45*x)+0.05*sin(y*0.6+x);
            const gold=tone(0x50280a,0xb37513,0xffd253,0.36+0.54*shine+fold);
            return light(gold,satin(d-1.2)+satin(d+1.8)-23*bell(x-9,1.5));
        }
        if(cap)return h;
    } else if(bald.has(npc)) {
        // High forehead with a narrow horseshoe of hair above the ears.
        const scalp=hypot((x+2)/11.9,(y-21.8)/(back?12:8.7));
        if(scalp<1 && dome<1 && (back || y<24+0.018*(x+4)**2)) {
            let top=tone(0x70321d,0xc17e54,0xf6c59d,0.15+0.73*shine);
            top=light(top,36*spot(-5,18,3.3,2.8)-11*spot(2,23,7,1.5));
            return npc===21?mix(top,0x783118,0.25):top;
        }
        if((back && (nape||dome<1)) || (!back && cap && (x>0||y<22)))return h;
    } else if(npc===17) {
        if(dome<1 && (back || y<26 || x>3)) {
            const cut=abs(x+2)-3.5+0.24*(y-19);
            const side=light(mix(0xd3995f,0xffdd9c,shine),10*cos(x*2.7+sin(y)));
            return cut<0?h:mix(side,0x723916,0.64*(1-shine));
        }
        if(back&&nape)return h;
    } else {
        if(npc===19 && y>30 && y<53 && abs(x-(back?9:6)-1.8*sin(y*0.17))<3.2) {
            const k=x-(back?9:6)-1.8*sin(y*0.17);
            if(y>48 && y<50)return light(0x3d64a3,35*bell(k+1,1.3));
            return tone(root,base,sun,0.65-0.042*k*k+0.24*cos(y*1.51-abs(k)*0.87));
        }
        if(cap || (npc===16&&tuft(x,y)) || (npc===235&&dome<1.02+0.04*sin(2*x)&&y<25))return h;
    }
    if(back)return -1;
    const thick=npc===18;
    if((thick?bulk:whiskers)(x,y) && [12,13,18,20,21].includes(npc)) {
        let t=0.22+0.51*spot(-8,43,6,5)+0.16*spot(0,38,2,5);
        t+=thick?0.2*cos(1.75*x+sin(1.6*y))*cos(y*1.1):0.12*cos(x*2.4+0.92*y);
        if(npc===21)t+=0.18;
        c=tone(root,base,sun,t);
        c=light(c,-51*spot(-8.6,38,2.8,0.7)+18*spot(-7.7,36,3.2,0.6));
    }
    if([11,12,13,14,17,18,20].includes(npc)) {
        const t=x+8.2;
        const d=y-36.4-(npc===17?0.029:0.081)*t*t;
        if(abs(t)<(npc===17?7:4.7)&&abs(d)<(npc===17?1.83:1.25)) {
            const b=npc===17?0.77:0.35;
            c=tone(root,base,sun,b+0.19*cos(1.92*t+d)-0.16*d);
        }
    }
    return c;
}

// Sample the miniature profiles once. Turned poses use the same set
// of materials, rotated relative to each pose's original head center.
const atlas=new Map();
export function profileFor(npc,back,paint) {
    const key=(back?'-':'+')+npc;
    if(atlas.has(key))return atlas.get(key);
    const w=104,h=120,p=new Int32Array(w*h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)p[j*w+i]=paint(i/2-26,j/2,back);
    const pixel=(x,y)=>{
        if(abs(x)>23||y<4||y>56)return -1;
        const k=round(2*y)*w+52+round(x*2);
        if(p[k]>=0)return p[k];
        return p[k-2]>=0||p[k+2]>=0||p[k-2*w]>=0||p[k+2*w]>=0?0x201519:-1;
    };
    atlas.set(key,pixel);
    return pixel;
}

// Preserve the original large blocks of color. Bring in portrait colors
// on the collars and trim wherever the dialogue art shows a different dye.
function fabric(npc,u,v,mat,c,value,back,turned) {
    const guards=npc===13||npc===14;
    if(mat===118 && (guards||npc===20)) {
        const d=abs(u)-16+0.15*(v-53);
        const rim=v-56+0.043*d*d;
        c=mix(c,0x2d4566,0.29*bell(value-126,2.8));
        const bend=bell(d,7.2)*bell(v-54,11);
        const cuff=v-72+0.06*d*d;
        const boot=v-95+0.04*(abs(u)-9)**2;
        c=light(c,22*bell(value-122,0.8)+1.5*bend*satin(rim)
            +1.25*bell(abs(u)-15,5)*satin(cuff)+1.4*bell(abs(u)-9,6)*satin(boot));
        if(abs(d)<4 && abs(rim)<0.7)c=mix(c,0xc6ae88,0.64);
        return c;
    }
    if(npc===12&&mat===74)c=tone(0x101031,0x213b9c,0x6e9ffe,(87-value)/10);
    if((npc===18||npc===21)&&mat===134)c=tone(0x34170d,0xb15a0c,0xffb63a,(147-value)/9);
    if(npc===19&&mat===148)c=mix(c,0xe2e3ea,0.17);
    if(npc===234&&mat===16)c=mix(c,0x611b0e,0.31);
    if(npc===233&&mat===178)c=mix(c,0x4d200e,0.46);
    if(npc===21&&mat===178)c=mix(c,0x762813,0.16);
    if(npc===16||npc===17) {
        if(mat===102) {
            const k=(118-value)/8;
            c=tone(0x211417,0x614234,0xbd9270,k);
        }
        if(npc===16&&abs(u)<17&&v>30&&v<57-0.44*abs(u))
            c=tone(0x381026,0x7e244d,0xcc6286,0.72-abs(u)/35);
    }
    if(v<57 && abs(u)<17 && v>33) {
        const d=v-49+0.035*u*u;
        if(npc===21 && v>41 && abs(d)<6.4)
            c=tone(0x613533,0xb5342f,0xfde4ce,0.56+0.37*cos(1.32*d)-0.09*sin(u*0.42));
        if(npc===19 && abs(u)>8 && mat===148)
            c=mix(c,0x374aaf,0.51+0.25*sin(u*1.6)*cos(v*1.55));
        if((npc===22||npc===236)&&abs(d)<5)
            c=tone(0x511533,0x9a3571,0xeb96bb,0.68-0.019*u+0.11*sin(u*0.75));
        if(npc===233||npc===235) {
            if(abs(d)<5)c=mix(c,npc===233?0x762762:0x9f1923,0.83);
        }
        const gold=npc===16||npc===12||npc===11||npc===19;
        if(abs(d)<1.55 && gold)c=tone(0x562706,0xbe7420,0xffdf87,0.57-0.36*d-0.012*u);
        if(!back && [12,16,19,22,236].includes(npc)) {
            const k=hypot(u+4,v-49);
            if(k<2.35)c=k>1.78?0x36201d:k>1?0xe2ae59:0x568ab6;
        }
        c=light(c,0.65*satin(d-1.7));
    }
    const wool=mat===134||mat===31||mat===74||mat===102;
    if(guards && (mat===16||mat===88)){
        c=mix(c,mat===16?0xb31423:0x5b195e,0.23);
        c=light(c,0.91*satin(u-0.4+0.08*(v-50))+0.68*satin(v-76+abs(u)*0.13));
        const boss=hypot(u+2,v-48);
        if(boss<3.1)c=tone(0x522408,0xd1851d,0xffde7f,0.8-0.16*(u+2)-0.13*(v-48));
    }
    if(v>=50 && v<104 && wool && abs(u)<17) {
        const d=u+2-0.06*(v-52);
        const cloth=0.35*sin(u*2+v*0.09)+0.24*cos(2.7*v);
        const stitching=bell(d-1.8,0.51)*sin(v*2.1);
        const pleat=bell(v-60,9);
        c=light(c,6*cloth+pleat*(0.73*satin(d)+12*stitching));
        if(!back && (npc===11||npc===12||npc===19) && v<65 && abs(d)<0.91)
            c=light(c,56*bell(sin((v-53)*0.66),0.4));
        if(!turned && npc===12 && abs(v-87+u*u*0.02)<1.3)
            c=tone(0x382411,0xb38228,0xf6cf6b,0.64-0.022*u);
    }
    if(!turned && [11,12,18,21,233,235].includes(npc)
        && (wool||mat===178&&abs(u)<8) && v>61 && v<78 && abs(u)<16) {
        const belt=v-68+0.017*u*u;
        if(abs(belt)<2.35) {
            c=light(0x64321a,satin(belt+1.5)+satin(belt-1.9)-13*sin(u*0.35));
            const buckle=max(abs(u+3)*0.8,abs(belt));
            if(!back && buckle<2.4 && buckle>1.25)c=light(0xc58c45,-24*belt);
        }
    }
    // Fold shadows and stitching at the waist stay off the moving arms.
    const skirt=women.has(npc)||npc===12||npc===16||npc===17;
    const hem=v-72+0.019*u*u;
    if(mat!==118 && mat!==178 && abs(u)<16 && v>55 && v<106) {
        const k=u*(1.5-0.007*v)+sin(0.08*v);
        if(skirt)c=light(c,(7*sin(0.87*k)-5*cos(0.47*k))*bell(v-84,21));
        if(!guards&&npc!==20)c=light(c,0.72*satin(hem));
    }
    return c;
}

// Chantu's cropped hair exposes the neck and sloping shoulders that
// were hidden under the long gray hair of body 445. Keep a clear path
// for the raised arms and the hand passing the far shoulder in stride.
function healer(n,back) {
    const overhead=n===14||n===30;
    function shoulder(u) {
        // The arm on the far side swings out on the first step.
        const stretched=n===17 || (u<0&&(n===2||n===3)) || (u>0&&n===8);
        const r=abs(u);
        if(stretched)return 40+0.34*r+0.003*r*r;
        return 40+0.32*r+0.054*max(0,r-13)**2;
    }
    function arm(u,v) {
        if(overhead)return abs(u)>13;
        if(n===15||n===31)return u<-15 || (u>23 && v>54+0.32*(u-23));
        if(n===24)return (u<-16 && v>32) || (u>20 && v>50+0.42*(u-20));
        if(n===19||n===23||n===25)return u<-15 && v>32;
        if(n===10)return u>22&&v>54;
        if(n===1)return u>15 && v>21+0.05*(u-24)**2;
        if(n===9)return u>15;
        if(n===7)return u>20 && v>34+0.087*(u-30)**2;
        if(n===3)return u>24 && v>38;
        return false;
    }
    // The shirt opens at the throat. The back of the same collar curves
    // around the nape without the raised fold from the generic robe.
    const neckline=u=>back?46-0.044*u*u:51-0.68*abs(u+1);
    function profile(u,v,covered) {
        const t=u-(back?0:1);
        if(v>=34 && v<neckline(u) && abs(t)<6.5+0.22*max(0,v-42)) {
            if(abs(t)>5.7+0.22*max(0,v-42))return 0x341e17;
            return mix(0x48231b,0xc68051,bell(t-2,4.7)*bell(v-44,5.1));
        }
        if(covered<0.575 || arm(u,v))return;
        const edge=v-shoulder(u);
        if(edge<0)return -1;
        if(edge<1.15)return 0x211519;
    }
    function cloth(u,v,base) {
        if(v>73||arm(u,v))return base;
        const r=abs(u),seam=v-neckline(u);
        if(seam<0)return 0x2a1915;
        if(r<10 && seam<2.5)
            return light(back?0x96704e:0xd6bf92,-20*seam+12*sin(u*0.3));
        const fold=v-(back?50-0.024*u*u:56-0.61*abs(u+1));
        const fade=min(1,(73-v)/14,(26-r)/8);
        let robe=tone(0x2b1913,0x755039,0xb38757,
            0.42+0.27*bell(u-12,9)-0.23*bell(u+12,10)-0.14*bell(u,6));
        robe=light(robe,18*bell(v-shoulder(u)-2.3,1.8)+0.91*satin(fold)
            -17*bell(seam-2,1.65)+6*cos(0.57*u+0.12*v));
        if(abs(fold)<0.64)robe=light(0xb48555,12*sin(2.1*u));
        const sleeve=bell(v-56,10)*bell(r-17,7);
        robe=light(robe,sleeve*(15-45*bell(r-16+0.34*(v-53),1.65)));
        return mix(base,robe,fade);
    }
    return {profile,cloth};
}

export function residentArt(npc,n) {
    return civilianArt(residents.get(npc),n,{
        npc, longHair:women.has(npc),
        portrait:(x,y,back)=>head(npc,x,y,back),
        dress:(u,v,mat,color,value,back,turned)=>fabric(npc,u,v,mat,color,value,back,turned)
    });
}

// Share pose registration, not the baked head or costume, between a
// default civilian body and the named residents who use that body.
export function civilianArt(id,n,{npc,longHair,portrait,dyeMap,dress,townPose=!npc,walkShoulders=false,pose}) {
    const {x,y,s,c,turned}=pose??projection(id,n);
    const back=turned||n<16;
    const draw=profileFor(npc??('body'+id),back,portrait);
    const tunic=npc===17&&!turned?healer(n,back):null;
    const up=(n%16)>=14;
    const reaches=[1,2,3,4,5,6,7,8,9,17,19,20,21,22,23,24,25].includes(n);
    const across=(a,b)=>(a-x)*c-(b-y)*s;
    const along=(a,b)=>(a-x)*s+(b-y)*c+26;
    return {
        // Resolve overlapping hair and garment ramps before the edge filter.
        dye(a,b,dye) {
            const u=across(a,b),v=along(a,b);
            if(dye===15)return 118;
            if(id===468) {
                if(dye===34||dye===35)return dye+102;
                if(dye>=109&&dye<=117)return dye+27;
                if(npc && dye>=178&&dye<=191 && (v<59||v>77||abs(u)<8))return 138+(dye-180)*0.55;
            }
            if(id===319 && dye>0 && dye<15)return 132+dye;
            if(id===319 && dye>=43&&dye<=46&&v<82)return dye+101;
            if(id===452 && dye>=217&&dye<=223)return 113+(dye-217)*0.57;
            if(id===452 && dye===33)return 105;
            if(id===454 && dye>=185&&dye<=187 && v>=72)return dye-143;
            if((id===452||id===454)&&v<62 && abs(u)<25) {
                if((dye>=178 && dye<=191) || dye===18 || dye===135||dye===143)
                    return 151+min(7,abs(u)*0.22+(v-40)*0.16);
            }
            if(tunic && abs(u)<14 && v>35 && (v<60 && dye>=178 || dye===0 && (v<64 || v<74 && abs(u)<7)))return 115;
            if(id===445 && dye>=118 && dye<=133)return 110+(dye-121)*0.56;
            if((id===318||id===448) && v>20 && v<57 && abs(u)<17 && dye>=178 && dye<=191)return 113;
            if(id===451 && (dye===73 || dye>=155 && dye<163))return 84;
            if(id===462 && v<57 && abs(u)<19 && dye>=178 && dye<=191)return 141;
            return dyeMap?dyeMap(u,v,dye,back,turned):dye;
        },
        profile(a,b,covered) {
            const v=along(a,b);
            if(v>(tunic?78:56))return;
            const u=across(a,b);
            const ink=draw(u,v);
            if(ink>=0)return ink;
            if(tunic)return tunic.profile(u,v,covered);
            if(covered<0.575)return;
            // In a stride the near sleeve swings out past the old head.
            // Follow the shoulder through that boundary, keeping the cuff.
            if(walkShoulders&&(n%16===1||n%16===2)){
                const rim=39+min(5,0.016*u*u)+0.054*max(0,abs(u)-18)**2;
                if(v<rim)return -1;
                if(v<rim+0.84&&abs(u)>9)return 0x211619;
                return;
            }
            // The loose hair above these dresses uses the same dark dyes
            // as the hands. Only preserve it where an arm actually rises.
            if(townPose&&npc&&(id===304||id===455)) {
                // The high slots on these workers are side reaches. The
                // outline above the ears belongs to the old hair.
                if(up) {
                    // Ease into the lifted shoulder and keep the distant
                    // hand clear of the old rectangular hair contour.
                    const far=n<16?u>26:u<-29;
                    if(far)return;
                    const line=n<16?37+0.31*u-2.6*bell(u+17,6)+0.064*max(0,-u-21)**2:
                        38+0.31*u+0.009*u*u-2.3*bell(u-15,6);
                    if(v<line)return -1;
                    if(v<line+0.92)return 0x26191b;
                    return;
                }
                if(reaches&&abs(u)>(n===4||n===5?24:18)&&(u>0||n>=16))return;
            }else if(townPose&&longHair&&id!==456) {
                if(u>17&&[3,7,8,9,24].includes(n))return;
                if(u<-16&&[3,19,23,25].includes(n)&&v>31)return;
                if(u>18&&[18,19,25].includes(n)&&v<44+1.25*(u-18))return -1;
            }else if(up&&abs(u)>12 || reaches&&abs(u)>18 && (u>0||n>=16&&!longHair))return;
            // The bent arm passes alongside the old hair in the falling poses.
            if(turned) {
                if(n===13) {
                    if(b<28 && a>x-(longHair||id===318||id===445?31:21) && u<-13)return -1;
                    if(u<-18 || u>24 && b>34)return;
                }
                if(n===27 && (a>x+18||b<y-23))return;
                if(n===28 && (a>x+24||b<y-24 || a>x+15 && b<y+3))return;
                if(n===29 && (abs(u)>22 && v>31 || !longHair && abs(u)>29 || id===469&&a>x+21&&b<y+8))return;
            }
            const shoulders=turned?32+min(4,0.01*u*u):townPose?39+min(9,0.016*u*u):34+0.005*u*u;
            if(v<shoulders)return -1;
            if(v<shoulders+0.83 && abs(u)>9 && abs(u)<20)return 0x211619;
        },
        costume(a,b,mat,color,value,weight) {
            const u=across(a,b),v=along(a,b);
            if(v<55 && abs(u)<17) {
                // Remove stray fragments of the shared body's hair dye.
                if(id===469&&mat===16&&abs(u)<13)color=0x411e29;
                color=mix(color,0x25141a,0.68*bell(u,12)*bell(v-38,7.9));
            }
            const cloth=dress(u,v,mat,color,value,back,turned,weight);
            return tunic?tunic.cloth(u,v,cloth):cloth;
        }
    };
}

// Where a curved rim grazes the source mask a single supersample can
// touch only at a corner. Discard just that speck in both output planes.
export function trimSpecks(w,h,indexed,rgba) {
    for(let p=0;p<w*h;p++) {
        if(indexed[p]===255)continue;
        if((p%w>0&&indexed[p-1]!==255)||(p%w<w-1&&indexed[p+1]!==255)
            ||(p>=w&&indexed[p-w]!==255)||(p+w<w*h&&indexed[p+w]!==255))continue;
        indexed[p]=255;
        rgba.writeUInt32BE(0,4*p);
    }
}
