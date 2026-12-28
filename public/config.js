const businessWA = '6285113036835'
const firebaseConfig = {
 apiKey:'AIzaSyCbDzc29U_8_4hc7M_oUVWgcaHsw0WHzJk',authDomain:'laundry-aa7b3.firebaseapp.com',projectId:'laundry-aa7b3',storageBucket:'laundry-aa7b3.firebasestorage.app',messagingSenderId:'43894437920',appId:'1:43894437920:web:c244fe57e92dc0b56f6445'
}
const $=s=>document.querySelector(s)
const wa=(n,text)=>`https://wa.me/${n}?text=${encodeURIComponent(text)}`
const sdk=name=>import(`https://www.gstatic.com/firebasejs/13.5.1/firebase-${name}.js`)
async function connect(){
 const [app,f]=await Promise.all([sdk('app'),sdk('firestore')]);const instance=app.initializeApp(firebaseConfig)
 return {instance,f,db:f.getFirestore(instance)}
}
const rupiah=n=>'Rp'+Math.round(n).toLocaleString('id-ID')
const items=[
 {name:'Pakaian biasa',photo:'fold',unit:'kg'},
 {name:'Bed cover',photo:'duvet',unit:'buah'},
 {name:'Selimut',photo:'blanket',unit:'buah'},
 {name:'Sprei',photo:'sheet',unit:'buah'},
 {name:'Sepatu',photo:'shoes',unit:'pasang'},
 {name:'Tas',photo:'bag',unit:'buah'}
]
const wash=['Diterima','Dicuci','Dikeringkan','Dilipat','Siap diambil','Sudah diambil']
const press=['Diterima','Dicuci','Dikeringkan','Disetrika','Siap diambil','Sudah diambil']
const onlyPress=['Diterima','Disetrika','Siap diambil','Sudah diambil']
const clean=['Diterima','Dibersihkan','Dikeringkan','Diperiksa','Siap diambil','Sudah diambil']
const plans=[
 [
  {name:'Cuci + Lipat',stages:wash,info:'Dicuci, dikeringkan, lalu dilipat tanpa disetrika.'},
  {name:'Cuci + Setrika',stages:press,info:'Dicuci, dikeringkan, lalu disetrika.'},
  {name:'Setrika Saja',stages:onlyPress,info:'Bawa pakaian yang sudah bersih dan kering.'},
  {name:'Cuci Ekspres + Lipat',stages:wash,express:true,info:'Prioritas selesai lebih cepat, dilipat tanpa disetrika.'},
  {name:'Cuci Ekspres + Setrika',stages:press,express:true,info:'Prioritas selesai lebih cepat, disetrika.'}
 ],
 [
  {name:'Cuci + Lipat',stages:wash,info:'Sertakan ukuran kasur dan jenis isi di catatan.'},
  {name:'Cuci Ekspres + Lipat',stages:wash,express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 [
  {name:'Cuci + Lipat',stages:wash,info:'Beri tahu bila selimut tebal atau berbahan wol.'},
  {name:'Cuci Ekspres + Lipat',stages:wash,express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 [
  {name:'Cuci + Lipat',stages:wash,info:'Dihitung per lembar. Sarung bantal ditanyakan terpisah.'},
  {name:'Cuci Ekspres + Lipat',stages:wash,express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 [
  {name:'Cuci Bersih',stages:clean,info:'Kirim foto sepatu dulu agar bahan bisa diperiksa.'},
  {name:'Cuci Ekspres',stages:clean,express:true,info:'Prioritas selesai lebih cepat.'}
 ],
 [
  {name:'Cuci Bersih',stages:clean,info:'Kosongkan semua saku dan sebutkan bahan tas.'},
  {name:'Cuci Ekspres',stages:clean,express:true,info:'Prioritas selesai lebih cepat.'}
 ]
]
const services=[],itemPlans={}
items.forEach((it,ix)=>{
 itemPlans[ix]=[]
 plans[ix].forEach(p=>{
  const idx=services.length;itemPlans[ix].push(idx)
  services.push({...p,item:ix,name:`${it.name} · ${p.name}`,treatment:p.name,photo:it.photo,unit:it.unit})
 })
})
const steps=i=>services[i]?.stages||['Diterima','Siap diambil','Sudah diambil']
