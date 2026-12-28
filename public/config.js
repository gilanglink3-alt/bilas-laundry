const businessWA = '6285113036835'
const firebaseConfig = {
 apiKey:'AIzaSyCbDzc29U_8_4hc7M_oUVWgcaHsw0WHzJk',authDomain:'laundry-aa7b3.firebaseapp.com',projectId:'laundry-aa7b3',storageBucket:'laundry-aa7b3.firebasestorage.app',messagingSenderId:'43894437920',appId:'1:43894437920:web:c244fe57e92dc0b56f6445'
}
const $=s=>document.querySelector(s)
const steps=i=>['Diterima',...(i===2?['Disetrika']:i===6||i===7?['Dibersihkan','Dikeringkan','Diperiksa']:['Dicuci','Dikeringkan',i===1||i===8?'Disetrika':'Dilipat']),'Siap diambil','Sudah diambil']
const wa=(n,text)=>`https://wa.me/${n}?text=${encodeURIComponent(text)}`
const sdk=name=>import(`https://www.gstatic.com/firebasejs/13.5.1/firebase-${name}.js`)
async function connect(){
 const [app,f]=await Promise.all([sdk('app'),sdk('firestore')]);const instance=app.initializeApp(firebaseConfig)
 return {instance,f,db:f.getFirestore(instance)}
}
const services = [
  {name:'Cuci + Lipat',photo:'fold',unit:'kg',info:'Kaus dan pakaian harian, dicuci dan dilipat tanpa setrika.'},
  {name:'Cuci + Setrika',photo:'wash',unit:'kg',info:'Kemeja dan seragam dicuci, dikeringkan, lalu disetrika.'},
  {name:'Setrika Saja',photo:'iron',unit:'kg',info:'Bawa pakaian yang sudah bersih dan kering.'},
  {name:'Bed cover',photo:'duvet',unit:'buah',info:'Cantumkan ukuran kasur dan jenis isian di catatan.'},
  {name:'Selimut',photo:'blanket',unit:'buah',info:'Beri tahu kami jika selimut tebal atau berbahan wol.'},
  {name:'Sprei',photo:'sheet',unit:'buah',info:'Hitung per lembar. Tanyakan biaya sarung bantal secara terpisah.'},
  {name:'Cuci sepatu',photo:'shoes',unit:'pasang',info:'Kirim foto sepatu lewat WhatsApp agar kami bisa memeriksa bahannya.'},
  {name:'Cuci tas',photo:'bag',unit:'buah',info:'Sebutkan bahan dan ukuran tas. Kosongkan semua saku sebelum dibawa.'},
  {name:'Cuci ekspres',photo:'express',unit:'kg',info:'Cuci dan setrika prioritas. Konfirmasi jam pengambilan sebelum datang.'}
]
const groups=[['Pakaian',[0,1,2]],['Kamar tidur',[3,4,5]],['Sepatu & tas',[6,7]],['Ekspres',[8]]]
const rupiah=n=>'Rp'+Math.round(n).toLocaleString('id-ID')
