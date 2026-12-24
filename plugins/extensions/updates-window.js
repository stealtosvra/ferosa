/* Updates & Socials (Menu): write store updates and connect the social accounts, in a window of the admin.
   The GitHub token is only kept in memory and forgotten after 15 minutes without use. */
window.ferosaUpdates=function(){
 if(document.getElementById('updOv')){openOv('#updOv');return}
 const ov=document.createElement('div');ov.className='overlay';ov.id='updOv';
 const names={facebook:'Facebook Page',instagram:'Instagram',x:'X'};
 const fields={META_VERSION:'Meta API version (vXX.X)',META_PAGE_TOKEN:'Facebook Page access token',FB_PAGE_ID:'Facebook Page ID',IG_ACCOUNT_ID:'Linked Instagram professional account ID',X_API_KEY:'API key',X_API_SECRET:'API secret',X_ACCESS_TOKEN:'Access token',X_ACCESS_SECRET:'Access token secret'};
 const variables=['META_VERSION','FB_PAGE_ID','IG_ACCOUNT_ID','UPDATE_CHANNELS'],keys=Object.keys(fields).filter(k=>!variables.includes(k));
 const group=(title,channels,ids)=>`<fieldset class="addrbox"><legend>${title}</legend>${channels.map(id=>`<label class="chk"><input type="checkbox" data-n="enable_${id}"> Enable ${names[id]}</label>`).join('')}${ids.map(k=>`<label class="f">${fields[k]} <input autocomplete="off" type="${keys.includes(k)?'password':'text'}" data-n="${k}"></label>`).join('')}</fieldset>`;
 ov.innerHTML=`<style>#updOv .modal{max-width:760px}#updOv .f{margin-top:12px}#updOv .addrbox{margin-top:14px}#updOv .chk{margin-right:16px}#updOv details{border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:0 0 14px}#updOv summary{cursor:pointer;font-weight:600}#updOv .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px}#updOv [data-n=say]{min-height:20px;font-weight:600;color:var(--accent)}</style>
 <div class="modal"><header><h2>📰 Updates &amp; Socials</h2><button class="x" data-close aria-label="Close">×</button></header>
 <div class="acct-tabs"><button type="button" class="on" data-n="postsTab">📰 Store Updates</button><button type="button" data-n="socialTab">🔗 Social Accounts</button></div>
 <div class="content"><p role="status" data-n="say"></p>
 <details data-n="auth"><summary>GitHub Access</summary><p class="hint">Use a fine-grained token for stealtosvra/ferosa with Actions, Variables and Secrets read/write. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Create a token ↗</a></p>
  <label class="f">GitHub access token <input type="password" autocomplete="off" data-n="token"></label><div class="row"><button type="button" class="btn" data-n="loadSettings">Load Settings</button></div>
  <label class="f">Publishing token <input type="password" autocomplete="off" data-n="UPDATES_PUSH_TOKEN" placeholder="Leave blank to keep the saved one"></label><p class="hint">Needed once: a separate token with Contents read/write for the same repository.</p><button type="button" class="btn" data-n="saveAccess">Save Publishing Token</button></details>
 <div data-n="writer"><label class="f">Choose an update <select data-n="article"><option value="">New update</option></select></label><label class="f">Headline <input data-n="title" maxlength="150"></label><label class="f">Message <textarea data-n="body" rows="7" maxlength="12000"></textarea></label><label class="f">Photo address <input data-n="image" type="url" placeholder="https://"></label>
  <fieldset class="addrbox" data-n="share"><legend>Share to connected accounts</legend>${Object.entries(names).map(([id,n])=>`<label class="chk"><input type="checkbox" disabled data-n="${id}"> ${n}</label>`).join('')}<p class="hint">Instagram needs a public JPEG. X shares the headline and link.</p></fieldset>
  <div class="row"><button type="button" class="btn primary" data-n="publish">Publish Update</button><a href="/updates/" target="_blank" rel="noopener">View blog ↗</a><a href="https://github.com/stealtosvra/ferosa/actions/workflows/updates.yml" target="_blank" rel="noopener">Publishing history ↗</a></div></div>
 <div data-n="accounts" hidden><p class="hint">Load settings before editing. Saved access tokens stay hidden; blank fields keep what is saved.</p>${group('Facebook &amp; Instagram',['facebook','instagram'],Object.keys(fields).slice(0,4))}${group('X',['x'],keys.filter(k=>k.startsWith('X_')))}<div class="row"><button type="button" class="btn primary" data-n="save">Save Social Accounts</button></div></div>
 </div></div>`;
 document.body.append(ov);
 const $n=n=>ov.querySelector(`[data-n="${n}"]`),say=t=>$n('say').textContent=t;
 ov.addEventListener('mousedown',e=>{if(e.target===ov)closeOv('#updOv')});ov.querySelector('[data-close]').onclick=()=>closeOv('#updOv');
 let loaded=false,stored=new Set(),known=new Set(),posts=[],token='',idle;
 const tab=social=>{$n('writer').hidden=social;$n('accounts').hidden=!social;$n('postsTab').classList.toggle('on',!social);$n('socialTab').classList.toggle('on',social);if(social&&!loaded)$n('auth').open=true};
 $n('postsTab').onclick=()=>tab(false);$n('socialTab').onclick=()=>tab(true);
 async function api(path,method='GET',body){
  const key=$n('token').value.trim()||token;if(!key){$n('auth').open=true;throw Error('Enter GitHub access first.')}
  const res=await fetch('https://api.github.com/repos/stealtosvra/ferosa/actions/'+path,{method,redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/vnd.github+json'},body:body?JSON.stringify(body):undefined});
  if(!res.ok)throw Error(res.status===401?'GitHub token rejected.':res.status===403||res.status===404?'Check GitHub access for '+path.split('/')[0]+'.':'GitHub could not save this request ('+res.status+').');
  return res.status===204?{}:res.json();
 }
 const task=(n,fn)=>{$n(n).onclick=async()=>{say('Working…');$n(n).disabled=true;try{await fn()}catch(e){say(e.message)}finally{$n(n).disabled=false}}};
 $n('article').onchange=()=>{const p=posts.find(p=>p.id===$n('article').value);for(const f of ['title','body','image'])$n(f).value=p?.[f]||'';$n('share').hidden=!!p;$n('publish').hidden=false;$n('publish').textContent=p?'Save Changes':'Publish Update';say(p?'Edits update the blog only.':'')};
 fetch('/updates/posts.json',{cache:'no-store'}).then(r=>r.json()).then(d=>{posts=d;for(const p of posts)$n('article').add(new Option(p.title,p.id))}).catch(()=>say('Unable to load existing updates.'));
 const forget=()=>{loaded=false;token='';ov.querySelectorAll('input[type=password]').forEach(i=>i.value='');$n('token').placeholder='';$n('auth').open=true};
 const used=()=>{clearTimeout(idle);idle=setTimeout(()=>{if(token||$n('token').value){forget();say('Access cleared after 15 minutes without use.')}},900000)};
 for(const n of ['keydown','pointerdown','input'])ov.addEventListener(n,used);
 $n('token').oninput=()=>{loaded=false;token=''};
 async function load(){
  const [vars,secrets]=await Promise.all([api('variables?per_page=100'),api('secrets?per_page=100')]),values=Object.fromEntries(vars.variables.map(v=>[v.name,v.value]));
  known=new Set(Object.keys(values));stored=new Set(secrets.secrets.map(v=>v.name));
  for(const k of variables.slice(0,3))$n(k).value=values[k]||'';
  for(const k of [...keys,'UPDATES_PUSH_TOKEN'])$n(k).placeholder=stored.has(k)?'Saved · enter to replace':'Not set';
  for(const id of Object.keys(names)){const on=(values.UPDATE_CHANNELS||'').toLowerCase().split(/[, ]+/).includes(id);$n('enable_'+id).checked=$n(id).checked=on;$n(id).disabled=!on}
  token=$n('token').value.trim()||token;$n('token').value='';$n('token').placeholder='Connected';loaded=true;$n('auth').open=!stored.has('UPDATES_PUSH_TOKEN');say('Settings loaded.');
 }
 const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('Could not load the encryption helper.'));document.head.append(s)});
 async function saveKeys(ids){
  const pending=ids.filter(k=>$n(k).value.trim());if(!pending.length)return;
  if(!window.sodium){await script('/updates/vendor/libsodium.js');await script('/updates/vendor/libsodium-wrappers.js')}
  const key=await api('secrets/public-key'),sodium=window.sodium;await sodium.ready;const fmt=sodium.base64_variants.ORIGINAL;
  for(const k of pending){
   const encrypted_value=sodium.to_base64(sodium.crypto_box_seal(sodium.from_string($n(k).value.trim()),sodium.from_base64(key.key,fmt)),fmt);
   await api('secrets/'+k,'PUT',{encrypted_value,key_id:key.key_id});$n(k).value='';stored.add(k);$n(k).placeholder='Saved · enter to replace';
  }
 }
 task('loadSettings',load);
 task('saveAccess',async()=>{if(!$n('UPDATES_PUSH_TOKEN').value.trim())throw Error('Enter a publishing token.');await saveKeys(['UPDATES_PUSH_TOKEN']);say('Publishing token saved.')});
 task('save',async()=>{
  if(!loaded){$n('auth').open=true;throw Error('Load settings first.')}
  const enabled=Object.keys(names).filter(id=>$n('enable_'+id).checked);
  for(const id of enabled)for(const k of id==='x'?keys.filter(k=>k.startsWith('X_')):['META_VERSION','META_PAGE_TOKEN',id==='facebook'?'FB_PAGE_ID':'IG_ACCOUNT_ID'])if(!$n(k).value.trim()&&!stored.has(k))throw Error('Enter '+fields[k]+'.');
  await saveKeys(keys);
  for(const name of variables){const value=name==='UPDATE_CHANNELS'?enabled.join(',')||'none':$n(name).value.trim();if(!value)continue;await api(known.has(name)?'variables/'+name:'variables',known.has(name)?'PATCH':'POST',{name,value});known.add(name)}
  await load();say('Social settings saved.');
 });
 task('publish',async()=>{
  const inputs={};for(const n of ['article','title','body','image'])inputs[n]=$n(n).value.trim();
  if(!inputs.title||!inputs.body)throw Error('Enter a headline and message.');
  if(inputs.image&&!inputs.image.startsWith('https://'))throw Error('Use a photo address that starts with https.');
  if(!loaded){$n('auth').open=true;throw Error('Load GitHub settings before publishing.')}
  if(!stored.has('UPDATES_PUSH_TOKEN'))throw Error('Save the publishing token first.');
  for(const id of Object.keys(names))inputs[id]=String(!inputs.article&&$n(id).checked);
  if(inputs.instagram==='true'&&!inputs.image)throw Error('Add a JPEG or uncheck Instagram.');
  await api('workflows/updates.yml/dispatches','POST',{ref:'main',inputs});
  say('Queued. See publishing history for completion.');$n('publish').hidden=true;
 });
 for(const n of ['article','title','body','image'])$n(n).addEventListener('input',()=>$n('publish').hidden=false);
 requestAnimationFrame(()=>openOv('#updOv'));   // a frame later, so it fades in like the others
};
