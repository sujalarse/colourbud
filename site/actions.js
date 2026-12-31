async function encode(file){
 if(!file||!['image/jpeg','image/png'].includes(file.type)||file.size>6000000)throw Error('Select a JPG or PNG up to 6 MB.')
 const img=await createImageBitmap(file)
 const ratio=Math.min(1,1200/Math.max(img.width,img.height))
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(img.width*ratio))
 canvas.height=Math.max(1,Math.round(img.height*ratio))
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
 return canvas.toDataURL('image/jpeg',.79).split(',')[1]
}
document.onchange=e=>{
 if(e.target.name==='file'&&e.target.files.length){
 const preview=$('#preview')
 preview.src=URL.createObjectURL(e.target.files[0])
 preview.hidden=false
 preview.onload=()=>URL.revokeObjectURL(preview.src)
 }
}
document.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target, action=f.dataset.action, button=f.querySelector('button')
 const b=Object.fromEntries(new FormData(f))
 button.disabled=true
 try{
 for(const key of ['parent','child','id'])if(key in b)b[key]=Number(b[key])
 if(action==='register')b.adult=!!b.adult
 if(action==='art'){b.image=await encode(b.file);delete b.file;b.permission=!!b.permission}
 const post=['thread','art','comment'].includes(action)
 if(post)b.kind=action
 await api(post?'submit':action,b)
 await refresh(post?'Dashboard':action==='child'?'Profile':action==='report'?'Gallery':'Dashboard')
 notice(post?'Submitted for review.':action==='report'?'Hidden for moderator review.':'Saved.')
 }catch(err){notice(err.message)}
 finally{button.disabled=false}
}
document.onclick=async e=>{
 const el=e.target.closest('[data-cmd]')
 if(!el)return
 const cmd=el.dataset.cmd,id=+el.dataset.id
 if(cmd==='filter'){filter=el.textContent;return render()}
 if(['forget','remove','suspend'].includes(cmd)&&!confirm('Confirm this action? Deleting a profile or post also deletes its linked content.'))return
 el.disabled=true
 try{
 let path=cmd,b={id}
 if(['like','unlike'].includes(cmd)){path='heart';b.on=cmd==='like'}
 if(['approve','reject','feature'].includes(cmd)){path='review';b.status=cmd==='reject'?'rejected':'approved';b.featured=cmd==='feature'}
 if(['suspend','restore'].includes(cmd)){path='block';b.on=cmd==='suspend'}
 await api(path,b);await refresh(cmd==='logout'?'Gallery':null)
 }catch(err){notice(err.message)}finally{el.disabled=false}
}
