const merchantKey='bilas.qris.v1',upload=$('#uploadQR'),activate=$('#activateQR'),message=$('#qrMessage')
function checksum(raw){
 let n=0xffff
 for(const c of raw){
  n^=c.charCodeAt(0)<<8
  for(let i=0;i<8;i++)n=((n<<1)^((n&0x8000)?0x1021:0))&65535
 }
 return n.toString(16).toUpperCase().padStart(4,'0')
}
function parseQR(raw){
 const fields=new Map()
 for(let pos=0;pos<raw.length;){
  const head=raw.slice(pos,pos+4),key=head.slice(0,2),length=Number(head.slice(2))
  if(!/^\d{4}$/.test(head)||!length||fields.has(key)||pos+4+length>raw.length)throw Error()
  fields.set(key,raw.slice(pos+4,pos+4+length));pos+=4+length
 }
 return fields
}
function merchantData(raw){
 if(!/^[ -~]+6304[0-9A-F]{4}$/.test(raw)||checksum(raw.slice(0,-4))!==raw.slice(-4))throw Error()
 const m=parseQR(raw)
 if(m.get('00')!=='01'||m.get('01')!=='11'||m.get('53')!=='360'||m.get('58')!=='ID'||!m.get('59')||!m.get('60')||!m.get('52')||['54','55','56','57'].some(k=>m.has(k)))throw Error()
 if(![...m].some(([key,val])=>+key>=26&&+key<=51&&parseQR(val).get('00')==='ID.CO.QRIS.WWW'))throw Error()
 return m
}
function amountQR(raw,total){
 if(!Number.isSafeInteger(total)||total<=0||total>10000000)throw Error()
 const fields=merchantData(raw);fields.set('01','12');fields.delete('63')
 const tag=(k,v)=>k+String(v.length).padStart(2,'0')+v
 const data=Array.from(fields,([k,v])=>tag(k,v)+(k==='53'?tag('54',String(total)):'')).join('')+'6304'
 return data+checksum(data)
}
async function paymentQR(total){
 const raw=localStorage.getItem(merchantKey);if(!raw)return null
 const {create}=await import('./qr-tools.js'),code=create(0,'M')
 code.addData(amountQR(raw,total),'Byte');code.make()
 const size=code.getModuleCount(),unit=Math.floor(590/(size+8)),canvas=document.createElement('canvas')
 canvas.width=canvas.height=(size+8)*unit
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='black'
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(code.isDark(y,x))ctx.fillRect((x+4)*unit,(y+4)*unit,unit,unit)
 return {canvas,name:merchantData(raw).get('59')}
}
function describeQR(){
 try{
  const raw=localStorage.getItem(merchantKey);$('#forgetQR').hidden=!raw
  const nameEl=$('#merchantName')
  nameEl.textContent=raw?'Aktif: '+merchantData(raw).get('59'):'Belum ada QRIS.'
  nameEl.dataset.state=raw?'active':'idle'
 }catch{const nameEl=$('#merchantName');nameEl.textContent='QRIS tidak tersedia di browser ini.';nameEl.dataset.state='error'}
}
describeQR()
$('#chooseQR').onclick=()=>upload.click()
$('#forgetQR').onclick=()=>{localStorage.removeItem(merchantKey);message.textContent='';activate.hidden=true;describeQR()}
upload.onchange=async()=>{
 const file=upload.files[0];if(!file)return
 upload.value='';activate.hidden=true;$('#chooseQR').disabled=true;message.textContent='Membaca QRIS…'
 try{
  if(file.size>12000000)throw Error()
  const {read}=await import('./qr-tools.js'),img=await createImageBitmap(file),canvas=document.createElement('canvas')
  const scale=Math.min(1,1600/Math.max(img.width,img.height));canvas.width=img.width*scale;canvas.height=img.height*scale
  const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),raw=read(pixels.data,pixels.width,pixels.height)?.data
  const m=merchantData(raw)
  message.textContent=`Periksa nama dan kota merchant: ${m.get('59')} · ${m.get('60')}.`
  activate.hidden=false;activate.onclick=()=>{
   try{localStorage.setItem(merchantKey,raw);activate.hidden=true;describeQR();message.textContent='QRIS disimpan. Uji pindai struk sebelum dipakai.'}
   catch{message.textContent='Browser tidak dapat menyimpan QRIS.'}
  }
 }catch{message.textContent='Gunakan gambar QRIS statis Indonesia yang jelas, tanpa nominal atau biaya tambahan, maksimal 12 MB.'}
 finally{$('#chooseQR').disabled=false}
}
