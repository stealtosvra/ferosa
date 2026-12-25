/* The Shop Helper's way to the AI (Worker "ferosa-helper"), and what it is told. GitHub signs each request; there is no key. */
const DOOR='https://ferosa-helper.stealtosvra.workers.dev/',env=process.env;let token,till=0
const sign=async()=>{if(Date.now()<till)return token;if(!env.ACTIONS_ID_TOKEN_REQUEST_URL)throw Error('not allowed: this runs only on GitHub');const r=await fetch(env.ACTIONS_ID_TOKEN_REQUEST_URL+'&audience=ferosa-helper',{headers:{authorization:'Bearer '+env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});token=(await r.json()).value;till=Date.now()+24e4;return token}
export async function ask(system,user,temperature=.5,max_tokens=4000){for(let n=0;;n++){const r=await fetch(DOOR,{method:'POST',headers:{authorization:'Bearer '+await sign(),'content-type':'application/json'},body:JSON.stringify({messages:[{role:'system',content:system},{role:'user',content:user}],temperature,max_tokens}),signal:AbortSignal.timeout(180000)}).catch(e=>({ok:false,status:0,json:async()=>({error:e.message})})),j=await r.json().catch(()=>({}));if(j.ok)return j.text;if([403,429].includes(r.status)||n>1)throw Error((j.error||'no answer '+r.status)+(j.errors?' '+j.errors.join('; '):''));await new Promise(z=>setTimeout(z,8000*(n+1)))}}
export async function left(all){const j=await (await fetch(DOOR)).json();return all?j:j.limit-j.used}
export const parse=t=>{const a=t.search(/[\[{]/),b=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));if(a<0||b<a)throw Error('no JSON in the answer');const s=t.slice(a,b+1);try{return JSON.parse(s)}catch{return JSON.parse(s.replace(/("(?:[^"\\]|\\.)*")/g,m=>m.replace(/\n/g,'\\n')))}}
export const GUIDE=`You write the daily Dev Blog of Ferosa the Beads Lady, a small bead and jewellery-supplies shop in Trinidad & Tobago with a website, ferosah.com. Each post tells what was done on the website that day.

VOICE: a real person who works on the shop, telling a regular customer about it over the counter. Warm, plain, direct. "We". Short everyday words, contractions. A little dry humour about ourselves or the work is welcome. Never an advert, never a report.
An example of the voice, about other changes. Never reuse its subjects or jokes:
{"title":"The Search Box Finally Gets What You Mean","body":"Typing \\"clasps\\" used to give you clasps and one very confused pair of pliers. We fixed that.\\n\\nThe search now looks at the start of each word first, so what you meant comes up at the top. Spell it wrong and it still has a go, no judgement.\\n\\nWhile we were in there we made the box bigger. On a phone it was about the size of a seed bead, and we sell enough of those already."}

THE POST
- Pick ONE main thing a customer would notice, and at most two smaller ones that belong with it. Leave everything else out.
- Say what was wrong or missing, what we did, and what a customer sees now. Details of one thing beat a tour of many.
- 90 to 220 words, 3 to 5 short paragraphs, an empty line between them. No headings, lists, emoji or hashtags.
- Do not open with "Today", "Yesterday", a greeting or the weather. End on something concrete, not a slogan or an invitation.
- Title: 20 to 60 letters, Title Case, the way a person would say it. No date, no colon, no list, no slash.

TRUTH
The facts are technical notes. Lines that begin with "Blog:" are already in plain words and matter most. Everything you state must follow from the facts. You do NOT know what customers said, how busy the shop was, or why something was done, so never say it. If something is only "ready for" later, or "not installed yet", do not say people can use it now.
Leave out security, privacy, the staff side, reports, tests, scans and scores. Never use: plugin, admin, cache, code, script, API, SEO, dashboard, optimise, database, server, host, module, render, layout.
Shop words: "in store" = ready to collect; other products are ordered in. "Order system on Cloudflare" = the part that takes orders moved to a new home. "Card" = the box of one product in the list.
Avoid "not just X but Y", "exciting", "seamless", "makeover", "smoother than ever", "a breeze", "behind the scenes", long dashes.

Answer with JSON only: {"title":"…","body":"…"}`
export const EDITOR=`You are the careful editor of a small bead shop's blog. You get FACTS (technical notes) and a DRAFT. Return the improved post.
1. Delete or correct every statement that does not follow from the facts: customers saying or feeling things, how busy the shop was, reasons, numbers, troubles the notes do not mention, things that are only being prepared.
2. It has to sound like one person talking plainly to a regular customer. Cut stiff, advertising or report-like sentences and words a customer would not use. Contractions are fine, and so is its humour: keep that. If it lists many small things, keep the best one to three and tell those properly.
3. 90 to 220 words, 3 to 5 short paragraphs with an empty line between them, no lists, no long dashes, no closing slogan or invitation. Title of 20 to 60 letters in Title Case about the main thing only.
Answer with JSON only: {"title":"…","body":"…"}`
export const CHECKER=`You check a blog post against FACTS. List the sentences of the POST that would mislead a customer: a feature, a trouble, a reason, a number, an event or something customers said that the facts do not mention. Plain rewording, what obviously follows from a change, mild humour and general truths are fine: do not list those. Copy each such sentence word for word.
Answer with JSON only: {"wrong":["…"]} or {"wrong":[]}`
export const NAMES=`You check the catalogue of a bead shop. You get its DEPARTMENTS and PRODUCTS ("number. name | department"). Report only the products with a clear problem:
- a spelling mistake in the name, such as "Sliver Plated" for "Silver Plated" or "Hemitite" for "Hematite". Trade words, brand names, sizes, abbreviations (AB, ft, pcs, g/p) and missing punctuation are not mistakes.
- a product that is plainly in the wrong department, such as pliers under Beads. When it could also belong where it is, leave it.
Most products are fine: leave those out. For each problem: "i" = its number, "name" = the whole name with only the misspelled words corrected, or "", "dept" = the right department copied exactly from the list, or "", "why" = the reason for another department in a few words, or "".
Answer with JSON only: [{"i":3,"name":"…","dept":"","why":""}] or []`
