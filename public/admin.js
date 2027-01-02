const login=$('#login'),note=$('#note'),desk=$('#desk'),exit=$('#exit'),createPage=$('#createPage'),add=$('#add'),fields=add.elements
const money=n=>'Rp'+Math.round(Number(n)||0).toLocaleString('id-ID')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pad=n=>String(n).padStart(2,'0')
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`
const todayISO=()=>iso(new Date())
const addDays=(v,n)=>{const d=new Date(v+'T12:00');d.setDate(d.getDate()+n);return iso(d)}
let closures=storeClosures()
function workingDue(day,n){
 const remaining=Math.min(30,Math.max(1,Math.round(n)||1))
 for(let count=0;count<remaining;){
  day=addDays(day,1)
  if(!closures.closedDays.includes(new Date(day+'T12:00').getDay())&&!closures.closedDates.includes(day))count++
 }
 return day
}
const fmtDay=v=>v?new Date(v+'T12:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):''
const session=Promise.all([connect(),sdk('auth')]).then(async ([data,a])=>{
 const auth=a.initializeAuth(data.instance,{persistence:a.browserSessionPersistence})
 await auth.authStateReady();return {...data,auth,a}
})
let orders=[],unsubscribe=()=>{},rates=[],days=[],activeCode='',summaryTotal=0,reportMode='all'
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
 if(view==='schedule')window.refreshAgenda?.(todayISO())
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
 if(tab.dataset.view==='queue'&&inArchive())return showOrders('all',true)
 navigate(tab.dataset.view);window.scrollTo(0,0)
})
let pageIndex=0,lastQuery='',searchTimer
function showOrders(key,reset=false){
 if(reset){$('#search').value='';itemFilter.value=''}
 filter.value=key;pageIndex=0
 navigate('queue');renderList();window.scrollTo(0,0)
}
filter.options[0].text='Pesanan aktif'
filter.querySelector('[value=done]').text='Arsip selesai'
function inArchive(){return ['done','completedToday'].includes(filter.value)}
$('#archiveToggle').onclick=()=>showOrders(inArchive()?'all':'done',true)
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
 const rateGlyph=s=>{
  const t=s.treatment.toLowerCase()
  if(t.includes('ekspres'))return '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M12 10v3l2 1M9 3h6M18 6l1.5 1.5"/></svg>'
  if(t.includes('setrika')&&!t.includes('cuci'))return '<svg viewBox="0 0 24 24"><path d="M4 17h16l-2-5a4 4 0 0 0-4-3H8L5 14v3ZM8 9V6h6a4 4 0 0 1 4 4"/></svg>'
  if(t.includes('cuci')||t.includes('lipat'))return '<svg viewBox="0 0 24 24"><path d="M8 4 4 7l2 4 2-1v10h8V10l2 1 2-4-4-3-2 2h-4L8 4Z"/></svg>'
  return '<svg viewBox="0 0 24 24"><path d="M4 8h16v11H4zM8 8V5h8v3M8 12h8M8 16h5"/></svg>'
 }
 $('#rates').innerHTML=services.map((s,i)=>`<fieldset class="rateCard"><legend><span class="rateIcon" aria-hidden="true">${rateGlyph(s)}</span><span class="rateName">${s.treatment}</span></legend><div class="rateFields"><label><span>Tarif per ${s.unit}</span><span class="moneyField"><i>Rp</i><input type="text" inputmode="numeric" name="rate${i}" placeholder="Tanya via WA" aria-label="Tarif ${s.name} per ${s.unit}"></span></label><label><span>Durasi (hari)</span><input type="number" inputmode="numeric" name="days${i}" min="1" max="30" step="1" placeholder="${s.days}" aria-label="Durasi ${s.name} dalam hari"></label></div></fieldset>`).join('')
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
const syncCollection=calendar(fields.pickupAt)
fields.pickupAt.onchange=()=>{$('#collectLocation').hidden=!fields.pickupAt.value}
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
 suggest.type='button';suggest.disabled=true
 suggest.className='suggestRates'
 suggest.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/></svg><span>Isi tarif kosong dengan harga usulan</span>'
$('#rates').after(suggest)
function settingsPart(part){
 for(const b of $('#sections').children)b.setAttribute('aria-pressed',String(b.dataset.part===part))
 $('#merchant').hidden=part!=='qr';store.hidden=part==='qr'
 store.dataset.part=part
}
for(const b of $('#sections').children)b.onclick=()=>settingsPart(b.dataset.part)
settingsPart('rates')
const weeklyOff=$('#weeklyOff'),specialOff=$('#specialOff'),closureNote=$('#closureNote')
function renderClosures(){
 weeklyOff.replaceChildren();specialOff.replaceChildren();closureNote.textContent=''
 for(const i of [1,2,3,4,5,6,0]){
  const b=document.createElement('button');b.type='button';b.value=i;b.textContent=weekNames[i]
  b.setAttribute('aria-pressed',String(closures.closedDays.includes(i)))
  b.onclick=()=>{
   const selected=b.getAttribute('aria-pressed')==='true'
   if(!selected&&weeklyOff.querySelectorAll('[aria-pressed=true]').length===6){closureNote.textContent='Sisakan minimal satu hari buka.';return}
   b.setAttribute('aria-pressed',String(!selected));closureNote.textContent=''
  }
  weeklyOff.append(b)
 }
 closures.closedDates.forEach(addHoliday)
}
function addHoliday(day){
 if([...specialOff.children].some(b=>b.value===day)){closureNote.textContent='Tanggal ini sudah ditambahkan.';return}
 const b=document.createElement('button');b.type='button';b.value=day;b.textContent=fmtDay(day)+' ×'
 b.setAttribute('aria-label','Hapus libur '+fmtDay(day));b.onclick=()=>{b.remove();closureNote.textContent=''}
 specialOff.append(b);closureNote.textContent=''
}
calendar(store.elements.holiday,null,addHoliday)
store.addEventListener('invalid',e=>settingsPart(e.target.closest('.pair')?'profile':'rates'),true)
suggest.onclick=()=>{
 if(suggestedRates.length!==services.length)return
 services.forEach((s,i)=>{
  const field=store.elements['rate'+i]
  if(!rates[i]&&!parseMoney(field.value)){field.value=suggestedRates[i].toLocaleString('id-ID');field.setCustomValidity('')}
 })
 rateGroup.closest('label').hidden=true
 for(const [i,row] of [...$('#rates').children].entries()){
  row.hidden=false;row.querySelector('.rateName').textContent=services[i].name
 }
 suggest.hidden=true
 note.textContent='Cek tarif usulan. Tekan Simpan perubahan di bawah untuk menerbitkan harga.'
}
const profileKeys=['address','hours',...Object.keys(socialNames)]
for(const key of Object.keys(socialNames))store.elements[key].oninput=e=>e.target.setCustomValidity('')
async function loadProfile(){
 const {db,f}=await session
 suggest.disabled=true;store.querySelector('.primary').disabled=true
 try{
  const data=(await f.getDoc(f.doc(db,'store','public'))).data()||{}
  rates=services.map((s,i)=>Number(data.rates?.[i])||0)
  days=services.map((s,i)=>Number(data.days?.[i])||s.days)
  closures=storeClosures(data);renderClosures()
  for(const key of profileKeys)store.elements[key].value=store.elements[key].defaultValue=data[key]||''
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
 const nextClosures=storeClosures({closedDays:[...weeklyOff.querySelectorAll('[aria-pressed=true]')].map(b=>+b.value),closedDates:[...specialOff.children].map(b=>b.value)})
 for(const key of ['closedDays','closedDates'])if(nextClosures[key].join()!==closures[key].join())changes[key]=nextClosures[key]
 for(const key of profileKeys){
  const field=el[key],value=field.value.trim()
  if(field.value===field.defaultValue)continue
  if(socialNames[key]&&value&&!socialURL(key,value)){
   settingsPart('profile');field.setCustomValidity(`Masukkan username atau tautan profil ${socialNames[key]} yang benar.`);field.reportValidity();return
  }
  changes[key]=value
 }
 if(nextDays.some((v,i)=>v!==days[i]))changes.days=nextDays
 try{await f.setDoc(f.doc(db,'store','public'),changes,{merge:true});rates=nextRates;days=nextDays;closures=nextClosures;for(const key of profileKeys)el[key].defaultValue=el[key].value;note.textContent='Pengaturan tersimpan.';navigate('queue');resetSuggestions();if(location.hash==='#tarif')history.replaceState(null,'',location.pathname)}
 catch{note.textContent='Pengaturan gagal disimpan.'}
}
function resetSuggestions(){
 suggest.hidden=rates.every(Boolean);rateGroup.closest('label').hidden=false
 Array.from($('#rates').children).forEach((row,i)=>row.querySelector('.rateName').textContent=services[i].treatment)
 showRates()
}
function clearDesk(){
 bookings=[];sourceBooking=null;$('#agenda').replaceChildren();$('#nextRoutes').replaceChildren();$('#routeCount').hidden=true
 cancelled=[];returning.replaceChildren();clearTimeout(searchTimer);pageIndex=0
 $('#slip').close()
 resetSuggestions()
 sheet.close();options.replaceChildren();$('#trend').replaceChildren();$('#gauge').replaceChildren()
 navigate('queue');itemFilter.value='';filter.value='all'
  profitReport.reset()
  unsubscribe();orders=[];desk.hidden=true;exit.hidden=true;activeCode='';add.reset();login.reset();login.hidden=false;$('#orders').replaceChildren();$('#search').value='';$('#count').textContent='';$('#laporanIsi').replaceChildren();$('#cashNow').replaceChildren();$('#payMix').replaceChildren();$('#checkoutPreview').replaceChildren()
}
const loginButton=login.querySelector('.primary'),loginMessage=$('#loginMessage')
const bubble=$('#bubble'),motionOK=matchMedia('(prefers-reduced-motion: no-preference)')
bubble.onpointermove=e=>{
 if(!motionOK.matches)return
 const r=bubble.getBoundingClientRect()
 bubble.style.setProperty('--dx',`${(e.clientX-r.left)/r.width*18-9}%`)
 bubble.style.setProperty('--dy',`${(e.clientY-r.top)/r.height*18-9}%`)
}
bubble.onpointerleave=()=>{bubble.style.removeProperty('--dx');bubble.style.removeProperty('--dy')}
bubble.onclick=()=>{
 bubble.getAnimations().forEach(a=>a.cancel())
 bubble.animate(motionOK.matches?{transform:['none','scale(1.08,.88)','translateY(-13%) scale(.95,1.05)','translateY(2%) scale(1.03,.97)','none']}:{opacity:[.6,1]},{duration:motionOK.matches?720:160,easing:'ease-in-out'})
}
const reveal=$('#reveal'),password=$('#password')
function showPassword(show){
 password.type=show?'text':'password'
 reveal.setAttribute('aria-pressed',String(show))
}
function loginState(label='',error=''){
 if(label)showPassword(false)
 reveal.disabled=!!label
 login.setAttribute('aria-busy',String(!!label))
 loginButton.disabled=!!label
 loginButton.textContent=label||'Masuk ke dasbor'
 loginMessage.textContent=error
 for(const input of login.querySelectorAll('input'))input.disabled=!!label
}
session.then(({auth,a,db,f})=>a.onAuthStateChanged(auth,user=>{
 if(!user&&desk.hidden&&!login.hidden&&exit.hidden)return
 clearDesk();loginState();if(!user)return
 exit.hidden=false;note.textContent='';loginState('Memuat pesanan…');loadProfile()
 unsubscribe=f.onSnapshot(f.collection(db,'orders'),{includeMetadataChanges:true},snap=>{
  cached=snap.metadata.fromCache||false;syncIndicator()
  if(cached||snap.metadata.hasPendingWrites)return
  if(desk.hidden){login.hidden=true;loginState()}
  note.textContent='';desk.hidden=false
  const all=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.created||0)-(a.created||0)||a.id.localeCompare(b.id))
  bookings=all.filter(o=>o.booking&&!o.cancelledAt)
  orders=all.filter(o=>!o.booking&&!o.cancelledAt);cancelled=all.filter(o=>!o.booking&&o.cancelledAt)
  draw()
 },()=>{clearDesk();login.hidden=true;exit.hidden=false;note.textContent='Akses ditolak. Periksa UID staf dan aturan Firestore, lalu keluar.'})
 })).catch(()=>loginState('','Tidak bisa terhubung. Periksa internet lalu muat ulang halaman.'))
reveal.onclick=()=>showPassword(password.type==='password')
login.onreset=()=>showPassword(false)
login.onsubmit=async e=>{
 e.preventDefault();if(loginButton.disabled)return
 loginState('Memeriksa akun…')
 try{const {auth,a}=await session;await a.signInWithEmailAndPassword(auth,login[0].value.trim(),login[1].value)}
 catch(err){loginState('',err.code==='auth/network-request-failed'?'Koneksi terputus. Coba lagi.':err.code==='auth/too-many-requests'?'Terlalu banyak percobaan. Coba lagi nanti.':'Belum bisa masuk. Periksa email dan kata sandi.')}
}
exit.onclick=async()=>{const {a,auth}=await session;clearDesk();loginState();note.textContent='';await a.signOut(auth)}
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
  const active=!o.completedAt
  if(!found.has(phone))found.set(phone,{name:o.name,address:'',active})
  const entry=found.get(phone)
  if(active&&!entry.active){entry.active=true;entry.name=o.name}
  if(entry.name===o.name&&!entry.address&&o.address)entry.address=o.address
 }
 const ranked=[...found].sort((a,b)=>Number(b[1].active)-Number(a[1].active))
 for(const [phone,entry] of ranked.slice(0,4)){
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
 if(paid&&!fields.method.value){
  const radio=add.querySelector(`[name=method][value="${rememberedMethod()}"]`)
  if(radio)radio.checked=true
 }
 const method=paid?fields.method.value:''
 if(paid&&knownMethod(method))rememberMethod(method)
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
 const total=lines.reduce((sum,l)=>sum+l.subtotal,0),due=workingDue(todayISO(),Math.max(...lines.map(l=>estDays(l.service))))
 summaryTotal=total
 $('#sum').innerHTML=`<span>${lines.length} layanan</span><strong>Total: ${total?money(total):'—'}</strong><small>Estimasi selesai: ${fmtDay(due)}</small>`
 checkoutCash.refresh(total)
 renderCheckoutPreview(lines,total,due)
 return {lines,total,due}
}
add.oninput=updateSummary
let bookings=[],sourceBooking=null
function samePickup(a,b){
 return a?.id===b.id&&['created','name','phone','pickupAt','pickupAddress','pickupTime'].every(k=>a[k]===b[k])
}
function openNew(booking=null){
 sourceBooking=booking
 add.reset();syncHandover();returning.replaceChildren();selectedAddress='';alertBox.textContent=''
 activeCode=booking?.id||newCode();$('#codeInfo').textContent='Kode nota: '+activeCode
 fields.pickupAt.closest('label').hidden=!!booking
 if(booking){fields.customer.value=booking.name;fields.phone.value=booking.phone;selectedAddress=booking.pickupAddress;$('#codeInfo').textContent+=' · Sudah dijemput'}
 fields.pickup.min=todayISO();syncDate();syncCollection();fields.pickupAt.onchange();basket.replaceChildren();addLine(itemFilter.value||'0')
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
  const write=(withPayment,withQuantities=false)=>f.runTransaction(db,async tx=>{
   const old=(await tx.get(ref)).data()
   if(!previous&&old)throw Error('Kode nota sudah dipakai. Cek daftar sebelum membuat nota baru.')
   if(previous?.booking&&data.booking===false){
    if(!old||old.cancelledAt)throw Error('Jadwal sudah tidak aktif. Periksa menu Jadwal.')
    if(!old.booking)throw Error('Nota sudah dibuat. Cek kode '+id+' di Pesanan.')
    if(!old.pickedUpAt)throw Error('Tandai “Sudah dijemput” di Jadwal sebelum menyimpan.')
    if(!samePickup(previous,{...old,id}))throw Error('Data jemput berubah. Buka kembali Buat Pesanan dari Jadwal.')
   }else if(previous&&(!old||old.cancelledAt||old.updated!==previous.updated||old.revision!==previous.revision))throw Error('Pesanan sudah berubah. Buka ulang dari daftar.')
   const updated=Date.now(),revision=(old?.revision||0)+1
   const event={at:updated,actor:auth.currentUser?.email||auth.currentUser?.uid||'Staf',action}
   const next={...old,...data,updated,revision,history:[...(old?.history||[]),event]}
   tx.set(ref,next)
   if(next.booking)return
   if(next.cancelledAt){tx.delete(tracking);return}
   const status={service:next.service,step:next.step,updated,due:next.due||'',pickup:next.pickup||''}
   if(withPayment&&typeof next.paid==='boolean'&&Number.isSafeInteger(next.total)&&next.total>=0){
    status.paid=next.paid;status.total=next.total
   }
   if(next.v===2)status.v=2
    if(next.lines?.length>1)status.services=[...new Set(next.lines.map(l=>l.service))]
    if(withQuantities){
     const lines=linesOf(next)
     if(lines.every(l=>Number.isFinite(l.weight)&&l.weight>0)){
      status.quantities=(status.services||[next.service]).map(id=>lines.reduce((sum,l)=>sum+(l.service===id?l.weight:0),0))
     }
    }
   tx.set(tracking,status)
  })
  try{await write(true,true)}catch(error){
   if(error.code!=='permission-denied'||data.cancelledAt)throw error
   try{await write(true)}catch(legacyError){
    if(legacyError.code!=='permission-denied')throw legacyError
    await write(false)
   }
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
 panel((o.cancelledAt?'Riwayat':'Edit pesanan')+' · '+o.id,'editor');options.onkeydown=null
 const form=document.createElement('form');form.className='orderEditor';options.append(form)
 const history=(o.history||[]).slice().reverse().map(h=>`<div class="change"><b>${esc(h.action)}</b><small>${esc(new Date(h.at).toLocaleString('id-ID'))} · ${esc(h.actor)}</small></div>`).join('')
 form.innerHTML=`<strong>${esc(o.name)} · ${money(o.total)}</strong><details ${o.cancelledAt?'open':''}><summary>Riwayat transaksi</summary>${history||'<p>Belum ada perubahan tercatat.</p>'}</details>`
 if(o.cancelledAt)return
 form.insertAdjacentHTML('beforeend',`<label>Nama pelanggan<input name="customer" required maxlength="60" value="${esc(o.name)}"></label>
 <label>WhatsApp<input type="tel" name="phone" required value="${esc(o.phone.replace(/^62/,'0'))}"></label>
 <label>Estimasi selesai<input type="date" name="due" value="${esc(o.due)}"></label>
 <label>Jemput cucian oleh Bilas<input type="date" name="pickupAt" value="${esc(o.pickupAt)}"></label>
 <label>Alamat jemput<input name="pickupAddress" maxlength="200" value="${esc(o.pickupAddress)}"></label>
 <label>Jadwal ambil atau antar<input type="date" name="pickup" value="${esc(o.pickup)}"></label>
 <label>Alamat (kosongkan jika diambil di gerai)<input name="address" maxlength="200" value="${esc(o.address)}"></label>
 <button class="primary">Simpan perubahan</button><p role="alert"></p>
 ${o.paid?'<button type="button" class="danger">Koreksi pelunasan</button>':'<details><summary>Batalkan pesanan</summary><label>Alasan pembatalan<input name="reason" maxlength="180"></label><p>Nota diarsipkan dan tautan pelacakan dinonaktifkan.</p><button type="button" class="danger">Konfirmasi pembatalan</button></details>'}`)
  const el=form.elements,error=form.querySelector('[role=alert]')
  calendar(el.due,'Estimasi selesai');calendar(el.pickupAt,'Jemput cucian');calendar(el.pickup,'Jadwal ambil atau antar')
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
  changes.pickupAt=el.pickupAt.value
  changes.pickupAddress=changes.pickupAt?el.pickupAddress.value.trim():''
  if(changes.pickup&&changes.pickupAt>changes.pickup){error.textContent='Tanggal jemput harus sebelum atau sama dengan tanggal penyerahan.';return}
  if(o.pickedUpAt&&changes.pickupAt!==o.pickupAt)changes.pickedUpAt=0
  const labels={name:'nama',phone:'WhatsApp',address:'alamat',delivery:'penyerahan',due:'estimasi',pickup:'jadwal',pickupAt:'tanggal jemput',pickupAddress:'alamat jemput',pickedUpAt:'status jemput'}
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
function formError(message,field){
 alertBox.textContent=message
 if(!field)return
 const scope=field.closest('label')||field,visible=scope.querySelector?.('button.pick')||scope.querySelector?.('input:not([type=hidden])')||field
 field.setAttribute('aria-invalid','true')
 const clear=()=>{field.removeAttribute('aria-invalid');field.removeEventListener('input',clear);field.removeEventListener('change',clear)}
 field.addEventListener('input',clear);field.addEventListener('change',clear)
 scope.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
 visible.focus({preventScroll:true})
}
let invalidNoted=false
add.addEventListener('invalid',e=>{
 if(invalidNoted)return
 invalidNoted=true;setTimeout(()=>{invalidNoted=false})
 const name=e.target.name,message=name==='customer'?'Isi nama pelanggan.':name==='phone'?'Periksa nomor WhatsApp Indonesia.':name==='weight'||name==='rate'?'Periksa jumlah dan tarif tiap cucian.':name==='pickup'?'Jadwal tidak boleh sebelum hari ini.':name==='address'?'Isi alamat pengantaran.':''
 if(message)formError(message,e.target)
},true)
add.onsubmit=async e=>{
 e.preventDefault();if(!activeCode||pending.has(activeCode))return
 const phone=normalizePhone(fields.phone.value)
 if(!/^628\d{8,11}$/.test(phone)){formError('Periksa nomor WhatsApp Indonesia.',fields.phone);return}
 const {lines,total,due}=updateSummary(),pickup=fields.pickup.value||''
 const bad=lines.findIndex(l=>!Number.isSafeInteger(l.subtotal)||l.subtotal<=0)
 if(bad>=0){
  const row=basket.children[bad],weight=row?.querySelector('[name=weight]'),rate=row?.querySelector('[name=rate]')
  formError('Periksa jumlah dan tarif tiap cucian.',+(weight?.value)>0?(rate||weight):(weight||rate))
  return
 }
 if(pickup&&pickup<todayISO()){formError('Jadwal tidak boleh sebelum hari ini.',fields.pickup);return}
 const pickupAt=fields.pickupAt.value
 if(pickupAt&&(pickupAt<todayISO()||pickup&&pickupAt>pickup)){formError('Pilih tanggal jemput mulai hari ini hingga tanggal penyerahan.',fields.pickupAt.nextElementSibling);return}
 const address=fields.address.value.trim()
 if(fields.delivery.value==='diantar'&&!address){formError('Isi alamat pengantaran.',fields.address);return}
 const paid=fields.initialPaid.value==='true',method=paid?fields.method.value:''
 if(paid&&!method){formError('Pilih metode pembayaran.',add.querySelector('#payKind input[name=method]'));return}
 let cashReceived=0,change=0
 if(paid&&method==='Tunai'){
  const cash=checkoutCash.refresh(total)
  if(!cash.valid){formError(cash.entered?`Uang diterima masih kurang ${money(total-cash.amount)}.`:'Masukkan nominal uang yang diterima.',fields.received);return}
  cashReceived=cash.received;change=cash.change
 }
 const id=activeCode,button=$('#add .primary');button.disabled=true;alertBox.textContent='Menyimpan ke Firebase…'
 const data={name:fields.customer.value.trim(),phone,service:lines[0].service,lines,total,step:0,due,pickup,delivery:fields.delivery.value,paid,paidAt:paid?Date.now():0,paymentMethod:paid?method:'',cashReceived:paid&&method==='Tunai'?cashReceived:0,change:paid&&method==='Tunai'?change:0,created:Date.now(),v:2}
 try{
  if(data.delivery==='diantar')data.address=address
  if(pickupAt){data.pickupAt=pickupAt;data.pickupAddress=fields.pickupAddress.value.trim()}
  if(sourceBooking)data.booking=false
  await save(id,data,sourceBooking,paid?`Dibuat dan lunas · ${method}${method==='Tunai'?` · diterima ${money(cashReceived)}, kembali ${money(change)}`:''}`:'Pesanan dibuat')
  sourceBooking=null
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
for(const button of $('#reportTabs').children)button.onclick=()=>{
 for(const tab of $('#reportTabs').children){
  tab.setAttribute('aria-pressed',String(tab===button))
  $('#'+tab.dataset.pane).hidden=tab!==button
 }
}
function drawReport(){
 const box=$('#laporanIsi'),info=reportTotals(),sum=list=>list.reduce((total,o)=>total+(Number(o.total)||0),0)
 profitReport.update(info.paid)
 $('#tileSales').textContent=money(info.totalToday)
 $('#tileCount').textContent=`${info.today.length} nota lunas`
 $('#tileDebt').textContent=`${info.outstanding.length} nota belum lunas`
 $('#tileDue').textContent=money(info.outstandingTotal)
 $('#cashNow').innerHTML=`<button type="button" data-report="paidToday" aria-pressed="${reportMode==='paidToday'}"><svg class="cashGlyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 20h14"/></svg><span>Masuk hari ini</span><strong>${money(info.totalToday)}</strong><small>${info.today.length} nota lunas</small></button><button type="button" data-report="piutang" aria-pressed="${reportMode==='piutang'}"><svg class="cashGlyph" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Belum lunas</span><strong>${money(info.outstandingTotal)}</strong><small>${info.outstanding.length} nota seluruh periode</small></button>`
 $('#cashNow').onclick=e=>{const report=e.target.closest('[data-report]')?.dataset.report;if(!report)return;reportMode=reportMode===report?'all':report;drawReport()}
 $('#payMix').innerHTML=paymentMethods.map(method=>`<button type="button" data-method="${method}" aria-pressed="${reportMode==='method:'+method}"><span>${method} hari ini</span><strong>${money(info.methods[method])}</strong><small>${info.counts[method]} nota</small></button>`).join('')+(info.methods.Lainnya?`<div class="payOther"><span>Tanpa metode</span><strong>${money(info.methods.Lainnya)}</strong><small>${info.counts.Lainnya} nota</small></div>`:'')
 $('#payMix').onclick=e=>{const method=e.target.closest('button[data-method]')?.dataset.method;if(!method)return;const mode='method:'+method;reportMode=reportMode===mode?'all':mode;drawReport()}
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
 $('#tilePeriod').textContent=`${n} hari terakhir`
 $('#tileGraphTotal').textContent=money(sum)
 $('#tileTrend').innerHTML=points.map(({value})=>`<i style="height:${max?value/max*100:0}%"></i>`).join('')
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
   case 'all':return stage!=='done'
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
 drawReport();overview();renderList();window.refreshAgenda?.()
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
function confirmDelete(o){
 panel('Hapus permanen?','deleteOrder');options.onkeydown=null
 options.innerHTML=`<p><b>${esc(o.name)} · ${esc(o.id)}</b></p>
 <p>Pesanan dan status publik akan dihapus. ${o.paid?`Omzet berkurang ${money(o.total)}.`:`Piutang berkurang ${money(o.total)}.`} Tindakan ini tidak bisa dibatalkan.</p>
 <p role="alert"></p><div class="row"><button type="button">Batal</button><button type="button" class="eraseOrder">Hapus permanen</button></div>`
 const [cancel,erase]=options.querySelectorAll('button'),error=options.querySelector('[role=alert]')
 cancel.onclick=()=>sheet.close();cancel.focus()
 erase.onclick=async()=>{
  if(cached||!navigator.onLine||pending.has(o.id)){error.textContent='Tunggu sampai sinkronisasi selesai.';return}
  erase.disabled=cancel.disabled=true;pending.add(o.id);syncIndicator()
  try{
   const {db,f}=await session
   await f.runTransaction(db,async tx=>{
    const ref=f.doc(db,'orders',o.id),current=(await tx.get(ref)).data()
     if(!current||current.cancelledAt||current.revision!==o.revision||current.updated!==o.updated||current.total!==o.total||current.paid!==o.paid||current.step!==o.step||current.created!==o.created)throw Error('Data berubah. Buka kembali rincian pesanan.')
    tx.delete(f.doc(db,'tracking',o.id));tx.delete(ref)
   })
   if(options.contains(erase))sheet.close()
   note.textContent=`Nota ${o.id} dihapus permanen.`
  }catch(err){
   error.textContent=err.code?'Gagal menghapus. Periksa koneksi dan akses gerai.':err.message
   erase.disabled=cancel.disabled=false
  }finally{pending.delete(o.id);syncIndicator()}
 }
}
function renderList(){
 const archive=inArchive()
 $('#queueTitle').textContent=archive?'Arsip':'Pesanan'
 const archiveButton=$('#archiveToggle'),archiveMode=archive?'back':'archive'
 if(archiveButton.dataset.mode!==archiveMode){
  archiveButton.dataset.mode=archiveMode
  archiveButton.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${archive?'M14 6l-6 6 6 6':'M3 6h18v4H3zM5 10h14v10H5zM9 14h6'}"/></svg><span>${archive?'Kembali':'Arsip'}</span>`
  archiveButton.setAttribute('aria-pressed',String(archive))
 }
 $('#queue .workbench').hidden=archive
 syncFilter();syncItem()
 for(const button of document.querySelectorAll('#quickStats button,#count button'))button.setAttribute('aria-pressed',String((button.dataset.quick||button.dataset.filter)===filter.value))
 const list=$('#orders'),q=$('#search').value.trim().toLowerCase()
 const query=JSON.stringify([q,itemFilter.value,filter.value])
 if(query!==lastQuery){pageIndex=0;lastQuery=query}
 $('#resetList').hidden=!q&&!itemFilter.value&&['all','done'].includes(filter.value)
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
 if(archive)results.sort((a,b)=>(b.completedAt||b.updated||0)-(a.completedAt||a.updated||0))
 const pages=Math.max(1,Math.ceil(results.length/25))
 pageIndex=Math.max(0,Math.min(pages-1,pageIndex))
 $('#pages').hidden=pages===1;$('#pages span').textContent=`${pageIndex+1} / ${pages}`
 $('#prevPage').disabled=!pageIndex;$('#nextPage').disabled=pageIndex===pages-1
 const fragment=document.createDocumentFragment()
 for(const o of results.slice(pageIndex*25,pageIndex*25+25)){
  const old=previous.get(o.id),key=summaryDay+archive+JSON.stringify(o)
  if(old?.orderKey===key&&!old.querySelector('button:disabled,select:disabled')){fragment.append(old);continue}
  const lines=linesOf(o),status=stageState(o),{flow,step:state}=status,stage=stageName(status),cancelled=!!o.cancelledAt
  const card=document.createElement('article')
  card.orderKey=key
  card.dataset.order=o.id
  const date=v=>new Date(v+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:v.slice(0,4)===todayISO().slice(0,4)?undefined:'numeric'})
  const deliver=o.delivery==='diantar',day=deadline(o,stage)
  const handover=stage==='ready'?(deliver?'Siap antar':'Siap diambil'):deliver?'Antar':o.pickup?'Ambil':''
  const dates=[o.due&&stage==='process'?'Estimasi '+date(o.due):'',stage!=='done'&&handover?handover+(o.pickup?' '+date(o.pickup):''):''].filter(Boolean)
  if(o.pickupAt&&!o.pickedUpAt&&stage!=='done')dates.unshift('Jemput '+date(o.pickupAt))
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
   const manage=document.createElement('button');manage.type='button';manage.className='manage';manage.textContent=cancelled?'Riwayat':'Edit pesanan';manage.onclick=()=>manageOrder(o)
  if(cancelled){
   view.removeAttribute('href');view.textContent=o.id;contact.remove();card.querySelector('.stageControl').innerHTML='<span class="cancelledNote">Dibatalkan</span>'
   card.querySelector('.orderActions').replaceChildren(manage);card.querySelector('.bill small').textContent='Dibatalkan'
   card.querySelector('.detail small').textContent=o.reason||'Pesanan dibatalkan';card.querySelector('.destination')?.remove()
  }else{
   const isReady=state===flow.length-2,msg=isReady?readyText(o):notaText(o),sendURL=wa(o.phone,msg)
   const receipt=card.querySelector('.receiptLink')
   receipt.insertAdjacentHTML('afterbegin',actionIcon('M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h5'))
   receipt.onclick=()=>openSlip(o.id,null,msg)
   send.innerHTML=actionIcon('M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5ZM8 10h8M8 14h5')+(isReady?'Kabari':'Kirim nota')
   send.title=isReady?`Kabari siap ${deliver?'diantar':'diambil'} + struk via WhatsApp`:'Kirim nota + struk via WhatsApp'
   send.setAttribute('aria-label',send.title)
   send.href=sendURL;send.onclick=e=>shareOrderSlip(e,o,msg,sendURL,send)
    if(!o.paid){
    const pay=document.createElement('button');pay.type='button';pay.className='settle';pay.textContent='Catat bayar'
    pay.insertAdjacentHTML('afterbegin',actionIcon('M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6'))
     pay.onclick=()=>changePayment(o);card.querySelector('.tools').append(pay)
    }
    card.querySelector('.orderActions').append(manage)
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
   if(!cancelled&&(advance||archive)){
    const erase=document.createElement('button');erase.type='button';erase.className='eraseOrder';erase.textContent='Hapus'
    erase.onclick=()=>confirmDelete(o)
    if(advance)extra.querySelector('.orderActions').append(erase)
    else actions.append(erase)
  }
  if(!cancelled&&stage==='ready'){
   const quick=document.createElement('a')
   quick.className='quickNotify';quick.textContent='Kabari'
   quick.href=wa(o.phone,readyText(o));quick.target='_blank';quick.rel='noopener'
   quick.setAttribute('aria-label',`Kabari ${o.name} via WhatsApp bahwa cucian siap ${deliver?'diantar':'diambil'}`)
   quick.onclick=e=>shareOrderSlip(e,o,readyText(o),quick.href,quick)
   actions.append(quick)
  }else if(!cancelled&&stage!=='done'&&!o.paid){
   const quick=document.createElement('button')
   quick.type='button';quick.className='quickPay';quick.textContent='Catat bayar'
   quick.setAttribute('aria-label',`Catat bayar untuk ${o.name}`)
   quick.onclick=()=>changePayment(o)
   actions.append(quick)
  }
  actions.append(see)
  function toggleDetail(){
   extra.hidden=!fold.open
   const open=fold.open
   see.textContent=open?'Tutup':'Rincian'
   see.setAttribute('aria-expanded',String(open))
  }
  fold.ontoggle=toggleDetail
  card.prepend(fold);card.append(actions)
  toggleDetail();fragment.append(card)
 }
 list.replaceChildren(fragment)
 $('#resultCount').textContent=`${results.length} pesanan`
 $('#filterToggle').textContent=['all','done'].includes(filter.value)&&!itemFilter.value?'Filter':'Filter •'
 $('#resetList').textContent=[filter.value!=='all'&&filter.selectedOptions[0]?.text,itemFilter.value&&itemFilter.selectedOptions[0]?.text,`${results.length} hasil`].filter(Boolean).join(' · ')+'   × Reset'
 if(!list.children.length)list.textContent=q||itemFilter.value?'Tidak ada hasil.':archive?'Tidak ada pesanan selesai.':filter.value==='all'?'Tidak ada pesanan aktif.':'Tidak ada hasil.'
 else list.insertAdjacentHTML('afterbegin','<div class="columns"><div>Pelanggan</div><div>Layanan</div><div>Tahap</div><div>Pembayaran</div><div>Tindakan</div></div>')
}
