const fs=require('fs'),assert=require('node:assert/strict')
let mf
async function test(){
   const store=new (require('node:sqlite').DatabaseSync)(':memory:')
 function prepare(query,...args){
 const stmt=store.prepare(query)
 return {bind:(...a)=>prepare(query,...a),run:()=>stmt.run(...args),first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})}
 }
 mf={env:{DB:{prepare,batch:items=>items.map(i=>i.run())}},dispose:()=>store.close()}
 const db=mf.env.DB
 const worker=(await import('./worker.js')).default
 crypto.subtle.timingSafeEqual=require('node:crypto').timingSafeEqual
 mf.dispatchFetch=(url,init)=>worker.fetch(new Request(url,init),mf.env)
 for(const statement of fs.readFileSync('schema.sql','utf8').trim().split(/\r?\n/))await db.prepare(statement).run()
 let cookies={}
 async function call(who,path,b,status=200){
 const res=await mf.dispatchFetch('https://test.example/api/'+path,{method:b?'POST':'GET',headers:{Origin:'https://test.example','Content-Type':'application/json',Cookie:cookies[who]||''},body:b&&JSON.stringify(b)})
 if(res.headers.get('set-cookie'))cookies[who]=res.headers.get('set-cookie').split(';')[0]
 if(res.status!==status)throw Error(path+' '+res.status+' '+await res.text())
 return res.headers.get('content-type').includes('json')?res.json():res.arrayBuffer()
 }
 const account=name=>({email:name+'@example.org',password:'only-for-testing',adult:true})
 for(let name of ['parent','other','mod'])await call(name,'register',account(name))
 await db.prepare('UPDATE users SET admin=1 WHERE id=3').run()
 await call('parent','child',{alias:'Pebble',age:'6–8'})
 const post={kind:'art',topic:'Craft',child:1,title:'Hill',body:'Paper collage',permission:true,image:fs.readFileSync('test.jpg').toString('base64')}
 await call('other','submit',post,400)
 await call('parent','submit',post)
 const decision={id:1,status:'approved'}
 await call('other','review',decision,403)
 assert.equal((await call('other','state')).posts.length,0)
 await call('other','image/1',null,404)
 await call('mod','review',decision)
 await call('other','image/1')
 await call('other','heart',{id:1,on:true})
 await call('other','submit',{kind:'comment',parent:1,body:'Wonderful colours'})
 assert.equal((await call('parent','state')).posts[0].likes,1)
 await call('mod','review',{...decision,id:2})
 await call('other','report',{id:1,reason:'Privacy'})
 assert.equal((await call('mod','state')).flags.length,1)
 assert.equal((await call('other','state')).posts.some(p=>p.id===1),false)
 await call('mod','review',{id:1,status:'rejected'})
 await call('parent','submit',{kind:'thread',title:'How to mix colours?',topic:'Advice',body:'Any tips?'})
 await call('mod','review',{...decision,id:3})
 await call('other','submit',{kind:'comment',parent:3,body:'Try two primaries'})
 await call('parent','logout',{})
 await call('parent','login',account('parent'))
 await call('mod','block',{id:1,on:true})
 assert.deepEqual(await call('parent','state'),{})
 await call('parent','login',account('parent'),401)
 console.log('PASS accounts, ownership, approval, image access, reactions, replies, reports, forum, suspension')
}
test().finally(()=>mf?.dispose())




