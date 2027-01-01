const sheet=$('#sheet'),options=$('#options')
const anchoredMenu=matchMedia('(min-width:761px) and (min-height:560px) and (pointer:fine)')
anchoredMenu.onchange=()=>{if(sheet.open)sheet.style.cssText=''}
$('#dismissSheet').onclick=()=>sheet.close()
sheet.onclick=e=>{
 const r=sheet.getBoundingClientRect()
 if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))$('#dismissSheet').click()
}
function panel(title,mode,anchor){
 options.replaceChildren();$('#sheetTitle').textContent=title;sheet.className='sheet '+mode
 sheet.dataset.key=anchor?.dataset.key||''
 sheet.style.cssText='';sheet.showModal();sheet.scrollTop=0
 if(mode==='choices'&&anchoredMenu.matches){
  const r=anchor.getBoundingClientRect(),below=innerHeight-r.bottom-20,above=r.top-20
  sheet.style.left=Math.max(12,Math.min(r.left,innerWidth-sheet.offsetWidth-12))+'px'
  sheet.style.maxHeight=Math.max(below,above)+'px'
  if(below>350||below>=above)sheet.style.top=r.bottom+6+'px'
  else sheet.style.bottom=innerHeight-r.top+6+'px'
 }
}
function serviceIcon(button){
 const label=button.textContent
 const wash='M2 8l2 12h16l2-12M3 11q3-3 6 0t6 0 6 0'
 const fold='M4 5h14a3 3 0 0 1 0 6H4a3 3 0 0 1 0-6Zm1 6h14a4 4 0 0 1 0 8H5a4 4 0 0 1 0-8Zm1 4h12M6 8h8'
 const iron='M2 18q2-9 12-9h5l3 9H2ZM7 5h9q2 0 3 4M9 14h1m3 0h1'
 const path=/setrika/i.test(label)?iron:/lipat/i.test(label)?fold:wash
 const mark=/ekspres/i.test(label)?'<path fill="#a74700" stroke="none" d="M30 1l-9 12h5l-2 10 9-13h-5z"/>':/cuci/i.test(label)&&path!==wash?'<path d="M28 4q-8 11 0 11t0-11Z"/>':''
 button.insertAdjacentHTML('afterbegin',`<svg class="serviceIcon" aria-hidden="true" viewBox="0 0 34 24"><path d="${path}"/>${mark}</svg>`)
}
function picker(input,title){
 const trigger=document.createElement('button')
 input.hidden=true;input.after(trigger);trigger.className='pick';trigger.type='button'
 trigger.setAttribute('aria-haspopup','dialog');trigger.dataset.key=input.id||input.name||'step'
 const sync=()=>{
   trigger.textContent=input.selectedOptions[0]?.text||'Pilih layanan'
   if(input.name==='service'&&input.selectedOptions.length)serviceIcon(trigger)
  trigger.querySelector('.productPhoto')?.remove()
  if(input.name==='category'&&input.value!==''){
   const photo=document.createElement('img');photo.alt='';photo.className='productPhoto';photo.src=`asset/${items[input.value].photo}.webp`;trigger.prepend(photo)
  }
  trigger.setAttribute('aria-label',`${title}: ${trigger.textContent}`)
  trigger.disabled=input.disabled
  if(input.dataset.step){
   trigger.dataset.step=input.value
   trigger.dataset.progress=`${Number(input.value)+1}/${input.options.length}`
   const last=input.options.length-1
   trigger.dataset.stage=input.value===String(last)?'done':input.value===String(last-1)?'ready':'process'
  }
 }
 trigger.onclick=()=>{
  panel(title,'choices',trigger)
  const list=document.createElement('div');list.className='choiceList'
  if(input.options.length>7&&!input.closest('.profitFilters')){
   const find=document.createElement('input');find.type='search';find.placeholder='Cari kategori';find.setAttribute('aria-label',find.placeholder)
   const empty=document.createElement('p');empty.hidden=true;empty.textContent='Kategori tidak ditemukan.'
   find.oninput=()=>{
    for(const button of list.children)button.hidden=!button.textContent.toLowerCase().includes(find.value.trim().toLowerCase())
    empty.hidden=!!list.querySelector('button:not([hidden])')
   }
   options.append(find,empty)
  }
  for(const option of input.options){
   const button=document.createElement('button');button.type='button';button.textContent=option.text;button.dataset.value=option.value
   if(input.name==='category'){
    const photo=document.createElement('img');photo.alt='';photo.className='productPhoto';photo.src=`asset/${items[option.value].photo}.webp`;button.prepend(photo)
   }
   if(input.name==='service')serviceIcon(button)
   button.setAttribute('aria-pressed',option.selected);list.append(button)
   button.onclick=()=>{
    sheet.close();if(!input.isConnected||input.value===option.value)return
    input.value=option.value;input.dispatchEvent(new Event('change',{bubbles:true}));sync()
   }
  }
  options.append(list)
  const current=list.querySelector('[aria-pressed=true]')
  current?.focus({preventScroll:true})
  if(current)list.scrollTop=Math.max(0,current.offsetTop-(list.clientHeight-current.offsetHeight)/2)
  options.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown'].includes(e.key))return
   e.preventDefault();const visible=[...list.querySelectorAll('button:not([hidden])')]
   visible[(visible.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+visible.length)%visible.length]?.focus()
  }
 }
 sync();return sync
}
function calendar(input,editorTitle,onHoliday){
 const trigger=document.createElement('button');trigger.type='button';trigger.className='pick';trigger.dataset.key=input.name
 trigger.setAttribute('aria-haspopup','dialog');input.hidden=true;input.after(trigger)
 const sync=()=>trigger.textContent=input.value?(input.dataset.short?new Date(input.value+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}):fmtDay(input.value)):'Pilih tanggal'
 trigger.onclick=()=>{
  const form=input.form,previousTitle=$('#sheetTitle').textContent,scroll=sheet.scrollTop
  function back(){
   if(!editorTitle){sheet.close();return}
   sheet.removeEventListener('cancel',cancel)
   $('#dismissSheet').onclick=()=>sheet.close()
   panel(previousTitle,'editor');options.append(form);sheet.scrollTop=scroll;trigger.focus({preventScroll:true})
  }
  function cancel(e){e.preventDefault();back()}
  if(editorTitle){
   sheet.addEventListener('cancel',cancel);$('#dismissSheet').onclick=back
  }
   panel(onHoliday?'Tambah tanggal libur':editorTitle||input.dataset.title||(form.elements.delivery.value==='diantar'?'Rencana diantar':'Rencana diambil'),'calendar');options.onkeydown=null
  const today=todayISO(),month=new Date((input.value||today).slice(0,7)+'-01T12:00')
   const select=value=>{if(onHoliday){back();if(value)onHoliday(value);return}input.value=value;sync();back();input.dispatchEvent(new Event('change'))}
  const arrow=dir=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${dir<0?'M14.5 5L7.5 12l7 7':'M9.5 5l7 7-7 7'}"/></svg>`
  function render(){
   const key=iso(month).slice(0,7)
   options.innerHTML=`<div class="calendarTop"><button type="button" class="calNav" aria-label="Bulan sebelumnya" title="Bulan sebelumnya" ${key<=today.slice(0,7)?'disabled':''}>${arrow(-1)}</button><div class="calendarMonth" aria-live="polite"><b>${month.toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</b><small>Pilih tanggal</small></div><button type="button" class="calNav" aria-label="Bulan berikutnya" title="Bulan berikutnya">${arrow(1)}</button></div><div class="week"><small>Sen</small><small>Sel</small><small>Rab</small><small>Kam</small><small>Jum</small><small>Sab</small><small>Min</small></div><div class="week calendarDays"></div><button type="button" class="clearDate">Kosongkan tanggal</button>`
   options.querySelectorAll('.calNav').forEach((btn,i)=>btn.onclick=()=>{month.setMonth(month.getMonth()+(i?1:-1));render()})
   const grid=options.querySelector('.calendarDays'),date=new Date(month)
   if(form.id==='bookingForm'){
    const quick=document.createElement('div');quick.className='quickDates'
    options.prepend(quick);options.querySelector('.calendarMonth small').remove()
    ;['Hari ini','Besok','Lusa'].forEach((label,i)=>{
     const d=new Date(today+'T12:00');d.setDate(d.getDate()+i)
     const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',iso(d)===input.value)
     b.innerHTML=`${label}<small>${d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</small>`
     b.onclick=()=>select(iso(d));quick.append(b)
    })
   }
   if(editorTitle)options.querySelector('.calNav').disabled=!!input.min&&key<=input.min.slice(0,7)
   if(input.required)options.querySelector('.clearDate').remove()
   while(date.getMonth()===month.getMonth()){
    const day=iso(date),btn=document.createElement('button');btn.type='button';btn.textContent=date.getDate();btn.disabled=day<(input.min||(editorTitle?'':today))
    btn.setAttribute('aria-label',fmtDay(day));btn.setAttribute('aria-pressed',String(input.value===day))
    if(day===today){btn.classList.add('today');btn.setAttribute('aria-current','date')}
    if(date.getDay()===0)btn.classList.add('sunday')
    if(date.getDate()===1)btn.style.gridColumnStart=(date.getDay()+6)%7+1
    btn.onclick=()=>select(day);grid.append(btn);date.setDate(date.getDate()+1)
   }
   if(!input.required)options.querySelector('.clearDate').onclick=()=>select('')
  }
  render()
 }
 sync();return sync
}

const paymentIcons={
 Tunai:'M3 6h18v12H3zM7 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0M17 12h.01M3 9h18M3 15h18',
 QRIS:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z',
 Transfer:'M4 8h15m0 0-3-3m3 3-3 3M20 16H5m0 0 3-3m-3 3 3 3'
}
const paymentLabels={
 Tunai:['Tunai','Uang fisik di kasir'],
 QRIS:['QRIS','Pembayaran pindai kode'],
 Transfer:['Transfer','Bank atau dompet digital']
}
const paymentNotes={
 Tunai:'Masukkan uang yang diterima. Kembalian dihitung otomatis.',
 QRIS:'Periksa notifikasi GoPay Merchant. Konfirmasi setelah dana masuk.',
 Transfer:'Periksa mutasi rekening gerai. Konfirmasi setelah dana masuk.'
}
const parseMoney=value=>Number(String(value||'').replace(/[^\d]/g,''))||0
const formatMoneyValue=n=>n?Number(n).toLocaleString('id-ID'):''
function cashSuggestions(total){
 const base=Math.max(0,Math.round(Number(total)||0)),list=[{label:'Uang pas',value:base}]
 for(const step of [1000,5000,10000,20000,50000,100000]){
  const value=Math.ceil(base/step)*step
  if(value>base&&!list.some(item=>item.value===value))list.push({label:money(value),value})
  if(list.length>=5)break
 }
 return list
}
function cashHelper({input,quick,change,hint,getTotal,onUpdate}){
 let lastTotal=-1
 function sync(){
  const total=Math.max(0,Math.round(Number(getTotal())||0))
  const entered=input.value.trim()!==''&&/\d/.test(input.value)
  const amount=parseMoney(input.value),valid=entered&&amount>=total
  const difference=amount-total
  if(change){
   change.textContent=!entered?'—':difference<0?`Kurang ${money(-difference)}`:money(difference)
   change.dataset.state=!entered?'empty':difference<0?'short':'ok'
  }
  if(hint)hint.textContent=!entered?'Masukkan nominal uang yang diterima.':difference<0?`Uang masih kurang ${money(-difference)}.`:'Nominal cukup. Kembalian '+money(difference)+'.'
  const result={valid,entered,amount,received:amount,change:Math.max(0,difference)}
  onUpdate?.(result,total)
  return result
 }
 function refresh(total=Number(getTotal())||0){
  const rounded=Math.max(0,Math.round(total))
  if(rounded!==lastTotal){
   lastTotal=rounded
   quick.innerHTML=cashSuggestions(rounded).map(({label,value})=>`<button type="button" data-cash="${value}">${esc(label)}</button>`).join('')
  }
  return sync()
 }
 input.oninput=()=>{
  const raw=input.value.replace(/[^\d]/g,'')
  input.value=raw?formatMoneyValue(Number(raw)):''
  sync()
 }
 quick.onclick=e=>{
  const button=e.target.closest('button[data-cash]')
  if(!button)return
  input.value=formatMoneyValue(Number(button.dataset.cash))
  input.dispatchEvent(new Event('input',{bubbles:true}))
 }
 return {refresh,sync,setValue:value=>{input.value=formatMoneyValue(value);return sync()},amount:()=>parseMoney(input.value)}
}
const METHOD_KEY='bilas-payment-method'
const knownMethod=method=>Object.prototype.hasOwnProperty.call(paymentLabels,method)
function rememberedMethod(){
 try{const saved=localStorage.getItem(METHOD_KEY);if(knownMethod(saved))return saved}catch(error){}
 return 'Tunai'
}
function rememberMethod(method){
 if(!knownMethod(method))return
 try{localStorage.setItem(METHOD_KEY,method)}catch(error){}
}
function paymentPicker(total,{initial=''}={}){
 const chosen=knownMethod(initial)?initial:rememberedMethod()
 const wrap=document.createElement('div');wrap.className='paymentPicker'
 wrap.innerHTML=`<fieldset class="methodChoices"><legend>Metode pembayaran</legend><div class="methodGrid">${Object.keys(paymentLabels).map(method=>`<label class="methodCard"><input type="radio" name="paymentChoice" value="${method}" ${chosen===method?'checked':''}><span class="methodIcon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paymentIcons[method]}"/></svg></span><span class="methodText"><b>${paymentLabels[method][0]}</b><small>${paymentLabels[method][1]}</small></span></label>`).join('')}</div></fieldset>
 <div class="cashPanel" hidden><label class="moneyField">Uang diterima<input name="paymentCash" type="text" inputmode="numeric" autocomplete="off" placeholder="0"></label><div class="changeLine"><span>Kembalian</span><output class="changeValue">—</output></div><div class="quickCash" aria-label="Saran uang diterima"></div><p class="cashHint" role="status"></p></div>
 <p class="payHint" role="status"></p>`
 const fieldset=wrap.querySelector('.methodChoices'),cashPanel=wrap.querySelector('.cashPanel'),hint=wrap.querySelector('.payHint')
 let selected=chosen,valid=false,value={method:chosen}
 const cash=cashHelper({input:wrap.querySelector('[name=paymentCash]'),quick:wrap.querySelector('.quickCash'),change:wrap.querySelector('.changeValue'),hint:wrap.querySelector('.cashHint'),getTotal:()=>total,onUpdate:result=>{
  if(selected==='Tunai'){valid=result.valid;value={method:selected,received:result.received,change:result.change};notify()}
 }})
 function notify(){wrap.dispatchEvent(new Event('paymentchange'))}
 function sync(){
  selected=wrap.querySelector('input[name=paymentChoice]:checked')?.value||''
  if(selected)rememberMethod(selected)
  cashPanel.hidden=selected!=='Tunai'
  hint.textContent=selected?paymentNotes[selected]:'Pilih salah satu metode pembayaran.'
  if(selected==='Tunai'){const result=cash.sync();valid=result.valid;value={method:selected,received:result.received,change:result.change}}
  else{valid=!!selected;value={method:selected}}
  notify()
 }
 fieldset.addEventListener('change',sync)
 cash.refresh(Number(total)||0)
 sync()
 return {
  el:wrap,
  get valid(){return valid},
  getValue(){return valid?value:null},
  sync
 }
}
function askPayment(order){
 const paid=!!order.paid
 panel(paid?'Koreksi pelunasan':'Pembayaran',paid?'payment':'payment');options.onkeydown=null
 const total=Number(order.total)||0
 const lead=document.createElement('div');lead.className='sheetLead'
 lead.innerHTML=`<span class="sheetKicker">${paid?'Pelunasan tercatat':'Tagihan pelanggan'}</span><strong>${esc(order.name)}</strong><small>${esc(order.id)} · ${esc(linesOf(order).map(line=>services[line.service]?.name||'Cucian').join(' · '))}</small>`
 const amount=document.createElement('div');amount.className='sheetAmount';amount.innerHTML=`<span>Total tagihan</span><strong>${money(total)}</strong>`
 options.append(lead,amount)
 const actions=document.createElement('div');actions.className='sheetActions'
 const ok=document.createElement('button');ok.id='approve';ok.type='button';ok.className='primary';ok.disabled=true
 actions.append(ok);options.append(actions)
 let picker=null
 if(paid){
  const note=document.createElement('p');note.className='sheetNote';note.textContent=`Pembayaran ${money(total)} tercatat sebagai ${order.paymentMethod||'metode lama'}. Membatalkan pelunasan membuat nota kembali belum lunas.`
  options.insertBefore(note,actions)
  ok.disabled=false;ok.textContent='Batalkan pelunasan'
 }else{
  picker=paymentPicker(total)
  options.insertBefore(picker.el,actions)
  const update=()=>{
   ok.disabled=!picker.valid
   const method=picker.el.querySelector('[name=paymentChoice]:checked')?.value||''
   if(!method){ok.textContent='Pilih metode pembayaran';return}
   if(method!=='Tunai'){ok.textContent=`Konfirmasi pembayaran · ${money(total)}`;return}
   const input=picker.el.querySelector('[name=paymentCash]'),entered=input.value.trim()!==''&&/\d/.test(input.value)
   if(!entered)ok.textContent='Masukkan uang diterima';else if(parseMoney(input.value)<total)ok.textContent='Uang diterima masih kurang';else ok.textContent=`Konfirmasi pembayaran · ${money(total)}`
  }
  picker.el.addEventListener('paymentchange',update);update()
 }
 return new Promise(resolve=>{
  let result=null
  ok.onclick=()=>{
   if(ok.disabled)return
   result=paid?{reverse:true}:picker.getValue()
   sheet.close()
  }
  sheet.addEventListener('close',()=>resolve(result),{once:true})
 })
}
