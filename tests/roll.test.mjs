import test from 'node:test'
import assert from 'node:assert/strict'
import {fields,F,start,get,values,valid,solve,change,encode,decode,conflicts,linkCode,readLink} from '../docs/engine.mjs'
let seed=20261227
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function roll(s){
 const r=solve(s,{rng})
 assert.ok(r.state,r.error)
 const out=r.state
 assert.ok(valid(out))
 assert.equal(encode(decode(encode(out))),encode(out))
 assert.equal(encode(readLink(linkCode(out))),encode(out))
 if(out.mode!=='Corrupted')assert.deepEqual(conflicts(out),[])
 for(const {id} of fields){
   assert.equal(out[id].m,s[id].m)
   if(s[id].m!=='roll')assert.equal(out[id].v,s[id].v)
   else assert(!s[id].ex.includes(out[id].v))
 }
 return out
}
test('All 22 fields are independent and start open on a blank build',()=>{
 const s=start(false)
 assert.deepEqual(values(roll(s)),{})
 for(const f of fields){
  const x=structuredClone(s)
  x[f.id].m='roll'
  const one=roll(x)
  assert.deepEqual(Object.keys(values(one)),[f.id])
  one[f.id].m='lock'
  assert.deepEqual(values(roll(one)),values(one))
 }
})
test('Share links survive chat punctuation trimming and accept earlier full links',()=>{
 const s=start(false)
 assert.equal(linkCode(s),'1U')
 assert.deepEqual(readLink('1U'),s)
 s.mechanic={m:'roll',v:'Spirit stacking',ex:[]}
 assert.equal(linkCode(s),'1U.....R0')
 s.goal.ex=[F.goal.pool[0].n]
 assert.deepEqual(readLink(linkCode(s)),s)
 assert.deepEqual(readLink(encode(start())),start())
 assert.equal(readLink('1X.bad'),null)
 assert.equal(readLink('1U'+'.'.repeat(23)),null)
})
test('Every curated preference maps to a real catalogue option',()=>{
 for(const o of F.mechanic.pool)for(const [id,names] of Object.entries(o.pref))
  for(const n of [names].flat())assert.ok(get(id,n),o.n+' '+n)
})
test('Locking class and weapon never activates anything else',()=>{
 let s=start();s.base.m='lock';s.weapon.m='lock';s.mechanic={m:'any',v:'',ex:[]}
 for(let i=0;i<120;i++){
   s=roll(s)
   assert.equal(get('asc',s.asc.v).parent,'Witch')
   const g=get('main',s.main.v)
   assert.ok(g.w.includes('Crossbow')&&!g.w.includes('Bow'),g.n)
   assert.equal(s.mechanic.v,'')
 }
})
test('Guided spirit plan suggests a Ballista while respecting locks',()=>{
 let s=start();s.mode='Guided'
 for(const id of ['base','weapon','mechanic'])s[id].m='lock'
 s.unique.m='roll';s.passive.m='roll'
 for(let i=0;i<20;i++){
   s=roll(s);assert.equal(s.unique.v,'Ancestral Arbalest')
   assert.equal(s.passive.v,"Beidat's Will");assert.ok(s.main.v.endsWith('Ballista'))
 }
})
test('Change repairs unlocked dependents, conflicting locks remain safe',()=>{
 const s=start();s.weapon.m='lock'
 const x=change(s,'main','lock','Tornado Shot')
 assert.ok(x.error);assert.equal(s.weapon.v,'Crossbow')
 s.weapon.m='roll'
 const r=change(s,'main','lock','Tornado Shot').state
 assert.equal(r.weapon.v,'Bow');assert.equal(r.main.m,'lock')
 assert.equal(r.base.v,'Witch')
 const y=change(s,'asc','lock','Infiltrator').state
 assert.equal(y.base.v,'Shadow')
})
test('Exclusions, impossible pools and link validation',()=>{
 const s=start(false)
 s.weapon.m='roll';s.weapon.ex=F.weapon.pool.filter(x=>x.n!=='Dagger').map(x=>x.n)
 s.notable.ex=F.notable.pool.slice(0,-1).map(o=>o.n)
 const out=roll(s);assert.equal(out.weapon.v,'Dagger');assert.deepEqual(decode(encode(out)),out)
 s.weapon.ex.push('Dagger');assert.ok(solve(s).error)
 for(const x of ['unknown','1U.Rz......','1U.'+'.'.repeat(10000),encode(out)+'~junk',null,{},false])assert.equal(decode(x),null)
})
test('Support tags and weapon grants',()=>{
 const s=start();s.main.m='lock'
 assert.ok(change(s,'support','lock','Rapid Attacks I').state)
 assert.ok(change(s,'support','lock','Rapid Casting I').error)
 s.main.v='Tear Through Reality';s.weapon.m='roll'
 assert.equal(roll(s).weapon.v,'One Hand Sword')
 assert.ok(change(s,'restriction','lock','No uniques').error)
})
test('The corrupted mode permits an incompatible class and ascendancy',()=>{
 const s=start();s.base.m='lock';s.asc={m:'lock',v:'Titan',ex:[]}
 assert(solve(s).error);s.mode='Corrupted';assert(conflicts(roll(s)).length)
})
test('Full and partial rolls, including filtered pools and random locks',()=>{
 for(const mode of ['Guided','Unbound','Corrupted']){
   for(let i=0;i<240;i++){
    const s=start(false);s.mode=mode
    for(const f of fields)if(i<130||rng()<.45)s[f.id].m='roll'
    const r=roll(s)
    for(const {id,pool} of fields){
     if(r[id].m==='roll'&&rng()<.3)r[id].m='lock'
     r[id].ex=pool.filter(o=>o.n!==r[id].v&&rng()<.15).map(o=>o.n)
    }
    roll(r)
   }
 }
})
