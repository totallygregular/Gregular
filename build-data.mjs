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
// The original pool order is part of v1 share links. Preserve its prefix in each slot.
const variants=[
 {
  "name": "Lessons in War",
  "asc": "Master at Arms",
  "skills": [
   "Forge of the Molten One",
   "Tempest of the Snowy Peaks",
   "Conduit of the Stormy Seas"
  ]
 },
 {
  "name": "Target: Cadigan's Forge",
  "asc": "Infiltrator",
  "skills": [
   "Leylines",
   "Remnants of Kalguur",
   "Conductive Runes",
   "Fragments Of The Past"
  ]
 },
 {
  "name": "Infernal Covenant",
  "asc": "Infernalist",
  "skills": [
   "Covenant of Beidat",
   "Covenant of Ghorr",
   "Covenant of K'Tash"
  ]
 },
 {
  "name": "Formative Years",
  "asc": "Master at Arms",
  "skills": [
   "Blades of the Blackguard",
   "Blood of the Arena",
   "Sand of the Dunes"
  ]
 },
 {
  "name": "Bannerlord",
  "asc": "Knight",
  "skills": [
   "Maraketh Standard",
   "Karui Standard",
   "Vaal Standard",
   "Ezomyte Standard",
   "Kalguuran Standard"
  ]
 },
 {
  "name": "The Grand Heist",
  "asc": "Infiltrator",
  "skills": [
   "Izaro's Prototype",
   "Cadigan's Masterwork"
  ]
 },
 {
  "name": "Brew Concoction",
  "asc": "Pathfinder",
  "skills": [
   "Explosive Concoction",
   "Shattering Concoction",
   "Fulminating Concoction",
   "Acidic Concoction",
   "Bleeding Concoction"
  ]
 }
]
// Command skills missing as standalone rows in the PoB gem export.
// See the individual command pages on PoE2DB and the tree's Grants Skill stats.
const supplements={
 "Navira's Fracturing":['Cold','Shatter chilled ground under enemies with a damaging blast.'],
 "Navira's Well":['Cold','Have Navira restart and accelerate your energy shield recharge.',false],
 "Navira's Oasis":['Cold','Turn chilled ground into a refuge that replenishes flasks and helps allies recover.',false],
 "Ruzhan's Gambit":['Fire','Throw a sword and leave runes that erupt into fire tornadoes.'],
 "Ruzhan's Fury":['Fire','Send two groups of explosive embers at enemies.'],
 "Ruzhan's Reckoning":['Fire','Teleport Ruzhan into a pack for a fiery impact followed by a lava wave.'],
 "Kelari's Judgement":['Physical','Channel with Kelari to rain blades and shockwaves on an area.'],
 "Kelari's Deception":['Physical','Create a damaging blast and leave a temporary copy of Kelari.'],
 "Untether":['Physical','Mark an enemy for an explosion when it takes enough damage or dies.'],
 "His Grave Command":['Minion','Capture a rare undead enemy and summon it as a minion.']
}
const acts=gems.filter(g=>g.kind!=='Support')
for(const [name,[element,description,hits=true]] of Object.entries(supplements)){
 const minion=name==='His Grave Command',command=!minion&&name!=='Untether'
 acts.push({name,description,kind:minion?'Minion':'Spell',tags:[command?'Command':'',element].filter(Boolean).join(', '),types:[...(minion?['Minion','CreatesMinion']:['Spell']),...(hits&&!minion?['Hit']:[]),...(command?['Minion']:[]),element],weapons:[]})
}
// Some minions, traps, ammo and secondary effects have their damage on a child skill.
// Count self-contained damage, not pure amplifiers or skills requiring a socketed payload.
const indirect=new Set([
 'Cluster Trap','Concussive Trap','Electrocution Trap','Fire Trap','Freezing Trap','Null Trap','Poison Trap',"Weaver's Trap",
 'Arcane Parry','Charged Staff','Infernal Cry','Intimidate','Iron Ward','Blood Reservoir','Bloodstalker','Temper Weapon',
 'Dark Effigy','Shockwave Totem','Raise Zombie','Tame Beast','Wolf Pack','Rhoa Mount','Shock and Awe','Slicing Winds','Soul Extraction',
 'Raging Spirits','Spirits of Solerai','Ravenous Swarm','Plague Bearer','Magma Barrier','Wind Dancer','Trail of Caltrops',
 "Bloodhound's Mark",'Lunar Blessing','Ice-Tipped Arrows','Ancestral Cry','Bone Offering','Profane Ritual',
 'Supporting Fire','Summon Infernal Hound','Kelari, the Tainted Sands','Ruzhan, the Blazing Sword',"Kelari's Malediction",
 'Apocalypse','Void Illusion','Honourbound Blade','Ancestral Spirits','Manifest Weapon','Summon Squire','Wild Protector','Dominate',
 'Karui Standard','Vaal Standard','Kalguuran Standard','Maraketh Standard','Blood Sacrifice','Blessing of Lunaris',
 'Mist Raven','Serpent Bearer','Arctic Tomb','Shadow Illusion','Black Powder Blitz','Beetle Swarm','Azmerian Swarms',
 'Werewolf Pack','Azmerian Wolf','Spiralling Conspiracy','Lightless Stalker','Cackling Companions','Burning Effigy',
 'Raise Husk','The Stars Answer','Requiem','Graven Stakes','Spirit of Ngamahu','His Grave Command'
])
const damaging=(g,types)=>!['Heart of Ice','Skeletal Cleric'].includes(g.name)&&
 (types.includes('Hit')||types.includes('DamageOverTime')||indirect.has(g.name)||g.name.startsWith('Skeletal '))
const weaponTypes=new Set(['Bow','Crossbow','One Hand Sword','Two Hand Sword','One Hand Mace','Two Hand Mace','Wand','Dagger','Sceptre','Spear','Quarterstaff','Staff','Talisman'])
const sourceLabel=entry=>entry.asc||entry.grant
const extra=[]
const alias={'Load Graven Stakes':'Graven Stakes','Compose Requiem':'Requiem','Skeletal Warrior Minion':'Skeletal Warrior','Spirits of Ngamahu':'Spirit of Ngamahu'}
const original=new Set(data.skills.map(g=>g.n))
const baseItems=['Parry','Raise Shield','Spear Throw']
function addGrant(name,source){
 name=alias[name]||name
 if(baseItems.includes(name)||(source.grant&&grants[name]===source.grant))return
 const matches=acts.filter(g=>g.name===name)
 const g=matches.find(g=>g.fromItem&&/UniqueEarthbound|UniqueDuskVigil/.test(g.effect))||matches[0]
 if(!g)throw Error('Missing skill '+name)
 const types=[...new Set([...g.types,...ammo[g.effect]?.types||[]])]
 const tags=[g.kind,g.tags].filter(Boolean).join(', ')
 const w=weaponTypes.has(source.slot)?[source.slot]:g.weapons
 const d=name==="Mountain's Wake"?'Granted by Kaom’s Roots. Check the item in-game for its current effect.':name==='Storm Caster'?'Conjure a pursuing tornado that slows enemies. The ring variant determines its element.':g.description
 extra.push({n:name,d,kind:g.kind,tags,w,main:false,buff:types.includes('Persistent'),types,minions:g.minions||[],cannot:g.cannotBeSupported,damage:damaging(g,types),...source})
}
for(const node of nodes.filter(x=>x.asc&&asc.some(a=>a.n===x.asc))){
 for(const stat of node.stats||[])if(stat.startsWith('Grants Skill: '))addGrant(stat.slice(14),{asc:node.asc,via:node.name})
}
for(const {name,asc,skills} of variants)for(const n of skills)addGrant(n,{asc,via:name,choice:true})
for(const u of uniques)for(const m of u.mods.matchAll(/Grants Skill: (?:Level \(1-20\) )?([^\n]+)/g))addGrant(m[1].trim(),{grant:u.name,slot:u.kind})
for(const o of data.skills){
 o.damage=damaging({name:o.n},o.types)
 if(o.grant)o.slot=uniques.find(x=>x.name===o.grant).kind
}
const providers=new Map()
for(const g of extra){
 if(!providers.has(g.n))providers.set(g.n,new Set())
 providers.get(g.n).add(sourceLabel(g))
}
for(const g of extra){
 if(original.has(g.n)||providers.get(g.n).size>1){
   g.skill=g.n;g.n+=' ('+sourceLabel(g)+')'
 }
}
data.skills.push(...dedupe(extra))
data.support=dedupe(gems.filter(g=>g.kind==='Support'&&(g.tier>0||g.isLineage)).map(g=>({n:g.name,d:g.description,require:g.require,exclude:g.exclude,add:g.add,ignore:g.ignoreMinionTypes})))
data.unique=dedupe(uniques.filter(u=>!u.manual&&u.name).map(u=>({n:u.name,kind:u.kind,d:u.base+' · '+u.mods.split('\n').filter(s=>!/^League:|^Implicits:|^Source:|^Variant:|^Requires:|^Selected Variant:/.test(s)).join(' · ').replace(/\{[^}]*\}/g,'')})))
// Retain the indices of all earlier unique items. Variant-specific grants require the right roll.
const grantedItems=new Set(data.skills.map(g=>g.grant).filter(Boolean))
data.unique.push(...dedupe(uniques.filter(u=>grantedItems.has(u.name)&&!data.unique.some(x=>x.n===u.name)).map(u=>({n:u.name,kind:u.kind,d:u.base+' · Choose the variant with the required skill.'}))))
fs.writeFileSync('docs/catalog.mjs','export default '+JSON.stringify(data)+';\n')
console.log(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.length])))
console.log('Skill grants',data.skills.filter(g=>g.asc).length,'ascendancy,',data.skills.filter(g=>g.grant).length,'unique')
