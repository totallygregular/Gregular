import fs from 'node:fs'
const read=f=>JSON.parse(fs.readFileSync(f))
const {classes,gems,uniques,revision}=read('arch.json'), {nodes}=read('passives.json'), ammo=read('ammo.json')
const dedupe=arr=>Array.from(new Map(arr.map(x=>[x.n,x])).values()).sort((a,b)=>a.n.localeCompare(b.n,'en'))
const asc=Object.entries(classes).flatMap(([parent,value])=>Object.keys(value.asc).filter(n=>nodes.some(v=>v.kind==='ascendancy'&&v.asc===n)).map(n=>({n,parent,d:parent})))
const data={revision,base:Object.keys(classes).sort(),asc:dedupe(asc)}
for(const [id,fn] of Object.entries({keystone:t=>t.kind==='keystone',passive:t=>t.kind==='notable'&&t.asc&&asc.some(a=>a.n===t.asc),notable:t=>t.kind==='notable'&&!t.asc&&!t.requires})){
 data[id]=dedupe(nodes.filter(fn).map(t=>({n:t.name,asc:t.asc,d:[t.asc,...t.stats||[]].filter(Boolean).join(' · ')})).filter(t=>t.n&&t.d&&!t.n.startsWith('[')))
}
const grants={'Tear Through Reality':'Benevolence',Icestorm:'The Whispering Ice'}
const active=gems.filter(g=>g.kind!=='Support'&&((g.tier>0&&g.tier<=20&&!g.fromItem)||Object.hasOwn(grants,g.name)))
data.skills=dedupe(active.map(g=>{
 const tags=[g.kind,g.tags].filter(Boolean).join(', '),grant=grants[g.name]
 const types=[...new Set([...g.types,...ammo[g.effect]?.types||[]])]
 const w=grant?[uniques.find(u=>u.name===grant).kind]:g.weapons
 const buff=/Persistent/.test(tags)&&!['Minion'].includes(g.kind)
 const main=!buff&&!/Offering$|^Shroud$|^Detonate$|^Mana Tempest$|^Barrage$|^Charged Staff$|^Mantra of Destruction$|^Ice-Tipped Arrows$|^Skeletal Cleric$|^Rhoa Mount$|^Convalescence$|^Eclipse$|^Infernal Cry$|^Profane Ritual$|^Echoing Strikes$|^Gladiator's Prowess$/.test(g.name)&&!g.tags.includes('Curse')&&['Attack','Spell','Totem','Blocking','Minion'].includes(g.kind)
 return {n:g.name,d:g.description,kind:g.kind,tags,w,grant,main,buff,types,minions:g.minions||[],cannot:g.cannotBeSupported}
}))
data.support=dedupe(gems.filter(g=>g.kind==='Support'&&(g.tier>0||g.isLineage)).map(g=>({n:g.name,d:g.description,require:g.require,exclude:g.exclude,add:g.add,ignore:g.ignoreMinionTypes})))
data.unique=dedupe(uniques.filter(u=>!u.manual&&u.name).map(u=>({n:u.name,kind:u.kind,d:u.base+' · '+u.mods.split('\n').filter(s=>!/^League:|^Implicits:|^Source:|^Variant:|^Requires:|^Selected Variant:/.test(s)).join(' · ').replace(/\{[^}]*\}/g,'')})))
fs.writeFileSync('docs/catalog.mjs','export default '+JSON.stringify(data)+';\n')
console.log(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.length])))
console.log(data.skills.filter(g=>g.main).length,data.skills.filter(g=>g.buff).length,data.skills.filter(g=>!g.main&&!g.buff).map(g=>g.n))
console.log(data.skills.filter(g=>g.main&&!g.w.length).map(g=>g.n))
