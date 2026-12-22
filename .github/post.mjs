import fs from 'node:fs'
import crypto from 'node:crypto'
import {setTimeout as sleep} from 'node:timers/promises'
const env=process.env, edit=process.argv[2]==='write'?JSON.parse(env.ENTRY).article?.trim():'', id=edit||env.GITHUB_RUN_ID, base='https://ferosah.com/updates/'
const file='updates/posts.json', posts=JSON.parse(fs.readFileSync(file))
let post=posts.find(p=>p.id===id)
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function write(){
 if(edit&&(!/^\d+$/.test(edit)||!post))throw Error('Unknown article')
 if(post&&!edit)return
 const data=JSON.parse(env.ENTRY), title=data.title.trim(), body=data.body.trim().replaceAll('\\n','\n'), image=(data.image||'').trim()
 const channels=edit?[]:(env.CHANNELS||'').toLowerCase().split(/[, ]+/).filter(c=>['facebook','instagram','x'].includes(c)&&data[c]===true)
 if(!title||!body||title.length>150||body.length>12000)throw Error('Use a headline up to 150 characters and text up to 12000.')
 if(image&&new URL(image).protocol!=='https:')throw Error('Use HTTPS for the photo.')
 if(channels.includes('instagram')&&!image)throw Error('Add a public JPEG or uncheck Instagram.')
 if(edit)Object.assign(post,{title,body,image,updated:new Date().toISOString()})
 else {post={id,title,body,image,channels:[...new Set(channels)],date:new Date().toISOString()};posts.unshift(post)}
 fs.writeFileSync(file,JSON.stringify(posts,null,2)+'\n')
 const url=base+id+'.html'
 const html=fs.readFileSync('updates/index.html','utf8')
 .replace(/<!--blog-head-->[\s\S]*?<!--\/blog-head-->/,()=>`<title>${escape(title)} | Ferosah</title><link rel="canonical" href="${url}"><meta name="description" content="${escape(body.slice(0,160))}"><script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@type":"BlogPosting",headline:title,url,datePublished:post.date,dateModified:post.updated||post.date,image:image||undefined,isPartOf:{"@type":"Blog",url:base},author:{"@type":"Organization",name:"Ferosa the Beads Lady"}}).replaceAll('<','\\u003c')}</script><meta property="og:title" content="${escape(title)}"><meta property="og:url" content="${url}"><meta property="og:type" content="article"><meta property="og:description" content="${escape(body.slice(0,180))}">${image?'<meta property="og:image" content="'+escape(image)+'">':''}`)
 .replace(/<main>[\s\S]*?<\/script>/,()=>`<main><a href="./">← All updates</a><article><time>${new Date(post.date).toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'America/Port_of_Spain'})}</time><h2>${escape(title)}</h2>${image?'<img alt="" src="'+escape(image)+'">':''}<p>${escape(body)}</p></article></main>`)
 fs.writeFileSync('updates/'+id+'.html',html)
}
const enc=s=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())
async function send(url,headers,body){
 const r=await fetch(url,{method:'POST',headers,body,signal:AbortSignal.timeout(30000),redirect:'error'})
 const result=await r.json()
 if(!r.ok||result.error)throw Error('Provider response '+r.status+' code '+(result.error?.code||'unknown'))
 return result
}
function requireKeys(...names){if(names.some(k=>!env[k]))throw Error('Missing account settings')}
function meta(path,fields){
 requireKeys('META_TOKEN','VERSION')
 if(!/^v\d+\.\d+$/.test(env.VERSION)||!/^\d+\/[a-z_]+$/.test(path))throw Error('Check account ID and version')
 return send('https://graph.facebook.com/'+env.VERSION+'/'+path,{Authorization:'Bearer '+env.META_TOKEN},new URLSearchParams(fields))
}
async function tweet(text){
 requireKeys('X_KEY','X_SECRET','X_TOKEN','X_TOKEN_SECRET')
 const url='https://api.x.com/2/tweets'
 const oauth={oauth_consumer_key:env.X_KEY,oauth_token:env.X_TOKEN,oauth_nonce:crypto.randomUUID(),oauth_timestamp:String(Math.floor(Date.now()/1000)),oauth_signature_method:'HMAC-SHA1',oauth_version:'1.0'}
 const params=Object.keys(oauth).sort().map(k=>k+'='+enc(oauth[k])).join('&')
 oauth.oauth_signature=crypto.createHmac('sha1',enc(env.X_SECRET)+'&'+enc(env.X_TOKEN_SECRET)).update('POST&'+enc(url)+'&'+enc(params)).digest('base64')
 const Authorization='OAuth '+Object.entries(oauth).map(([k,v])=>k+'="'+enc(v)+'"').join(', ')
 return (await send(url,{Authorization,'Content-Type':'application/json'},JSON.stringify({text}))).data
}
async function share(){
 if(!post.channels.length){console.log('Website only');return}
 if(Number(env.GITHUB_RUN_ATTEMPT)>1)throw Error('Automatic resend blocked to avoid duplicate posts. Check provider accounts.')
 const url=base+id+'.html', message=post.title+'\n\n'+post.body
 for(let i=0;i<60;i++){
 const r=await fetch(url,{signal:AbortSignal.timeout(6000)}).catch(()=>null)
 if(r?.ok&&(await r.text()).includes('content="'+url+'"'))break
 if(i===59)throw Error('Article not live. Social sharing skipped.')
 await sleep(8000)
 }
 for(const c of post.channels){
 try{
 let result
 if(c==='facebook')result=await meta(env.PAGE+'/feed',{message,link:url})
 if(c==='instagram'){
 const caption=Array.from(message).slice(0,2000).join('')+'\n\n'+url
 const container=await meta(env.IG+'/media',{image_url:post.image,caption})
 if(!/^\d+$/.test(container.id))throw Error('Photo rejected')
 for(let i=0;i<12;i++){
 await sleep(5000)
 const status=await (await fetch('https://graph.facebook.com/'+env.VERSION+'/'+container.id+'?fields=status_code',{redirect:'error',headers:{Authorization:'Bearer '+env.META_TOKEN},signal:AbortSignal.timeout(15000)})).json()
 if(status.status_code==='FINISHED')break
 if(i===11||['ERROR','EXPIRED'].includes(status.status_code))throw Error('Photo processing failed')
 }
 result=await meta(env.IG+'/media_publish',{creation_id:container.id})
 }
 if(c==='x')result=await tweet(Array.from(post.title).slice(0,120).join('')+'\n'+url)
 if(!result?.id)throw Error('No confirmation')
 console.log(c,'published',result.id)
 }catch(e){console.error(c,'Publishing failed. Check account settings and provider status.');process.exitCode=1}
 }
}
if(process.argv[2]==='write')write()
else if(process.argv[2]==='share')await share()
