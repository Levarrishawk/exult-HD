// SPDX-License-Identifier: GPL-2.0-or-later
// Verify the approved deltas before copying them into a private staging directory.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fingerprint} from './pack-io.mjs';

const read=(...args)=>readFileSync(join(...args));
const rows=file=>read(file).toString().trim().split(/\r?\n/).slice(1);
const sha=b=>createHash('sha256').update(b).digest('hex');
export function alpha1(work,id,dir,verify=false) {
    const root=join(work,id==='bg'?'bg-alpha1-review':'si-alpha1');
    const registered=new Set(), digest=createHash('sha256');
    function deliver(from,key,indexed,color,w,h) {
        assert(/^[a-z]*\d+_\d+$/.test(key) && !registered.has(key),key);
        registered.add(key);
        for(const [sub,expected] of [['',indexed],['color',color]]) {
            const file=join(sub,key+'.png'),data=read(from,file);
            assert.equal(id==='bg'?sha(data):fingerprint(data).toString(16),expected,file);
            assert.equal(data[25],sub?6:3,file);
            if(w)assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[+w,+h],file);
            if(id==='bg' || !key.match(/^(?:arrow|menu|letter|glyph|roll)/)) {
                const base=read(dir,file);
                assert(base.subarray(16,24).equals(data.subarray(16,24)),file);
            }
            put(file,data);
        }
    }
    function put(file,data) {
        digest.update(file).update(data);
        if(verify)assert(read(dir,file).equals(data),file);
        else writeFileSync(join(dir,file),data);
    }
    if(id==='bg') {
        for(const row of rows(join(root,'verified.csv'))){
            const [file,,,a,b]=row.split(',');
            deliver(join(root,'candidate'),file.replace(/\.png$/,''),a,b);
        }
        assert.equal(registered.size,135);
    } else {
        const sources=new Map();
        for(const [manifest,face] of [['faces',true],['controls',false]]) {
            for(const row of rows(join(dir,manifest+'.txt')).filter(l=>l && !l.startsWith('#'))){
                const f=row.split(/\s+/),type=face?'face':f.shift();
                sources.set(type+f[0]+'_'+f[1],parseInt(f[4],16));
            }
        }
        for(const [path,count] of [['',84],['portraits',169],['screens',212]]) {
            const list=rows(join(root,path==='screens'?'':path,path==='screens'?'screens.tsv':'candidate.tsv'));
            assert.equal(list.length,count);
            for(const row of list){
                const f=row.split('\t'),key=f[0];
                if(path!=='screens')assert.equal(parseInt(f[path?2:1],16),sources.get(key),'Original registration '+key);
                const i=path==='screens'?1:3;
                deliver(join(root,path,path==='screens'?'':'candidate'),key,f.at(-2),f.at(-1),f[i],f[i+1]);
            }
        }
        assert.equal([...registered].filter(k=>k.startsWith('face')).length,175);
        for(const file of ['menu.txt','rolls.txt','loading.png','rolltype.png']) {
            const buf=read(root,'screens',file);
            if(file.endsWith('.txt'))assert(buf.toString().startsWith('exult-si-'+file.split('.')[0]+'-4x-v1'));
            else if(file==='loading.png')assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20),buf[25]],[1280,1200,6]);
            put(file,buf);
        }
    }
    const summary=Buffer.from('Alpha 1 '+id+' '+registered.size+' '+digest.digest('hex')+'\n');
    if(verify)assert(read(dir,'alpha1.txt').equals(summary));
    else writeFileSync(join(dir,'alpha1.txt'),summary);
    console.log(verify?'Verified':'Applied',id,registered.size,'Alpha 1 pairs');
}
