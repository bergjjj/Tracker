'use strict';
{
const $=i=>document.getElementById(i),MN='January February March April May June July August September October November December'.split(' ');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),usd=x=>'$'+Number(x||0).toLocaleString('en-US'),p2=x=>String(x).padStart(2,'0');
const key=s=>s.toLowerCase().replace(/['’‘`.]/g,'').replace(/\s*([/()-])\s*/g,'$1').replace(/\s+/g,' ').trim();
const add=(l,k)=>l.reduce((s,e)=>s+(e.k===k?e.a:0),0),pl=(n,w='entry',W='entries')=>n+' '+(n===1?w:W);
const real=(y,m,d)=>{const t=new Date(y,m-1,d);return y>1999&&y<2100&&t.getMonth()===m-1&&t.getDate()===d};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const KEY='cashtracker.entries.v1',DK='cashtracker.draft',BK='cashtracker.backup';

/* ---------- Storage: this phone only ---------- */
let all=[],broken=false;
const valid=e=>e&&typeof e.id==='string'&&Number.isInteger(e.a)&&e.a>=0&&(e.k==='in'||e.k==='out')&&typeof e.t==='string'&&real(e.y,e.m,e.d);
const order=()=>all.sort((a,b)=>a.y-b.y||a.m-b.m||a.d-b.d||a.s-b.s);
const load=()=>{broken=false;try{const r=localStorage.getItem(KEY);const v=r===null?[]:JSON.parse(r);if(!Array.isArray(v)||!v.every(valid))throw 0;all=v;order()}catch{all=[];broken=true}};
// Every change re-reads first, writes, then reads back to prove it was kept.
const commit=fn=>{load();if(broken)return false;const next=fn(all.slice()),s=JSON.stringify(next);
 try{localStorage.setItem(KEY,s);if(localStorage.getItem(KEY)!==s)throw 0}catch{load();return false}all=next;order();return true};
const meta=()=>{try{return JSON.parse(localStorage.getItem(BK))||{}}catch{return{}}};
const changed=n=>{const b=meta();b.n=(b.n||0)+n;try{localStorage.setItem(BK,JSON.stringify(b))}catch{}};

/* ---------- Screen ---------- */
let kind='out',edit=null,view='m',year=new Date().getFullYear(),openD=new Set(),openM=new Set([new Date().getMonth()+1]),pending=null;
const say=(m,bad,act)=>{const b=$('msg');b.className=bad?'bad':'';b.textContent=m;if(act){const x=document.createElement('button');x.type='button';x.textContent='Undo';x.onclick=act;b.append(x)}};
const press=(box,a,v)=>box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset[a]===v));
const FAIL='Not saved. This phone refused the change. Save a backup, then reopen the app.';

const dateOf=()=>{const v=$('dt').value.trim(),n=new Date();
 if(!v)return edit?null:{y:n.getFullYear(),m:n.getMonth()+1,d:n.getDate()};
 const x=v.match(/^(\d{1,2})\/(\d{1,2})$/);if(!x)return null;const m=+x[1],d=+x[2];
 let y=edit?edit.y:n.getFullYear();if(!edit&&new Date(y,m-1,d)-n>7*864e5)y--;
 return real(y,m,d)?{y,m,d}:null};
const hint=()=>{const n=new Date(),x=dateOf();$('dt').placeholder=p2(n.getMonth()+1)+'/'+p2(n.getDate());
 $('hint').textContent=edit?'':!$('dt').value?'Leave the date blank for today.':x&&x.y!==n.getFullYear()?'This will be saved in '+x.y+'.':'';
 $('cnt').textContent=$('t').value.length+' of 60'};
const row=e=>`<button type="button" class="e ${e.k==='in'?'c':''}" data-id="${esc(e.id)}"><span class="num">${p2(e.m)}/${p2(e.d)}</span><span>${esc(e.t)}${e.n?` <i>(${esc(e.n)})</i>`:''}</span><span class="num">${e.k==='in'?'+':''}${usd(e.a)}</span></button>`;

const draw=()=>{
 const n=new Date(),cy=n.getFullYear(),ys=[...new Set([cy,year,...all.map(e=>e.y)])].sort((a,b)=>b-a);
 $('year').innerHTML=ys.map(y=>`<option ${y===year?'selected':''}>${y}</option>`).join('');
 const L=all.filter(e=>e.y===year),lm=year===cy?n.getMonth()+1:(L.at(-1)?.m||12);
 $('ytd').textContent=usd(add(L,'out'));$('ytdl').textContent=year===cy?'spent year to date':'spent in '+year;
 $('mon').textContent=MN[lm-1]+' '+usd(add(L.filter(e=>e.m===lm),'out'));$('cin').textContent='Cash in '+usd(add(L,'in'));
 $('tools').hidden=view==='m';
 const b=meta();$('bst').textContent=!all.length?'Nothing to back up yet.':!b.at?'You have not saved a backup yet.':'Last backup '+new Date(b.at).toLocaleDateString('en-US')+'. '+(b.n?pl(b.n,'change','changes')+' since then.':'Nothing has changed since then.');
 $('nag').hidden=!(all.length&&(b.n||0)>=20);
 if(!L.length){$('sum').textContent='';$('list').innerHTML=`<p class="empty">No entries in ${year} yet. Your first one will appear here.</p>`;return}
 if(view==='m'){
  $('sum').textContent='Tap a month to see its entries. Tap an entry to change it.';
  let run=0;const ms=[];for(let m=1;m<=12;m++){const x=L.filter(e=>e.m===m);if(x.length){const o=add(x,'out');run+=o;ms.push({m,x,o,run})}}
  const mx=Math.max(1,...ms.map(r=>r.o));
  $('list').innerHTML=ms.reverse().map(r=>`<details data-m="${r.m}" ${openM.has(r.m)?'open':''}><summary><b>${MN[r.m-1]}</b><span class="num">${usd(r.o)}</span><small>Cash in ${usd(add(r.x,'in'))}</small><small>YTD ${usd(r.run)}</small><div class="bar" style="width:${r.o/mx*100}%"></div></summary>${r.x.slice().reverse().map(row).join('')}</details>`).join('');
 }else{
  const q=key($('q').value),H=L.filter(e=>key(e.t).includes(q)),g=new Map();
  H.forEach(e=>{const k=e.k+key(e.t);g.has(k)||g.set(k,{k,t:e.t,i:e.k,x:[]});g.get(k).x.push(e)});
  const G=[...g.values()].map(r=>({...r,o:add(r.x,r.i)})).sort((a,b)=>$('sort').value==='hi'&&b.o-a.o||key(a.t).localeCompare(key(b.t)));
  $('sum').textContent=`${pl(H.length)}: ${usd(add(H,'out'))} spent, ${usd(add(H,'in'))} cash in`;
  $('list').innerHTML=G.map(r=>`<details data-d="${esc(r.k)}" ${openD.has(r.k)?'open':''}><summary><b>${esc(r.t)}</b><span class="num">${r.i==='in'?'+':''}${usd(r.o)}</span><small>${pl(r.x.length)}${r.i==='in'?', cash in':''}</small></summary>${r.x.map(row).join('')}</details>`).join('')||'<p class="empty">Nothing matches that.</p>'}
};

/* ---------- Entry form ---------- */
const draft=()=>{try{edit?localStorage.removeItem(DK):localStorage.setItem(DK,JSON.stringify([kind,$('a').value,$('t').value,$('dt').value,$('n').value]))}catch{}};
const setEdit=e=>{edit=e;$('ed').hidden=!e;$('ft').textContent=e?'Change entry':'New entry';$('save').textContent=e?'Save changes':'Save';
 kind=e?e.k:'out';press($('kind'),'k',kind);$('a').value=e?e.a.toLocaleString('en-US'):'';$('t').value=e?e.t:'';$('dt').value=e?p2(e.m)+'/'+p2(e.d):'';$('n').value=e?e.n||'':'';$('sug').innerHTML='';hint();draft()};
$('f').onsubmit=ev=>{ev.preventDefault();
 const raw=$('a').value.replace(/,/g,''),t=$('t').value.replace(/\s+/g,' ').trim(),x=dateOf();
 if(!/^\d+$/.test(raw))return say('Enter a whole-dollar amount.',1),$('a').focus();
 if(!t)return say('Enter a description.',1),$('t').focus();
 if(!x)return say('Enter the date as MM/DD.',1),$('dt').focus();
 const was=edit,o={id:was?was.id:uid(),...x,a:+raw,k:kind,t,n:$('n').value.trim(),s:was?was.s:Date.now()};
 if(!commit(l=>was&&l.some(e=>e.id===o.id)?l.map(e=>e.id===o.id?o:e):[...l,o]))return say(FAIL,1);
 changed(1);if(year!==x.y)openM.clear();year=x.y;openM.add(x.m);setEdit(null);draw();document.activeElement?.blur();say(`Saved ${usd(o.a)}, ${t}, ${p2(x.m)}/${p2(x.d)}.`)};
$('del').onclick=()=>{const e=edit;if(!e)return;if(!commit(l=>l.filter(z=>z.id!==e.id)))return say(FAIL,1);changed(1);setEdit(null);draw();
 say('Deleted '+e.t+'.',0,()=>{if(commit(l=>l.some(z=>z.id===e.id)?l:[...l,e])){changed(1);draw();say('Restored.')}else say(FAIL,1)})};
$('cancel').onclick=()=>{setEdit(null);say('')};
$('kind').onclick=e=>{const k=e.target.dataset.k;if(k){kind=k;press($('kind'),'k',k);draft()}};
$('a').oninput=e=>{const v=e.target.value.split('.')[0].replace(/\D/g,'').slice(0,7);e.target.value=v?(+v).toLocaleString('en-US'):''};
$('dt').oninput=e=>{let v=e.target.value;if(e.inputType!=='deleteContentBackward'){if(!v.includes('/')){v=v.replace(/\D/g,'');if(v.length>=2)v=v.slice(0,2)+'/'+v.slice(2,4)}e.target.value=v}hint()};
$('t').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('dt').focus()}};
$('t').oninput=()=>{hint();const q=key($('t').value),s=new Map();if(q.length>1)for(const e of all.slice().reverse()){const k=key(e.t);if(k.includes(q)&&k!==q&&!s.has(k))s.set(k,e.t);if(s.size>2)break}
 $('sug').innerHTML=[...s.values()].map(x=>`<button type="button">${esc(x)}</button>`).join('')};
$('sug').onclick=e=>{if(e.target.tagName==='BUTTON'){$('t').value=e.target.textContent.slice(0,60);$('sug').innerHTML='';hint();draft();$('dt').focus()}};
$('f').addEventListener('input',draft);

/* ---------- Lists ---------- */
$('view').onclick=e=>{const v=e.target.dataset.v;if(v){view=v;press($('view'),'v',v);draw()}};
$('year').onchange=e=>{year=+e.target.value;openM.clear();openD.clear();draw()};
$('q').oninput=$('sort').onchange=draw;
$('list').addEventListener('toggle',e=>{const d=e.target;if(!d.isConnected)return;const[s,k]=d.dataset.m?[openM,+d.dataset.m]:[openD,d.dataset.d];d.open?s.add(k):s.delete(k)},true);
$('list').onclick=e=>{const b=e.target.closest('.e');if(!b)return;const x=all.find(z=>z.id===b.dataset.id);if(x){setEdit(x);say('');$('f').scrollIntoView({block:'start'})}};

/* ---------- Backup, restore, import: all done on the phone ---------- */
const note=(m,bad)=>{$('bmsg').className=bad?'bad':'';$('bmsg').textContent=m};
const q=s=>'"'+String(s).replace(/"/g,'""')+'"';
const csv=()=>'\uFEFF'+['Date,Type,Amount,Description,Note,Order,ID',...all.map(e=>[`${e.y}-${p2(e.m)}-${p2(e.d)}`,e.k==='in'?'Cash in':'Spent',e.a,q(e.t),q(e.n||''),e.s,e.id].join(','))].join('\r\n')+'\r\n';
const backup=async()=>{if(!all.length)return note('There is nothing to back up yet.',1);
 const n=new Date(),name=`cash-tracker-${n.getFullYear()}-${p2(n.getMonth()+1)}-${p2(n.getDate())}.csv`,f=new File([csv()],name,{type:'text/csv'}),c=all.length;
 try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});
  else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
  try{localStorage.setItem(BK,JSON.stringify({at:Date.now(),n:0}))}catch{}draw();note(`Backup of ${pl(c)} handed over. Check that it is in Files.`)}
 catch(e){e.name==='AbortError'?note('Backup cancelled.'):note('The backup could not be made: '+e.message,1)}};
$('bk').onclick=$('nagb').onclick=backup;

const readCsv=s=>{const R=[];let r=[],c='',Q=false;s=s.replace(/^\uFEFF/,'');for(let i=0;i<s.length;i++){const h=s[i];if(Q){if(h==='"'){if(s[i+1]==='"'){c+='"';i++}else Q=false}else c+=h}else if(h==='"')Q=true;else if(h===','){r.push(c);c=''}else if(h==='\n'){r.push(c);R.push(r);r=[];c=''}else if(h!=='\r')c+=h}if(c||r.length){r.push(c);R.push(r)}return R};
const preview=(list,skip,flags,bad)=>{pending=list;$('pv').hidden=false;
 const o=add(list,'out'),i=add(list,'in');
 $('pvt').textContent=list.length?`${pl(list.length)} ready to add: ${usd(o)} spent, ${usd(i)} cash in.`:'There is nothing new to add.';
 $('pvs').textContent=skip?pl(skip)+' already on this phone will be left alone.':'';
 $('pvl').innerHTML=[...bad.map(x=>'Could not read: '+x),...flags].map(x=>`<li>${esc(x)}</li>`).join('');
 $('pvo').hidden=!list.length;$('pv').scrollIntoView({block:'nearest'})};
$('rs').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;note('');
 try{const R=readCsv(await f.text());if(R[0]?.slice(0,5).join()!=='Date,Type,Amount,Description,Note')throw 0;
  const ids=new Set(all.map(x=>x.id)),L=[],bad=[];let skip=0;
  R.slice(1).forEach((r,i)=>{if(r.length<2)return;const[y,m,d]=r[0].split('-').map(Number),x={id:r[6]||uid(),y,m,d,a:/^\d+$/.test(r[2])?+r[2]:-1,k:r[1]==='Cash in'?'in':r[1]==='Spent'?'out':'',t:r[3]||'',n:r[4]||'',s:+r[5]||i};
   if(!valid(x))bad.push(r.join(', '));else if(ids.has(x.id))skip++;else{ids.add(x.id);L.push(x)}});
  preview(L,skip,[],bad)}catch{note('That file is not a Cash tracker backup.',1)}};

const parse=(txt,y)=>{const L=[],flags=[],bad=[];let m=0,d=0,i=0;const base=Date.now();
 for(const raw of txt.split(/\n/)){const l=raw.replace(/\u00a0/g,' ').trim();if(!l||/^cash\s+20\d\d$/i.test(l))continue;
  const h=l.match(/^([-–—−]?)\s*\$\s*([\d,]+)(\.\d+)?\s*(.*)$/);if(!h){bad.push(l);continue}
  let r=h[4];const a=+h[2].replace(/,/g,''),ds=[...r.matchAll(/(?<![\d/])(\d{1,2})\/(\d{1,2})\/?(?!\d)/g)].filter(x=>real(y,+x[1],+x[2])&&!/paid $/i.test(r.slice(0,x.index)));
  const u=ds.at(-1);if(u){m=+u[1];d=+u[2];r=r.slice(0,u.index)+' '+r.slice(u.index+u[0].length)}else if(!m){bad.push(l);continue}else flags.push(`No date, so ${p2(m)}/${p2(d)} was used: ${l}`);
  let n='';const w=r.match(/\(\$\s*(\d{1,4})(\.\d+)?\)/);if(w){n='$'+w[1];r=r.replace(w[0],' ')}
  r=r.replace(/\(\$?\s*$/,'').replace(/\s+/g,' ').trim();
  const atm=/^atm\b/i.test(r),k=h[1]||atm?'in':'out';
  if(atm&&!h[1])flags.push('No minus sign, but counted as cash in: '+l);if(h[1]&&!atm)flags.push('Minus sign, so counted as cash in: '+l);
  if(h[3]&&+h[3])flags.push('Cents dropped: '+l);if(r.length>60){flags.push('Description shortened to 60 characters: '+l);r=r.slice(0,60).trim()}
  if(!r){bad.push(l);continue}
  L.push({id:uid()+i,y,m,d,a,k,t:r,n,s:base+i++})}
 return{L,flags,bad}};
$('im').onclick=()=>{note('');const txt=$('paste').value;if(!txt.trim())return note('Paste your notes first.',1);
 const y=+$('iy').value;if(!Number.isInteger(y)||y<2000||y>2099)return note('Enter a four-digit year.',1);
 const P=parse(txt,y),sig=e=>[e.y,e.m,e.d,e.a,e.k,key(e.t),e.n||''].join('|'),have=new Map();all.forEach(e=>have.set(sig(e),(have.get(sig(e))||0)+1));let skip=0;
 const L=P.L.filter(e=>{const c=have.get(sig(e))||0;if(c){have.set(sig(e),c-1);skip++;return false}return true});preview(L,skip,P.flags,P.bad)};
$('paste').oninput=e=>{const x=e.target.value.match(/^\s*cash\s+(20\d\d)\b/i);if(x)$('iy').value=x[1]};
$('pvo').onclick=()=>{const L=pending;if(!L?.length)return;if(!commit(l=>{const ids=new Set(l.map(e=>e.id));return[...l,...L.filter(e=>!ids.has(e.id))]}))return note(FAIL,1);
 changed(L.length);pending=null;$('pv').hidden=true;$('paste').value='';year=L.at(-1).y;openM.clear();draw();note(`Added ${pl(L.length)}.`)};
$('pvn').onclick=()=>{pending=null;$('pv').hidden=true};
$('er').onclick=()=>{if($('erc').value.trim().toUpperCase()!=='ERASE')return note('Type ERASE in the box first.',1);
 try{localStorage.removeItem(KEY);localStorage.removeItem(BK);localStorage.removeItem(DK)}catch{return note(FAIL,1)}
 $('erc').value='';load();setEdit(null);pending=null;$('pv').hidden=true;year=new Date().getFullYear();draw();say('');note('Everything on this phone has been erased.')};

/* ---------- Start ---------- */
const ios='standalone'in navigator&&navigator.maxTouchPoints>1;
if(ios&&!navigator.standalone){$('app').hidden=true;$('install').hidden=false}
load();$('iy').value=new Date().getFullYear();
if(broken){$('app').inert=true;$('broken').hidden=false}
try{const v=JSON.parse(localStorage.getItem(DK));if(v){kind=v[0]==='in'?'in':'out';press($('kind'),'k',kind);['a','t','dt','n'].forEach((i,j)=>$(i).value=v[j+1]||'')}}catch{}
hint();draw();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!broken){load();hint();draw()}});
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('off').textContent='Ready to work without a connection.'}).catch(()=>{});
}
