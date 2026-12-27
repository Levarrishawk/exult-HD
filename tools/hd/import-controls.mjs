// SPDX-License-Identifier: GPL-2.0-or-later
// node tools/hd/import-controls.mjs GAME_DIRECTORY OUTPUT_DIRECTORY
// Draw in logical game units. Each displayed pixel receives four samples.
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeFrame,flex,layout,fingerprint,daylight} from './pack-io.mjs';
import {dialoguePortrait} from './dialogue-portraits.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const [game,dest]=process.argv.slice(2);
assert(game&&dest,'Supply the Black Gate game directory and the art directory');
mkdirSync(dest,{recursive:true});
const read=file=>readFileSync(join(game,'STATIC',file));
const data=file=>readFileSync(new URL('../../data/'+file,import.meta.url));
const bg=read('GUMPS.VGA'),pointers=read('POINTERS.SHP'),palette=daylight(read('PALETTES.FLX'));
const frames=[];
const stop=(c,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c+'"/>';
const gradient=(name,colors,axis='x2="0" y2="1"')=>
    '<linearGradient id="'+name+'" '+axis+'>'+colors.split(' ').map(stop).join('')+'</linearGradient>';
const brass='url(#brass)',ink='#180f0c',gold='#efbb65',light='#fff3c2',wood='url(#walnut)',paper='url(#vellum)';
const defs='<defs>'+gradient('brass','633207 e6a439 fff6bf db8d21 713810 ffda7a 804110','x2="1" y2=".35"')+
    gradient('walnut','8a522c 663216 562611 743813 4c210e')+gradient('vellum','c3945f e8c892 e2bf86 d6aa71 bf8953')+
    gradient('bronze','ffe4a1 ca8a42 995721 5a2912')+gradient('pressed','53200f 955128 b87732 f1bd67')+
    gradient('green','eeffc0 87ff21 31dc05 147006')+gradient('red','ffd8b4 ff4340 cf0825 6d001a')+
    gradient('leather','b29044 69793b 364620 748346 39491e')+gradient('skin','ffe7bf ecaf86 b5684d 693328')+
    gradient('glass','a3e8ee 2c505d 182730 6896a0 b5f7ff','x2="1" y2=".18"')+
    gradient('iron','ffffff 9ca3b3 43414a 938997 393441')+'</defs>';
const path=(d,c,s='none',w=.25)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+w+'"/>';
const line=(d,s,w=.25)=>path(d,'none',s,w);
const box=(x,y,w,h,c,r=0,s='none',t=.25)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+t+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const group=(transform,body)=>'<g transform="'+transform+'">'+body+'</g>';
const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const svg=(w,h,body)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w*8+'" height="'+h*8+'" viewBox="0 0 '+w+' '+h+'">'+defs+body+'</svg>');
// Fit lettering inside the original silhouette, including the six-pixel
// BLOCKED flash. No translated or player-entered strings are rasterized.
async function label(text,x,y,w,h,color,stroke=0,family='Georgia'){
    const src='<text x="2" y="9" fill="'+color+'" font-family="'+family+'" font-size="9" font-weight="bold" stroke="#180e08" stroke-linejoin="round" stroke-width="'+stroke+'" paint-order="stroke fill">'+text+'</text>';
    const png=await sharp(svg(160,13,src)).trim({threshold:2}).png().toBuffer();
    return '<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" xlink:href="data:image/png;base64,'+png.toString('base64')+'"/>';
}
function hand(){
    const skin='url(#skin)',crease='#783923';
    return path('M9 10.5L13.6 6.8 11.3 5.5 6.8 8Z',wood,ink,.65)+
        path('M6.8 9.1L4.8 8.4 3.2 6.9Q2.1 5.9 3.2 4.9L.75 2Q.05 .3 1.75 .78L5 3.5Q5.15 2.15 6.6 2.4Q8 1.7 9.05 3.05Q10.3 3.1 11.7 6.25L8 9.5Z',skin,ink,.65)+
        path('M3.6 5.5Q3.7 3.8 5.2 3.9L7.6 5.5Q6 5.2 5.7 6.9L4.3 6.8Z',skin,crease,.2)+
        path('M3.3 5Q2.25 5.7 3.9 7.2Q5.3 8.4 6.2 7.3L4.45 5.4Z',skin,crease,.23)+
        line('M4.9 3.45L6.6 4.6M6.6 2.6L7.85 3.9M8.5 2.95L9.2 3.8M2.5 2.4L2 2.85',crease,.22)+
        line('M1 1.14L2.8 2.45M5.5 2.9L6.1 3.4M6.97 2.75L7.42 3.1M3.35 5.67L4.43 6.7',light,.34)+
        path('M7.15 8.7Q9.8 7.8 11.25 5.15L13.55 6.85Q12.3 9.5 8.9 10.4Z',brass,ink,.52)+
        line('M8.5 9.3Q11.1 8.25 12 6.15','#894414',.38)+dot(10.75,8.1,.8,ink)+dot(10.75,8.1,.58,'#c71917')+dot(10.55,7.9,.23,light);
}
function hourglass(){
    return path('M3 2H12C12 6 8.25 6.7 8.25 7.5S12 9 12 13H3C3 9 6.75 8.3 6.75 7.5S3 6 3 2Z','url(#glass)',ink,.8)+
        path('M4.5 4H10.5Q10 5 7.5 7Q5 5 4.5 4M3.6 12.5L7.5 10 11.4 12.5Z',gold,'#754121')+
        line('M4.6 4H10.4M7.5 7V9.8M5.4 11.6L7.5 10.2',light,.35)+line('M4.2 3Q4 4.9 6.4 6.2M10.7 11Q10 9.55 9 9',light,.38)+
        each(2,i=>box(1.8+i*9.6,1.5,1.8,12,brass,.5,ink,.5)+box(.5, .45+12*i,14,2.1,'url(#bronze)',.65,ink,.68)+line('M1.6 '+(1.05+12*i)+'h11.8',light,.3));
}
function target(red=false){
    return each(4,i=>group('rotate('+i*90+' 5.5 5.5)',red?
        group('rotate(45 5.5 5.5)',path('M4.05 5.5V-.55L5.5-1.25 6.95-.55V5.5','url(#red)',ink,.65)+
            path('M4.4 4.7V-.45L5.5-1 5.5 5Z','#ff4940')+line('M4.55-.3L5.5-.8',light,.35)):
        path('M3.2 .85Q5.5-.45 7.8 .85L5.5 3.7Z','url(#green)',ink,.72)+
        path('M3.7 .95L5.5 .61V3.15Z','#a8ff47')+line('M4 .85L5.5 .58',light,.32)))+
        (red?dot(5.5,5.5,1.48,'#f42630')+dot(5.23,5.1,.43,'#ffb47d'):'');
}
function arrow({w,h,left,above},n){
    const ruby=n>=32,diag=n%2,angle=(n%8)*45;
    // A diagonal must clear both corners of the original frame, even
    // at the widest point of the split tail and its dark outline.
    const end=diag?(w-2.12)*Math.SQRT2-(ruby?3.24:1.77):Math.max(w,h)-2.37;
    const flare=ruby?4.6:3.82,neck=ruby?1.95:1.77;
    const shoulder=ruby?5.45:4.12,tail=ruby?3.24:neck;
    const notch=ruby?end-1.89:end;
    // A single ridge runs from the hotspot to the butt. The lower red
    // fletching is split so combat remains distinguishable by shape.
    const outline='M0-.78L'+flare+' '+shoulder+' '+neck+' '+(shoulder-.57)+' '+neck+' '+(end-2.85)+' '+tail+' '+end+' 0 '+notch+
        ' '+(-tail)+' '+end+' '+(-neck)+' '+(end-2.85)+' '+(-neck)+' '+(shoulder-.57)+' '+(-flare)+' '+shoulder+'Z';
    const shine=ruby?'#ffaf94':'#ecffbf',lit=ruby?'#ff3943':'#72ff18',shade=ruby?'#8c0019':'#148800';
    const half=path(outline,ruby?'url(#red)':'url(#green)',ink,1.02)+
        path('M0-.32L'+(-flare+.55)+' '+(shoulder-.36)+' '+(-neck+.34)+' '+(shoulder-1)+' '+(-neck+.34)+' '+(end-2.62)+' '+(-tail+.53)+' '+(end-.48)+' 0 '+(notch-.22)+'Z',lit)+
        path('M0 2L'+(flare-.51)+' '+(shoulder-.39)+' '+(neck-.32)+' '+(shoulder-.97)+' 0 3.12Z',shade)+
        line('M'+(-flare+.73)+' '+(shoulder-.65)+'L0-.22V'+(notch-.7),shine,.34)+
        line('M'+(-neck+.43)+' '+(shoulder+.23)+'V'+(end-1.9),shine,.26)+
        (ruby?line('M-2.42 '+(end-.86)+'L0 '+(notch-.56)+' 2.42 '+(end-.86),'#ff7761',.44):'');
    return group('translate('+(left+.5)+' '+(above+.5)+') rotate('+angle+')',half);
}
async function cursor(src,n){
    if(n===0)return hand();
    if(n===1||n===2)return target(n===1);
    if(n===7)return hourglass();
    if(n>=8&&n<=47)return arrow(src,n);
    const labels={3:['TOO','HEAVY'],4:['OUT OF','RANGE'],5:['OUT OF','AMMO'],6:["WON'T",'FIT'],49:['BLOCKED']}[n];
    const rows=await Promise.all(labels.map((value,i)=>{
        const width=Math.min(src.w-.2,value.length*5.7),h=src.h/labels.length;
        return label(value,(src.w-width)/2,.05+i*h,width,h-.1,n<5?'#ffe643':'#ff4845',1.15,'Cambria');
    }));
    return rows.join('');
}

// Fixed archive surfaces. Keep empty wells for live text and separate
// pieces for both states of every control. All coordinates are local.
function pin(x,y){
    return dot(x,y,1,ink)+dot(x,y,.8,brass)+dot(x-.24,y-.31,.23,light)+line('M'+(x-.44)+' '+(y+.37)+'l.83-.73','#633619',.23);
}
function rim(x,y,w,h,fill=wood){
    return box(x+.25,y+.25,w-.5,h-.5,ink,.68)+box(x+.86,y+.86,w-1.72,h-1.72,'url(#bronze)',.32)+
        box(x+1.77,y+1.77,w-3.54,h-3.54,fill,.45,'#46210d',.45)+
        line('M'+(x+1)+' '+(y+h-1.3)+'V'+(y+1)+'H'+(x+w-1.32),'#f7c981',.25);
}
function well(x,y,w,h,fill=paper){
    return box(x+.18,y+.23,w-.36,h-.46,fill,.3,'#49230e',.45)+
        line('M'+(x+.65)+' '+(y+.82)+'H'+(x+w-.66),'#855730',.55)+
        line('M'+(x+.72)+' '+(y+h-.73)+'H'+(x+w-.71),'#ffe4a9',.35);
}
function tab(x,y,w=30){
    return rim(x,y,w,35,'url(#leather)')+box(x+2.1,y+2.1,w-4.2,30.8,'none',1,'#c49c50',.28)+
        pin(x+3.7,y+3.8)+pin(x+3.7,y+31.2);
}
function diamond(w){
    return group('scale('+(w/9)+')',path('M.33 4.5L4.5 .3 8.66 4.5 4.5 8.7Z',brass,ink,.56)+
        path('M1.38 4.5L4.5 1.4 7.6 4.5 4.5 7.6Z','url(#red)','#690813',.28)+
        path('M1.5 4.5L4.5 1.5 3.75 4.5Z','#ffdac9')+path('M4.5 7.45L3.75 4.5H7.47Z','#a70923')+
        line('M4.54 1.63L5.13 4.38 4.5 7.2M1.8 4.5H7.2','#ff9485',.25)+dot(3.82,3.3,.65,'#fff'));
}
function bevel(w,h,n,fill=n?'url(#pressed)':'url(#bronze)'){
    return box(.1,.1,w-.2,h-.2,ink,.45)+box(.61,.61,w-1.22,h-1.22,fill,.45)+
        line('M.86 '+(h-1)+'V.85H'+(w-1),n?'#411a0e':'#ffe1a2',.42)+
        line('M1 '+(h-.86)+'H'+(w-.84)+'V1',n?'#ffce74':'#602c13',.4);
}
function arrowButton(w,h,n,rot,twin=false,colored=false){
    const c=colored?(n?'#238403':'#cd1427'):ink;
    const chevron=path('M-2.85 -1.85L0 1.62 2.85 -1.85 0-.85Z',c,'#230f06',.42)+line('M-2.8 -1.3L0 2.02 2.8-1.3','#ffdb8e',.34);
    return bevel(w,h,n,colored?'url(#iron)':undefined)+group('translate('+(w*.5+n*.35)+' '+(h*.5+n*.35)+') rotate('+rot+')',
        twin?group('translate(0 -1.72)',chevron)+group('translate(0 1.72)',chevron):group('scale(1.08 1.3)',chevron));
}
async function gump({w,h},i,n){
    if(i===3){
        const row=well(30,0,208,12,'#aa7440')+await label('DISK FULL - USE ANOTHER SLOT',34,2.2,199,7.6,ink);
        return tab(0,111,w)+rim(27,0,214,160)+each(10,j=>group('translate(0 '+(3+j*13)+')',row))+
            pin(30.5,155.5)+pin(237.5,155.5);
    }
    if(i===4)return well(0,0,w,h)+(n?path('M1.3 1.7L6.5 6 1.3 10.4Z',brass,ink,.45):'');
    if(i===14){
        return rim(0,0,w,h,'url(#vellum)')+well(23,5,82,11,wood)+well(32,6,64,9,'#e9d9ad')+
            line('M33 10.35H95','#4e2a18',1.5)+line('M33 11.1H95',gold,.33)+
            each(9,j=>line('M'+(36+j*6.94)+' 7.18v'+(j%4===0?1.94:1.14),'#724124',.4))+
            well(106,4.2,24,12.6)+pin(3.5,3.65)+pin(3.5,17.3);
    }
    if(i===15)return diamond(w);
    if(i===16||i===17)return arrowButton(w,h,n,i===16?-90:90,false,true);
    if(i>=18&&i<=21)return arrowButton(w,h,n,[0,180,-90,90][i-18]);
    if(i===69)return rim(0,0,w,h)+well(3,3,125,46)+
        line('M6 34.8H59L62 36H69L72 34.8H125','#975328',.28)+
        line('M6 35.3H59M72 35.3H125','#ffe6ad',.28)+
        path('M63 34.7L65.5 33.6 68 34.7 65.5 35.8Z',brass,'#78451d',.24)+
        each(2,j=>group('translate('+(j?131:0)+' 0) scale('+(j?-1:1)+' 1)',
            line('M5 39V47H16M6 42Q10 41 10 46Q6 45 6 42M11 45Q13 41 15 45','#864b21',.39)));
    if(i===52){
        const lines=[['Do you want','to exit to DOS?'],['Are you sure','you want to load','without saving first?'],['Are you sure','you want to save','over this old game?']][n];
        return (await Promise.all(lines.map((s,j)=>{
            const width=Math.min(w,s.length*5.7),lh=h/lines.length;
            return label(s,(w-width)/2,j*lh,width,lh-1,ink);
        }))).join('');
    }
    const [name,width]={5:['LOAD',31],6:['SAVE',30],29:['MUSIC',27],30:['SPEECH',32],31:['SOUND EFFECTS',50],56:['QUIT',27],70:['YES',14.7],71:['NO',11.8]}[i];
    const answer=i>=70,small=i>=29&&i<=31,offset=n?.4:0;
    const color=answer?'url(#'+(i===70?'green':'red')+')':undefined;
    return bevel(w,h,n,color)+(answer?'':pin(2.35,5.5)+pin(w-2.35,5.5))+
        await label(name,(w-width)*.5+offset,(small?2.8:1.9)+offset,width,small?5.5:answer?6.05:7,answer?'#1d0a05':'#170a03');
}
async function extension({w,h},i,n){
    if(i===7){
        // The browser origin is 29,2 within the shape. Its live save
        // preview begins at 222,2 and Exult owns all metadata below it.
        return tab(0,154,w)+rim(27,0,324,204)+
            each(14,j=>well(31,4+13*j,207,12))+
            box(240,5,8,179,'#29160d',.55,'#bd8348',.39)+line('M244 7V182','#66381b',1.3)+
            well(250,3,98,62,'#936039')+await label('No',289,24,19,7.8,ink)+await label('Screenshot',265,34,68,8,ink)+
            well(250,65,98,80)+pin(348,151)+pin(348,200)+pin(30.5,200);
    }
    if(i===12)return n?box(0,0,w,h,'#30180b'):diamond(w);
    if(i===13)return path('M.4 .5L4.7 4 .4 7.5Z',brass,ink,.58)+line('M1 2L3.3 4',light,.36);
    if(i===14)return box(0,0,w,h,brass,.55,ink,.35)+box(1,1,32,3,'#140b08',.12);
    if(i===27)return tab(0,0);
    const rotation={8:0,9:0,10:180,11:180,24:90,25:-90}[i];
    return arrowButton(w,h,n,rotation,i===8||i===11);
}
// Several shortcut frames only contain palette transform commands.
// Give the isolated HUD layer real colors. Exult supplies its opacity.
function shortcut(i,n){
    if(i===0&&n<2){
        const wing=path('M12 14Q6 11 1 12Q3 8 7 9L3 7Q7 5 12 10Z','url(#iron)',ink,.56)+
            path('M12 13Q6 10 1 12Q5 7 12 11Z','#fff5de',ink,.45)+line('M4.6 10.9L9 10.6M6.5 9.4L10 10.6','#a98d70',.36);
        return line('M8 19Q9 16 16 16M17 20Q15 16 9 16','#23511b',1.07)+
            each(5,j=>group('translate('+(8+j*2)+' '+(17.8-j%2*1.3)+') rotate('+(j*38)+')',path('M0 0Q1-3 2-3Q3-1 0 0','url(#green)',ink,.3)))+
            wing+group('translate(25 0) scale(-1 1)',wing)+
            path('M8 15Q9 12 10 11C7 5 13 4 14 7Q16 7 16.5 8L14 9Q14.3 11.5 18.5 13L15 16Z','url(#iron)',ink,.57)+
            path('M10.2 11Q8 6 12.4 6Q14 6 14.21 8L12.93 8.7Q12.47 10.5 16 13L11 12Z','#fff8e1')+
            path('M13.8 7L16.4 8L13.6 8.7Z',gold,ink,.25)+dot(12.4,7.45,.54,ink)+line('M10.9 12L14 14.4','#dcc7ae',.42);
    }
    if(i===0)return path('M12 22Q1 19 3 9L7 13Q4 8 9 5Q9 10 13 12L19 6L18 13L22 10Q22 20 12 22Z','url(#red)',ink,.64)+
        path('M12 21Q6 19 6 13L10 16L11 9L16 16L19 13Q19 20 12 21Z',gold,'#ff5818',.42)+
        path('M10.36 14V4L12.5 .6 14.64 4V14Z','url(#iron)',ink,.64)+line('M12.42 2.1V14','#fff',.55)+
        box(11.4,15,2.2,6,wood,.32,ink,.44)+box(6.8,13.55,11.4,2.1,brass,.67,ink,.52)+dot(12.5,20.8,1.25,brass);
    if(i===3)return each(3,j=>group('translate('+(4+j*3.35)+' '+(2.7+j*.69)+') rotate('+(j*25-50)+')',
        line('M0 1.9V7.6H-2.1M0 6H-1.4',ink,1.87)+line('M0 1.9V7.6H-2.1M0 6H-1.4',gold,.86)+dot(0,0,2.19,ink)+dot(0,0,1.75,brass)+dot(0,0,.95,ink)));
    if(i===4||i===9){
        const spell=i===4;
        return box(.6,.88,10.74,10.75,wood,.86,ink,.84)+box(1.63,1,9.1,9.83,paper,.61,ink,.45)+
            box(.62,.4,10.35,9.74,spell?(n===1?'#346138':'#774327'):'#743424',.58,ink,.43)+
            box(2.34,1.35,7.7,7.73,'none',.32,gold,.34)+line('M1.53 1V9',gold,.28)+
            (spell?path('M6 1.5L6.95 4.19 9.57 5.15 7 6.02 6 8.96 5 6 2.63 5.15 5 4Z',brass,ink,.18)+
                dot(6.04,5.17,.78,n===2?'#eb1326':'#fff48a'):
                line('M3.55 3H9M3.55 5H9M3.55 7H8',gold,.5));
    }
    if(i===6)return group('rotate(-37 7 7)',
        box(5.4,-.1,1.6,14,'url(#iron)',.6,ink,.42)+path('M3.6 1L4 5 5.2 6H7.3L8.58 5 8.79 1 7.53 4 6.9 .52 5.26 4 4.9 .62Z','url(#iron)',ink,.43)+
        group('rotate(74 7 7)',path('M6.31 .53Q3 3 4.8 8H6V13H7.5V.6Z',brass,ink,.56)));
    if(i===8)return box(.4,.4,15.2,15.2,'#265c7f',.58,ink,.75)+
        path('M3 2L7 3 8 1.46 14 4 11 6 13 10 10 10 7 14 6 9 4 11 2 7 4 6Z',n?'#b38b4b':'#719449','#f5d996',.51)+
        line('M6 3Q9 4 7 7L8 9','#4a6a9f',.6)+group('translate(12 12) scale(.67) translate(-4.5 -4.5)',diamond(9));
    if(i===10)return path('M6 4V1H11V4','none',ink,1.6)+path('M6 4V1H11V4','none',gold,.74)+
        box(.5,4,16,8.5,wood,1.72,ink,.68)+box(2,2.16,13,11.37,'url(#bronze)',1.7,ink,.71)+
        path('M2.31 6.9L8.46 9.1 14.66 6.9V3.7Q14 2 12.5 2H4Q2 2 2.31 3.7Z',wood,ink,.45)+
        box(7.18,6.56,2.55,4.46,brass,.44,ink,.33)+dot(8.44,8.27,.56,ink);
    if(i===5)return group('translate(8.5 8.5)',
        dot(0,0,5.76,ink)+dot(0,0,5.18,n?'#c0812f':'#52ee10')+
        dot(0,0,4.18,ink)+dot(0,0,3.64,'#275012')+
        each(4,j=>group('rotate('+j*90+')',path('M0-8.15L1.59-5.6 .56-5.6 .45-2.52H-.45L-.56-5.6H-1.59Z',n?brass:'url(#green)',ink,.53)))+
        dot(0,0,1.35,ink)+dot(0,0,.78,light));
    if(i===7)return path('M4.5 .27L8.68 4 6.2 6.8V14.7L4.6 15.68 2.9 14.6V13H.7V10.85H3.1V6.9L.27 4Z',brass,ink,.62)+
        path('M4.5 2L6.83 4 4.53 6 2.2 4Z',ink)+line('M4 7V14',light,.4);
    if(i===1)return box(.42,.45,16.16,12.1,'#25252b',.8,'black',.74)+box(.88,.9,15.1,3.1,n?'#bf7524':'#42529c')+
        box(8,.98,7,3,'url(#iron)')+box(9,1,1.6,2.8,ink)+box(2,5,13,6.8,'#393538',.48,ink,.25)+
        path('M8.5 5L10.3 7H9V10H8V7H6.8Z',brass,ink,.26)+line('M2 11.6H15','#797582',.22);
}
function badge(_,i,n){
    switch(n){
    case 0:return path('M.4 3.5Q.25 2 1.68 2Q3-.9 4.26 2Q6.6 2 5.31 4.18Q4.42 5 1.7 4.87Z','url(#iron)',ink,.48)+
        line('M1.72 1.51H3.36L1.74 3.17H3.5','#242639',.36);
    case 1:return path('M2.45 .4H3.52V2L5.67 5.16 5.25 6.42H.83L.39 5.16 2.45 2Z','url(#green)',ink,.52)+
        line('M1.53 3.87L4.42 3.9',light,.33)+dot(1.88,5.2,.39,light);
    case 2:return path('M3 7.36L.45 3Q-.3-.38 3 1.8Q6.3-.38 5.55 3Z','url(#red)',ink,.55)+dot(1.61,2.2,.45,light);
    case 3:return group('scale(.428)',shortcut(6,0));
    case 4:return path('M.46 .78Q3 1.05 3 .38Q3 1.05 5.54 .78Q5.45 4.34 3 5.7Q.55 4.34 .46 .78Z','url(#iron)',ink,.52)+
        path('M1.19 1.49L3 1.24V4.9Q1.4 3.69 1.19 1.49Z',gold);
    case 5:return path('M.83 4Q-.44 .5 3 .48Q6.6 .6 5.18 4L4.53 4.35V6.42H1.42V4.35Z','url(#iron)',ink,.53)+
        dot(1.9,3,.69,ink)+dot(4.1,3,.69,ink)+line('M2.54 5V6M3.46 5V6',ink,.41);
    case 6:return each(4,j=>group('rotate('+90*j+' 3 3)',path('M.34 .34L2.51 1.04 3.71 3.57 1.02 2.48Z','#67c3ff',ink,.37)))+dot(3,3,.63,'#fff');
    case 7:return each(3,j=>group('rotate('+60*j+' 3 3)',line('M3 .6V5.4','#07112a',1.4)+line('M3 .62V5.38','#a6eaff',.66)))+dot(3,3,.68,'white');
    }
}
function texture(rgba,w,seed){
    // A restrained paper tooth and long horizontal fibres. Do not let
    // local value changes compete with type at the final 4x resolution.
    for(let k=0;k<rgba.length;k+=4){
        if(rgba[k+3]<128)continue;
        const u=(k/4)%w,v=Math.floor(k/4/w);
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const grain=((seed>>>24)-128)/23+2.3*Math.sin(v*.39+Math.sin(u*.025+v*.05)*1.7)+
            1.8*Math.sin(v*.16+Math.sin(u*.014+v*.11))+.9*Math.cos(u*.73+v*.048);
        for(let c=0;c<3;c++)rgba[k+c]=Math.max(1,Math.min(255,Math.round(rgba[k+c]+grain)));
    }
}
async function register(kind,id,shape,draw){
    for(let n=0;n<layout(shape).count;n++){
        if(kind==='pointer'&&n===48)continue;
        const src=decodeFrame(shape,n,354);
        const {w,h,left,above}=src,hash=fingerprint(src.data).toString(16);
        const body=await draw(src,id,n);
        const rgba=body?await sharp(svg(w,h,body)).ensureAlpha().raw().toBuffer():dialoguePortrait(src,palette).colors;
        assert.equal(rgba.length,w*h*256);
        if(body&&kind!=='pointer'&&kind!=='shortcut')texture(rgba,w*8,id+27);
        for(let j=0;j<rgba.length;j+=4){
            if(rgba[j+3]<128)rgba.fill(0,j,j+4);
            else rgba[j+3]=255;
        }
        const key=kind+id+'_'+n;
        writeFileSync(join(dest,key+'-'+hash+'.rgba'),rgba);
        frames.push({kind,id,n,w,h,left,above,hash});
    }
}
await register('pointer',0,pointers,(src,i,n)=>cursor(src,n));
for(const id of [3,4,5,6,14,15,16,17,18,19,20,21,29,30,31,48,52,56,69,70,71])
    await register([3,14,69].includes(id)?'panel':'ctrl',id,flex(bg,id),id===48?()=>null:gump);
const files={7:'savegump',8:'sav_downdown',9:'sav_down',10:'sav_up',11:'sav_upup',12:'sav_slider',13:'sav_selected',14:'hp_bar',24:'scroll_left',25:'scroll_right',27:'checkmark_background',28:'fs_badges'};
for(const [num,file] of Object.entries(files)){
    const id=Number(num);
    await register(id===7?'browser':id===14||id===28?'badge':'exui',id,data(file+'.shp'),id===28?badge:extension);
}
const bar=data('shortcutbar.vga');
for(const id of [0,1,3,4,5,6,7,8,9,10])
    await register('shortcut',id,flex(bar,id),(_,i,n)=>shortcut(i,n));
writeFileSync(join(dest,'frames.json'),JSON.stringify(frames,null,2)+'\n');
console.log(frames.length+' registered controls and game pointers');
