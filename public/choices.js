const sheet=$('#sheet'),options=$('#options')
const anchoredMenu=matchMedia('(min-width:761px) and (min-height:560px) and (pointer:fine)')
anchoredMenu.onchange=()=>{if(sheet.open)sheet.style.cssText=''}
$('#dismissSheet').onclick=()=>sheet.close()
sheet.onclick=e=>{
 const r=sheet.getBoundingClientRect()
 if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))sheet.close()
}
function panel(title,mode,anchor){
 options.replaceChildren();$('#sheetTitle').textContent=title;sheet.className=mode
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
function picker(input,title){
 const trigger=document.createElement('button')
 input.hidden=true;input.after(trigger);trigger.className='pick';trigger.type='button'
 trigger.setAttribute('aria-haspopup','dialog');trigger.dataset.key=input.id||input.name||'step'
 const sync=()=>{
  trigger.textContent=input.selectedOptions[0]?.text||'Pilih layanan'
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
  if(input.options.length>7){
   const find=document.createElement('input');find.type='search';find.placeholder='Cari kategori';find.setAttribute('aria-label',find.placeholder)
   const empty=document.createElement('p');empty.hidden=true;empty.textContent='Kategori tidak ditemukan.'
   find.oninput=()=>{
    for(const button of list.children)button.hidden=!button.textContent.toLowerCase().includes(find.value.trim().toLowerCase())
    empty.hidden=!!list.querySelector('button:not([hidden])')
   }
   options.append(find,empty)
  }
  for(const option of input.options){
   const button=document.createElement('button');button.textContent=option.text;button.dataset.value=option.value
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
function calendar(input){
 const trigger=document.createElement('button');trigger.type='button';trigger.className='pick';trigger.dataset.key='pickup'
 trigger.setAttribute('aria-haspopup','dialog');input.hidden=true;input.after(trigger)
 const sync=()=>trigger.textContent=input.value?fmtDay(input.value):'Pilih tanggal'
 trigger.onclick=()=>{
  panel(input.form.elements.delivery.value==='diantar'?'Rencana diantar':'Rencana diambil','calendar');options.onkeydown=null
  const today=todayISO(),month=new Date((input.value||today).slice(0,7)+'-01T12:00')
  const select=value=>{input.value=value;sync();sheet.close()}
  function render(){
   const key=iso(month).slice(0,7)
   options.innerHTML=`<div class="row"><button aria-label="Bulan sebelumnya" ${key<=today.slice(0,7)?'disabled':''}>‹</button><b>${month.toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</b><button aria-label="Bulan berikutnya">›</button></div><div class="week">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=>`<small>${d}</small>`).join('')}</div>`
   options.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{month.setMonth(month.getMonth()+(i?1:-1));render()})
   const grid=options.querySelector('.week'),date=new Date(month)
   while(date.getMonth()===month.getMonth()){
    const day=iso(date),btn=document.createElement('button');btn.textContent=date.getDate();btn.disabled=day<today
    btn.setAttribute('aria-label',fmtDay(day));btn.setAttribute('aria-pressed',input.value===day)
    if(date.getDate()===1)btn.style.gridColumnStart=(date.getDay()+6)%7+1
    btn.onclick=()=>select(day);grid.append(btn);date.setDate(date.getDate()+1)
   }
   const clear=document.createElement('button');clear.textContent='Kosongkan tanggal';clear.onclick=()=>select('');options.append(clear)
  }
  render()
 }
 sync();return sync
}
function askPayment(order){
 panel(order.paid?'Batalkan pelunasan?':'Catat pembayaran?','payment');options.onkeydown=null
 const detail=document.createElement('p');detail.textContent=`${order.name} · ${order.id}`
 const total=document.createElement('strong');total.textContent=money(order.total)
 const ok=document.createElement('button');ok.id='approve';ok.className='primary';ok.textContent=order.paid?'Batalkan pelunasan':'Tandai lunas'
 const methods=$('#payKind').cloneNode(true);methods.removeAttribute('id');methods.hidden=order.paid
 for(const input of methods.querySelectorAll('input'))input.name='paymentChoice'
 options.append(detail,total,methods,ok)
 return new Promise(resolve=>{
  let approved=false
  ok.onclick=()=>{approved=order.paid?'reverse':methods.querySelector(':checked').value;sheet.close()}
  sheet.addEventListener('close',()=>resolve(approved),{once:true})
 })
}
