const login=$('#login'),note=$('#note'),desk=$('#desk'),exit=$('#exit'),dialog=$('dialog'),add=$('#add'),fields=add.elements
const money=n=>'Rp'+n.toLocaleString('id-ID')
const session=Promise.all([connect(),sdk('auth')]).then(async ([data,a])=>{
 const auth=a.initializeAuth(data.instance,{persistence:a.browserSessionPersistence})
 await auth.authStateReady();return {...data,auth,a}
})
let orders=[],unsubscribe=()=>{}
const store=$('#store'),filter=$('#filter')
let rates=[]
$('#rates').innerHTML=services.map((s,i)=>`<fieldset><legend>${s.name}</legend><label>Tarif (Rp/${s.unit})<input type="number" name="rate${i}" min="1" max="9999999" placeholder="Tanya via WA"></label><label>Waktu pengerjaan<input name="duration${i}" maxlength="35" placeholder="Misalnya 2 hari"></label></fieldset>`).join('')
async function loadProfile(){
 const {db,f}=await session
 try{
  const data=(await f.getDoc(f.doc(db,'store','public'))).data()||{}
  rates=data.rates||[];store.elements.address.value=data.address||'';store.elements.hours.value=data.hours||''
  services.forEach((s,i)=>{store.elements['rate'+i].value=rates[i]||'';store.elements['duration'+i].value=data.durations?.[i]||''})
 }catch{note.textContent='Profil belum bisa dimuat. Periksa aturan Firestore.'}
}
store.onsubmit=async e=>{
 e.preventDefault();const {db,f}=await session,el=store.elements,next=services.map((s,i)=>Number(el['rate'+i].value))
 const durations=services.map((s,i)=>el['duration'+i].value.trim())
 try{await f.setDoc(f.doc(db,'store','public'),{address:el.address.value.trim(),hours:el.hours.value.trim(),rates:next,durations},{merge:true});rates=next;note.textContent='Pengaturan tersimpan. Muat ulang halaman pelanggan untuk melihat tarif.';$('#settings').open=false}
 catch{note.textContent='Pengaturan gagal disimpan.'}
}
function clearDesk(){
 unsubscribe();orders=[];desk.hidden=true;exit.hidden=true;dialog.close();add.reset();login.reset();login.hidden=false;$('#orders').replaceChildren();$('#search').value='';$('#count').textContent=''
}
session.then(({auth,a,db,f})=>a.onAuthStateChanged(auth,user=>{
 clearDesk();if(!user)return
 login.hidden=true;exit.hidden=false;note.textContent='Memeriksa akses…';loadProfile()
 unsubscribe=f.onSnapshot(f.collection(db,'orders'),{includeMetadataChanges:true},snap=>{
  if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
  note.textContent='';desk.hidden=false;orders=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>b.updated-a.updated);draw()
 },()=>{clearDesk();login.hidden=true;exit.hidden=false;note.textContent='Akses ditolak. Periksa UID staf dan aturan Firestore, lalu keluar.'})
})).catch(()=>note.textContent='Firebase belum dapat dimuat. Periksa internet dan muat ulang halaman.')
login.onsubmit=async e=>{
 e.preventDefault();login[2].disabled=true;note.textContent='Memeriksa akun…'
 try{const {auth,a}=await session;await a.signInWithEmailAndPassword(auth,login[0].value.trim(),login[1].value)}
 catch(err){note.textContent=err.code==='auth/operation-not-allowed'?'Aktifkan Email/Password di Firebase.':'Gagal masuk. Periksa akun, konfigurasi Firebase, dan koneksi.'}
 finally{login[2].disabled=false}
}
exit.onclick=async()=>{const {a,auth}=await session;clearDesk();note.textContent='';await a.signOut(auth)}
add.elements.service.innerHTML=services.map((s,i)=>`<option value="${i}">${s.name}</option>`).join('')
$('#sum').insertAdjacentHTML('beforebegin','<label>Perkiraan selesai (opsional)<input type="date" name="due"></label>')
fields.service.onchange=()=>{
 const {unit}=services[fields.service.value],kg=unit==='kg'
 fields.weight.parentNode.firstChild.textContent=kg?'Berat (kg)':`Jumlah (${unit})`
 fields.weight.min=fields.weight.step=kg?'0.01':'1';fields.weight.value=kg?'':'1'
 fields.rate.parentNode.firstChild.textContent=`Tarif (Rp/${unit})`
 fields.rate.value=rates[fields.service.value]||'';add.oninput()
}
$('#new').onclick=()=>{add.reset();fields.service.onchange();$('dialog [role]').textContent='';dialog.showModal()}
$('#close').onclick=()=>dialog.close()
const total=()=>Math.round(fields.weight.value*fields.rate.value)
add.oninput=()=>$('#sum').textContent='Total: '+money(total())
async function save(id,data){
 const {f,db}=await session,b=f.writeBatch(db),updated=Date.now()
 b.set(f.doc(db,'orders',id),{...data,updated},{merge:true})
 b.set(f.doc(db,'tracking',id),{service:data.service,step:data.step,updated,due:data.due||''})
 await b.commit()
}
add.onsubmit=async e=>{
 e.preventDefault();const phone=fields.phone.value.replace(/[ +()-]/g,'').replace(/^0/,'62'),msg=$('dialog [role]')
 if(!/^628\d{8,11}$/.test(phone)){msg.textContent='Periksa nomor WhatsApp Indonesia.';return}
 const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
 const button=$('#add button');button.disabled=true;msg.textContent='Menyimpan ke Firebase…'
 try{await save(id,{name:fields.customer.value.trim(),phone,service:+fields.service.value,weight:+fields.weight.value,total:total(),step:0,due:fields.due.value,paid:false});$('#search').value='';filter.value='all';draw();dialog.close()}
 catch{msg.textContent='Gagal menyimpan. Periksa aturan Firestore.'}finally{button.disabled=false}
}
$('#search').oninput=draw
filter.onchange=draw
function draw(){
 const list=$('#orders'),q=$('#search').value.trim().toLowerCase();list.replaceChildren()
 const active=orders.filter(o=>o.step<steps(o.service).length-1).length
 const paid=orders.reduce((sum,o)=>sum+(o.paid?o.total:0),0)
 $('#count').textContent=`${active} belum diambil · ${orders.length} nota · Total lunas ${money(paid)}`
 for(const o of orders){
  if(!`${o.name} ${o.id} ${o.phone} ${o.phone.replace(/^62/,'0')}`.toLowerCase().includes(q))continue
  const card=document.createElement('article'),states=steps(o.service),url=new URL('./#cek/'+o.id,location.href)
  const stage=o.step===states.length-1?'done':o.step===states.length-2?'ready':'process'
  if(filter.value==='unpaid'?o.paid:filter.value!=='all'&&filter.value!==stage)continue
  const info=`${services[o.service].name} · ${o.weight} ${services[o.service].unit} · ${money(o.total)}`
  card.innerHTML='<h3></h3><small></small><p></p><label>Status<select></select></label><div class="row"><a>Lihat nota</a><a target="_blank" rel="noopener">Kirim via WA ↗</a></div>'
  card.querySelector('h3').textContent=o.name;card.querySelector('small').textContent=o.phone+' · '+o.id;card.querySelector('p').textContent=info
  const [view,send]=card.querySelectorAll('a');view.href=url
  const local=['127.0.0.1','localhost'].includes(location.hostname)
  const payment=o.paid?'Lunas':'Belum lunas',due=o.due&&stage==='process'?'\nPerkiraan selesai: '+new Date(o.due+'T12:00').toLocaleDateString('id-ID'):''
  send.href=wa(o.phone,`Halo ${o.name}, berikut nota Bilas.\n${info}\nPembayaran: ${payment}\nStatus: ${states[o.step]}${due}\nKode: ${o.id}`+(local?'':`\nCek status: ${url}`))
  const pay=document.createElement('button');pay.textContent=o.paid?'Lunas · Koreksi':'Tandai lunas';card.append(pay)
  pay.onclick=async()=>{
   if(!confirm(`${o.paid?'Batalkan pembayaran':'Catat pembayaran'} ${money(o.total)} untuk ${o.name}?`))return
   pay.disabled=true;const {db,f}=await session
   try{await f.updateDoc(f.doc(db,'orders',o.id),{paid:!o.paid})}catch{pay.disabled=false;note.textContent='Pembayaran gagal disimpan.'}
  }
  card.querySelector('p').textContent+=due+' · '+payment
  const select=card.querySelector('select');states.forEach((x,i)=>select.add(new Option(x,i)));select.value=o.step
  select.onchange=async()=>{select.disabled=true;send.hidden=true;note.textContent='Menyimpan status…';try{await save(o.id,{service:o.service,step:+select.value,due:o.due})}catch{note.textContent='Status gagal disimpan.';draw()}}
  list.append(card)
 }
 if(!list.children.length)list.textContent=q||filter.value!=='all'?'Tidak ada hasil.':'Belum ada pesanan.'
}
