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
let orders=[],unsubscribe=()=>{},rates=[],days=[],activeCode='',closings={},summaryTotal=0,reportMode='all'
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
filter.add(new Option('Aktif','active'))
filter.querySelector('[value=ready]').textContent='Semua siap diserahkan'
for(const [key,label] of [['waiting','Antrean'],['completedToday','Selesai hari ini'],['paidToday','Lunas hari ini'],['delivery','Semua antar aktif']])filter.add(new Option(label,key))
const measures={
 priority:[['late','Terlambat','M12 3L2 20h20L12 3ZM12 9v4m0 3v.5'],['today','Hari ini','M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M9 15h6'],['unpaid','Belum lunas','M4 3h16v18l-4-2-4 2-4-2-4 2zM8 9h8M8 14h5'],['courier','Siap antar','M2 17V5h12v12H8M14 9h5l3 4v4h-2M14 17h2M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0'],['counter','Siap ambil','M4 10v11h16V10M2 10l3-7h14l3 7H2M9 21v-7h6v7']],
 steps:flowIron.map(label=>['phase:'+label,label]).concat([['active','Aktif']]),
 cash:[['paidToday','Masuk hari ini'],['unpaid','Belum lunas']]
}
for(const [mode,set] of Object.entries(measures))for(const [key,label,path] of set){
 if(!filter.querySelector(`option[value="${key}"]`))filter.add(new Option(key==='today'?'Tenggat hari ini':label,key))
 const button=document.createElement('button');button.dataset.quick=key;button.dataset.group=mode;button.hidden=mode!=='priority'
 button.innerHTML=`${path?`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`:''}<span>${label}</span><strong>0</strong>${mode==='cash'?'<small></small>':''}`
 button.onclick=()=>showOrders(filter.value===key?'all':key)
 quickStats.append(button)
}
for(const modeButton of $('#statModes').children)modeButton.onclick=()=>{
 const mode=modeButton.dataset.mode
 quickStats.dataset.mode=mode
 for(const b of $('#statModes').children)b.setAttribute('aria-pressed',String(b===modeButton))
 for(const b of quickStats.children)b.hidden=b.dataset.group!==mode
}
 $('#rates').innerHTML=services.map((s,i)=>`<fieldset><legend>${s.treatment}</legend><label>Tarif per ${s.unit}<input type="text" inputmode="numeric" name="rate${i}" placeholder="Tanya via WA"></label><label>Durasi (hari)<input type="number" inputmode="numeric" name="days${i}" min="1" max="30" step="1" placeholder="${s.days}"></label></fieldset>`).join('')
 $('#rates').oninput=e=>{
  const field=e.target
  if(!field.name.startsWith('rate'))return
  const raw=field.value.replace(/\D/g,'')
  field.setCustomValidity(Number(raw)>9999999?'Tarif maksimal Rp9.999.999':'')
  field.value=raw?Number(raw).toLocaleString('id-ID'):''
 }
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
const filterToggle=document.createElement('button')
filterToggle.id='filterToggle';filterToggle.textContent='Filter';filterToggle.setAttribute('aria-expanded','false')
$('.lookup').after(filterToggle)
filterToggle.onclick=()=>filterToggle.setAttribute('aria-expanded',String(filterToggle.getAttribute('aria-expanded')!=='true'))
$('#search').placeholder='Nama, WA, nota'
const suggestedRates=[8000,10000,6000,12000,15000,35000,50000,20000,30000,15000,22000,35000,50000,30000,45000,10000,20000,35000,25000,12000,15000]
const suggest=document.createElement('button')
suggest.type='button';suggest.textContent='Isi tarif kosong dengan harga usulan';suggest.disabled=true
$('#rates').after(suggest)
function settingsPart(part){
 for(const b of $('#sections').children)b.setAttribute('aria-pressed',String(b.dataset.part===part))
 $('#merchant').hidden=part!=='qr';store.hidden=part==='qr'
 store.dataset.part=part
}
for(const b of $('#sections').children)b.onclick=()=>settingsPart(b.dataset.part)
settingsPart('rates')
store.addEventListener('invalid',e=>settingsPart(e.target.closest('.pair')?'profile':'rates'),true)
suggest.onclick=()=>{
 if(suggestedRates.length!==services.length)return
 services.forEach((s,i)=>{
  const field=store.elements['rate'+i]
  if(!rates[i]&&!parseMoney(field.value)){field.value=suggestedRates[i].toLocaleString('id-ID');field.setCustomValidity('')}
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
  try{closings=(await f.getDoc(f.doc(db,'store','private'))).data()?.closings||{}}catch{closings={}}
  drawReport()
  rates=services.map((s,i)=>Number(data.rates?.[i])||0)
  days=services.map((s,i)=>Number(data.days?.[i])||s.days)
  for(const key of ['address','hours'])store.elements[key].value=store.elements[key].defaultValue=data[key]||''
  services.forEach((s,i)=>{store.elements['rate'+i].value=rates[i]?rates[i].toLocaleString('id-ID'):'';store.elements['days'+i].value=Number(data.days?.[i])||''})
  suggest.hidden=rates.every(Boolean)
  suggest.disabled=false;store.querySelector('.primary').disabled=false
  if(location.hash==='#tarif'){navigate('settings');suggest.click()}
 }catch{note.textContent='Profil belum bisa dimuat. Periksa aturan Firestore.'}
}
store.onsubmit=async e=>{
 e.preventDefault();const {db,f}=await session,el=store.elements
 const nextRates=services.map((s,i)=>parseMoney(el['rate'+i].value)||0)
 const nextDays=services.map((s,i)=>Math.max(1,Math.min(30,Math.round(Number(el['days'+i].value))||s.days)))
 const changes={rates:nextRates}
 if(el.address.value!==el.address.defaultValue)changes.address=el.address.value.trim()
 if(el.hours.value!==el.hours.defaultValue)changes.hours=el.hours.value.trim()
 if(nextDays.some((v,i)=>v!==days[i]))changes.days=nextDays
 try{await f.setDoc(f.doc(db,'store','public'),changes,{merge:true});rates=nextRates;days=nextDays;for(const key of ['address','hours'])el[key].defaultValue=el[key].value;note.textContent='Pengaturan tersimpan.';navigate('queue');resetSuggestions();if(location.hash==='#tarif')history.replaceState(null,'',location.pathname)}
 catch{note.textContent='Pengaturan gagal disimpan.'}
}
function resetSuggestions(){
 suggest.hidden=rates.every(Boolean);rateGroup.closest('label').hidden=false
 Array.from($('#rates').children).forEach((row,i)=>row.querySelector('legend').textContent=services[i].treatment)
 showRates()
}
function clearDesk(){
 cancelled=[];returning.replaceChildren();clearTimeout(searchTimer);pageIndex=0
 $('#slip').close()
 resetSuggestions()
 sheet.close();options.replaceChildren();$('#trend').replaceChildren();$('#gauge').replaceChildren()
 navigate('queue');itemFilter.value='';filter.value='all'
  profitReport.reset()
  unsubscribe();orders=[];closings={};desk.hidden=true;exit.hidden=true;activeCode='';add.reset();login.reset();login.hidden=false;$('#orders').replaceChildren();$('#search').value='';$('#count').textContent='';$('#laporanIsi').replaceChildren();$('#cashNow').replaceChildren();$('#payMix').replaceChildren();$('#cashClose').replaceChildren();$('#checkoutPreview').replaceChildren()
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
 const paid=fields.initialPaid.value==='true'
 $('#payKind').hidden=!paid
 const method=paid?fields.method.value:''
 const cash=paid&&method==='Tunai'
 $('#checkoutCash').hidden=!cash
 const deliver=fields.delivery.value==='diantar'
 $('#addressField').hidden=fields.address.disabled=!deliver
 fields.address.required=deliver
 $('#handoverDate').textContent=deliver?'Rencana diantar (opsional)':'Rencana diambil (opsional)'
 if(cash)checkoutCash.sync()
}
const checkoutCash=cashHelper({input:fields.received,quick:$('#checkoutQuick'),change:$('#checkoutChange'),hint:$('#checkoutCashHint'),getTotal:()=>summaryTotal})
add.addEventListener('change',()=>{syncHandover();updateSummary()})
$('#more').onclick=()=>{
 for(const input of basket.querySelectorAll('input'))if(!input.reportValidity())return
 const row=addLine();row.scrollIntoView({block:'center'});row.querySelector('.pick').click()
}
function renderCheckoutPreview(lines,total,due){
 const paid=fields.initialPaid.value==='true',method=paid?fields.method.value:''
 const delivery=fields.delivery.value==='diantar'?'Diantar':'Diambil'
 const address=fields.address.value.trim(),phone=fields.phone.value.trim()
 const received=parseMoney(fields.received.value),hasReceived=fields.received.value.trim()!==''&&/\d/.test(fields.received.value)
 const payText=!paid?'Belum lunas · bayar saat penyerahan':!method?'Pilih metode pembayaran':`Lunas · ${method}${method==='Tunai'&&hasReceived?` · diterima ${money(received)}${received>=total?` · kembali ${money(received-total)}`:''}`:''}`
 const rows=lines.map(line=>{
  const service=services[line.service],name=service?.name||'Layanan',quantity=`${String(line.weight??'').replace('.',',')} ${service?.unit||''}`.trim()
  return `<div class="previewLine"><span>${esc(name)}<small>${esc(quantity)} × ${money(line.rate)}</small></span><b>${line.subtotal>0?money(line.subtotal):'—'}</b></div>`
 }).join('')
 $('#checkoutPreview').innerHTML=`<div class="previewHead"><span>Ringkasan nota</span><small>${esc(activeCode||'')}</small></div>
  <div class="previewRow"><span>Pelanggan</span><b>${esc(fields.customer.value.trim()||'Belum diisi')}</b></div>
  <div class="previewRow"><span>WhatsApp</span><b>${esc(phone||'Belum diisi')}</b></div>
  <div class="previewLines">${rows||'<p>Belum ada layanan.</p>'}</div>
  <div class="previewTotal"><span>Total</span><strong>${total?money(total):'—'}</strong></div>
  <div class="previewMeta"><span>${esc(delivery)}${delivery==='Diantar'?' · '+esc(address||'alamat belum diisi'):''}</span><span class="previewPay ${paid?(method&&(method!=='Tunai'||(hasReceived&&received>=total))?'ok':'warn'):'due'}">${esc(payText)}</span><span>Estimasi selesai ${esc(due?fmtDay(due):'—')}</span></div>`
}
function updateSummary(){
 if(!basket.children.length){summaryTotal=0;$('#checkoutPreview').replaceChildren();return {lines:[],total:0,due:todayISO()}}
 const lines=Array.from(basket.children,(row,index)=>{
  const service=+row.querySelector('[name=service]').value,weight=+row.querySelector('[name=weight]').value,rate=+row.querySelector('[name=rate]').value
  const subtotal=Math.round(weight*rate)
  row.querySelector('.lineName').textContent=`Cucian ${index+1}`
  row.querySelector('.subtotal').textContent=subtotal>0?money(subtotal):'—'
  return {service,weight,rate,subtotal}
 })
 const total=lines.reduce((sum,l)=>sum+l.subtotal,0),due=addDays(todayISO(),Math.max(...lines.map(l=>estDays(l.service))))
 summaryTotal=total
 $('#sum').innerHTML=`<span>${lines.length} layanan</span><strong>Total: ${total?money(total):'—'}</strong><small>Estimasi selesai: ${fmtDay(due)}</small>`
 checkoutCash.refresh(total)
 renderCheckoutPreview(lines,total,due)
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
  const write=withPayment=>f.runTransaction(db,async tx=>{
   const old=(await tx.get(ref)).data()
   if(!previous&&old)throw Error('Kode nota sudah dipakai. Cek daftar sebelum membuat nota baru.')
   if(previous&&(!old||old.cancelledAt||old.updated!==previous.updated||old.revision!==previous.revision))throw Error('Pesanan sudah berubah. Buka ulang dari daftar.')
   const updated=Date.now(),revision=(old?.revision||0)+1
   const event={at:updated,actor:auth.currentUser?.email||auth.currentUser?.uid||'Staf',action}
   const next={...old,...data,updated,revision,history:[...(old?.history||[]),event]}
   tx.set(ref,next)
   if(next.cancelledAt){tx.delete(tracking);return}
   const status={service:next.service,step:next.step,updated,due:next.due||'',pickup:next.pickup||''}
   if(withPayment&&typeof next.paid==='boolean'&&Number.isSafeInteger(next.total)&&next.total>=0){
    status.paid=next.paid;status.total=next.total
   }
   if(next.v===2)status.v=2
   if(next.lines?.length>1)status.services=[...new Set(next.lines.map(l=>l.service))]
   tx.set(tracking,status)
  })
  try{await write(true)}catch(error){
   if(error.code!=='permission-denied'||data.cancelledAt)throw error
   await write(false)
  }
 }catch(error){throw error.code?Error('Gagal menyimpan. Periksa koneksi dan akses gerai.'):error}
 finally{pending.delete(id);syncIndicator()}
}
async function changePayment(o){
 const choice=await askPayment(o)
 if(!choice)return
 const paid=!o.paid,now=Date.now()
 const method=paid?choice.method:''
 const changes=paid?{paid:true,paymentMethod:method,paidAt:now,cashReceived:method==='Tunai'?choice.received:0,change:method==='Tunai'?choice.change:0}:{paid:false,paymentMethod:'',paidAt:0,cashReceived:0,change:0}
 const label=paid?`Lunas · ${money(o.total)} · ${method}${method==='Tunai'?` · diterima ${money(choice.received)}, kembali ${money(choice.change)}`:''}`:`Pelunasan dikoreksi · ${o.paymentMethod||'metode lama'}`
 try{await save(o.id,changes,o,label)}
 catch(error){note.textContent=error.message;note.scrollIntoView({block:'center'})}
}
function handoverOrder(o){
 const status=stageState(o),{flow,step:state}=status,deliver=o.delivery==='diantar',lines=linesOf(o)
 panel('Serahkan · '+o.id,'handover');options.onkeydown=null
 const lead=document.createElement('div');lead.className='sheetLead'
 lead.innerHTML=`<span class="sheetKicker">Penyerahan cucian</span><strong>${esc(o.name)}</strong><small>${esc(o.id)} · ${deliver?'Diantar':'Diambil'} · ${esc(lines.map(line=>services[line.service]?.name||'Cucian').join(' · '))}</small>`
 const summary=document.createElement('div');summary.className='handoverSummary'
 summary.innerHTML=`${serviceRows(lines)}${deliver?`<p class="handoverAddress">${esc(o.address||'Alamat belum tercatat')}</p>`:''}<p class="sheetNote">${deliver?'Pastikan alamat dan penerima sesuai sebelum menandai diantar.':'Pastikan cucian sudah diterima pelanggan sebelum ditandai selesai.'}</p>`
 const amount=document.createElement('div');amount.className='sheetAmount'
 amount.innerHTML=`<span>${o.paid?'Sudah lunas':'Total tagihan'}</span><strong>${money(o.total)}</strong>${o.paid?`<small>${esc(o.paymentMethod||'Metode lama')}${o.paymentMethod==='Tunai'&&o.cashReceived?` · diterima ${money(o.cashReceived)} · kembali ${money(o.change||0)}`:''}</small>`:''}`
 options.append(lead,summary,amount)
 const alert=document.createElement('p');alert.className='sheetError';alert.setAttribute('role','alert')
 const actions=document.createElement('div');actions.className='sheetActions'
 const ok=document.createElement('button');ok.type='button';ok.id='handoverConfirm';ok.className='primary'
 actions.append(ok);options.append(alert,actions)
 let picker=null,valid=!!o.paid
 if(!o.paid){
  picker=paymentPicker(o.total)
  options.insertBefore(picker.el,alert)
  const sync=()=>{
   valid=picker.valid;ok.disabled=!valid
   const method=picker.el.querySelector('[name=paymentChoice]:checked')?.value||''
   if(!method){ok.textContent='Pilih metode pembayaran';return}
   if(method!=='Tunai'){ok.textContent=`Serahkan & catat ${method}`;return}
   const input=picker.el.querySelector('[name=paymentCash]'),entered=input.value.trim()!==''&&/\d/.test(input.value)
   ok.textContent=!entered?'Masukkan uang diterima':parseMoney(input.value)<Number(o.total)?'Uang diterima masih kurang':`Serahkan & lunas · ${money(o.total)}`
  }
  picker.el.addEventListener('paymentchange',sync)
  sync()
 }else ok.textContent='Selesaikan penyerahan'
 ok.onclick=async()=>{
  if(ok.disabled)return
  const value=o.paid?null:picker.getValue()
  if(!o.paid&&!value)return
  ok.disabled=true;ok.textContent='Menyimpan…';alert.textContent=''
  const completedAt=Date.now(),changes={step:flow.length-1,completedAt,v:2}
  if(!o.paid){
   changes.paid=true;changes.paymentMethod=value.method;changes.paidAt=completedAt
   changes.cashReceived=value.method==='Tunai'?value.received:0;changes.change=value.method==='Tunai'?value.change:0
  }
  const action=o.paid?`Diserahkan${deliver?' (diantar)':' (diambil)'}`:`Diserahkan & lunas · ${money(o.total)} · ${value.method}${value.method==='Tunai'?` · diterima ${money(value.received)}, kembali ${money(value.change)}`:''}`
  try{
   await save(o.id,changes,o,action)
   sheet.close();note.textContent=`${o.name} sudah diserahkan${o.paid?'':` dan lunas ${money(o.total)} via ${value.method}`}.`
  }catch(error){alert.textContent=error.message;ok.disabled=false;ok.textContent=o.paid?'Selesaikan penyerahan':'Coba simpan lagi'}
 }
}
function manageOrder(o){
 panel('Kelola · '+o.id,'editor');options.onkeydown=null
 const form=document.createElement('form');form.className='orderEditor';options.append(form)
 const history=(o.history||[]).slice().reverse().map(h=>`<div class="change"><b>${esc(h.action)}</b><small>${esc(new Date(h.at).toLocaleString('id-ID'))} · ${esc(h.actor)}</small></div>`).join('')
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
  calendar(el.due,'Estimasi selesai');calendar(el.pickup,'Jadwal ambil atau antar')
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
 const paid=fields.initialPaid.value==='true',method=paid?fields.method.value:''
 if(paid&&!method){alertBox.textContent='Pilih metode pembayaran.';add.querySelector('[name=method]')?.focus();return}
 let cashReceived=0,change=0
 if(paid&&method==='Tunai'){
  const cash=checkoutCash.refresh(total)
  if(!cash.valid){alertBox.textContent=cash.entered?`Uang diterima masih kurang ${money(total-cash.amount)}.`:'Masukkan nominal uang yang diterima.';fields.received.focus();return}
  cashReceived=cash.received;change=cash.change
 }
 const id=activeCode,button=$('#add .primary');button.disabled=true;alertBox.textContent='Menyimpan ke Firebase…'
 const data={name:fields.customer.value.trim(),phone,service:lines[0].service,lines,total,step:0,due,pickup,delivery:fields.delivery.value,paid,paidAt:paid?Date.now():0,paymentMethod:paid?method:'',cashReceived:paid&&method==='Tunai'?cashReceived:0,change:paid&&method==='Tunai'?change:0,created:Date.now(),v:2}
 try{
  if(data.delivery==='diantar')data.address=address
  await save(id,data,null,paid?`Dibuat dan lunas · ${method}${method==='Tunai'?` · diterima ${money(cashReceived)}, kembali ${money(change)}`:''}`:'Pesanan dibuat')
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
const paymentMethods=['Tunai','QRIS','Transfer']
const reportMethod=o=>paymentMethods.includes(o.paymentMethod)?o.paymentMethod:'Lainnya'
function reportTotals(){
 const day=todayISO()
 const paid=orders.filter(o=>o.paid).map(o=>({...o,paidTime:paymentTime(o)})).sort((a,b)=>b.paidTime-a.paidTime)
 const today=paid.filter(o=>iso(new Date(o.paidTime))===day)
 const sum=list=>list.reduce((total,o)=>total+(Number(o.total)||0),0)
 const methods={Tunai:0,QRIS:0,Transfer:0,Lainnya:0},counts={Tunai:0,QRIS:0,Transfer:0,Lainnya:0}
 for(const o of today){const method=reportMethod(o);methods[method]+=Number(o.total)||0;counts[method]++}
 const outstanding=orders.filter(o=>!o.paid).sort((a,b)=>{
  const da=deadline(a,stageName(stageState(a)))||'9999-12-31',db=deadline(b,stageName(stageState(b)))||'9999-12-31'
  return da.localeCompare(db)||(a.created||0)-(b.created||0)
 })
 return {day,paid,today,methods,counts,totalToday:sum(today),outstanding,outstandingTotal:sum(outstanding)}
}
const diffText=value=>value===0?'Sesuai':`${value<0?'Kurang ':'Lebih '}${money(Math.abs(value))}`
async function saveClosing(record,remove=false){
 if(!navigator.onLine||cached)throw Error('Tunggu sampai data tersinkron sebelum mengubah cek tunai.')
 const {db,f}=await session
 let saved
 await f.runTransaction(db,async tx=>{
  const ref=f.doc(db,'store','private'),old=(await tx.get(ref)).data()||{}
  const next={...(old.closings||{})}
  if(remove){
   if(next[record.date]?.closedAt!==record.closedAt)throw Error('Catatan sudah berubah. Muat ulang halaman dulu.')
   delete next[record.date]
   saved=next
   tx.set(ref,{...old,closings:next});return
  }
  next[record.date]=record
  const pruned={}
  for(const key of Object.keys(next).sort().slice(-180))pruned[key]=next[key]
  tx.set(ref,{...old,closings:pruned})
  saved=pruned
 })
 closings=saved
}
function confirmClosingRemoval(key){
 const record=closings[key]
 panel('Hapus hasil cek tunai?','cashclose');options.onkeydown=null
 options.innerHTML=`<p>${fmtDay(key)} · ${money(record.actualCash)}</p><p>Transaksi pelanggan tetap tersimpan.</p><p role="alert"></p><div class="row"><button type="button">Batal</button><button type="button" class="primary">Hapus catatan</button></div>`
 const [cancel,remove]=options.querySelectorAll('button')
 cancel.onclick=()=>sheet.close();cancel.focus()
 remove.onclick=async()=>{
  remove.disabled=true
  try{
   await saveClosing({...record,date:key},true)
   if(options.contains(remove))sheet.close()
   drawReport();note.textContent='Hasil cek tunai dihapus.'
  }catch(error){
   if(options.contains(remove))options.querySelector('[role=alert]').textContent=error.code?'Gagal menghapus. Periksa akses gerai.':error.message
   remove.disabled=false
  }
 }
}
for(const button of $('#reportTabs').children)button.onclick=()=>{
 for(const tab of $('#reportTabs').children){
  tab.setAttribute('aria-pressed',String(tab===button))
  $('#'+tab.dataset.pane).hidden=tab!==button
 }
}
function openCloseCash(){
 const existing=closings[todayISO()]
 panel('Cek uang tunai','cashclose');options.onkeydown=null
 const form=document.createElement('form');form.className='cashCloseForm';options.append(form)
 let summary=reportTotals()
 const instant=value=>new Date(value).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})
 form.innerHTML=`<div class="sheetLead"><strong>${fmtDay(todayISO())}</strong><small>Hitung uang dari pelanggan setelah memberi kembalian. Sisihkan uang awal laci.</small></div>
 <div class="reconBox"><div class="reconMain"><span>Pembayaran tunai hari ini</span><strong id="closingExpected">${money(summary.methods.Tunai)}</strong></div></div>
 <label class="moneyField">Hasil hitunganmu (Rp)<input name="actualCash" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="${existing?esc(formatMoneyValue(existing.actualCash)):''}"></label>
 <div class="quickCash closingQuick"><button type="button" data-exact="1">Sesuai sistem</button></div>
 <div class="changeLine"><span>Selisih</span><output class="changeValue" id="closingDiff">—</output></div>
 <p class="cashHint" id="closingHint" role="status"></p>
 <label>Catatan (opsional)<input name="note" maxlength="160" autocomplete="off" placeholder="Contoh: setoran kasir pagi" value="${existing?esc(existing.note||''):''}"></label>
 <p class="sheetError" role="alert"></p>
 <div class="sheetActions"><button type="submit" class="primary" id="saveClosing" disabled>Simpan hasil cek</button></div>`
 const actual=form.elements.actualCash,diff=form.querySelector('#closingDiff'),hint=form.querySelector('#closingHint'),error=form.querySelector('[role=alert]'),save=form.querySelector('#saveClosing'),expected=form.querySelector('#closingExpected'),exact=form.querySelector('[data-exact]')
 function update(){
  const entered=actual.value.trim()!==''&&/\d/.test(actual.value),amount=parseMoney(actual.value),difference=amount-summary.methods.Tunai
  save.disabled=!entered
  if(!entered){diff.textContent='—';diff.dataset.state='empty';hint.textContent='Masukkan jumlah uang fisik yang ada di laci.';return}
  diff.textContent=diffText(difference);diff.dataset.state=difference===0?'ok':difference<0?'short':'over'
  hint.textContent=difference===0?'Uang fisik sesuai dengan catatan sistem.':difference<0?`Uang fisik kurang ${money(-difference)} dari catatan sistem.`:`Uang fisik lebih ${money(difference)} dari catatan sistem.`
 }
 actual.oninput=()=>{const raw=actual.value.replace(/[^\d]/g,'');actual.value=raw?formatMoneyValue(Number(raw)):'';update()}
 exact.onclick=()=>{actual.value=summary.methods.Tunai?formatMoneyValue(summary.methods.Tunai):'0';update()}
 update()
 form.onsubmit=async e=>{
  e.preventDefault();if(save.disabled)return
  const entered=actual.value.trim()!==''&&/\d/.test(actual.value);if(!entered)return
  const latest=reportTotals()
  if(latest.methods.Tunai!==summary.methods.Tunai||latest.totalToday!==summary.totalToday){
   summary=latest;expected.textContent=money(summary.methods.Tunai)
   error.textContent='Data pembayaran berubah. Periksa kembali nominal uang di laci lalu simpan.';update();return
  }
  const amount=parseMoney(actual.value),record={date:summary.day,expectedCash:summary.methods.Tunai,expectedTotal:summary.totalToday,qris:summary.methods.QRIS,transfer:summary.methods.Transfer,other:summary.methods.Lainnya,orderCount:summary.today.length,actualCash:amount,difference:amount-summary.methods.Tunai,note:form.elements.note.value.trim(),closedAt:Date.now(),actor:(await session).auth.currentUser?.email||(await session).auth.currentUser?.uid||'Staf'}
  save.disabled=true;save.textContent='Menyimpan…';error.textContent=''
  try{
   await saveClosing(record);sheet.close();note.textContent=`Hasil cek tunai tersimpan · ${diffText(record.difference)}.`;drawReport()
  }catch(err){error.textContent=err.message;save.disabled=false;save.textContent='Simpan hasil cek'}
 }
}
function drawReport(){
 const box=$('#laporanIsi'),info=reportTotals(),sum=list=>list.reduce((total,o)=>total+(Number(o.total)||0),0)
 profitReport.update(info.paid)
 $('#cashNow').innerHTML=`<button type="button" data-report="paidToday" aria-pressed="${reportMode==='paidToday'}"><span>Masuk hari ini</span><strong>${money(info.totalToday)}</strong><small>${info.today.length} nota lunas</small></button><button type="button" data-report="piutang" aria-pressed="${reportMode==='piutang'}"><span>Belum lunas</span><strong>${money(info.outstandingTotal)}</strong><small>${info.outstanding.length} nota seluruh periode</small></button>`
 $('#cashNow').onclick=e=>{const report=e.target.closest('[data-report]')?.dataset.report;if(!report)return;reportMode=reportMode===report?'all':report;drawReport()}
 $('#payMix').innerHTML=paymentMethods.map(method=>`<button type="button" data-method="${method}" aria-pressed="${reportMode==='method:'+method}"><span>${method} hari ini</span><strong>${money(info.methods[method])}</strong><small>${info.counts[method]} nota</small></button>`).join('')+(info.methods.Lainnya?`<div class="payOther"><span>Tanpa metode</span><strong>${money(info.methods.Lainnya)}</strong><small>${info.counts.Lainnya} nota</small></div>`:'')
 $('#payMix').onclick=e=>{const method=e.target.closest('button[data-method]')?.dataset.method;if(!method)return;const mode='method:'+method;reportMode=reportMode===mode?'all':mode;drawReport()}
 const closed=closings[info.day],currentCash=info.methods.Tunai,changed=closed&&Math.round(Number(closed.expectedCash)||0)!==Math.round(currentCash),differenceText=closed?diffText(closed.difference):'—'
 const times=Object.keys(closings).sort().reverse(),expanded=$('.closingHistory')?.open
 $('#cashClose').innerHTML=`<div class="cashCard"><h3>Pembayaran tunai hari ini</h3><strong class="cashAmount">${money(currentCash)}</strong>
 <p>Jumlah yang dibayar pelanggan dengan uang tunai setelah kembalian. QRIS dan transfer tidak dihitung.</p>
 ${closed?`<p>Hasil cek pukul ${new Date(closed.closedAt).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}: <b>${money(closed.actualCash)}</b> · ${differenceText}${closed.note?` · ${esc(closed.note)}`:''}</p>`:'<p>Contoh: pelanggan memberi Rp50.000 dan menerima kembalian Rp10.000. Yang dihitung Rp40.000.</p>'}
 ${changed?`<p class="cashWarning" role="status">Pembayaran tunai berubah sejak pengecekan. Cek kembali jumlahnya.</p>`:''}
 <button type="button" id="closeCashBtn" class="primary">${closed?'Cek ulang':'Cocokkan uang tunai'}</button></div>
 ${times.length?`<details class="closingHistory" ${expanded?'open':''}><summary>Riwayat cek tunai</summary><ul>${times.map(key=>{const item=closings[key];return `<li><b>${fmtDay(key)}</b><span>${money(item.actualCash)}</span><small>${diffText(item.difference)}</small><button type="button" data-remove="${esc(key)}" aria-label="Hapus cek tunai ${fmtDay(key)}">Hapus</button></li>`}).join('')}</ul></details>`:''}`
 for(const button of $('#cashClose').querySelectorAll('[data-remove]'))button.onclick=()=>confirmClosingRemoval(button.dataset.remove)
 $('#closeCashBtn').onclick=openCloseCash
 const mode=reportMode
 if(mode==='piutang'){
  $('#ledgerTitle').textContent='Pesanan belum lunas'
  box.innerHTML=info.outstanding.length?`<div class="debtList">${info.outstanding.map(o=>{const day=deadline(o,stageName(stageState(o)));return `<div class="debtRow"><div><b>${esc(o.name)}</b><small>${esc(o.id)} · ${esc((o.phone||'').replace(/^\+?62/,'0'))}</small><small>${day?`Tenggat ${fmtDay(day)}`:'Tanpa tenggat'}</small></div><strong>${money(o.total)}</strong><button type="button" data-pay="${esc(o.id)}">Catat bayar</button></div>`}).join('')}</div>`:'<p class="emptyNote">Tidak ada piutang.</p>'
  box.onclick=e=>{const id=e.target.closest('[data-pay]')?.dataset.pay;if(!id)return;const target=orders.find(o=>o.id===id);if(target)changePayment(target)}
  return
 }
 let ledger=info.paid,title='Pembayaran terbaru'
 if(mode==='paidToday'){ledger=info.today;title='Pembayaran hari ini'}
 if(mode.startsWith('method:')){const method=mode.slice(7);ledger=info.today.filter(o=>reportMethod(o)===method);title=`Pembayaran ${method} hari ini`}
 $('#ledgerTitle').textContent=title
 if(!ledger.length){box.innerHTML=`<p class="emptyNote">Belum ada pembayaran${mode.startsWith('method:')?' dengan metode ini':mode==='paidToday'?' hari ini':''}.</p>`;return}
 const atKey=o=>iso(new Date(o.paidTime))
 const groups=new Map()
 for(const order of ledger){const key=atKey(order);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(order)}
 box.innerHTML=`<div class="ledgerSummary">${ledger.length} nota · <strong>${money(sum(ledger))}</strong></div>`
 let cursor=0
 const batches=[...groups.values()],more=document.createElement('button');more.type='button';more.textContent='Lihat hari sebelumnya';more.className='older'
 function nextDays(){
  for(const batch of batches.slice(cursor,cursor+7)){
   const day=batch[0].paidTime,titleDay=new Date(day).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
   box.insertAdjacentHTML('beforeend',`<section class="ledger"><h4>${titleDay}<strong>${money(sum(batch))}</strong></h4>${batch.map(o=>{
    const cash=o.paymentMethod==='Tunai'&&o.cashReceived?`<small class="cashLine">Tunai diterima ${money(o.cashReceived)} · kembali ${money(o.change||0)}</small>`:''
    return `<details><summary><b>${esc(o.name)}</b><strong>${money(o.total)}</strong><small>${new Date(o.paidTime).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})} · ${esc(o.paymentMethod||'Metode tidak tercatat')}</small><small class="ledgerId">${esc(o.id)}</small>${cash}<span class="ledgerToggle"><span>Lihat rincian</span><span>Tutup rincian</span></span></summary><div>${serviceRows(linesOf(o))}<button type="button" data-slip="${esc(o.id)}">Lihat struk</button></div></details>`
   }).join('')}</section>`)
  }
  cursor+=7
  if(cursor<batches.length)box.append(more);else more.remove()
 }
 more.onclick=nextDays;nextDays()
 box.onclick=e=>{const id=e.target.closest('[data-slip]')?.dataset.slip;if(id)openSlip(id,null,notaText(ledger.find(o=>o.id===id)))}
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
const checkoutIcons={diambil:'M4 10v11h16V10M2 10l3-7h14l3 7H2M9 21v-7h6v7',diantar:'M2 17V5h12v12H8M14 9h5l3 4v4h-2M14 17h2M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',false:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',true:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6'}
for(const radio of add.querySelectorAll('[name=delivery],[name=initialPaid]'))radio.insertAdjacentHTML('afterend',actionIcon(checkoutIcons[radio.value]))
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
 if(key.startsWith('phase:'))return stageState(o).flow[step]===key.slice(6)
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
 const totals={active:0,late:0,today:0,courier:0,counter:0,unpaid:0,paidToday:0}
 const amounts={paidToday:0,unpaid:0},phases={}
 for(const o of orders){
  const state=states.get(o.id),stage=stageName(state)
  const phase='phase:'+state.flow[state.step]
  phases[phase]=(phases[phase]||0)+1
  for(const key in totals)if(matchesOrder(key,o,state.step,stage)){
   totals[key]++
   if(key in amounts)amounts[key]+=Number(o.total)||0
  }
 }
 const {active}=totals,readyCount=totals.counter+totals.courier
 for(const button of quickStats.children){
  const key=button.dataset.quick
  const count=totals[key]??phases[key]??0
  const cash=button.dataset.group==='cash'
  button.querySelector('strong').textContent=cash?money(amounts[key]):count
  if(cash)button.querySelector('small').textContent=`${count} nota${key==='unpaid'?' keseluruhan':''}`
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
async function advanceOrder(o,button){
 const status=stageState(o),{flow,step:state}=status,next=state+1
 if(next>=flow.length)return
 button.disabled=true;const previous=button.innerHTML;button.textContent='Menyimpan…';note.textContent='Menyimpan status…'
 const completedAt=next===flow.length-1?Date.now():0
 const payment=o.paid&&!o.paidAt?{paidAt:paymentTime(o)}:{}
 try{
  await save(o.id,{step:next,completedAt,...payment,v:2},o,`${flow[state]} → ${flow[next]}`)
  note.textContent=`${o.name} → ${flow[next]}.`
 }catch(error){note.textContent=error.message;button.disabled=false;button.innerHTML=previous}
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
  const lines=linesOf(o),status=stageState(o),{flow,step:state}=status,stage=stageName(status),cancelled=!!o.cancelledAt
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
   <div class="detail">${serviceRows(lines)}${dates.length?`<small>${esc(dates.join(' · '))}</small>`:''}${deliver&&stage!=='done'?`<div class="destination"><b>Alamat antar</b> ${esc(o.address||'Konfirmasi alamat via WhatsApp')}</div>`:''}</div>
   <div class="stageControl"><span class="stageControlLabel">Ubah tahap</span><select data-step="${state}" data-stage="${stage}" aria-label="Status ${esc(o.name)}"></select></div>
   <div class="bill" data-paid="${!!o.paid}"><strong>${money(o.total)}</strong><small>${o.paid?'Lunas':'Belum lunas'}</small>${o.paid&&o.paymentMethod?`<span class="method">${esc(o.paymentMethod)}</span>`:''}</div>
   <div class="orderActions" role="group" aria-label="Tindakan untuk ${esc(o.name)}"><button type="button" class="receiptLink" aria-label="Lihat struk PNG">Struk</button><div class="tools"><a target="_blank" rel="noopener"></a></div></div>`
  if(old?.querySelector('.detail details[open]'))card.querySelector('.detail details')?.setAttribute('open','')
  const contact=card.querySelector('.contact'),view=card.querySelector('.tracking'),send=card.querySelector('.tools a')
  contact.href=wa(o.phone,`Halo ${o.name}, saya dari Bilas Laundry. Mengenai pesanan ${o.id}, `)
  view.href='cek.html#'+o.id;view.title='Buka halaman status pelanggan'
  const manage=document.createElement('button');manage.type='button';manage.className='manage';manage.textContent='Kelola';manage.onclick=()=>manageOrder(o)
  if(cancelled){
   view.removeAttribute('href');view.textContent=o.id;contact.remove();card.querySelector('.stageControl').innerHTML='<span class="cancelledNote">Dibatalkan</span>'
   card.querySelector('.orderActions').replaceChildren(manage);card.querySelector('.bill small').textContent='Dibatalkan'
   card.querySelector('.detail small').textContent=o.reason||'Pesanan dibatalkan';card.querySelector('.destination')?.remove()
  }else{
   if(!o.paid)card.querySelector('.phoneRow').append(manage)
   const isReady=state===flow.length-2,msg=isReady?readyText(o):notaText(o),sendURL=wa(o.phone,msg)
   const receipt=card.querySelector('.receiptLink')
   receipt.insertAdjacentHTML('afterbegin',actionIcon('M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h5'))
   receipt.onclick=()=>openSlip(o.id,null,msg)
   send.innerHTML=actionIcon('M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5ZM8 10h8M8 14h5')+(isReady?'Kabari':'Kirim nota')
   send.title=isReady?`Kabari siap ${deliver?'diantar':'diambil'} + struk via WhatsApp`:'Kirim nota + struk via WhatsApp'
   send.setAttribute('aria-label',send.title)
   send.href=sendURL;send.onclick=e=>shareOrderSlip(e,o,msg,sendURL,send)
   if(o.paid)card.querySelector('.tools').append(manage)
   else{
    const pay=document.createElement('button');pay.type='button';pay.className='settle';pay.textContent='Catat bayar'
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
  }
  const fold=document.createElement('details'),summary=document.createElement('summary')
  fold.className='invoice';fold.open=!!old?.querySelector('.invoice[open]')
  const first=services[lines[0].service],label=first?.treatment||'Cucian'
  const brief=lines.length>1?lines.length+' layanan · '+lines.slice(0,2).map(l=>items[services[l.service]?.item]?.name||'Cucian').join(', '):`${first?.item?first.name:label} · ${String(lines[0].weight??'').replace('.',',')} ${first?.unit||''}`
  const timing=stage==='done'?'':day===summaryDay?'Hari ini':day&&day<summaryDay?'Terlambat':day?date(day):''
  const paidLabel=cancelled?'Dibatalkan':o.paid?'Lunas':'Belum lunas'
  const stageText=cancelled?'Dibatalkan':stage==='done'?'Selesai':stage==='ready'?'Siap diserahkan':flow[state]
  const progress=Math.round((state+1)/flow.length*100)
  summary.innerHTML=`<div class="summaryTop"><span class="who">${esc(o.name)}</span><strong class="summaryBill">${money(o.total)}</strong></div><div class="summaryMeta"><span class="brief">${esc(brief)}</span><span class="when">${esc([timing,stage==='done'?'':deliver?'Antar':'Ambil'].filter(Boolean).join(' · '))}</span></div><div class="summaryStatus"><span class="stageNow" data-phase="${cancelled?'cancelled':stage}"><span class="stageText"><b>${state+1}/${flow.length}</b> ${esc(stageText)}</span><span class="stageTrack" aria-hidden="true"><i style="width:${progress}%"></i></span></span><span class="payState" data-paid="${!!o.paid}">${paidLabel}${o.paid&&o.paymentMethod?' · '+esc(o.paymentMethod):''}</span></div>`
  summary.setAttribute('aria-label',`Rincian ${o.name}, ${brief}`)
  card.dataset.phase=cancelled?'cancelled':stage
  const extra=document.createElement('div');extra.className='extra'
  extra.append(card.querySelector('.customer'),card.querySelector('.detail'),card.querySelector('.stageControl'),card.querySelector('.bill'),card.querySelector('.orderActions'))
  fold.append(summary);card.append(extra)
  const see=document.createElement('button');see.type='button';see.className='see';see.textContent='Rincian';see.setAttribute('aria-expanded','false')
  see.onclick=()=>fold.open=!fold.open
  const actions=document.createElement('div');actions.className='cardActions'
  let advance=null
  if(!cancelled&&stage!=='done'){
   advance=document.createElement('button');advance.type='button';advance.className='advance primary'
   if(stage==='ready'){
    const hint=`Tahap ${state+1}/${flow.length} → ${flow.length}/${flow.length}`
    advance.innerHTML=`<span class="advanceCopy"><small>${hint}</small><span>${o.paid?'Serahkan cucian':'Serahkan & bayar'}</span></span><span class="advanceArrow" aria-hidden="true">→</span>`
    advance.onclick=()=>handoverOrder(o)
   }else{
    advance.innerHTML=`<span class="advanceCopy"><small>Tahap ${state+1}/${flow.length} · ${esc(flow[state])}</small><span>Lanjut ke ${esc(flow[state+1]||'Selesai')}</span></span><span class="advanceArrow" aria-hidden="true">→</span>`
    advance.onclick=()=>advanceOrder(o,advance)
   }
   actions.append(advance)
  }
  actions.append(see)
  function toggleDetail(){
   extra.hidden=!fold.open
   const open=fold.open
   see.textContent=open?'Tutup':'Rincian'
   see.setAttribute('aria-expanded',String(open))
   if(open)actions.classList.add('detailOpen');else actions.classList.remove('detailOpen')
  }
  fold.ontoggle=toggleDetail
  card.prepend(fold);card.append(actions)
  toggleDetail();fragment.append(card)
 }
 list.replaceChildren(fragment)
 $('#resultCount').textContent=`${results.length} pesanan`
 $('#filterToggle').textContent=filter.value==='all'&&!itemFilter.value?'Filter':'Filter •'
 $('#resetList').textContent=[filter.value!=='all'&&filter.selectedOptions[0]?.text,itemFilter.value&&itemFilter.selectedOptions[0]?.text,`${results.length} hasil`].filter(Boolean).join(' · ')+'   × Reset'
 if(!list.children.length)list.textContent=q||itemFilter.value||filter.value!=='all'?'Tidak ada hasil.':'Belum ada pesanan. Pilih Buat Pesanan untuk mencatat cucian pertama.'
 else list.insertAdjacentHTML('afterbegin','<div class="columns"><div>Pelanggan</div><div>Layanan</div><div>Tahap</div><div>Pembayaran</div><div>Tindakan</div></div>')
}
