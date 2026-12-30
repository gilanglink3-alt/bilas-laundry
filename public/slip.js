const slip=$('#slip'),paper=$('#paper'),download=$('#download'),shareSlip=$('#shareSlip'),sendSlip=$('#sendSlip'),slipNote=$('#slipNote')
let fileURL='',slipVersion=0
const setupQR=document.createElement('button')
setupQR.textContent='Pasang QRIS pembayaran';setupQR.hidden=true;slipNote.after(setupQR)
setupQR.onclick=()=>{
 slip.close();navigate('settings');settingsPart('qr')
 $('#chooseQR').focus();$('#merchant').scrollIntoView({block:'center'})
}
$('#closeSlip').onclick=()=>slip.close()
slip.onclose=()=>{
 slipVersion++;URL.revokeObjectURL(fileURL);download.removeAttribute('href');shareSlip.onclick=null;sendSlip.onclick=null;sendSlip.removeAttribute('href');sendSlip.hidden=true;paper.width=1
}
function paintSlip(o,qr,canvas=paper){
 const c=canvas.getContext('2d'),blue='#1257e3',ink='#0b1220',gray='#5a6475',white='#fff'
 const lines=linesOf(o),dates=[]
 if(o.due)dates.push(['Estimasi selesai',fmtDay(o.due)])
 if(o.delivery==='diantar')dates.push(['Pengantaran',o.pickup?fmtDay(o.pickup):'Ke alamat pelanggan'])
 else if(o.pickup)dates.push(['Rencana diambil',fmtDay(o.pickup)])
 if(o.paid&&o.paidAt)dates.push(['Dibayar',new Date(o.paidAt).toLocaleDateString('id-ID',{dateStyle:'long'})])
 const bottom=459+lines.length*102+dates.length*48+(qr?qr.canvas.height+112:0)
 canvas.width=800;canvas.height=bottom+100
 function box(x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function type(value,x,y,size,color=ink,weight=500,align='left',max=650,font='Inter'){
  c.fillStyle=color;c.textAlign=align;c.font=`${weight} ${size}px ${font}, Arial, sans-serif`;c.fillText(value,x,y,max)
 }
 function rule(y){box(48,y,704,2,1,'#e7ebf2')}
 box(0,0,800,canvas.height,0,white)
 c.save();c.translate(48,47);c.scale(1.2,1.2);c.fillStyle=c.strokeStyle=blue;c.lineWidth=5
 c.beginPath();c.arc(18,18,15,0,2*Math.PI);c.stroke();c.fill(new Path2D('M8 17c6-7 13 7 20 0a10 10 0 1 1-20 0'));c.restore()
 type('Bilas',102,83,42,blue,700,'left',150,'Figtree')
 const badge=o.paid?125:201
 box(752-badge,44,badge,50,25,o.paid?'#e9f2ff':'#f0f3f8')
 type(o.paid?'Lunas':'Belum lunas',752-badge/2,77,24,o.paid?blue:ink,600,'center')
 rule(126)
 type('Pelanggan',48,179,24,gray);type('Kode nota',752,179,24,gray,500,'right')
 type(o.name,48,224,34,ink,600,'left',429,'Figtree');type(o.id,752,224,32,ink,600,'right',240)
 if(o.created)dates.unshift(['Tanggal nota',new Date(o.created).toLocaleDateString('id-ID',{dateStyle:'long'})])
 let y=245
 for(const [label,value] of dates){y+=48;type(label,48,y,25,gray);type(value,752,y,25,ink,500,'right',451)}
 y+=34;rule(y)
 for(const line of lines){
  const s=services[line.service]
  type(s.item>=6?s.treatment:s.name,48,y+45,28,ink,600,'left',700,'Figtree')
  type(`${line.weight.toLocaleString('id-ID')} ${s.unit}${line.rate?' × '+money(line.rate):''}`,48,y+81,25,gray,400,'left',370)
  type(money(line.subtotal),752,y+81,28,ink,600,'right',320);y+=102;rule(y)
 }
 y+=73;type(o.paid?'Total dibayar':'Total tagihan',48,y,31,ink,600,'left',245,'Figtree');type(money(o.total),752,y,51,blue,600,'right',445)
 y+=40;rule(y)
 if(qr){
  type('Bayar dengan QRIS',400,y+54,30,ink,600,'center')
  type(`${qr.name} · ${money(o.total)}`,400,y+91,24,gray,500,'center')
  c.drawImage(qr.canvas,(800-qr.canvas.width)/2,y+108);y+=qr.canvas.height+112
 }
 type('Cek status dengan kode nota di website Bilas.',400,y+55,24,gray,400,'center',704)
 type('WhatsApp  +'+businessWA,400,y+96,24,gray,500,'center')
}
async function slipCode(o){
 await Promise.allSettled([document.fonts.load('600 32px Figtree'),document.fonts.load('600 28px Inter'),document.fonts.load('400 25px Inter')])
 let qr=null,invalid=false
 if(!o.paid)try{qr=await paymentQR(o.total)}catch{invalid=true}
 return {qr,invalid}
}
async function pngFile(canvas,id){
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error()
 return {blob,file:new File([blob],`Bilas-${id}.png`,{type:'image/png'})}
}
function canShareFile(file){try{return !!navigator.share&&!!navigator.canShare?.({files:[file]})}catch{return false}}
function downloadFile(file){
 const url=URL.createObjectURL(file),link=document.createElement('a')
 link.href=url;link.download=file.name;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),10000)
}
async function openSlip(id,fallback,message=''){
 const o=orders.find(item=>item.id===id)||fallback
 if(!o)return
 const token=++slipVersion
 setupQR.hidden=download.hidden=shareSlip.hidden=sendSlip.hidden=paper.hidden=true;slipNote.textContent='Menyiapkan struk…'
 slip.showModal();slip.scrollTop=0
 try{
  const {qr,invalid}=await slipCode(o)
  if(token!==slipVersion)return
  paintSlip(o,qr)
  const {blob,file}=await pngFile(paper,id)
  if(token!==slipVersion)return
  fileURL=URL.createObjectURL(blob);download.href=fileURL;download.download=file.name;download.hidden=paper.hidden=false
  setupQR.hidden=o.paid||!!qr
  slipNote.textContent=o.paid?'':qr?'Cek nama merchant dan nominal di aplikasi pembayaran sebelum mengirim struk.':invalid?'QRIS gagal dibuat. Struk ini tidak memuat kode pembayaran.':'QRIS belum dipasang di perangkat ini.'
  if(canShareFile(file)){
   shareSlip.hidden=false
   shareSlip.onclick=async()=>{try{await navigator.share({files:[file],...(message?{text:message}:{})})}catch(e){if(e.name!=='AbortError')slipNote.textContent='Unduh PNG lalu kirim dari galeri.'}}
  }
  const {flow,step}=stageState(o),ready=step===flow.length-2,text=message||notaText(o)
  sendSlip.hidden=false;sendSlip.href=wa(o.phone,text)
  sendSlip.textContent=ready?'Kabari customer':'Kirim ke customer'
  sendSlip.title=ready?`Kabari siap ${o.delivery==='diantar'?'diantar':'diambil'} + unduh struk PNG`:'Kirim nota + unduh struk PNG'
  sendSlip.onclick=e=>{e.preventDefault();const href=sendSlip.href;shareOrderSlip(null,o,text,href,sendSlip);window.open(href,'_blank','noopener');slip.close()}
 }catch{if(token===slipVersion)slipNote.textContent='Struk gagal dibuat. Periksa nominal atau pengaturan QRIS.'}
}
async function downloadOrderSlip(o,button){
 if(button.getAttribute('aria-busy')==='true')return
 button.setAttribute('aria-busy','true')
 try{
  const canvas=document.createElement('canvas'),{qr}=await slipCode(o)
  paintSlip(o,qr,canvas);downloadFile((await pngFile(canvas,o.id)).file)
  note.textContent='Struk diunduh. Tempel PNG di chat WhatsApp yang terbuka.'
 }catch{note.textContent='Struk gagal dibuat.'}
 finally{button.removeAttribute('aria-busy')}
}
function shareOrderSlip(event,o,message,href,button){
 note.textContent='Menyiapkan struk…'
 setTimeout(()=>downloadOrderSlip(o,button),0)
}
