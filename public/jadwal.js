(()=>{
 const names=['Jemput','Antar','Ambil di gerai'],grid=$('#routeDays'),agenda=$('#agenda'),count=$('#routeCount')
 let today=todayISO(),day=today
 const dot=k=>`<i aria-hidden="true" class="routeDot kind${k}"></i>`
 function pickTime(form,trigger){
  const title=$('#sheetTitle').textContent,scroll=sheet.scrollTop,input=form.elements.time
  const start=(input.value||'09:00').split(':').map(Number)
  panel('Jam jemput','editor')
  function back(e){
   e?.preventDefault();sheet.removeEventListener('cancel',back);$('#dismissSheet').onclick=()=>sheet.close()
   panel(title,'editor');options.append(form);sheet.scrollTop=scroll;trigger.focus({preventScroll:true})
  }
  sheet.addEventListener('cancel',back);$('#dismissSheet').onclick=back
  const clock=document.createElement('div');clock.id='routeClock';options.append(clock)
  clock.innerHTML=`<p class="timeHint">Geser kolom jam dan menit, atau ketik langsung.</p><div class="timeDisplay"><input aria-label="Isi jam" maxlength="2" inputmode="numeric"> : <input aria-label="Isi menit" maxlength="2" inputmode="numeric"></div><div class="timeQuick" role="group" aria-label="Pilihan cepat"></div><div class="clockWheels"></div><button type="button" class="primary"></button>`
  const fields=[...clock.querySelectorAll('.timeDisplay input')],apply=clock.querySelector('.primary'),wheels=[]
  const valid=()=>fields.every((f,i)=>/^\d{1,2}$/.test(f.value.trim())&&+f.value<=(i?59:23))
  const time=()=>fields.map(f=>f.value.trim().padStart(2,'0')).join(':')
  function preview(){
   const ok=valid()
   apply.disabled=!ok;apply.textContent=ok?'Pakai jam '+time():'Isi jam 00–23 dan menit 00–59'
   clock.querySelectorAll('.timeQuick button').forEach(b=>b.setAttribute('aria-pressed',String(ok&&b.textContent===time())))
  }
  function mark(i,n){
   wheels[i].list.querySelectorAll('button').forEach(b=>{
    const on=+b.dataset.value===n;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1
   })
  }
  function setValue(i,val,behavior){
   const n=Math.max(0,Math.min(i?59:23,+val))
   fields[i].value=String(n).padStart(2,'0');mark(i,n)
   const list=wheels[i].list,top=n*44
   if(behavior==='instant')list.scrollTop=top;else list.scrollTo({top,behavior:'smooth'})
   preview()
  }
  for(const [i,[label,max]] of [['Jam',24],['Menit',60]].entries()){
   const wrap=document.createElement('div');wrap.className='clockWheel'
   const cap=document.createElement('span');cap.className='wheelLabel';cap.textContent=label
   const list=document.createElement('div');list.className='wheelList';list.tabIndex=0;list.setAttribute('role','listbox');list.setAttribute('aria-label',label)
   for(let n=0;n<max;n++){
    const b=document.createElement('button');b.type='button';b.textContent=String(n).padStart(2,'0');b.dataset.value=n;b.setAttribute('role','option');b.setAttribute('aria-label',label+' '+b.textContent)
    b.onclick=()=>setValue(i,n,'smooth');list.append(b)
   }
   let frame=0
   const markCenter=()=>{
    frame=0
    const n=Math.max(0,Math.min(max-1,Math.round(list.scrollTop/44)))
    if(+fields[i].value===n)return
    fields[i].value=String(n).padStart(2,'0');mark(i,n);preview()
   }
   list.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(markCenter)},{passive:true})
   list.addEventListener('keydown',e=>{
    if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return
    e.preventDefault()
    const cur=+fields[i].value||0,n=e.key==='Home'?0:e.key==='End'?max-1:e.key==='ArrowUp'?Math.max(0,cur-1):Math.min(max-1,cur+1)
    setValue(i,n,'smooth')
   })
   wrap.append(cap,list);clock.querySelector('.clockWheels').append(wrap);wheels.push({list})
  }
  fields.forEach((f,i)=>{
   f.value=String(start[i]).padStart(2,'0');f.onfocus=()=>f.select()
   f.oninput=()=>{f.value=f.value.replace(/\D/g,'');preview()}
   f.onblur=()=>{if(valid())setValue(i,+f.value,'smooth')}
   f.onkeydown=e=>{if(e.key==='Enter'&&!apply.disabled){e.preventDefault();apply.click()}}
  })
  for(const t of ['08:00','10:00','13:00','16:00']){
   const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label','Pakai jam '+t)
   b.onclick=()=>{const [h,m]=t.split(':');setValue(0,+h,'smooth');setValue(1,+m,'smooth')}
   clock.querySelector('.timeQuick').append(b)
  }
  setValue(0,start[0],'instant');setValue(1,start[1],'instant')
  apply.onclick=()=>{if(apply.disabled)return;input.value=trigger.textContent=time();back()}
  wheels[0].list.querySelector('.on')?.focus({preventScroll:true})
 }
 function bookingForm(o=null){
  panel(o?'Edit jemput':'Tambah jemput','editor');options.onkeydown=null
  const form=document.createElement('form');form.className='orderEditor';form.id='bookingForm';options.append(form)
  form.innerHTML=`<label>Nama pelanggan<input required name="customer" maxlength="60"></label>
   <label>WhatsApp<input required name="phone" type="tel" placeholder="08…"></label>
   <label>Alamat jemput<input required name="address" maxlength="200" placeholder="Jalan, nomor rumah, patokan"></label>
   <div class="bookingWhen"><label>Tanggal<input required name="date" type="hidden" data-short="yes"></label><label>Jam<input name="time" type="hidden"><button type="button" id="chooseTime" aria-haspopup="dialog">Pilih jam</button></label></div>
   <label>Catatan (opsional)<input name="memo" maxlength="200" placeholder="Misalnya, titip di satpam"></label>
   <div role="alert"></div><button class="primary">Simpan jadwal</button>${o?'<button type="button" class="danger">Batalkan jemput</button>':''}`
  const f=form.elements,error=form.querySelector('[role=alert]')
  f.date.min=o?.pickupAt<today?o.pickupAt:today;f.date.value=o?.pickupAt|| (day<today?today:day)
  if(o){f.customer.value=o.name;f.phone.value=o.phone;f.address.value=o.pickupAddress;f.time.value=o.pickupTime;f.memo.value=o.memo||''}
  calendar(f.date,'Tanggal jemput')
  const timeButton=form.querySelector('#chooseTime')
  if(f.time.value)timeButton.textContent=f.time.value
  timeButton.onclick=()=>pickTime(form,timeButton)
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
   if(!f.date.value||f.date.value<f.date.min||!f.time.value){error.textContent='Pilih tanggal dan jam jemput.';timeButton.focus();return}
   commit({booking:true,created:o?.created||Date.now(),name,phone,pickupAddress,pickupAt:f.date.value,pickupTime:f.time.value,memo:f.memo.value.trim()},o?'Jemput diubah':'Jemput dijadwalkan')
  }
  if(o)form.querySelector('.danger').onclick=()=>{if(confirm('Batalkan penjemputan '+o.name+'?'))commit({cancelledAt:Date.now()},'Jemput dibatalkan')}
  form.querySelector('[data-key=date]').setAttribute('aria-label','Tanggal jemput '+fmtDay(f.date.value))
  f.date.onchange=()=>form.querySelector('[data-key=date]').setAttribute('aria-label','Tanggal jemput '+fmtDay(f.date.value))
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
 const icons=['M3 10h18l-2 10H5z M8 14v2m4-2v2m4-2v2M12 8V2m-3 3 3-3 3 3','M2 17V5h12v12H9M14 9h4l4 5v3h-2M2 17h2m10 0h2 M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0','M4 11v10h16V11M2 9l2-6h16l2 6a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0M10 21v-6h4v6','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v6m0 3v.2']
 $('#routeSummary').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  const k=b.dataset.kind;refresh(todayISO())
  const target=$(`#agenda [data-group="${k}"]`);if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'start'})}
 }
 function refresh(selected){
  if(selected)day=selected
  else if(day===today)day=todayISO()
  today=todayISO()
  const events=[]
  for(const o of orders){
   const state=stageState(o),stage=stageName(state),finished=stage==='done'
   if(o.pickupAt&&!(o.booking===false&&o.pickedUpAt))events.push({o,k:0,date:o.pickupAt,stage,done:finished||!!o.pickedUpAt})
   if(o.pickup)events.push({o,k:o.delivery==='diantar'?1:2,date:o.pickup,stage,step:state.flow[state.step],done:finished})
  }
  for(const o of bookings)events.push({o,k:0,date:o.pickupAt,done:!!o.pickedUpAt})
  events.sort((a,b)=>a.date.localeCompare(b.date)||(a.o.pickupTime||'99').localeCompare(b.o.pickupTime||'99'))
  const pending=events.filter(e=>!e.done),due=pending.filter(e=>e.date<=today)
  const waiting=events.filter(e=>e.o.booking&&e.done)
  count.hidden=!due.length;count.textContent=due.length;count.title='Belum selesai hari ini dan sebelumnya'
  if($('#schedule').hidden&&!selected)return
  $('#routeSummary').innerHTML=[...names,'Lewat jadwal'].map((n,k)=>{
   const num=due.filter(e=>k===3?e.date<today:e.k===k&&e.date===today).length
   return `<button data-kind="${k}" ${num?'':'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg><b>${num}</b><span>${n}</span></button>`
  }).join('')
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
  function group(title,list,k){return list.length?`<h4 tabindex="-1" data-group="${k??(list===late?3:'other')}">${k==null?'':dot(k)}${title} (${list.length})</h4>${list.map(task).join('')}`:''}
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
   if(activeCode!==id||!samePickup(sourceBooking,o)){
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
