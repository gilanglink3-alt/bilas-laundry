const profitReport=(()=>{
 const year=$('#profitYear'),month=$('#profitMonth'),day=$('#profitDay'),pdf=$('#profitPdf')
 const months=Array.from({length:12},(_,i)=>new Date(2020,i,1).toLocaleString('id-ID',{month:'long'}))
 const days=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu']
 month.add(new Option('Semua',''));months.forEach((m,i)=>month.add(new Option(m,String(i+1).padStart(2,'0'))))
 day.add(new Option('Semua',''));days.forEach((d,i)=>day.add(new Option(d,i)))
 const syncFilters=[picker(year,'Tahun'),picker(month,'Bulan'),picker(day,'Hari')]
 const period=()=>year.value+(month.value?'-'+month.value:'')
 const blank=()=>({n:0,income:0})
 let byDate=new Map(),lastOrders,undated=0
 function reset(){
  lastOrders=null;byDate.clear();year.replaceChildren();month.value=String(new Date().getMonth()+1).padStart(2,'0');day.value=''
  $('#profitResult').replaceChildren();pdf.disabled=true;pdf.onclick=null
 }
 reset()
 function update(paid){
  if(lastOrders===orders)return
  lastOrders=orders;byDate.clear();undated=0
  const now=String(new Date().getFullYear()),years=new Set([now])
  for(const o of paid){
   const date=new Date(o.paidTime)
   if(!o.paidTime||isNaN(date)){undated++;continue}
   const key=iso(date),r=byDate.get(key)||blank()
   years.add(key.slice(0,4));r.n++;r.income+=Number(o.total)
   byDate.set(key,r)
  }
  const selected=year.value||now
  year.replaceChildren(...[...years].sort().reverse().map(y=>new Option(y,y)));year.value=years.has(selected)?selected:now
  render()
 }
 function render(){
  syncFilters.forEach(sync=>sync())
  const rows=new Map(),total=blank(),key=period(),daily=!!month.value
  const title=[day.selectedIndex?days[day.value]:'',daily?months[+month.value-1]:'',year.value].filter(Boolean).join(' ')
  for(const [date,r] of byDate){
   if(!date.startsWith(key))continue
   const weekday=new Date(date+'T12:00').getDay()
   if(day.value!==''&&+day.value!==weekday)continue
   const id=daily?date:date.slice(0,7),row=rows.get(id)||blank()
   for(const k of Object.keys(total)){row[k]+=r[k];total[k]+=r[k]}
   row.label=daily?`${days[weekday]}, ${date.slice(8)} ${months[+month.value-1].slice(0,3)}`:months[+id.slice(5)-1]
   rows.set(id,row)
  }
  const headings=['Tanggal','Pesanan','Omzet']
  const values=r=>[r.label,r.n,money(r.income)]
  const body=[...rows.keys()].sort().reverse().map(id=>values(rows.get(id)))
  const sum=values({...total,label:'Total'})
  const warning=undated?`${undated} pesanan tanpa tanggal tidak dihitung.`:''
  const note='Berdasarkan tanggal pembayaran pesanan lunas.'
  const row=(cells,tag='td')=>`<tr>${cells.map((v,i)=>`<${tag} data-col="${headings[i]}">${v}</${tag}>`).join('')}</tr>`
  $('#profitResult').innerHTML=`<p>${title} · Pesanan lunas</p>${warning?`<p class="profitWarn">${warning}</p>`:''}${body.length?`<table aria-label="${title}"><thead>${row(headings,'th')}</thead><tbody>${row(sum)}${body.map(c=>row(c)).join('')}</tbody></table>`:'<p>Tidak ada pembayaran pada periode ini.</p>'}`
  pdf.disabled=!body.length;pdf.onclick=()=>download(title,headings,body,sum,note,warning)
 }
 year.onchange=month.onchange=day.onchange=render
 return {reset,update}

 function download(title,headers,rows,total,note,warning){
  // One A4 sheet holds up to 31 daily or 12 monthly rows. Keep PDF offsets byte-aligned with ASCII.
  let stream=''
  const navy='0.07 0.18 0.32',blue='0.08 0.31 0.72'
  const text=(x,y,value,size=10,color=navy,font='F1')=>{
   const str=String(value).replace(/[^ -~]/g,'-').replace(/[()\\]/g,'\\$&')
   stream+=`${color} rg BT /${font} ${size} Tf ${x} ${y} Td (${str}) Tj ET\n`
  }
  text(32,802,'BILAS LAUNDRY',12,blue);text(32,772,'Laporan omzet',21);text(32,750,title,13)
  text(414,802,'Dicetak '+todayISO());text(32,727,note,10)
  function line(cells,y,header=false,end=false){
   stream+=`${header?navy:end?'0.85 0.92 1':'0.95 0.97 1'} rg 30 ${y-5} 535 17 re f\n`
   cells.forEach((v,i)=>{
    const size=Math.min(11,160/(String(v).length*.6)),x=[36,320,557][i]-(i?String(v).length*size*.6:0)
    text(x,y,v,size,header?'1 1 1':end?blue:navy,'F2')
   })
  }
  line(headers,696,true);rows.forEach((r,i)=>line(r,677-i*19));line(total,677-rows.length*19,false,true)
  if(warning)text(32,57,warning,8)
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>','<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>',`<< /Length ${stream.length} >>\nstream\n${stream}endstream`]
  let file='%PDF-1.4\n',xref='xref\n0 7\n0000000000 65535 f \n'
  objects.forEach((obj,i)=>{xref+=String(file.length).padStart(10,'0')+' 00000 n \n';file+=`${i+1} 0 obj\n${obj}\nendobj\n`})
  file+=xref+`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${file.length}\n%%EOF\n`
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([file],{type:'application/pdf'}));a.download=`Bilas-${title.replaceAll(' ','-')}.pdf`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
})()
