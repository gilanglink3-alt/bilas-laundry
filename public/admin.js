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
function showOrders(key){
 $('#search').value='';itemFilter.value='';filter.value=key
 navigate('queue');renderList();window.scrollTo(0,0)
}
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
  if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
  note.textContent='';desk.hidden=false
  orders=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.created||0)-(a.created||0)||a.id.localeCompare(b.id))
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
  weight.min=weight.step=decimal?'0.01':'1';weight.value=decimal?'':'1'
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
 add.reset();alertBox.textContent=''
 activeCode=newCode();$('#codeInfo').textContent='Kode nota: '+activeCode
 fields.pickup.min=todayISO();syncDate();basket.replaceChildren();addLine(itemFilter.value||'0')
}
async function save(id,data,lines=data.lines){
 const {f,db}=await session,b=f.writeBatch(db),updated=Date.now()
 b.set(f.doc(db,'orders',id),{...data,updated},{merge:true})
 const tracking={service:data.service,step:data.step,updated,due:data.due||'',pickup:data.pickup||'',v:2}
 if(lines?.length>1)tracking.services=[...new Set(lines.map(l=>l.service))]
 b.set(f.doc(db,'tracking',id),tracking)
 await b.commit()
}
const statusURL=id=>siteURL+'cek.html#'+id
const linesOf=o=>o.lines?.length?o.lines:[{service:o.service,weight:o.weight,rate:o.rate,subtotal:o.total}]
const serviceList=o=>linesOf(o).map(l=>services[l.service]?.name||'—').join(', ')
function receipt(o){
 return linesOf(o).map(l=>{
  const s=services[l.service]
  return `Layanan: ${s.name}\nJumlah: ${l.weight} ${s.unit}${l.rate?' × '+money(l.rate):''} = ${money(l.subtotal)}`
 }).join('\n')
}
function notaText(o){
 return `Halo ${o.name}, cek pesanan Bilas Laundry di sini:\n${statusURL(o.id)}\nTerima kasih.`
}
function readyText(o){
 return `Halo ${o.name}, cucianmu di Bilas Laundry sudah siap diambil.\nCek status: ${statusURL(o.id)}\nTerima kasih.`
}
add.onsubmit=async e=>{
 e.preventDefault();const phone=fields.phone.value.replace(/[ +()-]/g,'').replace(/^0/,'62')
 if(!/^628\d{8,11}$/.test(phone)){alertBox.textContent='Periksa nomor WhatsApp Indonesia.';return}
 const {lines,total,due}=updateSummary(),pickup=fields.pickup.value||''
 if(lines.some(l=>!Number.isSafeInteger(l.subtotal)||l.subtotal<=0)){alertBox.textContent='Periksa jumlah dan tarif tiap cucian.';return}
 if(pickup&&pickup<todayISO()){alertBox.textContent='Rencana diambil tidak boleh sebelum hari ini.';return}
 const id=activeCode,button=$('#add .primary');button.disabled=true;alertBox.textContent='Menyimpan ke Firebase…'
  const paid=fields.initialPaid.value==='true'
  const data={name:fields.customer.value.trim(),phone,service:lines[0].service,lines,total,step:0,due,pickup,delivery:fields.delivery.value,paid,paidAt:paid?Date.now():0,created:Date.now(),v:2}
 try{
  await save(id,data)
  const o={...data,id};$('#search').value='';filter.value='all';itemFilter.value='';activeCode='';navigate('queue');draw();window.scrollTo(0,0);openSlip(id,o,notaText(o))
 }catch{alertBox.textContent='Gagal menyimpan. Periksa aturan Firestore.'}
 finally{button.disabled=false}
}
$('#search').oninput=renderList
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
function matchesOrder(key,o,step,stage){
 switch(key){
  case 'all':return true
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
 const totals={active:0,waiting:0,ready:0,unpaid:0,completedToday:0,paidToday:0}
 for(const o of orders){
  const state=states.get(o.id),stage=stageName(state)
  for(const key in totals)if(matchesOrder(key,o,state.step,stage))totals[key]+=key==='paidToday'?(Number(o.total)||0):1
 }
 const {active,ready:readyCount}=totals
 for(const button of quickStats.children){
  const key=button.dataset.quick
  button.lastElementChild.textContent=key==='paidToday'?money(totals[key]):totals[key]
 }
 badge.hidden=!active;badge.textContent=active>99?'99+':active
 badge.title=`${active} pesanan aktif`
 const metrics=[['process','Diproses',active-readyCount],['ready','Siap diambil',readyCount],['unpaid','Belum lunas',orders.length-paidOrders.length],['paid','Total lunas',money(paid)]]
 $('#count').innerHTML=metrics.map(([key,label,value],i)=>`<button data-filter="${key}" aria-pressed="${filter.value===key}"><small>${label}</small><strong>${value}</strong><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${metricIcons[i]}"/></svg></button>`).join('')
 $('#count').onclick=e=>{
  const key=e.target.closest('button')?.dataset.filter
  if(!key)return
  showOrders(key);$('[data-view=queue]').focus({preventScroll:true})
 }
 drawReport();overview();renderList()
}
function renderList(){
 syncFilter();syncItem()
 for(const button of document.querySelectorAll('#quickStats button,#count button'))button.setAttribute('aria-pressed',String((button.dataset.quick||button.dataset.filter)===filter.value))
 const list=$('#orders'),q=$('#search').value.trim().toLowerCase()
 const expanded=new Set([...list.querySelectorAll('article:has(details[open])')].map(row=>row.dataset.order))
 list.replaceChildren()
 for(const o of orders){
  if(!`${o.name} ${o.id} ${o.phone} ${o.phone.replace(/^62/,'0')}`.toLowerCase().includes(q))continue
  const lines=linesOf(o),svc=services[o.service];if(!svc||(itemFilter.value!==''&&!lines.some(l=>services[l.service]?.item===+itemFilter.value)))continue
  const status=stageState(o),{flow,step:state}=status,stage=stageName(status)
  if(!matchesOrder(filter.value,o,state,stage))continue
  const card=document.createElement('article')
  card.dataset.order=o.id
  const date=v=>new Date(v+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:v.slice(0,4)===todayISO().slice(0,4)?undefined:'numeric'})
  const dates=[o.due&&stage==='process'?'Estimasi '+date(o.due):'',o.pickup&&stage!=='done'?'Jadwal ambil '+date(o.pickup):''].filter(Boolean)
  card.innerHTML=`<div class="customer"><div><h3>${esc(o.name)}</h3><small>${esc(o.phone)}</small><a aria-label="Lihat status ${esc(o.id)}">${esc(o.id)} ↗</a></div></div>
   <div class="detail">${lines.length>1?`<details><summary>${lines.length} layanan</summary><p>${esc(receipt(o))}</p></details>`:`${svc.name} · ${esc(lines[0].weight)} ${svc.unit}`}<small>${dates.join(' · ')}</small></div>
   <div class="stageControl"><select data-step="${state}" data-stage="${stage}" aria-label="Status ${esc(o.name)}"></select><div class="trace" aria-hidden="true">${flow.map((_,i)=>`<i class="${i<=state?'filled':''}"></i>`).join('')}</div></div>
   <div class="bill" data-paid="${!!o.paid}"><strong>${money(o.total)}</strong><small>${o.paid?'Lunas':'Belum lunas'}</small></div>
   <div class="orderActions" role="group" aria-label="Tindakan untuk ${esc(o.name)}"><button class="receiptLink" aria-label="Lihat struk PNG">Struk</button><div class="tools"><a target="_blank" rel="noopener"></a></div></div>`
  if(expanded.has(o.id))card.querySelector('details')?.setAttribute('open','')
  const [view,send]=card.querySelectorAll('a');view.href='cek.html#'+o.id;view.title='Buka halaman status pelanggan'
  const isReady=state===flow.length-2,msg=isReady?readyText(o):notaText(o),sendURL=wa(o.phone,msg)
  card.querySelector('.receiptLink').onclick=()=>openSlip(o.id,null,msg)
  card.querySelector('.receiptLink').insertAdjacentHTML('afterbegin',actionIcon('M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h5'))
  send.innerHTML=actionIcon('M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5ZM8 10h8M8 14h5')+(isReady?'Kabari':'Kirim nota')
  send.title=isReady?'Kabari siap diambil + struk via WhatsApp':'Kirim nota + struk via WhatsApp'
  send.setAttribute('aria-label',send.title)
  send.href=sendURL;send.onclick=e=>shareOrderSlip(e,o,msg,sendURL,send)
  const pay=document.createElement('button');pay.type='button';pay.textContent=o.paid?'Koreksi lunas':'Tandai lunas';card.querySelector('.tools').append(pay)
  pay.className=o.paid?'correct':'settle'
  pay.insertAdjacentHTML('afterbegin',actionIcon(o.paid?'M4 5v6h6M4 11a8 8 0 1 1 2 7':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6'))
  pay.onclick=async()=>{
   if(!await askPayment(o)||!card.isConnected)return
   pay.disabled=true;const {db,f}=await session
   try{await f.updateDoc(f.doc(db,'orders',o.id),{paid:!o.paid,paidAt:o.paid?0:Date.now(),updated:Date.now()})}catch{pay.disabled=false;note.textContent='Pembayaran gagal disimpan.'}
  }
  const select=card.querySelector('select');flow.forEach((x,i)=>select.add(new Option(x,i)));select.value=String(state)
  select.onchange=async()=>{
   select.disabled=true;note.textContent='Menyimpan status…'
   const step=+select.value,completedAt=step===flow.length-1?Date.now():0
   const payment=o.paid&&!o.paidAt?{paidAt:paymentTime(o)}:{}
   try{await save(o.id,{service:o.service,step,completedAt,...payment,v:2,due:o.due||'',pickup:o.pickup||''},lines)}
   catch{note.textContent='Status gagal disimpan.';draw()}
  }
  picker(select,select.getAttribute('aria-label'))
  const control=card.querySelector('.pick')
  control.setAttribute('aria-description',`Tahap ${state+1} dari ${flow.length}`)
  list.append(card)
 }
 $('#resultCount').textContent=`${list.children.length} dari ${orders.length} pesanan`
 if(!list.children.length)list.textContent=q||itemFilter.value||filter.value!=='all'?'Tidak ada hasil.':'Belum ada pesanan. Pilih Buat Pesanan untuk mencatat cucian pertama.'
 else list.insertAdjacentHTML('afterbegin','<div class="columns"><div>Pelanggan / Nota</div><div>Layanan</div><div>Status</div><div>Pembayaran</div><div>Tindakan</div></div>')
}
