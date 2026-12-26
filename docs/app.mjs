import {groups,fields,F,values,get,start,conflicts,solve,change,encode,decode,display,modes,valid,linkCode,readLink,skillIds,sources,sourceOf,ALL,DAMAGE,accepts,allowed,filterOf,setFilter} from './engine.mjs?v=2'
import {icon} from './icons.mjs'
const $=sel=>document.querySelector(sel), $$=sel=>[...document.querySelectorAll(sel)]
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(act,t,cl='',extra='')=>'<button data-act="'+act+'" class="'+cl+'" '+extra+'>'+t+'</button>'
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem('greg.orb.'+key))??def}catch{return def}}
let storageWarned=false
function save(key,v){try{localStorage.setItem('greg.orb.'+key,JSON.stringify(v))}catch{if(!storageWarned){storageWarned=true;toast('Local storage unavailable. Copy a link to keep this build.')}}}
const readList=k=>{const r=read(k,[]);return Array.isArray(r)?r.filter(c=>decode(c)).slice(0,40):[]}
const hash=()=>location.hash.startsWith('#build=')?readLink(location.hash.slice(7)):null
const shared=hash()
let state=shared||decode(read('last',''))||start(), recent=readList('recent'), saved=readList('saved')
let view=shared?'result':'options',past=[],timer,activeGroup=new Set([0]),pickerId
const dialog=$('dialog'),body=$('#dialogBody')
$$('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
function toast(msg,bad=false){
 const node=$('.toast')
 ;(dialog.open?dialog:document.body).append(node)
 node.hidden=false;node.classList.toggle('bad',bad);node.textContent=msg
 clearTimeout(timer);timer=setTimeout(()=>node.hidden=true,bad?5400:2600)
}
function show(title,html){
 $('#dialogTitle').textContent=title;body.innerHTML=html;body.scrollTop=0
 if(!dialog.open)dialog.showModal()
}
function close(){if(dialog.open)dialog.close();$('.toast').hidden=true}
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)close()}})
const modesRow=$('.modes')
modesRow.innerHTML=Object.keys(modes).map(m=>btn('mode',m,'','data-mode="'+m+'"')).join('')
const humans={roll:'Roll',lock:'Lock',any:'Any'}
function paintSlots(old){
 const frag=groups.map((g,i)=>{
  const list=fields.filter(f=>f.group===i), count=list.filter(({id})=>state[id].m!=='any').length
  const rows=list.map(({id,label,icon:symbol,pool})=>{
    const {m,v,ex,filter}=state[id],highlight=old&&old[id].v!==v
    const value=esc(display(v||'Anything'))
    return '<div class="slot '+m+(highlight?' changed':'')+'" data-field="'+id+'">'+
      btn('pick',icon(symbol)+'<span><small>'+label+(ex.length||filter?' · '+allowed(id,state[id]).length+'/'+pool.length:'')+'</small><strong>'+value+'</strong></span>'+icon('down'),'pick','aria-label="Choose '+label+': '+value+'"')+
      '<div class="switch" aria-label="'+label+' mode" role="group">'+
      ['roll','lock','any'].map(op=>{
        const hint=op==='roll'?(m==='roll'?'Reroll ':'Roll ')+label:op==='lock'?(m==='lock'?'Unlock ':v?'Lock ':'Choose and lock ')+label:'Leave '+label+' open'
        return btn(op,icon(op==='roll'?'dice':op),'tool','aria-label="'+hint+'" title="'+hint+'" aria-pressed="'+(m===op)+'"')
      }).join('')+'</div></div>'
  }).join('')
  const open=activeGroup.has(i)
  return (i?btn('toggle',icon(['','gem','tree','flag'][i])+'<span>'+g+'</span>'+(count?'<em>'+count+'</em>':'')+icon('down'),'group','aria-expanded="'+open+'" data-group="'+i+'" aria-controls="g'+i+'"'):'')+
    '<div id="g'+i+'" '+(open?'':'hidden')+'>'+rows+'</div>'
 }).join('')
 $('#slots').innerHTML=frag
}
const nameFor=s=>{
 const v=values(s)
 if(!Object.keys(v).length)return 'An open fate'
 const nouns={Bow:'Archer',Crossbow:'Arbalist',Dagger:'Knife',Spear:'Lancer',Staff:'Magus',Sceptre:'Shepherd',Wand:'Spellbinder',Quarterstaff:'Pilgrim','One Hand Sword':'Duelist','Two Hand Sword':'Blade','One Hand Mace':'Warden','Two Hand Mace':'Breaker',Talisman:'Shifter',Unarmed:'Fist'}
 const titles={Infernalist:'Infernal',Lich:'Undying',Stormweaver:'Stormbound',Assassin:'Silent',Infiltrator:'Veiled',Invoker:'Awakened',Oracle:'Fated',Shaman:'Primal',Titan:'Mountain',Warbringer:'Iron',Knight:'Sworn',Amazon:'Wild',Deadeye:'Hawkeye',Pathfinder:'Wandering','Blood Mage':'Crimson','Martial Artist':'Disciplined',Witchhunter:'Ruthless',Chronomancer:'Timeless',Tactician:'Siege',Ritualist:'Hollow','Acolyte of Chayula':'Dreaming','Master at Arms':'Argent','Disciple of Varashta':'Desert','Smith of Kitava':'Forged','Gemling Legionnaire':'Prismatic','Spirit Walker':'Spectral'}
 const more=['Obsidian','Ashen','Gilded','Lost','Waking','Fallen','Shrouded','Sunless','Emerald','Ancient']
 const adjective=titles[v.asc]||more[Object.values(v).join('').split('').reduce((a,c)=>a+c.charCodeAt(0),0)%more.length]
 return 'The '+adjective+' '+(nouns[v.weapon]||v.base||'Exile')
}
const skillSource=o=>o.asc?'Ascendancy · '+o.asc+' · '+o.via:o.grant?'Unique · '+o.grant:'Skill gem'
const requirement=o=>o?.asc&&o?.via?o.asc+' ('+o.via+')':o?.grant
const noteFor=(id,v)=>{
 const o=get(id,v)
 return [requirement(o)?'Granted by '+requirement(o)+'.':'',o?.d].filter(Boolean).join(' ')
}
function result(){
 const v=values(state), keys=Object.keys(v)
 const list=fields.filter(f=>v[f.id]&&f.id!=='mechanic').map(f=>{
   const {id,label}=f,info=!!noteFor(id,v[id])
   const inside='<span>'+icon(f.icon)+label+'</span><strong>'+esc(display(v[id]))+'</strong>'
   return info?btn('detail',inside,'pair detail','data-key="'+id+'" aria-label="Read about '+esc(v[id])+'"'):'<div class="pair">'+inside+'</div>'
 }).join('')
 const prompt=v.mechanic?get('mechanic',v.mechanic):null
 const issues=conflicts(state)
 const extras=skillIds.filter(id=>requirement(get(id,v[id]))).map(id=>esc(get(id,v[id]).skill||v[id])+' comes from '+esc(requirement(get(id,v[id])))+'.')
 if(v.weapon==='Unarmed'&&['main','second'].some(k=>get(k,v[k])?.w.includes('Quarterstaff')))extras.push('For unarmed quarterstaff skills, check Hollow Palm Technique.')
 const mismatch=prompt&&['weapon','asc','main'].some(key=>v[key]&&prompt.pref[key]&&![prompt.pref[key]].flat().includes(v[key]))
 const msg=issues.map(([a,b])=>esc(display(v[a]))+' conflicts with '+esc(display(v[b]))+'.').join(' ')
 $('#build').innerHTML='<div class="buildname"><div class="name">'+esc(nameFor(state))+'</div><div class="orn"><b></b>◆<b></b></div></div>'+
 (keys.length?'':'<p class="empty">Every choice is open. Tap a die in Build options or choose a value to lock it in.</p>')+list+
 (msg?'<div class="warn">'+msg+'</div>':'')+(extras.length?'<p class="extra">'+extras.join(' ')+'</p>':'')+
 (prompt?'<div class="inspiration"><div class="promptLabel">'+icon('orbit')+ (mismatch?'Mechanic · example route':'Mechanic')+'</div><h3>'+esc(prompt.n)+'</h3><p>'+esc(prompt.d)+'</p></div>':
  v.main?'<div class="inspiration"><div class="promptLabel">'+icon('gem')+'Skill notes</div><h3>'+esc(v.main)+'</h3><p>'+esc(get('main',v.main).d)+'</p></div>':'')+
 (keys.length?'<p class="free">'+icon('any')+'All other choices are yours.</p>':'')
 const b=$('[data-act=save]'),on=saved.includes(encode(state))
 b.setAttribute('aria-pressed',on);b.title=on?'Remove from saved builds':'Save build';b.setAttribute('aria-label',b.title)
}
function paint(old){
 const n=fields.filter(f=>state[f.id].m==='roll').length,k=fields.filter(f=>state[f.id].m==='lock').length
 $('#stats').textContent=n+' to roll  ·  '+k+' locked'
 $$('[data-act=roll]:not(.tool)').forEach(b=>b.disabled=n===0);$('#undo').disabled=!past.length
 $$('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===state.mode))
 $('#modeInfo').textContent=modes[state.mode]
 document.body.dataset.mode=state.mode
 paintSlots(old);result();setView(view)
}
function setView(x){
 view=x;document.querySelector('main').dataset.view=x
 $$('.mobileTabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===x))
}
function storeState(){
 save('last',encode(state))
 if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function commit(next,{record=false,roll=false,focus}={}){
 if(!valid(next))return toast('Could not apply this selection.',true)
 const old=state,code=encode(next)
 if(encode(old)!==code){past.push(old);if(past.length>60)past.shift()}
 else if(roll)toast('Only one matching outcome. Try widening a pool.')
 if(record){recent=[code,...recent.filter(c=>c!==code)].slice(0,30);save('recent',recent)}
 state=next;storeState();if(roll)view='result'
 paint(old)
 if(focus)$(focus)?.focus({preventScroll:true})
 if(roll){
   const art=$('.art');art.classList.remove('rolling');void art.offsetWidth;art.classList.add('rolling')
   $('#build').setAttribute('aria-live','polite')
 }
}
function apply(r,options){
 if(r.error){toast(r.error,true);return false}
 close();commit(r.state,options);return true
}
function copyText(){
 const v=values(state),p=v.mechanic?get('mechanic',v.mechanic):null
 return [nameFor(state)+' · PoE 2',...fields.filter(f=>v[f.id]).map(f=>{const o=get(f.id,v[f.id]);return f.label+' — '+display(o.skill||o.n)+(requirement(o)?' · '+requirement(o):'')}),...(p?['','Idea: '+p.d]:[]),'','All other choices are yours.'].join('\n')
}
async function copy(str,note){
 try{await navigator.clipboard.writeText(str);toast(note)}
 catch{show('Copy manually','<textarea id="manual" readonly rows="7">'+esc(str)+'</textarea>');$('#manual').select()}
}
const shareURL=()=>location.origin+location.pathname+'#build='+linkCode(state)
function share(){
 show('Share build','<section class="pad"><h3>'+esc(nameFor(state))+'</h3><p>This link keeps the current results, filters, locks, exclusions and roll mode. Friends can reroll their own copy.</p><input aria-label="Build link" id="link" value="'+esc(shareURL())+'" readonly><div class="inline">'+btn('link',icon('link')+'Copy link','solid')+btn('copy',icon('copy')+'Copy text','outline')+'</div></section>')
 $('#link').addEventListener('focus',e=>e.target.select())
}
function showList(type='recent'){
 const arr=type==='recent'?recent:saved
 const tabs='<div class="inline tabs">'+['recent','saved'].map(t=>btn('history',t==='recent'?'Recent rolls':'Saved builds','','data-type="'+t+'" aria-pressed="'+(t===type)+'"')).join('')+'</div>'
 show('History',tabs+'<div class="list">'+(arr.map((code,i)=>{
   const s=decode(code)
   return btn('load','<span><strong>'+esc(nameFor(s))+'</strong><small>'+esc(Object.values(values(s)).map(display).join(' · ')||'All choices open')+'</small></span>','item','data-type="'+type+'" data-index="'+i+'"')
 }).join('')||'<p class="empty">'+(type==='recent'?'Your last 30 rolls will appear here.':'Use the bookmark on a build to keep it here.')+'</p>')+'</div><div class="modalFoot">Stored in this browser.</div>')
}
let excluded,editMode,filter,skillMask
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,"'")
const isSkill=()=>skillIds.includes(pickerId)
const draft=()=>setFilter({...state[pickerId],ex:[...excluded]},skillMask)
const skillHeader=()=>'<section class="skillFilters" aria-label="Skill filters">'+
 '<div class="sourceBar" role="group" aria-label="Skill source">'+
 [[ALL,'All'],[sources.Gem,'Gems'],[sources.Ascendancy,'Ascendancy'],[sources.Unique,'Uniques']].map(([bits,label])=>btn('source',label,'','data-bits="'+bits+'"')).join('')+
 '</div><div class="damageRow">'+btn('damageOnly','<span class="tick">'+icon('check')+'</span>Damaging skills only')+
 '<span id="shown" aria-live="polite"></span></div></section>'
function showPick(id){
 pickerId=id;excluded=new Set(state[id].ex);editMode=false;filter='';skillMask=filterOf(state[id])
 show(F[id].label,'<div class="inline tabs">'+btn('chooseTab',icon('lock')+'Pick & lock')+btn('excludeTab',icon('sliders')+'Roll pool')+'</div>'+
 (isSkill()?skillHeader():'')+'<div class="search">'+icon('search')+'<input type="search" placeholder="'+(isSkill()?'Search skills or sources…':'Search '+esc(F[id].label.toLowerCase())+'…')+'" aria-label="Search options" id="find"></div><div id="poolTools"></div><div id="pool" class="list"></div><div class="modalFoot" id="poolBottom"></div>')
 $('#find').oninput=e=>{filter=norm(e.target.value.trim());renderPool()}
 renderPool();if(matchMedia('(pointer:fine)').matches)$('#find').focus()
}
const poolMatches=()=>F[pickerId].pool.filter(o=>(!isSkill()||accepts(o,skillMask))&&(!filter||norm([o.n,display(o.n),o.tags,o.kind,o.asc,o.via,o.grant,o.parent,o.w?.join(' '),o.d].join(' ')).includes(filter)))
function poolCount(){
 const f=state[pickerId],total=F[pickerId].pool.length
 const remaining=allowed(pickerId,draft()).length
 const edited=skillMask!==filterOf(f)
 const keep=f.m==='lock'&&(excluded.has(f.v)||(isSkill()&&!accepts(get(pickerId,f.v),skillMask)))
 const msg=remaining+' of '+total+' in pool'+(keep?' · Lock kept':'')
 $('#poolBottom').innerHTML=editMode?'<span>'+msg+'</span>'+btn('poolSave','Apply pool','solid'):
   edited?btn('clearField','Anything','outline')+btn('poolSave','Apply filters','solid'):
   '<span>'+(isSkill()?msg:'Select a value to lock it.')+'</span>'+btn('clearField',icon('any')+'Anything','outline')
}
function renderPool(){
 const id=pickerId,list=poolMatches(),root=$('#pool')
 $('[data-act=chooseTab]').setAttribute('aria-pressed',!editMode)
 $('[data-act=excludeTab]').setAttribute('aria-pressed',editMode)
 if(isSkill()){
   list.sort((a,b)=>a.n.localeCompare(b.n,'en'))
   const selected=skillMask&ALL
   for(const b of $$('.sourceBar button')){
     const bits=+b.dataset.bits
     b.setAttribute('aria-pressed',selected===ALL?bits===ALL:!!(selected&bits)&&bits!==ALL)
   }
   $('[data-act=damageOnly]').setAttribute('aria-pressed',!!(skillMask&DAMAGE))
   $('#shown').textContent=list.length+' '+(list.length===1?'skill':'skills')
 }
 const scope=filter||skillMask!==ALL?'matches':'all'
 $('#poolTools').innerHTML=editMode?'<div class="inline filterButtons">'+btn('include','Include '+scope)+btn('exclude','Exclude '+scope)+'</div>':''
 root.innerHTML=list.map(o=>{
   const i=F[id].pool.indexOf(o),attributes=' data-index="'+i+'"'
   const info=[o.w?.length&&o.w.length<=3?o.w.map(x=>x==='None'?'Unarmed':display(x)).join(' / '):'',o.d].filter(Boolean).join(' · ')
   const checked=editMode?!excluded.has(o.n):state[id].v===o.n
   const from=isSkill()?'<small class="sourceInfo">'+esc(skillSource(o))+(o.damage?' · Damage':'')+'</small>':''
   return btn(editMode?'excludeItem':'choose','<span><strong>'+esc(display(o.skill||o.n))+'</strong>'+from+(info?'<small>'+esc(info)+'</small>':'')+'</span>'+icon('check'),'item',attributes+' aria-pressed="'+checked+'"')
 }).join('')||'<p class="empty">No matches. Try a different search'+(isSkill()?' or widen the filters':'')+'.</p>'
 root.scrollTop=0;poolCount()
}
function savePool(){
 const k=pickerId,f=draft()
 if(!allowed(k,f).length)return toast('No skills or options left. Include a match or widen your filters.',true)
 const next={...state,[k]:f}
 if(f.m==='roll'&&(excluded.has(f.v)||(isSkill()&&!accepts(get(k,f.v),skillMask))))return apply(change(next,k,'roll'))
 close();commit(next)
 if(f.m==='any')toast('Pool saved. Tap the die when you want to roll this field.')
 if(f.m==='lock'&&isSkill())toast('Lock kept. Your filters apply when you roll.')
}
function bulk(){
 show('Edit all choices','<div class="list">'+[
 ['open','Set all to Any','Clear the challenge and keep your filters and exclusions.'],
 ['all','Roll all unlocked','Enable every open choice and roll. Keep your locks.'],
 ['freeze','Lock the current build','Keep all rolled values and leave open slots alone.'],
 ['unlock','Unlock all','Keep current values until the next roll.'],
 ['example','Reset to example','Restore the starter roll and clear filters and exclusions.']
 ].map(([op,t,h])=>btn('set','<span><strong>'+t+'</strong><small>'+h+'</small></span>','item','data-op="'+op+'"')).join('')+'</div>')
}
function bulkChange(op){
 if(op==='example'){close();return commit(start())}
 const s=structuredClone(state)
 for(const {id} of fields){
  const f=s[id]
  if(op==='open'){f.m='any';f.v=''}
  if(op==='all'&&f.m!=='lock')f.m='roll'
  if(op==='freeze'&&f.v)f.m='lock'
  if(op==='unlock'&&f.m==='lock'){f.m='roll';if(!f.filter)f.ex=f.ex.filter(v=>v!==f.v)}
 }
 if(op==='unlock'&&!valid(s))return apply(solve(s))
 if(op==='all')return apply(solve(s),{record:true,roll:true})
 close();commit(s)
}
function tip(id){
 const v=state[id].v,o=get(id,v)
 show(display(v),'<section class="pad"><div class="promptLabel">'+esc(o.tags||F[id].label)+'</div><p>'+esc(noteFor(id,v))+'</p>'+btn('pick','Change selection','outline','data-field="'+id+'"')+'</section>')
}
function help(){
 show('How it works','<section class="pad guide"><p>Start with the example or use <b>Edit all → Set all to Any</b> for a blank slate. Expand the groups for more choices.</p>'+
 '<h3>'+icon('dice')+' Roll</h3><p>Tap a die to roll one field. Roll build changes all dice together. Related unlocked fields may adjust to keep the combination possible.</p>'+
 '<h3>'+icon('lock')+' Lock</h3><p>Tap a value to pick and lock it. Tap the lock to keep a rolled value. Tap again to unlock. Under Roll pool you can include or exclude individual options.</p>'+
 '<h3>'+icon('any')+' Any</h3><p>Skip this choice completely. The requirements of your other choices still apply.</p>'+
 '<h3>Skill filters</h3><p>Tap a skill field and choose one or more sources. All restores every source. Damaging skills only includes hits, damage over time, damaging summons and built-in effects. Pure buffs and triggers that need another socketed skill are excluded.</p>'+
 '<p>Pick a skill to lock it or apply filters for future rolls. Filters are separate for each field and keep existing locks. Search narrows the list on screen. Use Roll pool to exclude individual choices.</p>'+
 '<h3>Roll modes</h3>'+Object.entries(modes).map(([k,t])=>'<p><b>'+k+'</b> · '+t+'</p>').join('')+
 '<p>Mechanic notes are suggestions. Try Guided for connected ideas. Use the bookmark to save favourites or Share build to send a challenge.</p></section>')
}
function info(){
 show('About the data','<section class="pad"><h3>Path of Exile 2 · 1.0</h3><p>This fan tool generates challenges. Damage tags include conditional effects and use the 1.0 data with hand-checked exceptions. The basic checks cover class, ascendancy, item grants, weapon families, selected equipment rules and main support tags. They assume one weapon set and standard equipment rules. Tree exceptions, skill availability, full synergies, prices and DPS are not simulated.</p><p>The catalogue includes '+F.main.pool.length+' main skill options, '+F.support.pool.length+' support options, '+F.unique.pool.length+' uniques and '+F.mechanic.pool.length+' hand-written mechanic ideas. This is a snapshot and may omit special grants or later changes.</p><p>Game data © Grinding Gear Games. Unofficial and unaffiliated. Data derived from <a href="https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/tree/faa9f4320f54276b69c5deafcae220f9be78c65c" target="_blank" rel="noopener">Path of Building Community</a> via Exile Architect. Supplementary skill details from <a href="https://poe2db.tw/us/" target="_blank" rel="noopener">PoE2DB</a>. <a href="data-license.txt" target="_blank" rel="noopener">Data licence</a> · <a href="assets/Cinzel-OFL.txt" target="_blank" rel="noopener">Cinzel licence</a></p><p>Rolls and favourites stay in this browser. A shared link includes your selections and exclusions.</p></section>')
}
const quick=$('.quick')
if('IntersectionObserver' in window){
 new IntersectionObserver(entries=>{quick.hidden=entries[0].isIntersecting||entries[0].boundingClientRect.top>0}).observe($('#roll'))
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return
 const {act,mode,group,op,index,type,key}=b.dataset,id=b.closest('[data-field]')?.dataset.field
 if(b.dataset.view){setView(b.dataset.view);return}
 if(act==='close')return close()
 if(act==='help')return help()
 if(act==='info')return info()
 if(act==='bulk')return bulk()
 if(act==='set')return bulkChange(op)
 if(act==='detail')return tip(key)
 if(act==='toggle'){
   const g=+group;activeGroup.has(g)?activeGroup.delete(g):activeGroup.add(g)
   $('#g'+g).hidden=!activeGroup.has(g);b.setAttribute('aria-expanded',activeGroup.has(g));return
 }
 if(act==='mode'){
   if(mode===state.mode)return
   const s={...state,mode}
   if(mode!=='Corrupted'&&conflicts(s).length)return apply(solve(s))
   return commit(s)
 }
 if(act==='save'){
   const c=encode(state),on=saved.includes(c)
   saved=on?saved.filter(x=>x!==c):[c,...saved].slice(0,40)
   save('saved',saved);result();toast(on?'Removed from saved builds.':'Saved to History.');return
 }
 if(act==='history')return showList(type)
 if(act==='load'){const s=decode((type==='saved'?saved:recent)[+index]);if(s){close();view='result';commit(s)}return}
 if(act==='share')return share()
 if(act==='copy')return copy(copyText(),'Build copied.')
 if(act==='link')return copy(shareURL(),'Link copied.')
 if(act==='undo'&&past.length){const old=state;state=past.pop();storeState();paint(old);return}
 if(act==='roll'&&!id){
   const done=apply(solve(state),{record:true,roll:true})
   if(done&&matchMedia('(max-width:735px)').matches&&window.scrollY>200) $('.mobileTabs').scrollIntoView({block:'start'})
   return
 }
 if(act==='pick'||(act==='lock'&&!state[id].v))return showPick(id)
 if(id&&Object.hasOwn(humans,act)){
   const f=state[id],focus='[data-field="'+id+'"] [data-act="'+act+'"]'
   if(act==='lock'&&f.m==='lock'&&f.filter&&(f.ex.includes(f.v)||!accepts(get(id,f.v),f.filter)))return apply(change(state,id,'roll'),{focus})
   if(act==='lock'&&f.m==='lock')return commit({...state,[id]:{...f,m:'roll',ex:f.ex.filter(v=>v!==f.v)}},{focus})
   return apply(change(state,id,act),{focus})
 }
 if(act==='chooseTab'||act==='excludeTab'){editMode=act==='excludeTab';renderPool();return}
 if(act==='source'){
   const bits=+b.dataset.bits,current=skillMask&ALL
   const selected=bits===ALL?ALL:current===ALL?bits:(current^bits)||ALL
   skillMask=(skillMask&DAMAGE)|selected;renderPool();return
 }
 if(act==='damageOnly'){skillMask^=DAMAGE;renderPool();return}
 if(act==='clearField'){
   const slot=setFilter(state[pickerId],skillMask)
   const keep=allowed(pickerId,slot).length?slot:state[pickerId]
   return apply(change({...state,[pickerId]:keep},pickerId,'any'))
 }
 if(act==='choose'){
   const name=F[pickerId].pool[index].n
   const f=setFilter(state[pickerId],skillMask)
   if(isSkill()&&!allowed(pickerId,f).length)return apply(change(state,pickerId,'lock',name))
   return apply(change({...state,[pickerId]:f},pickerId,'lock',name))
 }
 if(act==='excludeItem'){
   const v=F[pickerId].pool[index].n
   excluded.has(v)?excluded.delete(v):excluded.add(v)
   b.setAttribute('aria-pressed',!excluded.has(v));poolCount();return
 }
 if(act==='include'||act==='exclude'){for(const o of poolMatches())act==='include'?excluded.delete(o.n):excluded.add(o.n);renderPool();return}
 if(act==='poolSave')return savePool()
})
window.addEventListener('hashchange',()=>{const s=hash();if(s){state=s;view='result';paint()}else if(location.hash)toast('This build link could not be read.',true)})
paint()
if(!shared&&location.hash)toast('This build link could not be read.',true)
