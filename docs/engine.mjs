import catalog from './catalog.mjs?v=2'
import ideas from './mechanics.mjs'
const {base,asc,skills,support,unique,passive,notable,keystone}=catalog
const weapons=['Bow','Crossbow','Dagger','One Hand Mace','Two Hand Mace','One Hand Sword','Two Hand Sword','Quarterstaff','Sceptre','Spear','Staff','Talisman','Unarmed','Wand']
const one=['One Hand Mace','One Hand Sword','Spear','Wand','Dagger','Sceptre']
const offKinds={Quiver:'Quiver',Buckler:'Buckler',Targe:'Shield','Crest Shield':'Shield','Tower Shield':'Shield',Focus:'Focus'}
export const modes={
 Guided:'Favours linked skills and mechanics for the slots you enable.',
 Unbound:'Checks core requirements and lets unusual combinations through.',
 Corrupted:'Ignores compatibility. Expect some impossible challenges.'
}
export const groups=['Build essentials','Skills & gear','Passives & damage','Challenge rules']
export const skillIds=['main','second','buff']
export const sources={Gem:1,Ascendancy:2,Unique:4}
export const ALL=7, DAMAGE=8
export const sourceOf=g=>g.asc?'Ascendancy':g.grant?'Unique':'Gem'
export const accepts=(g,mask=ALL)=>!!(mask&sources[sourceOf(g)])&&(!(mask&DAMAGE)||g.damage)
export const filterOf=f=>f.filter??ALL
export function setFilter(f,mask){
 const next={...f}
 if(mask===ALL)delete next.filter
 else next.filter=mask
 return next
}
export function allowed(id,f){
 const ex=new Set(f.ex)
 return F[id].pool.filter(g=>!ex.has(g.n)&&(f.filter===undefined||accepts(g,f.filter)))
}
// Keep the original prefixes for v1 links, even though the picker sorts by name.
const firstThenRest=fn=>[...skills.filter(fn),...skills.filter(g=>!fn(g))]
const entries=[
 ['base','Class','person',base,0],
 ['asc','Ascendancy','crown',asc,0],
 ['weapon','Weapon','swords',weapons,0],
 ['main','Main skill','gem',firstThenRest(x=>x.main),0],
 ['mechanic','Mechanic','orbit',ideas,0],
 ['defence','Defence','shield',['Armour','Evasion','Energy shield','Life','Mana','Block','Armour & evasion','Life & energy shield'],0],
 ['second','Secondary skill','bolt',firstThenRest(x=>!x.buff),1],
 ['support','Main support','link',support,1],
 ['buff','Persistent skill','aura',skills.filter(x=>x.buff),1],
 ['off','Off hand','shield',['Shield','Buckler','Focus','Quiver','Dual wield','Empty'],1],
 ['unique','Unique item','star',unique,1],
 ['passive','Ascendancy passive','crown',passive,2],
 ['keystone','Keystone','hex',keystone,2],
 ['notable','Notable passive','tree',notable,2],
 ['damage','Damage focus','flame',['Physical','Fire','Cold','Lightning','Chaos'],2],
 ['ailment','Ailment','bolt',['Bleeding','Ignite','Chill','Freeze','Shock','Electrocute','Poison'],2],
 ['critical','Critical hits','target',['Crit scaling','Non-crit'],2],
 ['budget','Gear budget','coins',['10 Exalted Orbs','50 Exalted Orbs','1 Divine Orb','5 Divine Orbs','10 Divine Orbs','25 Divine Orbs'],3],
 ['trade','Trade rules','scales',['Solo self-found','Trade allowed','Craft your rares','Group self-found'],3],
 ['restriction','Equipment rule','scroll',['No uniques','Exactly one unique','No rare items','No weapon swap','Craft your weapon','No unique jewels','Only magic flasks'],3],
 ['buttons','Active buttons','hand',['One button','Two buttons max','Three buttons max','Four buttons max'],3],
 ['goal','Objective','flag',['Complete the campaign','Clear a tier 10 map','Clear a tier 15 map','Defeat a pinnacle boss','Complete a trial','Clear a map deathless','Defeat a boss solo'],3]
]
const formatted={'One Hand Sword':'One-handed sword','Two Hand Sword':'Two-handed sword','One Hand Mace':'One-handed mace','Two Hand Mace':'Two-handed mace'}
export const display=v=>formatted[v]||v
export const fields=entries.map(([id,label,icon,options,group])=>{
 const pool=options.map(o=>typeof o==='string'?{n:o}:o)
 return {id,label,icon,group,pool,index:new Map(pool.map(o=>[o.n,o]))}
})
export const F=Object.fromEntries(fields.map(f=>[f.id,f]))
export const get=(id,v)=>F[id]?.index?.get(v)
export const values=s=>Object.fromEntries(fields.filter(f=>s[f.id].v).map(f=>[f.id,s[f.id].v]))
export function start(example=true){
 const preset=example?{base:'Witch',asc:'Infernalist',weapon:'Crossbow',main:'Artillery Ballista',mechanic:'Spirit stacking'}:{}
 const s={mode:'Unbound'}
 for(const {id} of fields)s[id]={m:preset[id]?'roll':'any',v:preset[id]||'',ex:[]}
 return s
}
export const valid=s=>s&&Object.hasOwn(modes,s.mode)&&fields.every(({id,index})=>{
 const f=s[id]
 if(!f||!['roll','any','lock'].includes(f.m)||(f.m==='any'?f.v!=='':!index.has(f.v)))return false
 if(f.filter!==undefined&&(!skillIds.includes(id)||!Number.isInteger(f.filter)||f.filter<1||f.filter>15||!(f.filter&ALL)))return false
 return Array.isArray(f.ex)&&f.ex.length<=index.size&&f.ex.every(x=>index.has(x))&&
   (f.m!=='roll'||(!f.ex.includes(f.v)&&(f.filter===undefined||accepts(index.get(f.v),f.filter))))
})
// The link encodes the exact result and option masks, independent of future RNG.
// Never take markup or free-form labels from the URL.
export function encode(s){
 const parts=fields.map(({id,pool})=>{
   const {m,v,ex}=s[id],i=pool.findIndex(x=>x.n===v)
   const active=(m==='any'?'':(m==='lock'?'L':'R')+i.toString(36))+(s[id].filter===undefined?'':'-'+s[id].filter.toString(16))
   if(!ex.length)return active
   const deny=new Set(ex), bits=[]
   for(let j=0;j<pool.length;j+=5)bits.push(pool.slice(j,j+5).reduce((a,o,k)=>a+(deny.has(o.n)?1<<k:0),0).toString(32))
   return active+'~'+bits.join('').replace(/0+$/,'')
 })
 return '1'+s.mode[0]+'.'+parts.join('.')
}
export function decode(code){
 if(typeof code!=='string'||code.length>2500)return null
 const [key,...parts]=code.split('.'),s=start(false)
 if(key.length!==2||key[0]!=='1'||parts.length!==fields.length)return null
 s.mode=Object.keys(modes).find(x=>x[0]===key[1])
 for(const [i,{id,pool}] of fields.entries()){
   const [selection,ex='']=parts[i].split('~')
   const [active,mask]=selection.split('-')
   if(mask!==undefined)s[id].filter=parseInt(mask,16)
   if(active){
     const v=pool[parseInt(active.slice(1),36)]?.n
     if(!v)return null
     s[id].v=v;s[id].m=active[0]==='L'?'lock':'roll'
   }
   s[id].ex=pool.filter((_,j)=>parseInt(ex[Math.floor(j/5)]||'0',32)&(1<<(j%5))).map(x=>x.n)
 }
 return valid(s)&&encode(s)===code?s:null
}
// Omit trailing open fields in links so chat apps cannot strip significant dots.
// Full-length v1 links and local history still use the same decoder.
export const linkCode=s=>encode(s).replace(/\.+$/,'')
export function readLink(code){
 if(typeof code!=='string'||code.length>2500)return null
 const missing=fields.length+1-code.split('.').length
 return missing<0?null:decode(code+'.'.repeat(missing))
}
const owners=new Map(asc.map(a=>[a.n,a.parent]))
const isShield=g=>g.w.includes('Targe')&&!g.w.includes('Dagger')
function weaponMatch(w,g){
 if(g.n==='Rhoa Mount')return ['Bow','Spear'].includes(w)
 if(offKinds[g.slot])return handMatch(w,offKinds[g.slot])
 if(isShield(g))return one.includes(w)
 if(!g.w.length)return true
 if(w==='Unarmed')return g.w.includes('None')||g.w.includes('Quarterstaff')
 return g.w.includes(w)
}
function handMatch(w,off){
 if(off==='Empty')return true
 if(off==='Quiver')return w==='Bow'
 if(off==='Dual wield')return one.includes(w)&&!['Sceptre','Wand','Spear'].includes(w)
 return one.includes(w)
}
function expr(tokens,types){
 const a=[]
 for(const t of tokens){
  if(t==='AND'||t==='OR'){if(a.length<2)return null;const x=a.pop(),y=a.pop();a.push(t==='AND'?x&&y:x||y)}
  else if(t==='NOT'){if(!a.length)return null;a.push(!a.pop())}
  else a.push(types.has(t))
 }
 return a.some(Boolean)
}
const memo=new Map()
function canSupport(main,s){
 const key=main.n+'|'+s.n
 if(memo.has(key))return memo.get(key)
 const test=types=>expr(s.exclude,types)===false&&(!s.require.length||expr(s.require,s.ignore?types:new Set([...types,...main.minions]))===true)
 const ok=!main.cannot&&test(new Set(main.types))&&(!s.add.length||test(new Set([...main.types,...s.add])))
 memo.set(key,ok);return ok
}
const checks=[]
const add=(x,y,fn)=>checks.push({x,y,fn})
add('base','asc',(b,a)=>a.parent===b.n)
add('asc','passive',(a,p)=>p.asc===a.n)
add('base','passive',(b,p)=>owners.get(p.asc)===b.n)
add('weapon','off',(w,o)=>handMatch(w.n,o.n))
add('weapon','unique',(w,u)=>weapons.includes(u.kind)?u.kind===w.n:!offKinds[u.kind]||handMatch(w.n,offKinds[u.kind]))
add('off','unique',(o,u)=>offKinds[u.kind]?offKinds[u.kind]===o.n:!weapons.includes(u.kind)||handMatch(u.kind,o.n))
add('main','support',canSupport)
function slotKind(kind){return weapons.includes(kind)?'weapon':offKinds[kind]?'off':kind}
function canEquipBoth(a,b){
 if(!a||!b||a===b)return true
 const x=get('unique',a),y=get('unique',b)
 if(!x||!y)return false
 return slotKind(x.kind)!==slotKind(y.kind)||x.kind==='Ring'
}
for(const [i,id] of skillIds.entries()){
 for(const other of skillIds.slice(i+1))add(id,other,(a,b)=>
   (a.skill||a.n)!==(b.skill||b.n)&&(!a.asc||!b.asc||a.asc===b.asc)&&
   !(a.choice&&b.choice&&a.via===b.via)&&canEquipBoth(a.grant,b.grant)&&
   weapons.some(w=>weaponMatch(w,a)&&weaponMatch(w,b)))
 add('base',id,(b,g)=>!g.asc||owners.get(g.asc)===b.n)
 add('asc',id,(a,g)=>!g.asc||a.n===g.asc)
 add('passive',id,(p,g)=>!g.asc||p.asc===g.asc)
 add('weapon',id,(w,g)=>weaponMatch(w.n,g))
 add('off',id,(o,g)=>offKinds[g.slot]?o.n===offKinds[g.slot]:isShield(g)?o.n==='Shield':weapons.some(w=>weaponMatch(w,g)&&handMatch(w,o.n)))
 add('unique',id,(u,g)=>(!weapons.includes(u.kind)||weaponMatch(u.kind,g))&&canEquipBoth(g.grant,u.n))
 add('restriction',id,(r,g)=>!g.grant||(r.n!=='No uniques'&&!(r.n==='Craft your weapon'&&weapons.includes(g.slot))))
 add('keystone',id,(k,g)=>!(k.n==='Embrace the Night'&&g.types.includes('HasReservation'))&&!(k.n==='Hollow Palm Technique'&&!weaponMatch('Unarmed',g)))
}
add('keystone','weapon',(k,w)=>!({'Arcane Archery':['Bow'],'Lord of the Wilds':['Talisman'],'Hollow Palm Technique':['Unarmed']}[k.n]||[w.n]).every(x=>x!==w.n))
add('keystone','off',(k,o)=>k.n!=='Hollow Palm Technique'||o.n==='Empty')
add('keystone','unique',(k,u)=>k.n!=='Hollow Palm Technique'||(!weapons.includes(u.kind)&&!offKinds[u.kind]))
add('keystone','critical',(k,c)=>k.n!=='Resolute Technique'||c.n==='Non-crit')
add('keystone','damage',(k,d)=>k.n!=='Avatar of Fire'||d.n==='Fire')
add('keystone','defence',(k,d)=>!({'Blood Magic':['Mana'],'Chaos Inoculation':['Life','Life & energy shield'],'Eldritch Battery':['Energy shield','Life & energy shield'],'Iron Reflexes':['Evasion','Armour & evasion']}[k.n]||[]).includes(d.n))
add('keystone','ailment',(k,a)=>k.n!=='Withering Disintegration'||!['Poison','Bleeding','Ignite'].includes(a.n))
add('keystone','mechanic',(k,m)=>!(k.n==='Embrace the Night'&&m.n==='Spirit stacking'))
add('buff','critical',(b,c)=>b.n!=='Cast on Critical'||c.n==='Crit scaling')
add('trade','restriction',(t,r)=>!(t.n==='Craft your rares'&&r.n==='No rare items'))
add('restriction','unique',(r,u)=>r.n!=='No uniques'&&!(r.n==='No unique jewels'&&u.kind==='Jewel')&&!(r.n==='Craft your weapon'&&weapons.includes(u.kind)))
add('restriction','mechanic',(r,m)=>r.n!=='No uniques'||!['Ready stance','Chilling storms'].includes(m.n))
const pairs=Object.fromEntries(fields.map(f=>[f.id,[]]))
for(const {x,y,fn} of checks){
 pairs[x].push([y,fn]);pairs[y].push([x,(b,a)=>fn(a,b)])
}
export function conflicts(s){
 return checks.filter(({x,y,fn})=>s[x].v&&s[y].v&&!fn(get(x,s[x].v),get(y,s[y].v))).map(({x,y})=>[x,y])
}
function choosePlan(s,fixed,rng){
 const enabled=id=>s[id].m!=='any'
 if(s.mode!=='Guided'||!enabled('mechanic'))return null
 if(fixed.mechanic)return fixed.mechanic
 const eligible=ideas.filter(o=>!s.mechanic.ex.includes(o.n))
 let best=-Infinity,plan
 for(const idea of eligible){
   let score=rng()*3-(s.mechanic.v===idea.n?8:0)
   for(const [id,value] of Object.entries(fixed)){
     const wants=idea.pref[id]
     if(wants)score+=[wants].flat().includes(value.n)?(id==='main'?18:7):(['weapon','main','unique'].includes(id)?-9:-2)
     if(id==='base'&&!wants&&idea.pref.asc)score+=[idea.pref.asc].flat().some(a=>owners.get(a)===value.n)?4:-2
   }
   if(score>best){best=score;plan=idea}
 }
 return plan
}
const order=['base','asc','weapon','main','mechanic','second','off','buff','unique','passive','keystone','critical','defence','damage','ailment','restriction','support','notable','budget','trade','buttons','goal']
const preference=(plan,id)=>[plan?.pref[id]||[]].flat()
function weight(id,o,assigned,plan,s){
 let score=o.n===s[id].v? -1.2:0
 if(plan){
   if(id==='mechanic'&&o===plan)score+=25
   if(preference(plan,id).includes(o.n))score+=20
   if(id==='base'&&preference(plan,'asc').some(a=>owners.get(a)===o.n))score+=16
 }
 if(s.mode==='Corrupted')return score
 if(id==='unique'&&skillIds.some(k=>assigned[k]?.grant===o.n))score+=18
 if(id==='passive'&&skillIds.some(k=>assigned[k]?.via===o.n))score+=18
 if(id==='main'&&o.damage)score+=1
 if(id==='mechanic'&&s.mode==='Unbound'){
   if(preference(o,'main').includes(assigned.main?.n))score+=1.25
   if(preference(o,'weapon').includes(assigned.weapon?.n))score+=1.05
   if(preference(o,'asc').includes(assigned.asc?.n))score+=.6
 }
 if(assigned.weapon&&['main','second'].includes(id)){
   const w=assigned.weapon.n
   if(o.w.length&&o.w.length<=3)score+=id==='main'?4:1
   if(id==='main'&&o.w.length===1&&o.w[0]===w)score+=2
   if(w==='Sceptre'&&o.kind==='Minion')score+=3
   if(['Wand','Staff'].includes(w)&&o.kind==='Spell')score+=2
   if(w==='Unarmed'&&o.w.includes('Quarterstaff'))score+=3
 }
 if(s.mode==='Guided'&&assigned.main){
   const t=assigned.main.tags
   if(id==='damage'&&t.includes(o.n))score+=4
   if(id==='ailment'&&t.includes(({Bleeding:'Physical',Freeze:'Cold',Chill:'Cold',Poison:'Chaos',Shock:'Lightning',Electrocute:'Lightning',Ignite:'Fire'})[o.n]))score+=3
   if(['support','notable','buff','unique'].includes(id)&&t.split(', ').some(tag=>tag.length>3&&o.d?.toLowerCase().includes(tag.toLowerCase())))score+=1.2
 }
 return score
}
export function solve(s,{only=null,rng=Math.random,repair=null}={}){
 const out=structuredClone(s), fixed={}, pool={}, todo=[]
 for(const id of order){
   const f=s[id]
   if(f.m==='any'){out[id].v='';continue}
   if(f.m==='lock'||(only&&!only.includes(id)&&f.v)){fixed[id]=get(id,f.v);continue}
   pool[id]=allowed(id,f)
   if(!pool[id].length)return {error:'No options left for '+F[id].label+'. Include an option or switch it to Any.',id}
   todo.push(id)
 }
 const guided=choosePlan(s,fixed,rng), wild=s.mode==='Corrupted'
 const assigned={...fixed}
 const fits=(id,v)=>wild||pairs[id].every(([other,check])=>!assigned[other]||check(v,assigned[other]))
 for(const id in fixed)if(!fits(id,fixed[id])){
   const bad=pairs[id].find(([k,fn])=>fixed[k]&&!fn(fixed[id],fixed[k]))
   return {id,error:display(fixed[id].n)+' conflicts with '+display(fixed[bad[0]].n)+'. Change either selection or set it to Any.'}
 }
 let steps=0,blocked=todo[0]
 // Sort constrained fields first. Forward check neighbours to avoid fruitless branches.
 const priorities=id=>Object.keys(fixed).some(k=>pairs[id].some(([x])=>x===k))?1:0
 const domains={}
 for(const id of todo){
   domains[id]=pool[id].filter(o=>fits(id,o))
   if(!domains[id].length)return {id,error:'No matching '+F[id].label.toLowerCase()+'. Check filters, locks and exclusions, or set this field to Any.'}
 }
 const indices=new Map(todo.map((id,i)=>[id,i]))
 todo.sort((a,b)=>((domains[a].length===1?-100:0)-priorities(a)*2+indices.get(a))-((domains[b].length===1?-100:0)-priorities(b)*2+indices.get(b)))
 function visit(i){
   if(i===todo.length)return true
   const id=todo[i], opts=domains[id].filter(o=>fits(id,o))
   if(!opts.length){blocked=id;return false}
   const scored=opts.map(o=>[o,weight(id,o,assigned,guided,s)+rng()*2+
     (s[id].v!==o.n?0:repair&&repair!==id?100:only?.length===1||repair===id?-80:0)])
   scored.sort((a,b)=>b[1]-a[1])
   for(const [candidate] of scored){
     if(++steps>6000)return false
     assigned[id]=candidate
     let ok=true
     if(!wild)for(const [next] of pairs[id]){
       if(assigned[next]||!domains[next])continue
       if(!domains[next].some(o=>fits(next,o))){blocked=next;ok=false;break}
     }
     if(ok&&visit(i+1))return true
     delete assigned[id]
   }
   return false
 }
 if(!visit(0))return {id:blocked,error:'Could not fit '+F[blocked].label.toLowerCase()+' into this roll. Relax a lock or widen its pool.'}
 for(const [id,o] of Object.entries(assigned))out[id].v=o.n
 return {state:out}
}
export function change(s,id,m,v='',ex=s[id].ex){
 const next=structuredClone(s)
 next[id]={...s[id],m,v:m==='any'?'':v||s[id].v,ex:[...ex]}
 if(m==='lock'&&!next[id].v)return {error:'Pick a value first.',id}
 if(m==='any')return {state:next}
 const need=m==='roll'?[id]:[]
 const direct=solve(next,{only:need})
 if(direct.state&&(m==='lock'||direct.state[id].v!==s[id].v||s.mode==='Corrupted'))return direct
 // Only repair other enabled fields if a neighbouring requirement changes.
 const affected=new Set(need)
 const walk=k=>{for(const [other] of pairs[k])if(!affected.has(other)&&next[other].m==='roll'){affected.add(other);walk(other)}}
 walk(id)
 if(affected.size>need.length){
   const repaired=solve(next,{only:[...affected],repair:id})
   if(repaired.state&&(!direct.state||repaired.state[id].v!==s[id].v)){
     for(const key of affected){
       if(key===id)continue
       const old=repaired.state[key].v
       repaired.state[key].v=s[key].v
       if(conflicts(repaired.state).length)repaired.state[key].v=old
     }
     return repaired
   }
 }
 return direct
}
