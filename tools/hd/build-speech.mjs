// Build the optional Black Gate conversation / overhead lettering sheet.
// Run from the repository root. Only the builder needs the local typefaces.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {decodeFrame, fingerprint, flex} from './pack-io.mjs';

const {createCanvas, GlobalFonts, Path2D} = createRequire(import.meta.url)('@napi-rs/canvas');
const [out, fontDir = 'C:/Windows/Fonts', original] = process.argv.slice(2);
if (!out) throw Error('Usage: build-speech.mjs output-directory [typeface-directory] [original FONTS.VGA]');
for (const [alias, name] of [['Insular','OLDENGL.TTF'], ['Human','GOUDOSB.TTF']]) {
    if (!GlobalFonts.registerFromPath(path.join(fontDir, name), alias)) throw Error(name);
}

// Index zero is transparent. Keep four coverage samples per HD pixel.
const gold = [0x090608,0x281504,0x502908,0x7e4403,0xb37207,0xdf9208,0xf2b31b,0xffd327,
              0xffde38,0xffe44f,0xffec61,0xffef77,0xfff799,0xfffbb1,0xffffcd];
const ember = [0x090405,0x240307,0x490405,0x710a01,0x980906,0xb60e06,0xd8170b,0xf42311,
               0xff341a,0xff4726,0xff5835,0xff6d4a,0xff876a,0xffa079,0xffce99];
const sun = ['#fff99c','#ffef6e','#ffe151','#ffdf3b','#ffd92f','#e69b0d'];
const fire = ['#ff8462','#ff5732','#ff331c','#ff2f13','#fa180a','#cf0c05'];

function gem(g,x,y,r=7.4){
 g.save();g.translate(x,y);g.scale(r/8,r/8);g.lineJoin='round';
 const shape=new Path2D('M0 -8.7 L7.5 0 L0 8.7 L-7.5 0 Z');
 g.shadowColor='#000c';g.shadowOffsetY=1.8;g.shadowBlur=2.5;g.lineWidth=4.8;g.strokeStyle='#0c0806';g.stroke(shape);g.shadowColor='transparent';
 g.lineWidth=1.45;g.strokeStyle='#fff2a4';g.stroke(shape);g.fillStyle='#ffcf25';g.fill(shape);
 for(const [d,c] of [['M0 -8.3 L-7 0 L0 -1Z','#fffbbb'],['M0 -8.3 L0 -1 L7 0Z','#ffe357'],['M0 8.3 L0 -1 L7 0Z','#a05204'],['M0 8.3 L-7 0 L0 -1Z','#f39409']]){g.fillStyle=c;g.fill(new Path2D(d))}
 g.restore();
}

function draw(code, red) {
    if (code === 127) {
        const c = createCanvas(56,112), g = c.getContext('2d');
        g.scale(2,2);
        gem(g,13,25,9.4);
        return {c, origin: 0, baseline: 80, advance: 48};
    }
    // In the game's font, @ is a quotation mark.
    const ch = ({64:'“', 34:'”', 39:'’', 96:'‘'})[code] ?? String.fromCharCode(code);
    const upper = /[A-Z]/.test(ch), gothic = upper || (red && /[a-z]/.test(ch));
    const family = gothic ? 'Insular' : 'Human';
    const cap = 36, pad = 14, unit = cap / 28, scale = 4;
    const sheet = createCanvas(120*scale, 88*scale), g = sheet.getContext('2d');
    g.font = '100px '+family;
    const size = (gothic ? 1 : 1.035) * cap / g.measureText('H').actualBoundingBoxAscent;
    const track = upper ? .081 : gothic ? .098 : ch === '’' ? 0 : .069;
    const inset = /[.,?!]/.test(ch) ? -.033 : 0;
    const advance = Math.round(2 * (size*g.measureText(ch).width + cap*(inset+track+(ch==='I'?.06:0))));
    g.scale(scale,scale);
    g.translate(pad, pad+cap);
    g.font = (100*size)+'px '+family;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    function pass(stroke, ink, dx=0, dy=0) {
        g.fillStyle = g.strokeStyle = ink;
        g.lineWidth = stroke*unit;
        const x = cap*inset + dx*unit, y = (ch===','?.04*cap:0) + dy*unit;
        if (stroke) g.strokeText(ch,x,y);
        else g.fillText(ch,x,y);
    }
    g.shadowColor = '#030100ce';
    g.shadowBlur = 2.45*scale*unit;
    g.shadowOffsetY = 1.3*scale*unit;
    pass(5.3,'#090400b8',1,1.65);
    g.shadowBlur = g.shadowOffsetY = 0;
    g.shadowColor = 'transparent';
    pass(4.8,'#090608');
    pass(3.2,red?'#240307':'#281504');
    pass(1.52,red?'#6b0c01':'#7e4403',0,.52);
    pass(.52,red?'#ff9273':'#fffdb3',0,-.48);
    const face = g.createLinearGradient(0,-cap,0,cap*.025);
    (red ? fire : sun).forEach((color,i) => face.addColorStop(i/5,color));
    pass(.18,face);
    pass(0,face);
    const c = createCanvas(240,176);
    c.getContext('2d').drawImage(sheet,0,0,c.width,c.height);
    return {c, origin: 2*pad, baseline: 2*(pad+cap), advance};
}

function raster(code, red) {
    if (code === 32) return [32,0,0,0,0,'-'];
    const {c, origin, baseline, advance} = draw(code, red);
    const {width:w,height:h} = c, rgba = c.getContext('2d').getImageData(0,0,w,h).data;
    let l=w,t=h,r=-1,b=-1;
    const pixels = Buffer.alloc(w*h), palette = red ? ember : gold;
    for (let y=0; y<h; ++y) for (let x=0; x<w; ++x) {
        const p = y*w+x, i = p*4;
        if (rgba[i+3] < [40,168,232,104][(y%2)*2+x%2]) continue;
        l=Math.min(l,x); r=Math.max(r,x); t=Math.min(t,y); b=Math.max(b,y);
        let best=Infinity;
        for (const [k,color] of palette.entries()) {
            const distance = (rgba[i]-(color>>16))**2 + (rgba[i+1]-(color>>8&255))**2 + (rgba[i+2]-(color&255))**2;
            if (distance<best) { best=distance; pixels[p]=k+1; }
        }
    }
    if (r<l || r===w-1 || b===h-1) throw Error('Invalid bounds for glyph '+code);
    let hex='';
    for (let y=t; y<=b; ++y) for (let x=l; x<=r; ++x) hex+=pixels[y*w+x].toString(16);
    return [advance,l-origin,t-baseline,r-l+1,b-t+1,hex];
}

// The bundled and DOS originals have slightly different metrics for
// hyphen, J and the Guardian's i. Bind the bounds to each fingerprint.
function signature(f) {
    return fingerprint(Buffer.concat([f.data, Buffer.from([f.w,f.h,f.above])]));
}
const builtin = flex(fs.readFileSync('data/exult.flx'),29);
const game = original && fs.readFileSync(original);
const rows = ['exult-bg-speech-4x-v1', gold.join(' '), ember.join(' ')];
for (const id of [0,7]) {
    const source = flex(builtin,id);
    for (let code=32; code<=127; ++code) {
        const f = decodeFrame(source,code);
        if (code!==32 && !f.pixels.some(p=>p!==255)) continue;
        const alt = game && decodeFrame(flex(game,id),code);
        rows.push([id,code,signature(f),alt?signature(alt):0,
                   ...raster(code,id===7)].join(' '));
    }
}
rows.push('end');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'speech.txt'),rows.join('\n')+'\n');
console.log(rows.length-4,'speech glyphs');

