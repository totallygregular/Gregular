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

import {skillIds,sources,sourceOf,accepts,allowed,filterOf,setFilter,DAMAGE,ALL} from '../docs/engine.mjs'
test('Skill slots honour every source combination, even on Corrupted rolls',()=>{
 for(const id of skillIds)for(let mask=1;mask<=15;mask++){
  if(!(mask&ALL))continue
  const s=start(false)
  s[id]=setFilter({...s[id],m:'roll'},mask)
  const pool=allowed(id,s[id])
  assert.ok(pool.length,id+' '+mask)
  for(const g of pool){
    assert(mask&sources[sourceOf(g)])
    if(mask&DAMAGE)assert(g.damage)
  }
  for(const mode of ['Unbound','Guided','Corrupted']){
    s.mode=mode
    const a=roll(s)
    assert.equal(filterOf(readLink(linkCode(a))[id]),mask)
    assert(accepts(get(id,a[id].v),mask))
    assert.equal(Object.keys(values(a)).length,1)
  }
 }
})
test('Damage tags catch damage over time, summons, traps and exclude enablers',()=>{
 for(const n of ['Tornado','Contagion','Ice Nova','Profane Ritual','Skeletal Sniper','Summon Squire','Fire Trap','Elemental Storm','Icestorm','Tear Through Reality','Explosive Concoction','Radiance','Artillery Ballista','Liberator\'s Chariot']){
   assert.equal(get('main',n).damage,true,n)
 }
 for(const n of ['Time Freeze','Time Snap','Demon Form','Skeletal Cleric','Spell Totem','Enfeeble','Archmage','Cast on Critical','Heart of Ice (The Whispering Ice)','Mana Tempest','Frostflame'])assert.equal(get('main',n).damage,false,n)
 for(const id of skillIds){
   assert.equal(F[id].pool.length,F[id].index.size)
   for(const o of F[id].pool){
     assert.equal(typeof o.damage,'boolean',o.n)
     assert.ok(o.d,o.n)
     if(o.asc)assert(get('asc',o.asc)&&o.via,o.n)
     if(o.grant)assert(get('unique',o.grant),o.n)
   }
 }
})
test('Ascendancy and item skills respect enabled fields without filling Any',()=>{
 const a=change(start(false),'main','lock','Elemental Storm').state
 assert.deepEqual(values(roll(a)),{main:'Elemental Storm'})
 assert(change(a,'base','lock','Witch').error)
 assert(change(a,'asc','lock','Chronomancer').error)
 assert(change(a,'second','lock',"Liberator's Chariot").error)
 a.base.m=a.asc.m='roll'
 assert.equal(roll(a).asc.v,'Stormweaver')
 const u=change(start(false),'main','lock',"Candlemaker's Incinerate").state
 assert(change(u,'restriction','lock','No uniques').error)
 assert(change(u,'unique','lock','Idle Hands').error)
 u.unique.m='roll';assert.equal(roll(u).unique.v,'Candlemaker')
 assert(change(u,'second','lock','Frostflame').error)
})
test('Earlier links decode with unchanged indices',()=>{
 const old=readLink('1G.L9.R8.L1.R4.R0')
 assert.equal(old.base.v,'Witch');assert.equal(old.weapon.v,'Crossbow');assert.equal(old.main.v,'Artillery Ballista')
 assert.equal(readLink('1U.L9.R3.L1.R31.Rg').main.v,'Permafrost Bolts')
 assert.equal(linkCode(old),'1G.L9.R8.L1.R4.R0')
})
test('Locks survive narrower filters and exclusions, including on shared links',()=>{
 const s=start(false)
 s.main={m:'lock',v:'Arc',filter:12,ex:['Icestorm','Frostflame']}
 s.second={m:'any',v:'',filter:2,ex:['Demon Form']}
 const a=roll(s)
 assert.deepEqual(readLink(linkCode(a)),a)
 assert.equal(a.main.v,'Arc')
 const b=change(a,'main','roll').state
 assert.equal(b.main.filter,12)
 assert(!b.main.ex.includes(b.main.v))
 const g=get('main',b.main.v)
 assert(g.grant&&g.damage)
 assert.equal(change(b,'main','any').state.main.filter,12)
 for(const bad of ['1U....R4-0','1U....R4-8','1U....R4-4','1U.-1','1U....R4-xyz'])assert.equal(readLink(bad),null)
})
test('Filtered roll pool reports an impossible result instead of relaxing a choice',()=>{
 const s=start(false)
 s.main={m:'roll',v:'',filter:4,ex:[]}
 s.restriction={m:'lock',v:'No uniques',ex:[]}
 assert(solve(s).error)
 s.restriction={m:'any',v:'',ex:[]}
 s.main.ex=allowed('main',s.main).map(g=>g.n)
 assert(solve(s).error)
})
test('Every source-specific skill can be rolled alone and shared',()=>{
 for(const {n,asc,grant} of F.main.pool){
  const s=start(false)
  s.main={m:'lock',v:n,ex:[],filter:asc?2:grant?4:1}
  assert.deepEqual(values(readLink(linkCode(s))),{main:n})
  assert.equal(solve(s).state.main.v,n)
 }
})
test('Changing the source of a roll respects existing locks and optional fields',()=>{
 const s=start()
 s.base.m='lock';s.main.filter=10
 const selected=change(s,'main','roll').state
 assert.equal(selected.base.v,'Witch')
 assert.equal(selected.main.filter,10)
 const skill=get('main',selected.main.v)
 assert(skill.damage&&skill.asc===selected.asc.v)
 assert.equal(selected.unique.m,'any')
 assert.equal(readLink(linkCode(selected)).main.v,selected.main.v)
 const impossible=structuredClone(s)
 impossible.main={m:'roll',v:'Artillery Ballista',filter:2,ex:F.main.pool.filter(x=>x.asc&&x.asc!=='Stormweaver').map(x=>x.n)}
 assert.ok(change(impossible,'main','roll').error)
})
