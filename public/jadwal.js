(()=>{
 const names=['Jemput','Antar','Ambil di gerai'],grid=$('#routeDays'),agenda=$('#agenda'),count=$('#routeCount')
 let today=todayISO(),day=today
 const dot=k=>`<i aria-hidden="true" class="routeDot kind${k}"></i>`
 function bookingForm(o=null){
  panel(o?'Edit jemput':'Tambah jemput','editor');options.onkeydown=null
  const form=document.createElement('form');form.className='orderEditor';form.id='bookingForm';options.append(form)
  form.innerHTML=`<label>Nama pelanggan<input required name="customer" maxlength="60"></label>
   <label>WhatsApp<input required name="phone" type="tel" placeholder="08…"></label>
   <label>Alamat jemput<input required name="address" maxlength="200" placeholder="Jalan, nomor rumah, patokan"></label>
   <div class="bookingWhen"><label>Tanggal<input required name="date" type="date"></label><label>Jam<input required name="time" type="time"></label></div>
   <label>Catatan (opsional)<input name="memo" maxlength="200" placeholder="Misalnya, titip di satpam"></label>
   <div role="alert"></div><button class="primary">Simpan jadwal</button>${o?'<button type="button" class="danger">Batalkan jemput</button>':''}`
  const f=form.elements,error=form.querySelector('[role=alert]')
  f.date.min=o?.pickupAt<today?o.pickupAt:today;f.date.value=o?.pickupAt|| (day<today?today:day)
  if(o){f.customer.value=o.name;f.phone.value=o.phone;f.address.value=o.pickupAddress;f.time.value=o.pickupTime;f.memo.value=o.memo||''}
  async function commit(data,action){
   if(form.ariaBusy==='true')return
   form.ariaBusy='true'
   try{await save(o?.id||newCode(),data,o,action);if(form.isConnected){sheet.close();refresh(data.pickupAt||day)}}
   catch(e){error.textContent=e.message}finally{form.ariaBusy='false'}
  }
  form.onsubmit=e=>{
   e.preventDefault()
   const name=f.customer.value.trim(),phone=normalizePhone(f.phone.value),pickupAddress=f.address.value.trim()
   if(!name||!pickupAddress||!/^628\d{8,11}$/.test(phone)){error.textContent='Periksa nama, alamat, dan nomor WhatsApp Indonesia.';return}
   commit({booking:true,created:o?.created||Date.now(),name,phone,pickupAddress,pickupAt:f.date.value,pickupTime:f.time.value,memo:f.memo.value.trim()},o?'Jemput diubah':'Jemput dijadwalkan')
  }
  if(o)form.querySelector('.danger').onclick=()=>{if(confirm('Batalkan penjemputan '+o.name+'?'))commit({cancelledAt:Date.now()},'Jemput dibatalkan')}
  f.customer.focus()
 }
 $('#addRoute').onclick=()=>bookingForm()
 function task({o,k,date,done,stage,step}){
  const address=k===0?o.pickupAddress:k===1?o.address:''
  const location=k===2?'':`<div>${esc(address||'Alamat belum dicatat')}</div>`
  const phone=normalizePhone(o.phone)
  const chat=/^628\d{8,11}$/.test(phone)?`<a href="${wa(phone,'Halo Kak '+o.name+', kami dari Bilas Laundry ingin konfirmasi jadwal '+names[k].toLowerCase()+' pada '+fmtDay(date))}" target="_blank" rel="noopener">WhatsApp</a>`:''
  const action=k===0&&stage!=='done'?`<button data-act="collect" aria-pressed="${done}">${done?'Batalkan tanda jemput':'Sudah dijemput'}</button>`:
   stage==='ready'?'<button data-act="handover">Serahkan</button>':''
  if(o.booking)return `<div class="routeTask" data-id="${esc(o.id)}"><strong>${esc(o.pickupTime)} · ${esc(o.name)}</strong>
   ${date!==day?`<div>${fmtDay(date)}</div>`:''}${location}<small>${esc(o.memo||'')}</small>
   <div class="routeLinks">${done?'<button data-act="convert">Buat Pesanan</button>':action+'<button data-act="edit">Edit jadwal</button>'}${done?action:''}${chat}</div></div>`
  return `<div class="routeTask" data-id="${esc(o.id)}">
   <strong>${esc(o.name)}</strong> <small>${esc(o.id)}</small>
   ${date!==day?`<div>${names[k]} · ${fmtDay(date)}</div>`:''}${location}
   <small>${esc(serviceList(o))} · ${o.paid?'Lunas':'Belum lunas '+money(o.total)}</small>
   <div class="routeState">${done?(k===0?'Sudah dijemput':'Sudah diserahkan'):k===0?'Menunggu dijemput':esc(step)}</div>
   <div class="routeLinks">${action}${stage!=='done'?'<button data-act="edit">Edit jadwal</button>':''}${chat}</div></div>`
 }
 function refresh(selected){
  if(selected)day=selected
  else if(day===today)day=todayISO()
  today=todayISO()
  const events=[]
  for(const o of orders){
   const state=stageState(o),stage=stageName(state),finished=stage==='done'
   if(o.pickupAt)events.push({o,k:0,date:o.pickupAt,stage,done:finished||!!o.pickedUpAt})
   if(o.pickup)events.push({o,k:o.delivery==='diantar'?1:2,date:o.pickup,stage,step:state.flow[state.step],done:finished})
  }
  for(const o of bookings)events.push({o,k:0,date:o.pickupAt,done:!!o.pickedUpAt})
  events.sort((a,b)=>a.date.localeCompare(b.date)||(a.o.pickupTime||'99').localeCompare(b.o.pickupTime||'99'))
  const pending=events.filter(e=>!e.done),due=pending.filter(e=>e.date<=today)
  const waiting=events.filter(e=>e.o.booking&&e.done)
  count.hidden=!due.length;count.textContent=due.length;count.title='Belum selesai hari ini dan sebelumnya'
  if($('#schedule').hidden&&!selected)return
  $('#routeSummary').innerHTML=names.map((n,k)=>`<div>${dot(k)}${n}<b>${due.filter(e=>e.k===k&&e.date===today).length}</b></div>`).join('')+`<div>Lewat jadwal<b>${due.filter(e=>e.date<today).length}</b></div>`
  $('#routeSummary').setAttribute('aria-label','Tugas hari ini')
  const tomorrow=new Date(today+'T12:00');tomorrow.setDate(tomorrow.getDate()+1)
  $('#nextRoutes').innerHTML=pending.filter(e=>e.date>today).slice(0,6).map(({date,o,k})=>`<button data-date="${date}"><span>${dot(k)}${esc(o.name)}<small>${names[k]}</small></span><span>${iso(tomorrow)===date?'Besok':new Date(date+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'})}${!k&&o.pickupTime?` · ${esc(o.pickupTime)}`:''}</span></button>`).join('')||'<p>Belum ada jadwal setelah hari ini.</p>'
  const month=new Date(day.slice(0,7)+'-01T12:00'),key=day.slice(0,7)
  $('#routeMonth').textContent=month.toLocaleDateString('id-ID',{month:'long',year:'numeric'})
  const dates=new Map()
  for(const e of events){
   if(!dates.has(e.date))dates.set(e.date,new Set())
   dates.get(e.date).add(e.k)
  }
  const cells=[]
  for(let d=new Date(month);iso(d).startsWith(key);d.setDate(d.getDate()+1)){
   const v=iso(d),kinds=[...(dates.get(v)||[])].sort()
   cells.push(`<button data-day="${v}" aria-label="${[fmtDay(v),...kinds.map(k=>names[k])].join(', ')}" aria-pressed="${v===day}" ${v===today?'aria-current="date"':''}>${d.getDate()}<span>${kinds.map(dot).join('')}</span></button>`)
  }
  grid.innerHTML=cells.join('');grid.firstChild.style.gridColumnStart=(month.getDay()+6)%7+1
  const tasks=events.filter(e=>e.date===day),late=day===today?due.filter(e=>e.date<today).sort((a,b)=>a.date.localeCompare(b.date)):[]
  $('#routeDay').textContent=fmtDay(day)
  $('#routeKey').innerHTML=names.map((name,k)=>`<span>${dot(k)}${name} <b>${tasks.filter(e=>e.k===k&&!e.done).length}</b></span>`).join('')
  function group(title,list,k){return list.length?`<h4>${k==null?'':dot(k)}${title} (${list.length})</h4>${list.map(task).join('')}`:''}
  agenda.innerHTML=group('Sudah dijemput · Belum ada nota',waiting.filter(e=>day===today||e.date===day))+names.map((name,k)=>group(name,tasks.filter(e=>e.k===k&&!e.done),k)).join('')+
   group('Lewat jadwal',late)+group('Selesai',tasks.filter(e=>e.done&&!e.o.booking))||'<p>Belum ada agenda. Tekan + Tambah jemput untuk mencatat permintaan pelanggan.</p>'
 }
 $('#nextRoutes').onclick=e=>{const v=e.target.closest('button')?.dataset.date;if(v){refresh(v);$('.routeMain').scrollIntoView({block:'start'})}}
 $('#goToday').onclick=()=>refresh(todayISO())
 for(const b of document.querySelectorAll('[data-shift]'))b.onclick=()=>{
  const m=new Date(day.slice(0,7)+'-01T12:00');m.setMonth(m.getMonth()+Number(b.dataset.shift));refresh(iso(m))
 }
 grid.onclick=e=>{const v=e.target.closest('button')?.dataset.day;if(v){refresh(v);grid.querySelector('[aria-pressed=true]').focus({preventScroll:true})}}
 agenda.onclick=async e=>{
  const b=e.target.closest('[data-act]');if(!b)return
  const id=b.closest('[data-id]').dataset.id,o=orders.find(o=>o.id===id)||bookings.find(o=>o.id===id);if(!o)return
  $('#routeError').textContent=''
  if(b.dataset.act==='edit')return o.booking?bookingForm(o):manageOrder(o)
  if(b.dataset.act==='convert'){
   if(activeCode!==id){
    if(pending.has(activeCode)||activeCode&&!confirm('Ganti isian pesanan yang belum disimpan?'))return
    openNew(o)
   }
   navigate('createPage');window.scrollTo(0,0);return
  }
  if(b.dataset.act==='handover')return handoverOrder(o)
  b.disabled=true
  try{await save(o.id,{pickedUpAt:o.pickedUpAt?0:Date.now()},o,o.pickedUpAt?'Tanda jemput dibatalkan':'Cucian dijemput')}
  catch(error){$('#routeError').textContent=error.message}
  finally{b.disabled=false}
 }
 window.refreshAgenda=refresh
 refresh()
})()
