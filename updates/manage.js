ferosaOwner(()=>{
if(window.top!==window.self){document.body.replaceChildren();throw Error('Open directly')}

const $=id=>document.getElementById(id),say=text=>$('statusLine').textContent=text
const sys=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'
let theme=sys
try{const pref=JSON.parse(localStorage.getItem('shell-theme'));if(pref?.sys===sys)theme=pref.t}catch{}
document.body.classList.toggle('dark',theme==='dark')
$('closeWin').onclick=()=>window.close()
function tab(social){$('writer').hidden=social;$('accounts').hidden=!social;$('postsTab').classList.toggle('active',!social);$('socialTab').classList.toggle('active',social);if(social&&!loaded)$('auth').open=true}
$('postsTab').onclick=()=>tab(false);$('socialTab').onclick=()=>tab(true)
const names={facebook:'Facebook Page',instagram:'Instagram',x:'X'}
const fields={META_VERSION:'Meta API version (vXX.X)',META_PAGE_TOKEN:'Facebook Page access token',FB_PAGE_ID:'Facebook Page ID',IG_ACCOUNT_ID:'Linked Instagram professional account ID',X_API_KEY:'API key',X_API_SECRET:'API secret',X_ACCESS_TOKEN:'Access token',X_ACCESS_SECRET:'Access token secret'}
const variables=['META_VERSION','FB_PAGE_ID','IG_ACCOUNT_ID','UPDATE_CHANNELS']
const keys=Object.keys(fields).filter(k=>!variables.includes(k))
let loaded=false,stored=new Set(),known=new Set(),posts=[]
for(const [id,name] of Object.entries(names))$('choices').insertAdjacentHTML('beforeend','<label><input type="checkbox" disabled id="'+id+'">'+name+'</label>')
for(const [title,channels,ids] of [['Facebook & Instagram',['facebook','instagram'],Object.keys(fields).slice(0,4)],['X',['x'],keys.filter(k=>k.startsWith('X_'))]]){
 const section=document.createElement('section')
 section.innerHTML='<h3>'+title+'</h3><p>'+channels.map(id=>'<label><input type="checkbox" id="enable_'+id+'"> Enable '+names[id]+'</label>').join(' &nbsp; ')+'</p>'+ids.map(k=>'<label>'+fields[k]+'<input autocomplete="off" type="'+(keys.includes(k)?'password':'text')+'" id="'+k+'"></label>').join('')
 $('settings').append(section)
}
let sessionToken='';
const api=async(path,method='GET',body)=>{
 const token=$('token').value.trim()||sessionToken;if(!token){$('auth').open=true;throw Error('Enter GitHub access first.')}
 const res=await fetch('https://api.github.com/repos/stealtosvra/ferosa/actions/'+path,{method,redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/vnd.github+json'},body:body?JSON.stringify(body):undefined})
 if(!res.ok)throw Error(res.status===401?'GitHub token rejected.':res.status===403||res.status===404?'Check GitHub access for '+path.split('/')[0]+'.':'GitHub could not save this request ('+res.status+').')
 return res.status===204?{}:res.json()
}
function task(id,fn){$(id).onclick=async()=>{say('Working…');$(id).disabled=true;try{await fn()}catch(e){say(e.message)}finally{$(id).disabled=false}}}
function selectPost(){
 const p=posts.find(p=>p.id===$('article').value)
 for(const field of ['title','body','image'])$(field).value=p?.[field]||''
 $('share').hidden=!!p;$('publish').textContent=p?'Save changes':'Publish update';say(p?'Edits update the blog only.':'')
}
$('article').onchange=selectPost
fetch('./posts.json',{cache:'no-store'}).then(r=>r.json()).then(data=>{posts=data;for(const p of posts)$('article').add(new Option(p.title,p.id))}).catch(()=>say('Unable to load existing updates.'))
function clearSession(){loaded=false;sessionToken='';for(const field of document.querySelectorAll('input[type=password]'))field.value='';$('token').placeholder='GitHub access token';$('auth').open=true}
$('token').oninput=()=>{loaded=false;sessionToken=''}
window.addEventListener('pagehide',clearSession)
let idleTimer
function resetIdle(){clearTimeout(idleTimer);idleTimer=setTimeout(()=>{clearSession();say('Access cleared after 15 minutes of inactivity.')},900000)}
for(const name of ['keydown','pointerdown','input'])document.addEventListener(name,resetIdle)
resetIdle()
async function load(){
 const [vars,secrets]=await Promise.all([api('variables?per_page=100'),api('secrets?per_page=100')])
 const values=Object.fromEntries(vars.variables.map(v=>[v.name,v.value]))
 known=new Set(Object.keys(values));stored=new Set(secrets.secrets.map(v=>v.name))
 for(const k of variables.slice(0,3))$(k).value=values[k]||''
 for(const k of [...keys,'UPDATES_PUSH_TOKEN'])$(k).placeholder=stored.has(k)?'Saved • enter to replace':'Not set'
 for(const id of Object.keys(names)){
 const on=(values.UPDATE_CHANNELS||'').toLowerCase().split(/[, ]+/).includes(id)
 $('enable_'+id).checked=$(id).checked=on;$(id).disabled=!on
 }
 sessionToken=$('token').value.trim()||sessionToken;$('token').value='';$('token').placeholder='Connected for this session';loaded=true;$('auth').open=!stored.has('UPDATES_PUSH_TOKEN');say('Settings loaded.')
}
task('loadSettings',load)
async function saveKeys(ids){
 const pending=ids.filter(k=>$(k).value.trim());if(!pending.length)return
 const key=await api('secrets/public-key')
 const sodium=window.sodium
 await sodium.ready
 const fmt=sodium.base64_variants.ORIGINAL
 for(const k of pending){
 const encrypted_value=sodium.to_base64(sodium.crypto_box_seal(sodium.from_string($(k).value.trim()),sodium.from_base64(key.key,fmt)),fmt)
 await api('secrets/'+k,'PUT',{encrypted_value,key_id:key.key_id});$(k).value='';stored.add(k);$(k).placeholder='Saved • enter to replace'
 }
}
task('saveAccess',async()=>{if(!$('UPDATES_PUSH_TOKEN').value.trim())throw Error('Enter a publishing token.');await saveKeys(['UPDATES_PUSH_TOKEN']);say('Publishing token saved.')})
task('save',async()=>{
 if(!loaded){$('auth').open=true;throw Error('Load settings first.')}
 const enabled=Object.keys(names).filter(id=>$('enable_'+id).checked)
 for(const id of enabled){
 const needed=id==='x'?keys.filter(k=>k.startsWith('X_')):['META_VERSION','META_PAGE_TOKEN',id==='facebook'?'FB_PAGE_ID':'IG_ACCOUNT_ID']
 for(const k of needed)if(!$(k).value.trim()&&!stored.has(k))throw Error('Enter '+fields[k]+'.')
 }
 await saveKeys(keys)
 for(const name of variables){
 const value=name==='UPDATE_CHANNELS'?enabled.join(',')||'none':$(name).value.trim()
 if(!value)continue
 await api(known.has(name)?'variables/'+name:'variables',known.has(name)?'PATCH':'POST',{name,value});known.add(name)
 }
 await load();say('Social settings saved.')
})
task('publish',async()=>{
 const inputs={};for(const id of ['article','title','body','image'])inputs[id]=$(id).value.trim()
 if(!inputs.title||!inputs.body)throw Error('Enter a headline and message.')
 if(inputs.image&&!inputs.image.startsWith('https://'))throw Error('Use an HTTPS photo URL.')
 if(!loaded){$('auth').open=true;throw Error('Load GitHub settings before publishing.')}
 if(!stored.has('UPDATES_PUSH_TOKEN'))throw Error('Save the publishing token first.')
 for(const id of Object.keys(names))inputs[id]=String(!inputs.article&&$(id).checked)
 if(inputs.instagram==='true'&&!inputs.image)throw Error('Add a JPEG or uncheck Instagram.')
 await api('workflows/updates.yml/dispatches','POST',{ref:'main',inputs})
 say('Queued. See publishing history for completion.');$('publish').hidden=true
})
for(const id of ['article','title','body','image'])$(id).addEventListener('input',()=>$('publish').hidden=false)

})