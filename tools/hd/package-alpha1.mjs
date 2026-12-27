// SPDX-License-Identifier: GPL-2.0-or-later
// Build an offline x64 installer. Only allow named runtime components.
// No profiles, game data, development paths, saves or machine-specific caches.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {openSync,closeSync,readFileSync,writeFileSync,statSync,readdirSync,writeSync,createReadStream,renameSync} from 'node:fs';
import {join,resolve,delimiter} from 'node:path';
import {zstdCompress,constants} from 'node:zlib';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {launchers} from './unified-launchers.mjs';

const root=resolve(import.meta.dirname,'../..'),work=join(root,'.hd-work');
const stage=join(work,process.env.HD_STAGE??'Ultima-VII-HD');
const build=resolve(process.env.HD_BUILD??join(work,'unified-build')),msys=resolve(process.env.HD_MSYS??join(work,'msys64'));
const raw=join(build,'alpha1.payload'),stub=join(build,'setup-stub.exe');
const target=join(work,'Ultima-VII-HD-Remaster-Alpha-1-Setup.exe');
const common={cwd:root,windowsHide:true,stdio:'inherit',env:{...process.env,PATH:[join(msys,'ucrt64/bin'),join(msys,'usr/bin'),process.env.PATH].join(delimiter)}};
const run=(tool,...args)=>execFileSync(join(msys,'ucrt64/bin',tool+'.exe'),args,common);
const u32=i=>{const b=Buffer.alloc(4);b.writeUInt32LE(i);return b};
const sized=s=>{const b=Buffer.from(s);assert(b.length<240);return Buffer.concat([u32(b.length).subarray(0,2),b])};
const hash=b=>createHash('sha256').update(b).digest('hex');
const compress=promisify(zstdCompress);
const options={params:{[constants.ZSTD_c_compressionLevel]:7,[constants.ZSTD_c_checksumFlag]:1}};
async function payload() {
    // Require both Alpha 1 overlays. Validation checks the individual WAV
    // entries, archive hashes and game bindings for both digital sound banks.
    for(const name of ['black-gate','serpent-isle'])
        assert(statSync(join(stage,'packs',name,'alpha1.txt')).isFile());
    execFileSync(process.execPath,[join(root,'tools/hd/unified.mjs'),'validate'],common);
    const files=new Map(),seen=new Map(),queue=[];
    let size=0,parts=[],length=0,total=0,duplicates=0;
    const digest=createHash('sha256'),out=openSync(raw,'w');
    const emit=b=>{assert.equal(writeSync(out,b),b.length);size+=b.length;digest.update(b)};
    const drain=async()=>{const [bytes,body]=await queue.shift();emit(u32(body.length));emit(u32(bytes));emit(body)};
    const flush=async()=>{
        if(!length)return;
        const block=Buffer.concat(parts,length);
        parts=[];length=0;
        queue.push(compress(block,options).then(data=>[block.length,data]));
        if(queue.length>=4)await drain();
    };
    const append=async(name,data)=>{
        assert(!files.has(name) && /^[a-zA-Z0-9_+.\/ -]+$/.test(name),name);
        files.set(name,true);total+=data.length;
        const key=hash(data),previous=seen.get(key);
        if(previous) {duplicates+=data.length;data=Buffer.from(previous)}
        else seen.set(key,name);
        const prefix=sized(name),tag=u32(data.length+(previous?0x80000000:0));
        if(length+prefix.length+4+data.length>32*1024**2) await flush();
        assert(data.length<32*1024**2);
        parts.push(prefix,tag,data);length+=prefix.length+4+data.length;
    };
    const tree=async(dir)=>{
        for(const ent of readdirSync(join(stage,dir),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}))) {
            const name=dir+'/'+ent.name;
            assert(!ent.isSymbolicLink(),name);
            if(ent.isDirectory())await tree(name);
            else if(ent.name!=='world.hdc'){
                assert(/\.(png|txt|tsv|flx|sha256)$/i.test(name),name);
                await append(name,readFileSync(join(stage,name)));
            }
        }
    };
    for(const name of ['Exult.exe',...launchers.map(l=>l.name+'.exe'),...readdirSync(stage).filter(f=>/\.dll$/i.test(f))])
        await append(name,readFileSync(join(stage,name)));
    const config=execFileSync(process.execPath,[join(root,'tools/hd/unified.mjs'),'defaults'],{cwd:root,windowsHide:true});
    assert(config.includes('@BLACK_GATE@')&&config.includes('@SERPENT_ISLE@')&&!config.includes('C:/'));
    await append('defaults.xml',config);
    await append('COPYING.txt',readFileSync(join(root,'COPYING')));
    await append('Readme.txt',readFileSync(join(root,'tools/hd/alpha1-readme.txt')));
    await append('Roland-SI.txt',readFileSync(join(work,'unified-sfx/readme_roland.txt')));
    for(const dir of ['data','packs/black-gate','packs/serpent-isle']){
        await tree(dir);await flush();while(queue.length)await drain();
        console.log(dir,files.size,'items',size,'compressed,',duplicates,'duplicate bytes saved');
    }
    for(const bank of ['data/sqsfxbg.flx','data/sqsfxsi.flx'])assert(files.has(bank),bank);
    for(const movie of ['black-gate/bg-intro','black-gate/bg-endgame','serpent-isle/si-intro']) {
        const name='cinematics/'+movie+'.mp4',file=join(stage,name),n=statSync(file).size;
        assert(n>0 && n<2**31);
        emit(u32(n));emit(u32(0));emit(sized(name));total+=n;
        for await(const chunk of createReadStream(file,{highWaterMark:4*1024**2}))emit(chunk);
    }
    const end=Buffer.alloc(16);
    end.writeBigUInt64LE(BigInt(size));end.write('U7HDPK01',8);
    writeSync(out,digest.digest());writeSync(out,end);closeSync(out);
    writeFileSync(raw+'.engine',hash(readFileSync(join(stage,'Exult.exe'))));
    console.log('Payload bytes',size,'installed before cache',total);
}
if(!process.argv.includes('--link-only'))await payload();
if(!process.argv.includes('--payload-only')) {
    assert.equal(readFileSync(raw+'.engine','utf8'),hash(readFileSync(join(stage,'Exult.exe'))));
    const resource=join(build,'setup.res.o');
    run('windres','-i','tools/hd/setup.rc','-O','coff','-o',resource);
    run('g++','-std=c++17','-O2','-Wall','-Wextra','-DNOMINMAX','-DUNICODE','-D_UNICODE','-I.','-static','-s',
        '-municode','-mwindows','tools/hd/setup.cc',resource,'-lpng','-lz','-lzstd','-lbcrypt','-lcomctl32','-lole32','-luuid','-lshell32','-o',stub);
    assert(statSync(stub).size+statSync(raw).size<2**32,'Payload exceeds single Windows image limit');
    const out=openSync(target+'.new','w');
    for(const path of [stub,raw])for await(const chunk of createReadStream(path,{highWaterMark:4*1024**2}))
        assert.equal(writeSync(out,chunk),chunk.length);
    closeSync(out);renameSync(target+'.new',target);
    console.log('Installer',target,statSync(target).size,'bytes');
}
