const enc = new TextEncoder()
const hex = b => Array.from(new Uint8Array(b), n=>n.toString(16).padStart(2,'0')).join('')
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)))
const digest = async t=>hex(await crypto.subtle.digest('SHA-256',enc.encode(t)))
async function derive(pass,salt){
  const key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits'])
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256))
}
function check(ok,message='Invalid request',status=400){
  if(!ok)throw Response.json({error:message},{status})
}
function clean(s,max=100){
  check(typeof s==='string'&&s.trim()&&s.length<=max,'Check the length of your entry.')
  check(!/[@<>]|https?:|www\.|(?:\d[\s().+-]*){6}/i.test(s),'Please leave out links, phone numbers and contact details.')
  return s.trim()
}
export default {async fetch(req,env){
 try{
  const url=new URL(req.url),path=url.pathname.slice(5)
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
  const sql=(s,...a)=>env.DB.prepare(s).bind(...a)
  const one=(...a)=>sql(...a).first(), all=async(...a)=>(await sql(...a).all()).results
  const now=Date.now(),token=await digest(req.headers.get('Cookie')?.match(/(?:^|;\s*)bud=([a-f0-9]{64})/)?.[1]||'')
  const answer=(value={},cookie)=>Response.json(value,{headers:{'Cache-Control':'private, no-store',...(cookie!==undefined?{'Set-Cookie':'bud='+cookie+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(cookie?86400:0)+(url.protocol==='https:'?'; Secure':'')}: {})}})
  const me=await one('SELECT id,email,admin FROM users JOIN sessions ON users.id=sessions.uid WHERE token=? AND expires>? AND disabled=0',token,now)
  const id=me?.id,admin=!!me?.admin
  const visible=` FROM posts p JOIN users u ON u.id=p.uid WHERE u.disabled=0 AND p.status='approved' AND (p.parent IS NULL OR EXISTS(SELECT 1 FROM posts t JOIN users a ON a.id=t.uid WHERE t.id=p.parent AND t.status='approved' AND a.disabled=0))`
  if(req.method==='GET'){
   if(!me&&path==='state')return answer({})
   check(me,'Sign in first',401)
   if(path.startsWith('image/')){
    const pid=Number(path.slice(6))
    const row=await one('SELECT image FROM posts WHERE id=? AND (uid=? OR ? OR id IN (SELECT p.id'+visible+'))',pid,id,+admin)
    check(row?.image,'Image unavailable',404)
    return new Response(Uint8Array.from(atob(row.image),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}})
   }
   check(path==='state')
   const children=await all('SELECT id,alias,age FROM children WHERE uid=?',id)
   const posts=await all(`SELECT p.id,p.title,p.kind,p.parent,p.body,p.topic,p.status,p.featured,p.uid=? mine,c.age,
   (SELECT count(*) FROM hearts WHERE pid=p.id) likes, EXISTS(SELECT 1 FROM hearts WHERE pid=p.id AND uid=?) liked
   FROM posts p LEFT JOIN children c ON c.id=p.child WHERE p.uid=? OR ? OR p.id IN (SELECT p.id${visible}) ORDER BY p.id DESC`,id,id,id,+admin)
   const users=admin?await all('SELECT id,disabled,seen FROM users WHERE admin=0'):[]
   const flags=admin?await all('SELECT pid,reason FROM flags'):[]
   return answer({me,children,posts,users,flags})
  }
  check(req.method==='POST'&&req.headers.get('Origin')===url.origin&&req.headers.get('Content-Type')==='application/json','Request denied',403)
  check(Number(req.headers.get('Content-Length')||0)<950000,'File too large')
  const raw=await req.text()
  check(raw.length<950000)
  let b
  try{b=JSON.parse(raw)}catch{check(false)}
  check(b&&typeof b==='object')
  const ip=req.headers.get('CF-Connecting-IP')||'local'
  const limit=await one('INSERT INTO limits VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n',await digest(ip+Math.floor(now/600000)+(me?'in':'out')))
  check(limit.n<=(me?100:18),'Please wait ten minutes and try again.',429)
  if(path==='login'||path==='register'){
   const email=String(b.email).trim().toLowerCase()
   check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&email.length<=180&&typeof b.password==='string'&&b.password.length>=12&&b.password.length<=128,'Use an email and a password of 12–128 characters.')
   const user=await one('SELECT * FROM users WHERE email=?',email)
   const salt=user?.hash.split(':')[0]||random(),hash=salt+':'+await derive(b.password,salt)
   let uid
   if(path==='register'){
    check(b.adult===true,'Only a parent or guardian may register.')
    const created=await one('INSERT OR IGNORE INTO users(email,hash,seen) VALUES(?,?,?) RETURNING id',email,hash,now)
    check(created,'Registration unavailable. Try signing in.')
    uid=created.id
   }else{
    check(user&&!user.disabled&&crypto.subtle.timingSafeEqual(enc.encode(user.hash),enc.encode(hash)),'Sign-in failed.',401)
    uid=user.id
   }
   const secret=random()
   await env.DB.batch([sql('DELETE FROM sessions WHERE expires<?',now),sql('INSERT INTO sessions VALUES(?,?,?)',await digest(secret),uid,now+86400000),sql('UPDATE users SET seen=? WHERE id=?',now,uid)])
   return answer({},secret)
  }
  check(me,'Sign in first',401)
  if(path==='logout'){await sql('DELETE FROM sessions WHERE token=?',token).run();return answer({},'')}
  if(path==='child'){
   check(['3–5','6–8','9–12','13–17'].includes(b.age))
   await sql('INSERT INTO children(uid,alias,age) VALUES(?,?,?)',id,clean(b.alias,22),b.age).run()
  }else if(path==='submit'){
   const {kind,topic}=b
   check(['art','thread','comment'].includes(kind))
   const art=kind==='art',reply=kind==='comment'
   if(art){
    check(b.permission===true&&['Drawing','Painting','Craft'].includes(topic)&&Number.isInteger(b.child)&&await one('SELECT id FROM children WHERE uid=? AND id=?',id,b.child),'Choose your artist and confirm permission.')
    check(typeof b.image==='string'&&b.image.length<900000&&/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(b.image)&&atob(b.image).endsWith('\xff\xd9'),'Please choose a smaller JPEG or PNG.')
   }else if(reply){
    check(Number.isInteger(b.parent)&&await one('SELECT p.id'+visible+' AND p.id=? AND p.parent IS NULL',b.parent),'This conversation is closed.')
   }else check(['Materials','Activities','Advice'].includes(topic))
   await sql('INSERT INTO posts(uid,kind,child,parent,title,body,topic,image,created) VALUES(?,?,?,?,?,?,?,?,?)',id,kind,art?b.child:null,reply?b.parent:null,reply?'':clean(b.title,65),clean(b.body,700),reply?'':topic,art?b.image:null,now).run()
  }else{
   check(Number.isSafeInteger(b.id))
   const pid=b.id
   if(path==='heart'||path==='report'){
    const item=await one('SELECT p.kind'+visible+' AND p.id=?',pid)
    check(item,'Unavailable',404)
    if(path==='heart'){
     check(item.kind==='art')
     await sql(b.on?'INSERT OR IGNORE INTO hearts VALUES(?,?)':'DELETE FROM hearts WHERE uid=? AND pid=?',id,pid).run()
    }else{
     await env.DB.batch([sql('INSERT OR REPLACE INTO flags VALUES(?,?,?)',id,pid,clean(b.reason)),sql("UPDATE posts SET status='held',featured=0 WHERE id=?",pid)])
    }
   }else if(path==='remove'){
    await sql('DELETE FROM posts WHERE id=? AND uid=?',pid,id).run()
   }else if(path==='forget'){
    await sql('DELETE FROM children WHERE id=? AND uid=?',pid,id).run()
   }else{
    check(admin,'Moderator permission required',403)
    if(path==='review'){
     check(['approved','rejected'].includes(b.status))
     await env.DB.batch([sql('UPDATE posts SET status=?,featured=? WHERE id=?',b.status,+(b.status==='approved'&&!!b.featured),pid),sql('DELETE FROM flags WHERE pid=?',pid)])
    }else if(path==='block'){
     await env.DB.batch([sql('UPDATE users SET disabled=? WHERE id=? AND admin=0',+!!b.on,pid),sql('DELETE FROM sessions WHERE uid=? AND uid IN (SELECT id FROM users WHERE admin=0)',pid)])
    }else check(false)
   }
  }
  return answer()
 }catch(e){if(e instanceof Response)return e;console.error(e.message);return Response.json({error:'Unable to process this request.'},{status:500})}
}}
