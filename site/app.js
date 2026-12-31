const $=s=>document.querySelector(s), main=$('main')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const samples=[['Jungle peekaboo','Drawing'],['A sky full of fish','Painting'],['Sunshine valley','Craft'],['A bunch of colour','Drawing']]
const categories=['Drawing','Painting','Craft'],topics=['Materials','Activities','Advice']
let data={},filter='All',timer
const link=(url,label=url,cls='')=>`<a href="#${url}" class="${cls}">${label}</a>`
const btn=(cmd,label,id=0,cls='soft')=>`<button type="button" data-cmd="${cmd}" data-id="${id}" class="${cls}">${label}</button>`
const options=(name,label,list)=>`<label>${label}<select name="${name}">${list.map(x=>'<option>'+x+'</option>').join('')}</select></label>`
const input=(name,label,max=65)=>`<label>${label}<input name="${name}" maxlength="${max}" required></label>`
const message='<label>Message<textarea name="body" maxlength="700" required placeholder="Keep it kind. Leave out names, locations and contact details."></textarea></label>'
const box=(name,label)=>`<label><input type="checkbox" name="${name}" required> ${label}</label>`
const form=(action,body,label)=>`<form data-action="${action}">${body}<button>${label}</button></form>`
const grid=items=>'<div class="grid">'+items.join('')+'</div>'
function notice(s){const el=$('output');el.textContent=s;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,5000)}
async function api(path,payload){
 const res=await fetch('/api/'+path,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{cache:'no-store'})
 if(!res.headers.get('content-type')?.includes('json'))throw Error('Server unavailable. Please try again.')
 const result=await res.json()
 if(!res.ok)throw Error(result.error)
 return result
}
async function refresh(next){
 data=await api('state')
 if(next&&location.hash!=='#'+next)location.hash=next
 else render()
}
function art(i){return `<div role="img" aria-label="${samples[i][0]}" class="sample s${i}"></div>`}
function card(r){
 const sample=typeof r==='number'
 const [title,topic]=sample?samples[r]:[r.title,r.topic]
 return link(sample?'Sample/'+r:'Read/'+r.id,(sample?art(r):`<img loading="lazy" alt="${esc(title)}" src="/api/image/${r.id}">`)+`<div class="pad"><small>${esc(topic)} · ${sample?'Studio example':r.featured?'★ Featured':esc(r.age)+' years'}</small><h3>${esc(title)}</h3>${sample?'':'♡ '+r.likes}</div>`,'card')
}
const report=r=>form('report','<input type="hidden" name="id" value="'+r.id+'">'+options('reason','Reason',['Personal information','Inappropriate content','Unkind language','Other concern']),'Send report')
function entry(r,review=false){
 const open=r.status==='approved'
 return `<article><small>${esc(r.topic||'Reply')} · ${r.mine?'Yours':r.age?'Ages '+esc(r.age):'Parent'} · ${esc(r.status)}</small>
 <h3>${esc(r.title)}</h3>${r.kind==='art'?'<img src="/api/image/'+r.id+'" alt="'+esc(r.title)+'">':''}<p>${esc(r.body)}</p>
 ${review?data.flags.filter(f=>f.pid===r.id).map(f=>'<p>Reported for '+esc(f.reason)+'</p>').join('')+btn('approve','Approve',r.id)+(r.kind==='art'?btn('feature','Approve & feature',r.id):'')+btn('reject','Reject',r.id,'danger'):
 (open&&r.kind==='art'?btn(r.liked?'unlike':'like',(r.liked?'♥':'♡')+' '+r.likes+' likes',r.id):'')+(r.mine?btn('remove','Delete',r.id,'danger'):open?'<details><summary>Report</summary>'+report(r)+'</details>':'')}</article>`
}
function render(){
 const {me,posts=[],children=[],users=[],flags=[]}=data
 let [page,arg]=location.hash.slice(1).split('/')
 page=page||'Gallery'
 const publicPages=['Gallery','Sample','Safety','Login','Register']
 if(!me&&!publicPages.includes(page))page='Login'
 const nav=me?['Gallery','Dashboard','Upload','Forum','Profile',...(me.admin?['Admin']:[])]:['Gallery','Login']
 $('nav').innerHTML=nav.map(n=>link(n,n==='Login'?'Sign in':n,n===page?'current':'')).join('')+(me?btn('logout','Sign out'):link('Register','Join as a parent','btn'))
 const visible=posts.filter(r=>r.status==='approved'),mine=posts.filter(r=>r.mine)
 let html=''
 if(page==='Gallery'){
 const pieces=visible.filter(r=>r.kind==='art').sort((a,b)=>b.featured-a.featured)
 html=`<div class="hero"><div><small>✦ &nbsp; THE FAMILY ART CLUB</small><h1>Little hands,<br><em>big ideas.</em></h1><p>A place for parents to share their children’s art, swap ideas and cheer each other on.</p>${link(me?'Upload':'Register',me?'+ Share artwork':'Join the club →','btn')}</div><div class="frame">${art(0)}</div></div>
 <div class="row"><h2>Art gallery</h2><div class="filters">${['All',...categories].map(x=>btn('filter',x,0,x===filter?'selected':'')).join('')}</div></div>`
 const matches=r=>filter==='All'||r===filter
 if(me)html+=pieces.some(r=>matches(r.topic))?grid(pieces.filter(r=>matches(r.topic)).map(card)):'<p>No approved family art in this view yet.</p>'
 else html+='<p>Explore our examples. Sign in to view approved family artwork.</p>'
 html+=grid(samples.map((s,i)=>matches(s[1])?card(i):''))+'<p>Studio examples are AI-generated illustrations for this project.</p>'
 }else if(page==='Sample'&&samples[arg] instanceof Array){
 html=link('Gallery','← Gallery')+'<h2>'+samples[arg][0]+'</h2>'+art(arg)+'<p>Studio example · Try creating your own version using '+['crayons','watercolours','cut paper','oil pastels'][arg]+'.</p>'
 }else if(['Register','Login'].includes(page)){
 const reg=page==='Register'
 html='<div class="auth"><h2>'+(reg?'Join Colourbud':'Welcome back')+'</h2>'+form(reg?'register':'login','<label>Parent email<input type="email" name="email" required maxlength="180"></label><label>Password · 12+ characters<input type="password" name="password" required minlength="12" maxlength="128"></label>'+(reg?box('adult','I am an adult parent or guardian and agree to the '+link('Safety','safety rules')+'.'):''),reg?'Create account':'Sign in')+link(reg?'Login':'Register',reg?'Already registered? Sign in':'Create a parent account')+'</div>'
 }else if(page==='Dashboard'){
 html='<h2>My studio</h2><div class="row">'+link('Profile',children.length+' artist profiles →')+link('Upload','Share artwork','btn')+'</div><h3>My submissions</h3>'+(mine.map(r=>entry(r)).join('')||'<p>Your artwork, posts and replies will appear here with their review status.</p>')
 }else if(page==='Profile'){
 html='<h2>Family profile</h2><p>'+esc(me.email)+'</p><p>Nicknames are private. Only the age group appears with approved artwork.</p>'+children.map(c=>'<article>'+esc(c.alias)+' · '+esc(c.age)+' '+btn('forget','Delete profile and art',c.id,'danger')+'</article>').join('')+form('child','<h3>Add an artist</h3>'+input('alias','Private nickname (no real names)',22)+options('age','Age group',['3–5','6–8','9–12','13–17']),'Save profile')
 }else if(page==='Upload'){
 html='<h2>Share artwork</h2>'+(children.length?form('art','<label>Artist<select name="child">'+children.map(c=>'<option value="'+c.id+'">'+esc(c.alias)+'</option>').join('')+'</select></label><label>Artwork only · JPG or PNG, up to 6 MB<input required name="file" type="file" accept="image/jpeg,image/png"></label><img id="preview" hidden>'+input('title','Artwork title')+options('topic','Category',categories)+message+box('permission','I have permission to share this artwork with members. It contains no faces, signatures, school details or contact information.'),'Submit for review'):link('Profile','Add an artist profile first →','btn'))
 }else if(page==='Forum'){
 html='<h2>Parent forum</h2><details><summary>Start a discussion</summary>'+form('thread',input('title','Discussion title')+options('topic','Topic',topics)+message,'Submit for review')+'</details>'+topics.map(t=>'<h3>'+t+'</h3>'+(visible.filter(r=>r.kind==='thread'&&r.topic===t).map(r=>link('Read/'+r.id,esc(r.title)+' →','panel')).join('')||'<p>No approved conversations yet.</p>')).join('')
 }else if(page==='Read'){
 const r=visible.find(x=>x.id===+arg)
 html=r?entry(r)+'<h3>Replies</h3>'+visible.filter(x=>x.parent===r.id).map(x=>entry(x)).join('')+form('comment','<input type="hidden" name="parent" value="'+r.id+'">'+message,'Submit for review'):'This item is unavailable.'
 }else if(page==='Admin'&&me?.admin){
 const queue=posts.filter(r=>['pending','held'].includes(r.status))
 const arts=posts.filter(r=>r.kind==='art')
 html='<h2>Moderation</h2><div class="panel">'+arts.length+' uploads · '+visible.filter(x=>x.kind==='thread').length+' discussions · '+users.filter(u=>!u.disabled&&u.seen>Date.now()-30*86400000).length+' parents signed in within 30 days · '+flags.length+' reports<br>'+arts.reduce((n,r)=>n+r.likes,0)+' likes · '+visible.filter(x=>x.kind==='comment').length+' approved replies · '+(posts.length?Math.round(100*(posts.length-queue.length)/posts.length)+'% reviewed':'No submissions')+'</div><p>Reject identifiers, faces, unsafe requests and unkind content. Review the image and text together.</p><h3>Review queue</h3>'+(queue.map(r=>entry(r,true)).join('')||'<p>Queue clear</p>')+'<details><summary>Review past decisions</summary>'+posts.filter(r=>!queue.includes(r)).map(r=>entry(r,true)).join('')+'</details><h3>Parent accounts</h3>'+users.map(u=>'<article>Parent #'+u.id+' '+btn(u.disabled?'restore':'suspend',u.disabled?'Restore':'Suspend',u.id)+'</article>').join('')
 }else if(page==='Safety'){
 html='<h2>Family safety</h2><p>Parents and guardians only. For this evaluation use invented nicknames and original practice art. Do not submit real children’s personal information, faces, addresses, schools, contact details or signatures.</p><p>Moderators review submissions before members can see them. Anyone who registers can become a member. Report concerns on an item to hide it for review. Never arrange private contact.</p><p>Delete your work from My studio. Removing an artist in Profile also removes their submissions. Moderators can suspend accounts. This student project cannot independently verify guardianship.</p>'
 }else html=link('Gallery','Return to gallery')
 main.className=page==='Gallery'?'':'narrow';main.innerHTML=html
 document.title=page+' · Colourbud'
}
window.onhashchange=()=>{render();scrollTo(0,0)}
refresh().catch(e=>{render();notice(e.message)})
