const login=$('#login'),note=$('#note'),desk=$('#desk'),exit=$('#exit'),createPage=$('#createPage'),add=$('#add'),fields=add.elements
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
const store=$('#store'),filter=$('#filter')
const alertBox=add.querySelector('[role=alert]')
const rateGroup=$('#rateGroup'),itemFilter=$('#itemFilter')
const categories=items.map((it,i)=>i).sort((a,b)=>items[a].name.localeCompare(items[b].name,'id'))
for(const select of [fields.category,rateGroup,itemFilter]){
 for(const i of categories)select.add(new Option(items[i].name,i))
}
const tabs=desk.querySelectorAll('[data-view]')
exit.before(desk.querySelector('nav'))
function navigate(view){
 if(view===createPage.id&&!activeCode)openNew()
 for(const tab of tabs){
  const active=tab.dataset.view===view
  $('#'+tab.dataset.view).hidden=!active
  if(active)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current')
 }
}
const badge=$('#activeBadge'),quickStats=$('#quickStats')
tabs.forEach(tab=>tab.onclick=e=>{
 if(e.target===badge)return showOrders('active')
 navigate(tab.dataset.view);window.scrollTo(0,0)
})
let pageIndex=0,lastQuery='',searchTimer
function showOrders(key,reset=false){
 if(reset){$('#search').value='';itemFilter.value=''}
 filter.value=key;pageIndex=0
 navigate('queue');renderList();window.scrollTo(0,0)
}
filter.querySelector('[value=ready]').textContent='Semua siap diserahkan'
for(const [key,label] of [['waiting','Antrean'],['completedToday','Selesai hari ini'],['paidToday','Lunas hari ini'],['delivery','Semua antar aktif']])filter.add(new Option(label,key))
for(const button of quickStats.children){
 const key=button.dataset.quick
 if(!filter.querySelector(`option[value="${key}"]`))filter.add(new Option(button.firstChild.textContent,key))
 button.onclick=()=>showOrders(filter.value===key?'all':key)
}
$('#rates').innerHTML=services.map((s,i)=>`<fieldset><legend>${s.treatment}</legend><label>Tarif (Rp/${s.unit})<input type="number" name="rate${i}" min="0" max="9999999" placeholder="Tanya via WA"></label><label>Estimasi (hari)<input type="number" name="days${i}" min="1" max="30" step="1" placeholder="${s.days}"></label></fieldset>`).join('')
function showRates(){
 Array.from($('#rates').children).forEach((row,i)=>row.hidden=services[i].item!==+rateGroup.value)
}
rateGroup.value='0';rateGroup.onchange=showRates;showRates()
const basket=$('#basket'),lineTemplate=basket.firstElementChild.cloneNode(true),syncDate=calendar(fields.pickup)
const syncItem=picker(itemFilter,'Kategori pesanan'),syncFilter=picker(filter,'Filter pesanan')
picker($('#range'),'Periode grafik');const syncGroup=picker(rateGroup,'Kategori layanan')
store.addEventListener('invalid',e=>{
 const target=services[Number(e.target.name.match(/\d+$/)?.[0])]
 if(target){rateGroup.value=target.item;showRates();syncGroup()}
},true)
const suggestedRates=[8000,10000,6000,12000,15000,35000,50000,20000,30000,15000,22000,35000,50000,30000,45000,10000,20000,35000,25000,12000,15000]
const suggest=document.createElement('button')
suggest.type='button';suggest.textContent='Isi tarif kosong dengan harga usulan';suggest.disabled=true
$('#rates').before(suggest)
suggest.onclick=()=>{
 if(suggestedRates.length!==services.length)return
 services.forEach((s,i)=>{
  const field=store.elements['rate'+i]
  if(!rates[i]&&!Number(field.value))field.value=suggestedRates[i]
 })
 rateGroup.closest('label').hidden=true
 for(const [i,row] of [...$('#rates').children].entries()){
  row.hidden=false;row.querySelector('legend').textContent=services[i].name
 }
 suggest.hidden=true
 note.textContent='Cek tarif usulan. Tekan Simpan perubahan di bawah untuk menerbitkan harga.'
}
async function loadProfile(){
 const {db,f}=await session
 suggest.disabled=true;store.querySelector('.primary').disabled=true
 try{
  const data=(await f.getDoc(f.doc(db,'store','public'))).data()||{}
  rates=services.map((s,i)=>Number(data.rates?.[i])||0)
  days=services.map((s,i)=>Number(data.days?.[i])||s.days)
  for(const key of ['address','hours'])store.elements[key].value=store.elements[key].defaultValue=data[key]||''
  services.forEach((s,i)=>{store.elements['rate'+i].value=rates[i]||'';store.elements['days'+i].value=Number(data.days?.[i])||''})
  suggest.disabled=false;store.querySelector('.primary').disabled=false
  if(location.hash==='#tarif'){navigate('settings');suggest.click()}
 }catch{note.textContent='Profil belum bisa dimuat. Periksa aturan Firestore.'}
}
store.onsubmit=async e=>{
 e.preventDefault();const {db,f}=await session,el=store.elements
 const nextRates=services.map((s,i)=>Math.max(0,Math.round(Number(el['rate'+i].value)||0)))
 const nextDays=services.map((s,i)=>Math.max(1,Math.min(30,Math.round(Number(el['days'+i].value))||s.days)))
 const changes={rates:nextRates}
 if(el.address.value!==el.address.defaultValue)changes.address=el.address.value.trim()
 if(el.hours.value!==el.hours.defaultValue)changes.hours=el.hours.value.trim()
 if(nextDays.some((v,i)=>v!==days[i]))changes.days=nextDays
 try{await f.setDoc(f.doc(db,'store','public'),changes,{merge:true});rates=nextRates;days=nextDays;for(const key of ['address','hours'])el[key].defaultValue=el[key].value;note.textContent='Pengaturan tersimpan.';navigate('queue');resetSuggestions();if(location.hash==='#tarif')history.replaceState(null,'',location.pathname)}
 catch{note.textContent='Pengaturan gagal disimpan.'}
}
function resetSuggestions(){
 suggest.hidden=false;rateGroup.closest('label').hidden=false
 Array.from($('#rates').children).forEach((row,i)=>row.querySelector('legend').textContent=services[i].treatment)
 showRates()
}
function clearDesk(){
 cancelled=[];returning.replaceChildren();clearTimeout(searchTimer);pageIndex=0
 $('#slip').close()
 resetSuggestions()
 sheet.close();options.replaceChildren();$('#trend').replaceChildren();$('#gauge').replaceChildren()
 navigate('queue');itemFilter.value='';filter.value='all'
 unsubscribe();orders=[];desk.hidden=true;exit.hidden=true;activeCode='';add.reset();login.reset();login.hidden=false;$('#orders').replaceChildren();$('#search').value='';$('#count').textContent='';$('#laporanIsi').replaceChildren()
}
session.then(({auth,a,db,f})=>a.onAuthStateChanged(auth,user=>{
 clearDesk();if(!user)return
 login.hidden=true;exit.hidden=false;note.textContent='Memeriksa akses…';loadProfile()
 unsubscribe=f.onSnapshot(f.collection(db,'orders'),{includeMetadataChanges:true},snap=>{
  cached=snap.metadata.fromCache||false;syncIndicator()
  if(cached||snap.metadata.hasPendingWrites)return
  note.textContent='';desk.hidden=false
  const all=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.created||0)-(a.created||0)||a.id.localeCompare(b.id))
  orders=all.filter(o=>!o.cancelledAt);cancelled=all.filter(o=>o.cancelledAt)
  draw()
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
const estDays=i=>Number(days[i])||services[i].days
function addLine(categoryId='0'){
 const row=lineTemplate.cloneNode(true),[category,service]=row.querySelectorAll('select'),[weight,rate]=row.querySelectorAll('input')
 if(basket.children.length)row.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
 basket.append(row);category.value=categoryId
 picker(category,'Kategori');const sync=picker(service,'Layanan')
 service.onchange=()=>{
  const unit=services[service.value].unit,decimal=unit==='kg'||unit==='m²'
  weight.previousElementSibling.textContent=unit==='kg'?'Berat (kg)':unit==='m²'?'Luas (m²)':`Jumlah (${unit})`
  weight.min=weight.step=decimal?'0.01':'1'
  if(weight.dataset.unit!==unit)weight.value=decimal?'':'1'
  weight.dataset.unit=unit
  rate.previousElementSibling.textContent=`Tarif (Rp/${unit})`;rate.value=rates[service.value]||''
  updateSummary()
 }
 category.onchange=()=>{
  service.replaceChildren(...itemPlans[category.value].map(i=>new Option(services[i].treatment,i)))
  sync();service.onchange()
 }
 row.querySelector('.remove').onclick=()=>{if(basket.children.length>1){row.remove();updateSummary()}}
 category.onchange();return row
}
const normalizePhone=value=>String(value||'').replace(/[\s()+.\-]/g,'').replace(/^0/,'62')
const returning=$('#returning')
let selectedAddress=''
function suggestCustomers(e){
 returning.replaceChildren()
 if(selectedAddress&&fields.address.value===selectedAddress)fields.address.value=''
 selectedAddress=''
 const q=e.target.value.toLowerCase().trim(),byName=e.target===fields.customer
 if(q.length<2)return
 const found=new Map()
 for(const o of orders){
  const phone=normalizePhone(o.phone)
  if(!phone||!(byName?o.name.toLowerCase().includes(q):phone.includes(normalizePhone(q))))continue
  if(!found.has(phone))found.set(phone,{name:o.name,address:''})
  const entry=found.get(phone)
  if(entry.name===o.name&&!entry.address&&o.address)entry.address=o.address
 }
 for(const [phone,entry] of [...found].slice(0,4)){
  const button=document.createElement('button');button.type='button'
  button.textContent=`${entry.name} · ${phone.replace(/^62/,'0')}${entry.address?' — '+entry.address:''}`
  button.onclick=()=>{
   fields.customer.value=entry.name;fields.phone.value=phone.replace(/^62/,'0')
   fields.address.value=selectedAddress=entry.address;returning.replaceChildren()
  }
  returning.append(button)
 }
}
fields.customer.oninput=fields.phone.oninput=suggestCustomers
function syncHandover(){
 $('#payKind').hidden=fields.initialPaid.value!=='true'
 const deliver=fields.delivery.value==='diantar'
 $('#addressField').hidden=fields.address.disabled=!deliver
 fields.address.required=deliver
 $('#handoverDate').textContent=deliver?'Rencana diantar (opsional)':'Rencana diambil (opsional)'
}
add.addEventListener('change',syncHandover)
$('#more').onclick=()=>{
 for(const input of basket.querySelectorAll('input'))if(!input.reportValidity())return
 const row=addLine();row.scrollIntoView({block:'center'});row.querySelector('.pick').click()
}
function updateSummary(){
 const lines=Array.from(basket.children,(row,index)=>{
  const service=+row.querySelector('[name=service]').value,weight=+row.querySelector('[name=weight]').value,rate=+row.querySelector('[name=rate]').value
  const subtotal=Math.round(weight*rate)
  row.querySelector('.lineName').textContent=`Cucian ${index+1}`
  row.querySelector('.subtotal').textContent=subtotal>0?money(subtotal):'—'
  return {service,weight,rate,subtotal}
 })
 const total=lines.reduce((sum,l)=>sum+l.subtotal,0),due=addDays(todayISO(),Math.max(...lines.map(l=>estDays(l.service))))
 $('#sum').textContent=`Total: ${total?money(total):'—'} · ${lines.length} layanan\nEstimasi selesai: ${fmtDay(due)}`
 return {lines,total,due}
}
add.oninput=updateSummary
function openNew(){
 add.reset();syncHandover();returning.replaceChildren();selectedAddress='';alertBox.textContent=''
 activeCode=newCode();$('#codeInfo').textContent='Kode nota: '+activeCode
 fields.pickup.min=todayISO();syncDate();basket.replaceChildren();addLine(itemFilter.value||'0')
}
let cancelled=[],cached=true
const pending=new Set()
function syncIndicator(){
 const el=$('#syncState')
 el.textContent=!navigator.onLine?'Offline · Periksa koneksi sebelum menyimpan':pending.size?'Menyimpan perubahan…':cached?'Menunggu sinkronisasi…':''
 el.hidden=!el.textContent
}
window.addEventListener('offline',syncIndicator);window.addEventListener('online',syncIndicator)
filter.add(new Option('Dibatalkan','cancelled'))
async function save(id,data,previous=null,action='Pesanan dibuat'){
 if(!navigator.onLine||cached)throw Error('Tunggu koneksi dan sinkronisasi sebelum menyimpan.')
 if(pending.has(id))throw Error('Nota ini sedang disimpan.')
 pending.add(id);syncIndicator()
 try{
  const {f,db,auth}=await session,ref=f.doc(db,'orders',id),tracking=f.doc(db,'tracking',id)
  await f.runTransaction(db,async tx=>{
   const old=(await tx.get(ref)).data()
   if(!previous&&old)throw Error('Kode nota sudah dipakai. Cek daftar sebelum membuat nota baru.')
   if(previous&&(!old||old.cancelledAt||old.updated!==previous.updated||old.revision!==previous.revision))throw Error('Pesanan sudah berubah. Buka ulang dari daftar.')
   const updated=Date.now(),revision=(old?.revision||0)+1
   const event={at:updated,actor:auth.currentUser?.email||auth.currentUser?.uid||'Staf',action}
   const next={...old,...data,updated,revision,history:[...(old?.history||[]),event]}
   tx.set(ref,next)
   if(next.cancelledAt){tx.delete(tracking);return}
   if(previous&&data.step===undefined&&data.due===undefined&&data.pickup===undefined)return
   const status={service:next.service,step:next.step,updated,due:next.due||'',pickup:next.pickup||''}
   if(next.v===2)status.v=2
   if(next.lines?.length>1)status.services=[...new Set(next.lines.map(l=>l.service))]
   tx.set(tracking,status)
  })
 }catch(error){throw error.code?Error('Gagal menyimpan. Periksa koneksi dan akses gerai.'):error}
 finally{pending.delete(id);syncIndicator()}
}
async function changePayment(o){
 const choice=await askPayment(o)
 if(!choice)return
 const paid=!o.paid,paymentMethod=paid?choice:''
 try{await save(o.id,{paid,paymentMethod,paidAt:paid?Date.now():0},o,`${paid?'Lunas':'Pelunasan dikoreksi'} · ${money(o.total)} · ${paid?choice:o.paymentMethod||'metode lama'}`)}
 catch(error){note.textContent=error.message;note.scrollIntoView({block:'center'})}
}
function manageOrder(o){
 panel('Kelola · '+o.id,'payment');options.onkeydown=null
 const form=document.createElement('form');form.className='orderEditor';options.append(form)
 const history=(o.history||[]).slice().reverse().map(h=>`<p>${esc(new Date(h.at).toLocaleString('id-ID'))} · ${esc(h.actor)}<br>${esc(h.action)}</p>`).join('')
 form.innerHTML=`<strong>${esc(o.name)} · ${money(o.total)}</strong><details ${o.cancelledAt?'open':''}><summary>Riwayat transaksi</summary>${history||'<p>Belum ada perubahan tercatat.</p>'}</details>`
 if(o.cancelledAt)return
 form.insertAdjacentHTML('beforeend',`<label>Nama pelanggan<input name="customer" required maxlength="60" value="${esc(o.name)}"></label>
 <label>WhatsApp<input type="tel" name="phone" required value="${esc(o.phone.replace(/^62/,'0'))}"></label>
 <label>Estimasi selesai<input type="date" name="due" value="${esc(o.due)}"></label>
 <label>Jadwal ambil atau antar<input type="date" name="pickup" value="${esc(o.pickup)}"></label>
 <label>Alamat (kosongkan jika diambil di gerai)<input name="address" maxlength="200" value="${esc(o.address)}"></label>
 <button class="primary">Simpan perubahan</button><p role="alert"></p>
 ${o.paid?'<button type="button" class="danger">Koreksi pelunasan</button>':'<details><summary>Batalkan pesanan</summary><label>Alasan pembatalan<input name="reason" maxlength="180"></label><p>Nota diarsipkan dan tautan pelacakan dinonaktifkan.</p><button type="button" class="danger">Konfirmasi pembatalan</button></details>'}`)
 const el=form.elements,error=form.querySelector('[role=alert]')
 async function commit(changes,action){
  try{await save(o.id,changes,o,action);if(form.isConnected)sheet.close()}
  catch(e){error.textContent=e.message}
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const name=el.customer.value.trim(),phone=normalizePhone(el.phone.value),address=el.address.value.trim()
  if(!name||!/^628\d{8,11}$/.test(phone)){error.textContent='Periksa nama dan nomor WhatsApp.';return}
  if(o.delivery==='diantar'&&!o.address&&!address){error.textContent='Lengkapi alamat untuk pesanan antar.';return}
  const changes={name,phone,address,delivery:address?'diantar':'diambil',due:el.due.value,pickup:el.pickup.value}
  const labels={name:'nama',phone:'WhatsApp',address:'alamat',delivery:'penyerahan',due:'estimasi',pickup:'jadwal'}
  const changed=Object.keys(changes).filter(k=>changes[k]!== (o[k]||''))
  if(!changed.length){sheet.close();return}
  commit(changes,'Diedit: '+changed.map(k=>labels[k]).join(', '))
 }
 form.querySelector('.danger').onclick=()=>{
  if(o.paid){sheet.addEventListener('close',()=>changePayment(o),{once:true});sheet.close();return}
  const reason=el.reason.value.trim()
  if(!reason){error.textContent='Masukkan alasan pembatalan.';el.reason.focus();return}
  commit({reason,cancelledAt:Date.now()},'Dibatalkan: '+reason)
 }
}
const statusURL=id=>siteURL+'cek.html#'+id
const linesOf=o=>o.lines?.length?o.lines:[{service:o.service,weight:o.weight,rate:o.rate,subtotal:o.total}]
const serviceList=o=>linesOf(o).map(l=>services[l.service]?.name||'—').join(', ')
function serviceRows(lines){
 const rows=lines.map(line=>{
  const s=services[line.service]
  if(!s)return '<div>Layanan tidak tersedia</div>'
  const item=items[s.item].name
  const treatment=s.treatment.toLowerCase()===`cuci ${item.toLowerCase()}`?'':` · ${s.treatment}`
  const quantity=`${String(line.weight??'').replace('.',',')} ${s.unit}`
  const rate=line.rate?' × '+money(line.rate):''
  const amount=lines.length>1&&line.subtotal!=null?`<b>${money(line.subtotal)}</b>`:''
  return `<div class="serviceRow"><span>${esc(item+treatment)}</span><div>${esc(quantity+rate)}${amount}</div></div>`
 })
 return rows.slice(0,2).join('')+(rows.length>2?`<details><summary>${rows.length-2} layanan lainnya</summary>${rows.slice(2).join('')}</details>`:'')
}
function notaText(o){
 return `Halo ${o.name}, cek pesanan Bilas Laundry di sini:\n${statusURL(o.id)}\nTerima kasih.`
}
function readyText(o){
 return `Halo ${o.name}, cucianmu di Bilas Laundry sudah siap ${o.delivery==='diantar'?'diantar':'diambil'}.\nCek status: ${statusURL(o.id)}\nTerima kasih.`
}
add.onsubmit=async e=>{
 e.preventDefault();if(!activeCode||pending.has(activeCode))return
 const phone=normalizePhone(fields.phone.value)
 if(!/^628\d{8,11}$/.test(phone)){alertBox.textContent='Periksa nomor WhatsApp Indonesia.';return}
 const {lines,total,due}=updateSummary(),pickup=fields.pickup.value||''
 if(lines.some(l=>!Number.isSafeInteger(l.subtotal)||l.subtotal<=0)){alertBox.textContent='Periksa jumlah dan tarif tiap cucian.';return}
 if(pickup&&pickup<todayISO()){alertBox.textContent='Jadwal tidak boleh sebelum hari ini.';return}
 const address=fields.address.value.trim()
 if(fields.delivery.value==='diantar'&&!address){alertBox.textContent='Isi alamat pengantaran.';fields.address.focus();return}
 const id=activeCode,button=$('#add .primary');button.disabled=true;alertBox.textContent='Menyimpan ke Firebase…'
  const paid=fields.initialPaid.value==='true'
  const data={name:fields.customer.value.trim(),phone,service:lines[0].service,lines,total,step:0,due,pickup,delivery:fields.delivery.value,paid,paidAt:paid?Date.now():0,created:Date.now(),v:2}
 try{
  if(data.delivery==='diantar')data.address=address
  data.paymentMethod=paid?fields.method.value:''
  await save(id,data,null,paid?'Dibuat dan lunas · '+data.paymentMethod:'Pesanan dibuat')
  if(activeCode!==id)return
  pageIndex=0
  const o={...data,id};$('#search').value='';filter.value='all';itemFilter.value='';activeCode='';navigate('queue');draw();window.scrollTo(0,0);openSlip(id,o,notaText(o))
 }catch(error){alertBox.textContent=error.message}
 finally{button.disabled=false}
}
$('#resetList').onclick=()=>showOrders('all',true)
$('#search').oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(renderList,90)}
function changePage(delta){pageIndex+=delta;renderList();$('#orders').scrollIntoView()}
$('#prevPage').onclick=()=>changePage(-1)
$('#nextPage').onclick=()=>changePage(1)
filter.onchange=renderList
itemFilter.onchange=draw
function drawReport(){
 const box=$('#laporanIsi'),paid=orders.filter(o=>o.paid).map(o=>({...o,paidTime:paymentTime(o)})).sort((a,b)=>b.paidTime-a.paidTime)
 if(!paid.length){box.innerHTML='<p>Belum ada pembayaran yang tercatat.</p>';return}
 const now=new Date(),todayKey=iso(now),monthKey=todayKey.slice(0,7),sum=list=>list.reduce((s,o)=>s+(Number(o.total)||0),0)
 const atKey=o=>iso(new Date(o.paidTime))
 box.innerHTML=`<div class="report-stats"><div><small>Lunas hari ini</small><strong>${money(sum(paid.filter(o=>atKey(o)===todayKey)))}</strong></div><div><small>Lunas bulan ini</small><strong>${money(sum(paid.filter(o=>atKey(o).slice(0,7)===monthKey)))}</strong></div><div><small>Total lunas</small><strong>${money(sum(paid))}</strong></div><div><small>Nota lunas</small><strong>${paid.length}</strong></div></div><ul class="report-list">${paid.slice(0,30).map(o=>`<li><span>${esc(new Date(o.paidTime).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}))} · ${esc(o.name)}</span><span>${esc(serviceList(o))} · ${money(o.total)} · ${esc(o.id)}</span></li>`).join('')}</ul>`
}
const metricIcons=['M4 4h16v16H4z M8 9h8M8 14h5','M4 12l5 5L20 6','M12 3a9 9 0 1 0 .01 0M12 7v5l3 2','M3 6h18v13H3zM3 10h18M7 15h4']
function plot(){
 const n=+$('#range').value,now=todayISO(),totals=new Map()
 for(const o of orders){
  if(!o.paid||!o.paidAt)continue
  const day=iso(new Date(o.paidAt));totals.set(day,(totals.get(day)||0)+Number(o.total))
 }
 const points=Array.from({length:n},(_,i)=>{
  const day=addDays(now,i+1-n)
  return {day,value:totals.get(day)||0}
 })
 const max=Math.max(...points.map(d=>d.value)),sum=points.reduce((a,d)=>a+d.value,0)
 const trend=$('#trend'),selected=trend.querySelector('[aria-pressed=true]')?.dataset.day
 const current=points.some(p=>p.day===selected)?selected:points[n-1].day
 $('#trend').innerHTML=`<strong>${money(sum)}</strong><div class="bars">${points.map(({day,value},i)=>{
  const label=new Date(day+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'})
  return `<button data-day="${day}" aria-pressed="${day===current}" aria-label="${label}: ${money(value)}" style="--bar:${max?value/max*100:0}%"><i></i><small>${n===7?label:day.slice(-2)}</small></button>`
 }).join('')}</div><output></output>`
 const bars=trend.querySelectorAll('button'),amount=trend.querySelector('output')
 function selectDay(button){
  for(const bar of bars)bar.setAttribute('aria-pressed',String(bar===button))
  amount.textContent=button.getAttribute('aria-label')
 }
 for(const bar of bars)bar.onclick=()=>selectDay(bar)
 selectDay(trend.querySelector('[aria-pressed=true]'))
}
$('#range').onchange=plot
const actionIcon=path=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`
function overview(){
 $('#asOf').textContent=fmtDay(todayISO())
 const paid=orders.filter(o=>o.paid).length,all=orders.length,portion=all?paid/all:0
 const ticks=Array.from({length:20},(_,i)=>`<rect x="92" y="6" rx="3" width="10" height="29" transform="rotate(${i*9-85.5} 97 97)" fill="${i<Math.round(portion*20)?'#246cf2':'#e6edfa'}"/>`).join('')
 $('#gauge').innerHTML=`<div><svg viewBox="0 0 194 100" aria-hidden="true">${ticks}</svg><strong>${all?(portion*100).toLocaleString('id-ID',{maximumFractionDigits:1})+'%':'—'}<small>Nota lunas</small></strong></div><footer><div><small>Total nota</small>${all}</div><div><small>Sudah lunas</small>${paid}</div><div><small>Belum lunas</small>${all-paid}</div></footer>`
 plot()
}
const paymentTime=o=>Number(o.paidAt)||Number(o.updated)||0
let summaryDay
function deadline(o,stage){
 if(stage==='done')return ''
 if(stage==='ready')return o.pickup||''
 return o.pickup&&(!o.due||o.pickup<o.due)?o.pickup:o.due||''
}
function matchesOrder(key,o,step,stage){
 switch(key){
  case 'late':{const day=deadline(o,stage);return !!day&&day<summaryDay}
  case 'today':return deadline(o,stage)===summaryDay
  case 'courier':return stage==='ready'&&o.delivery==='diantar'
  case 'counter':return stage==='ready'&&o.delivery!=='diantar'
  case 'delivery':return stage!=='done'&&o.delivery==='diantar'
  case 'all':return true
  case 'cancelled':return !!o.cancelledAt
  case 'active':return stage!=='done'
  case 'waiting':return step===0
  case 'unpaid':return !o.paid
  case 'paid':return o.paid
  case 'paidToday':return o.paid&&iso(new Date(paymentTime(o)))===summaryDay
  case 'completedToday':return stage==='done'&&o.completedAt&&iso(new Date(o.completedAt))===summaryDay
  default:return key===stage
 }
}
const stageName=({step,flow})=>step===flow.length-1?'done':step===flow.length-2?'ready':'process'
setInterval(()=>{if(!desk.hidden&&summaryDay!==todayISO())draw()},30000)
function draw(){
 summaryDay=todayISO()
 const paidOrders=orders.filter(o=>o.paid),paid=paidOrders.reduce((sum,o)=>sum+(Number(o.total)||0),0)
 const states=new Map(orders.map(o=>[o.id,stageState(o)]))
 const totals={active:0,late:0,today:0,courier:0,counter:0,unpaid:0}
 for(const o of orders){
  const state=states.get(o.id),stage=stageName(state)
  for(const key in totals)if(matchesOrder(key,o,state.step,stage))totals[key]++
 }
 const {active}=totals,readyCount=totals.counter+totals.courier
 for(const button of quickStats.children){
  const key=button.dataset.quick
  button.lastElementChild.textContent=totals[key]
  button.classList.toggle('urgent',key==='late'&&totals.late>0)
 }
 badge.hidden=!active;badge.textContent=active>99?'99+':active
 badge.title=`${active} pesanan aktif`
 const metrics=[['process','Diproses',active-readyCount],['ready','Siap diserahkan',readyCount],['unpaid','Belum lunas',totals.unpaid],['paid','Total lunas',money(paid)]]
 $('#count').innerHTML=metrics.map(([key,label,value],i)=>`<button data-filter="${key}" aria-pressed="${filter.value===key}"><small>${label}</small><strong>${value}</strong><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${metricIcons[i]}"/></svg></button>`).join('')
 $('#count').onclick=e=>{
  const key=e.target.closest('button')?.dataset.filter
  if(!key)return
  showOrders(key,true);$('[data-view=queue]').focus({preventScroll:true})
 }
 drawReport();overview();renderList()
}
function renderList(){
 syncFilter();syncItem()
 for(const button of document.querySelectorAll('#quickStats button,#count button'))button.setAttribute('aria-pressed',String((button.dataset.quick||button.dataset.filter)===filter.value))
 const list=$('#orders'),q=$('#search').value.trim().toLowerCase()
 const query=JSON.stringify([q,itemFilter.value,filter.value])
 if(query!==lastQuery){pageIndex=0;lastQuery=query}
 $('#resetList').hidden=!q&&!itemFilter.value&&filter.value==='all'
 const digits=/^[+\d().\s-]+$/.test(q)?normalizePhone(q):''
 const previous=new Map([...list.querySelectorAll('article')].map(row=>[row.dataset.order,row]))
 const results=[]
 const source=filter.value==='cancelled'?cancelled:orders
 for(const o of source){
  if(q&&!`${o.name} ${o.id} ${o.phone}`.toLowerCase().includes(q)&&!(digits&&normalizePhone(o.phone).includes(digits)))continue
  const lines=linesOf(o),svc=services[o.service];if(!svc||(itemFilter.value!==''&&!lines.some(l=>services[l.service]?.item===+itemFilter.value)))continue
  const status=stageState(o),{flow,step:state}=status,stage=stageName(status)
  if(!matchesOrder(filter.value,o,state,stage))continue
  results.push(o)
 }
 const pages=Math.max(1,Math.ceil(results.length/25))
 pageIndex=Math.max(0,Math.min(pages-1,pageIndex))
 $('#pages').hidden=pages===1;$('#pages span').textContent=`${pageIndex+1} / ${pages}`
 $('#prevPage').disabled=!pageIndex;$('#nextPage').disabled=pageIndex===pages-1
 const fragment=document.createDocumentFragment()
 for(const o of results.slice(pageIndex*25,pageIndex*25+25)){
  const old=previous.get(o.id),key=summaryDay+JSON.stringify(o)
  if(old?.orderKey===key&&!old.querySelector('button:disabled,select:disabled')){fragment.append(old);continue}
  const lines=linesOf(o),status=stageState(o),{flow,step:state}=status,stage=stageName(status)
  const card=document.createElement('article')
  card.orderKey=key
  card.dataset.order=o.id
  const date=v=>new Date(v+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:v.slice(0,4)===todayISO().slice(0,4)?undefined:'numeric'})
  const deliver=o.delivery==='diantar',day=deadline(o,stage)
  const handover=stage==='ready'?(deliver?'Siap antar':'Siap diambil'):deliver?'Antar':o.pickup?'Ambil':''
  const dates=[o.due&&stage==='process'?'Estimasi '+date(o.due):'',stage!=='done'&&handover?handover+(o.pickup?' '+date(o.pickup):''):''].filter(Boolean)
  if(day&&day<=summaryDay){card.dataset.urgency=day<summaryDay?'late':'today';dates.unshift(day<summaryDay?'Terlambat':'Hari ini')}
  const phone=o.phone.replace(/^\+?62/,'0')
  card.innerHTML=`<div class="customer"><div><h3>${esc(o.name)}</h3><a class="tracking" aria-label="Lihat status ${esc(o.id)}">${esc(o.id)} ↗</a><div class="phoneRow"><span>${esc(phone)}</span><a class="contact" aria-label="WhatsApp ${esc(o.name)}">WhatsApp</a></div></div></div>
   <div class="detail">${serviceRows(lines)}<small>${esc(dates.join(' · '))}</small>${deliver&&stage!=='done'?`<div class="destination">${esc(o.address||'Konfirmasi alamat via WhatsApp')}</div>`:''}</div>
   <div class="stageControl"><select data-step="${state}" data-stage="${stage}" aria-label="Status ${esc(o.name)}"></select><div class="trace" aria-hidden="true">${flow.map((_,i)=>`<i class="${i<=state?'filled':''}"></i>`).join('')}</div></div>
   <div class="bill" data-paid="${!!o.paid}"><strong>${money(o.total)}</strong><small>${o.paid?'Lunas'+(o.paymentMethod?' · '+esc(o.paymentMethod):''):'Belum lunas'}</small></div>
   <div class="orderActions" role="group" aria-label="Tindakan untuk ${esc(o.name)}"><button class="receiptLink" aria-label="Lihat struk PNG">Struk</button><div class="tools"><a target="_blank" rel="noopener"></a></div></div>`
  if(old?.querySelector('details[open]'))card.querySelector('details')?.setAttribute('open','')
  const contact=card.querySelector('.contact'),view=card.querySelector('.tracking'),send=card.querySelector('.tools a')
  contact.href=wa(o.phone,`Halo ${o.name}, saya dari Bilas Laundry. Mengenai pesanan ${o.id}, `)
  view.href='cek.html#'+o.id;view.title='Buka halaman status pelanggan'
  const manage=document.createElement('button');manage.className='manage';manage.textContent='Kelola';manage.onclick=()=>manageOrder(o)
  if(o.cancelledAt){
   view.removeAttribute('href');view.textContent=o.id;contact.remove();card.querySelector('.stageControl').textContent='Dibatalkan'
   card.querySelector('.orderActions').replaceChildren(manage);card.querySelector('.bill small').textContent='Dibatalkan'
   card.querySelector('.detail small').textContent=o.reason;card.querySelector('.destination')?.remove();fragment.append(card);continue
  }
  if(!o.paid)card.querySelector('.phoneRow').append(manage)
  const isReady=state===flow.length-2,msg=isReady?readyText(o):notaText(o),sendURL=wa(o.phone,msg)
  card.querySelector('.receiptLink').onclick=()=>openSlip(o.id,null,msg)
  card.querySelector('.receiptLink').insertAdjacentHTML('afterbegin',actionIcon('M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h5'))
  send.innerHTML=actionIcon('M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5ZM8 10h8M8 14h5')+(isReady?'Kabari':'Kirim nota')
  send.title=isReady?`Kabari siap ${deliver?'diantar':'diambil'} + struk via WhatsApp`:'Kirim nota + struk via WhatsApp'
  send.setAttribute('aria-label',send.title)
  send.href=sendURL;send.onclick=e=>shareOrderSlip(e,o,msg,sendURL,send)
  if(o.paid)card.querySelector('.tools').append(manage)
  else{
   const pay=document.createElement('button');pay.className='settle';pay.textContent='Tandai lunas'
   pay.insertAdjacentHTML('afterbegin',actionIcon('M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6'))
   pay.onclick=()=>changePayment(o);card.querySelector('.tools').append(pay)
  }
  const select=card.querySelector('select');flow.forEach((x,i)=>select.add(new Option(x,i)));select.value=String(state)
  select.onchange=async()=>{
   select.disabled=true;note.textContent='Menyimpan status…'
   const step=+select.value,completedAt=step===flow.length-1?Date.now():0
   const payment=o.paid&&!o.paidAt?{paidAt:paymentTime(o)}:{}
   try{await save(o.id,{step,completedAt,...payment,v:2},o,`${flow[state]} → ${flow[step]}`)}
   catch(error){note.textContent=error.message;draw()}
  }
  picker(select,select.getAttribute('aria-label'))
  const control=card.querySelector('.pick')
  control.setAttribute('aria-description',`Tahap ${state+1} dari ${flow.length}`)
  fragment.append(card)
 }
 list.replaceChildren(fragment)
 $('#resultCount').textContent=`${results.length} dari ${source.length} pesanan`
 if(!list.children.length)list.textContent=q||itemFilter.value||filter.value!=='all'?'Tidak ada hasil.':'Belum ada pesanan. Pilih Buat Pesanan untuk mencatat cucian pertama.'
 else list.insertAdjacentHTML('afterbegin','<div class="columns"><div>Pelanggan / Nota</div><div>Layanan</div><div>Status</div><div>Pembayaran</div><div>Tindakan</div></div>')
}
