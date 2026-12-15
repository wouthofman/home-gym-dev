/* Explicit file-only migration; no legacy storage or network access. */
const LegacyMigration=(()=>{
const counts=[3,4,3,3,3,3,3,2,2,2], cats=[1,2,1,1,1,3,3,5,5,5];
const copy=x=>JSON.parse(JSON.stringify(x));
function plan(source,state,canonical){
 if(!source||!Array.isArray(source.history)||!source.current)throw Error('Expected a V3.0.2 full JSON backup.');
 const validate=(t,saved)=>{if(!t||!Number.isSafeInteger(t.id)||t.id<0||!Number.isFinite(t.elapsed)||t.elapsed<0||(saved&&(!Number.isFinite(t.saved)||!Number.isFinite(new Date(t.saved).getTime())))||!Array.isArray(t.sets)||t.sets.length!==10||!t.sets.every((a,i)=>Array.isArray(a)&&a.length===counts[i]&&a.every(v=>v&&typeof v.kg==='string'&&typeof v.reps==='string'&&typeof v.done==='boolean')))throw Error('Invalid legacy training structure. No data imported.');};
 validate(source.current,false);source.history.forEach(t=>validate(t,true));
 const next=copy(state), seen=new Map(), report={added:0,duplicates:0,sets:0,template:false};
 for(const t of source.history){const old=seen.get(t.id);if(old&&JSON.stringify(old)!==JSON.stringify(t))throw Error('Conflicting legacy training IDs.');seen.set(t.id,t);}
 for(let i=0;i<10;i++){let e=next.exercises.find(e=>e.id==='e'+i),c=canonical.exercises[i];if(!e||e.deleted||e.name!==c.name||e.type!==c.type||!e.cats.includes(cats[i]))throw Error('Original exercise mapping changed: '+c.name);}
 for(const t of seen.values()){
 const id='legacy-v302-'+t.id, old=next.history.find(w=>w.id===id);
 if(old){if(JSON.stringify(old.legacySource)!==JSON.stringify(t))throw Error('Conflicting previously imported training: '+t.id);report.duplicates++;continue;}
 const items=t.sets.map((a,i)=>({id:id+'-e'+i,eid:'e'+i,cat:cats[i],count:a.length,note:'',exercise:copy(canonical.exercises[i]),skip:false,sets:a.map(v=>({w:v.kg,r:v.reps,done:v.done}))}));
 next.history.push({id,name:'Upper Body',items,order:[1,2,3,5],tid:null,date:new Date(t.saved).toISOString(),elapsed:t.elapsed,start:null,restEnd:null,note:'',legacySource:copy(t)});report.added++;report.sets+=t.sets.flat().filter(v=>v.done).length;
 }
 next.history.sort((a,b)=>new Date(a.date)-new Date(b.date));
 if(!next.templates.some(t=>t.id==='legacy-v302-template')&&!next.legacyTemplateCreated){next.templates.push({id:'legacy-v302-template',name:'Upper Body',fav:false,order:[1,2,3,5],items:counts.map((count,i)=>({id:'legacy-template-e'+i,eid:'e'+i,cat:cats[i],count,note:''}))});report.template=true;}
 next.legacyTemplateCreated=true;
 // Archive the entire source, including unsaved current session, without promoting it to history.
 next.legacyArchives=next.legacyArchives||[];if(!next.legacyArchives.some(a=>JSON.stringify(a)===JSON.stringify(source)))next.legacyArchives.push(copy(source));
 return {next,report};
}
return {plan};})();
if(typeof module!=='undefined')module.exports=LegacyMigration;
