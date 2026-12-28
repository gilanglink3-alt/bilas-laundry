const login=$('#login'),note=$('#note'),desk=$('#desk'),exit=$('#exit'),dialog=$('dialog'),add=$('#add'),fields=add.elements
const money=n=>'Rp'+Math.round(Number(n)||0).toLocaleString('id-ID')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pad=n=>String(n).padStart(2,'0')
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`
const todayISO=()=>iso(new Date())
const addDays=(v,n)=>{const d=new Date(v+'T12:00');d.setDate(d.getDate()+n);return iso(d)}
const fmtDay=v=>v?new Date(v+'T12:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):''
const session=Promise.all([connect(),sdk('auth')]).then(async ([data,a])=>{
 const auth=a.initializeAuth(data.instance,{persistence:a.browserSessionPersistence})
 await auth.authStateReady();return {...data,auth,a}
})
let orders=[],unsubscribe=()=>{},rates=[],days=[],activeCode=''
const store=$('#store'),filter=$('#filter'),saved=$('#saved'),savedInfo=$('#savedInfo'),kirim=$('#kirim')
const alertBox=add.querySelector('[role=alert]')
const rateGroup=$('#rateGroup'),itemFilter=$('#itemFilter')
const categories=items.map((it,i)=>i).sort((a,b)=>items[a].name.localeCompare(items[b].name,'id'))
for(const select of [fields.category,rateGroup,itemFilter]){
 for(const i of categories)select.add(new Option(items[i].name,i))
}
const tabs=desk.querySelectorAll('[data-view]')
function navigate(view){
 for(const tab of tabs){
  const active=tab.dataset.view===view
  $('#'+tab.dataset.view).hidden=!active
  if(active)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current')
 }
}
tabs.forEach(tab=>tab.onclick=()=>navigate(tab.dataset.view))
$('#rates').innerHTML=services.map((s,i)=>`<fieldset><legend>${s.treatment}</legend><label>Tarif (Rp/${s.unit})<input type="number" name="rate${i}" min="0" max="9999999" placeholder="Tanya via WA"></label><label>Estimasi (hari)<input type="number" name="days${i}" min="1" max="30" step="1" placeholder="${s.days}"></label></fieldset>`).join('')
function showRates(){
 Array.from($('#rates').children).forEach((row,i)=>row.hidden=services[i].item!==+rateGroup.value)
}
rateGroup.value='0';rateGroup.onchange=showRates;showRates()
store.addEventListener('invalid',e=>{
 const i=Number(e.target.name.match(/\d+$/)?.[0]);if(services[i]){rateGroup.value=services[i].item;showRates()}
},true)
async function loadProfile(){
 const {db,f}=await session
 try{
  const data=(await f.getDoc(f.doc(db,'store','public'))).data()||{}
  rates=services.map((s,i)=>Number(data.rates?.[i])||0)
  days=services.map((s,i)=>Number(data.days?.[i])||s.days)
  store.elements.address.value=data.address||'';store.elements.hours.value=data.hours||''
  services.forEach((s,i)=>{store.elements['rate'+i].value=rates[i]||'';store.elements['days'+i].value=Number(data.days?.[i])||''})
 }catch{note.textContent='Profil belum bisa dimuat. Periksa aturan Firestore.'}
}
store.onsubmit=async e=>{
 e.preventDefault();const {db,f}=await session,el=store.elements
 const nextRates=services.map((s,i)=>Math.max(0,Math.round(Number(el['rate'+i].value)||0)))
 const nextDays=services.map((s,i)=>Math.max(1,Math.min(30,Math.round(Number(el['days'+i].value))||s.days)))
 try{await f.setDoc(f.doc(db,'store','public'),{address:el.address.value.trim(),hours:el.hours.value.trim(),rates:nextRates,days:nextDays},{merge:true});rates=nextRates;days=nextDays;note.textContent='Pengaturan tersimpan.';navigate('queue')}
 catch{note.textContent='Pengaturan gagal disimpan.'}
}
function clearDesk(){
 navigate('queue');itemFilter.value='';filter.value='all';savedInfo.textContent='';kirim.removeAttribute('href')
 unsubscribe();orders=[];desk.hidden=true;exit.hidden=true;dialog.close();add.reset();saved.hidden=true;add.hidden=false;login.reset();login.hidden=false;$('#orders').replaceChildren();$('#search').value='';$('#count').textContent='';$('#laporanIsi').replaceChildren()
}
session.then(({auth,a,db,f})=>a.onAuthStateChanged(auth,user=>{
 clearDesk();if(!user)return
 login.hidden=true;exit.hidden=false;note.textContent='Memeriksa akses…';loadProfile()
 unsubscribe=f.onSnapshot(f.collection(db,'orders'),{includeMetadataChanges:true},snap=>{
  if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
  note.textContent='';desk.hidden=false;orders=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.updated||0)-(a.updated||0));draw()
 },()=>{clearDesk();login.hidden=true;exit.hidden=false;note.textContent='Akses ditolak. Periksa UID staf dan aturan Firestore, lalu keluar.'})
})).catch(()=>note.textContent='Firebase belum dapat dimuat. Periksa internet dan muat ulang halaman.')
$('#reveal').onchange=e=>$('#password').type=e.target.checked?'text':'password'
login.onreset=()=>$('#password').type='password'
login.onsubmit=async e=>{
 e.preventDefault();login.querySelector('button').disabled=true;note.textContent='Memeriksa akun…'
 try{const {auth,a}=await session;await a.signInWithEmailAndPassword(auth,login[0].value.trim(),login[1].value)}
 catch(err){note.textContent=err.code==='auth/operation-not-allowed'?'Aktifkan Email/Password di Firebase.':'Gagal masuk. Periksa akun, konfigurasi Firebase, dan koneksi.'}
 finally{login.querySelector('button').disabled=false}
}
exit.onclick=async()=>{const {a,auth}=await session;clearDesk();note.textContent='';await a.signOut(auth)}
function chooseCategory(){
 fields.service.replaceChildren(...itemPlans[fields.category.value].map(i=>new Option(services[i].treatment,i)))
 serviceFields()
}
fields.category.onchange=chooseCategory
const estDays=i=>Number(days[i])||services[i].days
const dueFor=i=>addDays(todayISO(),estDays(i))
const orderTotal=()=>{const w=Number(fields.weight.value),r=Number(fields.rate.value);return w>0&&r>0?Math.round(w*r):0}
function serviceFields(){
 const i=+fields.service.value,s=services[i],kg=s.unit==='kg'
 const area=s.unit==='m²'
 $('#weightLabel').textContent=kg?'Berat (kg)':area?'Luas (m²)':`Jumlah (${s.unit})`
 fields.weight.min=fields.weight.step=kg||area?'0.01':'1';fields.weight.value=kg||area?'':'1'
 $('#rateLabel').textContent=`Tarif (Rp/${s.unit})`
 fields.rate.value=rates[i]||''
 updateSummary()
}
function updateSummary(){
 const i=+fields.service.value,total=orderTotal()
 $('#sum').textContent=`Total: ${total?money(total):'—'} · Estimasi selesai: ${fmtDay(dueFor(i))}`
}
fields.service.onchange=serviceFields
add.oninput=updateSummary
function openNew(){
 add.reset();add.hidden=false;saved.hidden=true;alertBox.textContent=''
 activeCode=newCode();$('#codeInfo').textContent='Kode nota: '+activeCode
 fields.pickup.min=todayISO();fields.category.value=itemFilter.value||'0';chooseCategory();dialog.showModal()
}
$('#new').onclick=openNew
$('#close').onclick=()=>dialog.close()
$('#done').onclick=()=>dialog.close()
async function save(id,data){
 const {f,db}=await session,b=f.writeBatch(db),updated=Date.now()
 b.set(f.doc(db,'orders',id),{...data,updated},{merge:true})
 b.set(f.doc(db,'tracking',id),{service:data.service,step:data.step,updated,due:data.due||'',pickup:data.pickup||''})
 await b.commit()
}
const statusURL=id=>siteURL+'cek.html#'+id
function notaText(o){
 const s=services[o.service]
 return [`Halo ${o.name}, berikut nota Bilas Laundry.`,`Kode nota: ${o.id}`,o.due&&`Estimasi selesai: ${fmtDay(o.due)}`,o.pickup&&`Rencana diambil: ${fmtDay(o.pickup)}`,`Layanan: ${s.name}`,`Jumlah: ${o.weight} ${s.unit}`,`Total: ${money(o.total)}`,`Pembayaran: ${o.paid?'Lunas':'Bayar saat ambil'}`,`Cek status: ${statusURL(o.id)}`,'Simpan kode nota ini untuk cek status.'].filter(Boolean).join('\n')
}
function readyText(o){
 const s=services[o.service]
 return [`Halo ${o.name}, cucianmu di Bilas Laundry sudah siap diambil.`,`Kode nota: ${o.id}`,`Layanan: ${s.name}`,`Total: ${money(o.total)}`,`Cek status: ${statusURL(o.id)}`,'Terima kasih.'].join('\n')
}
add.onsubmit=async e=>{
 e.preventDefault();const phone=fields.phone.value.replace(/[ +()-]/g,'').replace(/^0/,'62')
 if(!/^628\d{8,11}$/.test(phone)){alertBox.textContent='Periksa nomor WhatsApp Indonesia.';return}
 const service=+fields.service.value,weight=Number(fields.weight.value),rate=Number(fields.rate.value),total=Math.round(weight*rate),due=dueFor(service),pickup=fields.pickup.value||''
 if(!(weight>0)||!(rate>0)||!Number.isFinite(total)){alertBox.textContent='Isi berat atau jumlah dan tarif dengan benar.';return}
 if(pickup&&pickup<todayISO()){alertBox.textContent='Rencana diambil tidak boleh sebelum hari ini.';return}
 const id=activeCode,button=$('#add button');button.disabled=true;alertBox.textContent='Menyimpan ke Firebase…'
 const data={name:fields.customer.value.trim(),phone,service,weight,rate,total,step:0,due,pickup,paid:false,paidAt:0}
 try{
  await save(id,data)
  $('#search').value='';filter.value='all';itemFilter.value='';draw()
  savedInfo.textContent=`Kode nota: ${id}\nLayanan: ${services[service].name}\nJumlah: ${weight} ${services[service].unit}\nTotal: ${money(total)}\nEstimasi selesai: ${fmtDay(due)}`+(pickup?`\nRencana diambil: ${fmtDay(pickup)}`:'')
  kirim.href=wa(phone,notaText({...data,id}))
  add.hidden=true;saved.hidden=false
 }catch{alertBox.textContent='Gagal menyimpan. Periksa aturan Firestore.'}
 finally{button.disabled=false}
}
$('#search').oninput=draw
filter.onchange=draw
itemFilter.onchange=draw
function drawReport(){
 const box=$('#laporanIsi'),paid=orders.filter(o=>o.paid).map(o=>({...o,paidTime:Number(o.paidAt)||Number(o.updated)||0})).sort((a,b)=>b.paidTime-a.paidTime)
 if(!paid.length){box.innerHTML='<p>Belum ada pembayaran yang tercatat.</p>';return}
 const now=new Date(),todayKey=iso(now),monthKey=todayKey.slice(0,7),sum=list=>list.reduce((s,o)=>s+(Number(o.total)||0),0)
 const atKey=o=>iso(new Date(o.paidTime))
 box.innerHTML=`<div class="report-stats"><div><small>Lunas hari ini</small><strong>${money(sum(paid.filter(o=>atKey(o)===todayKey)))}</strong></div><div><small>Lunas bulan ini</small><strong>${money(sum(paid.filter(o=>atKey(o).slice(0,7)===monthKey)))}</strong></div><div><small>Total lunas</small><strong>${money(sum(paid))}</strong></div><div><small>Nota lunas</small><strong>${paid.length}</strong></div></div><ul class="report-list">${paid.slice(0,30).map(o=>`<li><span>${esc(new Date(o.paidTime).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}))} · ${esc(o.name)}</span><span>${esc(services[o.service]?.name||'—')} · ${money(o.total)} · ${esc(o.id)}</span></li>`).join('')}</ul>`
}
function draw(){
 const list=$('#orders'),q=$('#search').value.trim().toLowerCase();list.replaceChildren()
 const paidOrders=orders.filter(o=>o.paid),paid=paidOrders.reduce((sum,o)=>sum+(Number(o.total)||0),0)
 const active=orders.filter(o=>Number(o.step)>-1&&Number(o.step)<stages.length-1).length
 const metrics=[['process','Diproses',active-orders.filter(o=>o.step===3).length],['ready','Siap diambil',orders.filter(o=>o.step===3).length],['unpaid','Belum lunas',orders.length-paidOrders.length],['paid','Total lunas',money(paid)]]
 $('#count').innerHTML=metrics.map(([key,label,value])=>`<button data-filter="${key}" aria-pressed="${filter.value===key}"><small>${label}</small><strong>${value}</strong></button>`).join('')
 $('#count').onclick=e=>{const key=e.target.closest('button')?.dataset.filter;if(key){filter.value=filter.value===key?'all':key;draw()}}
 drawReport()
 for(const o of orders){
  if(!`${o.name} ${o.id} ${o.phone} ${o.phone.replace(/^62/,'0')}`.toLowerCase().includes(q))continue
  const svc=services[o.service];if(!svc||(itemFilter.value!==''&&svc.item!==+itemFilter.value))continue
  const state=Math.max(0,Math.min(stages.length-1,Number(o.step)||0)),stage=state===stages.length-1?'done':state===stages.length-2?'ready':'process'
  if(filter.value==='unpaid'?o.paid:filter.value==='paid'?!o.paid:filter.value!=='all'&&filter.value!==stage)continue
  const card=document.createElement('article')
  card.innerHTML=`<div class="customer"><img src="asset/${svc.photo}.webp" alt=""><div><h3>${esc(o.name)}</h3><small>${esc(o.phone)} · ${esc(o.id)}</small></div></div>
   <div class="detail">${svc.name}<small>${esc(o.weight)} ${svc.unit}${o.due?' · Estimasi '+fmtDay(o.due):''}${o.pickup?'<br>Diambil '+fmtDay(o.pickup):''}</small></div>
   <div><strong>${money(o.total)}</strong><small>${o.paid?'Lunas':'Belum lunas'}</small></div>
   <label>Status<select></select></label><div class="row"><a>Lihat status</a><a target="_blank" rel="noopener"></a></div>`
  const [view,send]=card.querySelectorAll('a');view.href='cek.html#'+o.id
  const isReady=state===stages.length-2
  send.textContent=isReady?'Kabari siap diambil ↗':'Kirim Nota ↗'
  send.href=wa(o.phone,isReady?readyText(o):notaText(o))
  const pay=document.createElement('button');pay.type='button';pay.textContent=o.paid?'Lunas · Koreksi':'Tandai lunas';card.append(pay)
  pay.onclick=async()=>{
   if(!confirm(`${o.paid?'Batalkan pembayaran':'Catat pembayaran'} ${money(o.total)} untuk ${o.name}?`))return
   pay.disabled=true;const {db,f}=await session
   try{await f.updateDoc(f.doc(db,'orders',o.id),{paid:!o.paid,paidAt:o.paid?0:Date.now(),updated:Date.now()})}catch{pay.disabled=false;note.textContent='Pembayaran gagal disimpan.'}
  }
  const select=card.querySelector('select');stages.forEach((x,i)=>select.add(new Option(x,i)));select.value=String(state)
  select.onchange=async()=>{select.disabled=true;note.textContent='Menyimpan status…';try{await save(o.id,{service:o.service,step:+select.value,due:o.due||'',pickup:o.pickup||''})}catch{note.textContent='Status gagal disimpan.';draw()}}
  list.append(card)
 }
 if(!list.children.length)list.textContent=q||itemFilter.value||filter.value!=='all'?'Tidak ada hasil.':'Belum ada pesanan. Pilih Buat nota untuk mencatat cucian pertama.'
}
