const businessWA = '6285113036835'
const siteURL = 'https://bilaslaundry-pink.vercel.app/'
const firebaseConfig = {
 apiKey:'AIzaSyCbDzc29U_8_4hc7M_oUVWgcaHsw0WHzJk',authDomain:'laundry-aa7b3.firebaseapp.com',projectId:'laundry-aa7b3',storageBucket:'laundry-aa7b3.firebasestorage.app',messagingSenderId:'43894437920',appId:'1:43894437920:web:c244fe57e92dc0b56f6445'
}
const $=s=>document.querySelector(s)
const wa=(n,text)=>`https://wa.me/${n}?text=${encodeURIComponent(text)}`
const socialNames={instagram:'Instagram',facebook:'Facebook',tiktok:'TikTok'}
function socialURL(network,value){
 const raw=typeof value==='string'?value.trim():''
 if(!raw)return ''
 if(network==='tiktok'){
  const user=raw.match(/^(?:(?:https?:\/\/)?(?:(?:www|m)\.)?tiktok\.com\/@|@?)([\w.]{1,24})\/?(?:[?#].*)?$/i)?.[1]
  return user&&!user.endsWith('.')&&!/^(?:www\.)?tiktok\.com$/i.test(user)?`https://www.tiktok.com/@${user}`:''
 }
 const host=network+'.com'
 const label=raw.replace(/^@/,'')
 if(!label.includes('/')&&/^[a-z0-9_][a-z0-9_.-]*$/i.test(label)&&!label.toLowerCase().endsWith(host))return `https://www.${host}/${label}`
 try{
  const u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)
  if(![host,'www.'+host,'m.'+host].includes(u.hostname)||u.username||u.password||u.port)return ''
  if(network==='facebook'&&u.pathname==='/profile.php'&&/^\d+$/.test(u.searchParams.get('id')))return `https://www.facebook.com/profile.php?id=${u.searchParams.get('id')}`
  if(/^\/[\w.-]+\/?$/.test(u.pathname)&&!u.pathname.includes('.php'))return `https://www.${host}${u.pathname}`
 }catch{}
 return ''
}
const sdk=name=>import(`https://www.gstatic.com/firebasejs/13.5.1/firebase-${name}.js`)
const weekNames=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu']
function storeClosures(info={}){
 const weekly=[1,2,3,4,5,6,0].filter(i=>Array.isArray(info.closedDays)&&info.closedDays.includes(i))
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Jakarta'})
 const dates=Array.isArray(info.closedDates)?info.closedDates.filter(d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d>=today):[]
 return {closedDays:weekly.length<7?weekly:[],closedDates:[...new Set(dates)].sort()}
}
async function connect(){
 const [app,f]=await Promise.all([sdk('app'),sdk('firestore')]);const instance=app.initializeApp(firebaseConfig)
 return {instance,f,db:f.getFirestore(instance)}
}
const rupiah=n=>'Rp'+Math.round(n).toLocaleString('id-ID')
const codePattern=/^[A-HJ-NP-Z2-9]{8}$/
const cleanCode=v=>String(v||'').replace(/[^a-z0-9]/gi,'').toUpperCase()
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
const pickupText='Halo Bilas, saya mau minta jemput cucian.\nNama:\nAlamat jemput:\nJenis cucian:\nMau dijemput kapan:'
const items=[
 {name:'Pakaian biasa',photo:'fold',unit:'kg'},
 {name:'Bed cover',photo:'duvet',unit:'buah'},
 {name:'Selimut',photo:'blanket',unit:'buah'},
 {name:'Sprei',photo:'sheet',unit:'buah'},
 {name:'Sepatu',photo:'shoes',unit:'pasang'},
 {name:'Tas',photo:'bag',unit:'buah'},
 {name:'Boneka',photo:'bear',unit:'buah'},
 {name:'Jaket khusus',photo:'jacket',unit:'buah'},
 {name:'Gorden',photo:'curtain',unit:'kg'},
 {name:'Karpet',photo:'rug',unit:'m²'}
]
const flowIron=['Diterima','Dicuci','Dijemur','Dilipat','Disetrika','Dikemas','Selesai']
const flowFold=['Diterima','Dicuci','Dijemur','Dilipat','Dikemas','Selesai']
const flowIronOnly=['Diterima','Disetrika','Dikemas','Selesai']
const flowWash=['Diterima','Dicuci','Dijemur','Dikemas','Selesai']
function stagesFor(servicesArg){
 const list=(Array.isArray(servicesArg)?servicesArg:[servicesArg]).map(i=>services[i]).filter(Boolean)
 if(!list.length)return flowIron
 const treatments=list.map(s=>s.treatment)
 if(treatments.some(t=>/setrika/i.test(t)))return treatments.some(t=>/cuci/i.test(t))?flowIron:flowIronOnly
 if(treatments.some(t=>/lipat/i.test(t)))return flowFold
 return flowWash
}
function stageState(o={}){
 const flow=stagesFor(o.lines?.length?o.lines.map(line=>line.service):o.services?.length?o.services:[o.service])
 if(o.v===2){const step=Number.isInteger(o.step)?Math.max(0,Math.min(o.step,flow.length-1)):0;return{flow,step}}
 const legacy=Number.isInteger(o.step)?Math.max(0,Math.min(o.step,4)):0
 let step=0
 if(legacy===1)step=1
 else if(legacy===2)step=flow.includes('Disetrika')?flow.indexOf('Disetrika'):flow.includes('Dilipat')?flow.indexOf('Dilipat'):flow.includes('Dijemur')?flow.indexOf('Dijemur'):flow.length-2
 else if(legacy===3)step=flow.length-2
 else if(legacy===4)step=flow.length-1
 return{flow,step}
}
const plans=[
 [
  {name:'Cuci + Lipat',info:'Dicuci, dikeringkan, lalu dilipat tanpa disetrika.'},
  {name:'Cuci + Setrika',info:'Dicuci, dikeringkan, lalu disetrika.'},
  {name:'Setrika Saja',info:'Bawa pakaian yang sudah bersih dan kering.'},
  {name:'Cuci Ekspres + Lipat',express:true,info:'Prioritas selesai lebih cepat, dilipat tanpa disetrika.'},
  {name:'Cuci Ekspres + Setrika',express:true,info:'Prioritas selesai lebih cepat, disetrika.'}
 ],
 [
  {name:'Cuci + Lipat',info:'Sertakan ukuran kasur dan jenis isi di catatan.'},
  {name:'Cuci Ekspres + Lipat',express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 [
  {name:'Cuci + Lipat',info:'Beri tahu bila selimut tebal atau berbahan wol.'},
  {name:'Cuci Ekspres + Lipat',express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 [
  {name:'Cuci + Lipat',info:'Dihitung per lembar. Sarung bantal ditanyakan terpisah.'},
  {name:'Cuci Ekspres + Lipat',express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 [
  {name:'Cuci Bersih',info:'Kirim foto sepatu dulu agar bahan bisa diperiksa.'},
  {name:'Cuci Ekspres',express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 [
  {name:'Cuci Bersih',info:'Kosongkan semua saku dan sebutkan bahan tas.'},
  {name:'Cuci Ekspres',express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 ['kecil','sedang','besar'].map(size=>({name:'Cuci boneka '+size})),
 [{name:'Cuci jaket khusus',info:'Sebutkan bahan jaket di catatan.'}],
 [{name:'Cuci gorden',info:'Lepaskan kait sebelum dicuci.'}],
 [{name:'Cuci karpet',info:'Luas dihitung dari panjang × lebar dalam meter.'}]
]
const services=[],itemPlans={}
items.forEach((it,ix)=>{
 itemPlans[ix]=[]
 plans[ix].forEach(p=>{
  const idx=services.length;itemPlans[ix].push(idx)
  services.push({...p,item:ix,name:`${it.name} · ${p.name}`,treatment:p.name,photo:it.photo,unit:it.unit,days:p.express?1:2})
 })
})
