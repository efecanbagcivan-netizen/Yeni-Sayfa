/* Yeni Sayfa · uygulama */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=864e5,HOUR=36e5;
const dkey=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const day0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const addDays=(t,n)=>{const d=new Date(t);d.setDate(d.getDate()+n);return d.getTime()};
const fmt=n=>Math.round(n).toLocaleString('tr-TR');
const fdate=t=>new Date(t).toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'short'});
const ic=(id,st='')=>`<svg style="${st}"><use href="#i-${id}"/></svg>`;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2800)}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
let actx=null;
function beep(f,d=.22){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.18,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+d);o.start();o.stop(actx.currentTime+d)}catch(e){}}

/* ================= DURUM ================= */
const blank=()=>({v:3,habits:[],main:null,reasons:[],checkins:{},pledges:{},cravings:[],workouts:[],lessons:{},missions:{},plans:[],reward:null,goal:3,c25:{},sp:null,updated:0});
const norm=o=>{const s=Object.assign(blank(),o||{});s.habits.forEach(h=>{h.slips=h.slips||[];h.best=h.best||0;h.bank=h.bank||0;h.units=h.units||0;h.logs=h.logs||{};h.prep=h.prep||{};h.plan=h.plan||{kind:'direct'}});return s};
let S=blank();
try{const l=JSON.parse(localStorage.getItem('yeniSayfa')||'null');if(l&&l.v)S=norm(l)}catch(e){}
let docRef=null,dbRead=false,saveT=null,saving=false,dirty=false;
function save(){S.updated=Date.now();try{localStorage.setItem('yeniSayfa',JSON.stringify(S))}catch(e){}dirty=true;clearTimeout(saveT);saveT=setTimeout(flush,900)}
async function flush(){if(!docRef||!dbRead||saving||!dirty)return;saving=true;dirty=false;try{await docRef.set(JSON.parse(JSON.stringify(S)));setSync('Bulutla eşitlendi')}catch(e){dirty=true}saving=false;if(dirty)saveT=setTimeout(flush,2000)}
function setSync(t){const e=$('#syncTxt');if(e)e.textContent=t}
setSync('Verilerin yalnızca bu cihazda saklanıyor.');
(async()=>{try{const C=window.claude;if(!C||!C.use)return;const [d,u]=await Promise.all([C.use('db'),C.use('user')]);if(!d||!u)return;
  docRef=d.doc('data/users/'+(await u.id())+'/state');const snap=await docRef.get();
  if(snap.exists){const r=snap.data();if(r&&r.v&&(r.updated||0)>(S.updated||0)){S=norm(JSON.parse(JSON.stringify(r)));try{localStorage.setItem('yeniSayfa',JSON.stringify(S))}catch(e){}render()}else dirty=true}
  else if(snap.metadata&&snap.metadata.fromCache)return;else if(S.updated)dirty=true;dbRead=true;setSync('Bulutla eşitlendi');flush()}catch(e){}})();

/* ================= HESAPLAR ================= */
const pending=h=>h.plan&&h.plan.pending;
const quitMode=h=>!pending(h)&&Date.now()>=h.start;
const clean=h=>quitMode(h)?Date.now()-h.start:0;
const maxClean=s=>Math.max(0,...s.habits.map(h=>Math.max(clean(h),h.best||0)));
const mainH=()=>S.habits.find(h=>h.id===S.main)||S.habits[0];
const weekStart=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()};
const weekDays=s=>new Set(s.workouts.filter(w=>w.t>=weekStart()).map(w=>dkey(w.t))).size;
const weekMin=s=>s.workouts.filter(w=>w.t>=weekStart()).reduce((a,w)=>a+(w.min||0),0);
const dur=ms=>({d:Math.floor(ms/DAY),h:Math.floor(ms%DAY/HOUR),m:Math.floor(ms%HOUR/6e4),s:Math.floor(ms%6e4/1e3)});
function xp(){let x=0;S.habits.forEach(h=>x+=Math.floor((clean(h)+h.bank)/DAY)*10+Object.keys(h.prep||{}).length*10);
  x+=S.workouts.length*25+Object.values(S.lessons).reduce((a,v)=>a+15+(typeof v==='object'?v.sc*10:0),0)+Object.keys(S.checkins).length*5+Object.keys(S.pledges).length*5+S.cravings.length*10+Object.keys(S.missions).length*15;return x}
const level=x=>Math.floor(Math.sqrt(x/50))+1,lvlXp=l=>50*(l-1)**2;
function pledgeStreak(){let n=0,d=new Date();if(!S.pledges[dkey(d)])d=new Date(addDays(d,-1));while(S.pledges[dkey(d)]){n++;d=new Date(addDays(d,-1))}return n}
const FACT={2:[.5,.25],3:[.75,.5,.25],4:[.75,.5,.25,.1]};
function limitFor(h,t=Date.now()){const p=h.plan;if(p.kind!=='reduce')return null;const i=Math.max(0,Math.floor((day0(t)-p.begin)/(7*DAY)));const f=(FACT[p.weeks]||FACT[2])[Math.min(i,p.weeks-1)];const v=p.base*f;return p.unit==='dk'?Math.max(5,Math.round(v/5)*5):Math.max(1,Math.round(v))}

/* ================= ANALİZ ================= */
const NICT=['sigara','vape'],SCREEN=['sosyal','oyun','porno'];
const CTL=[['Kolayca vazgeçebilirim',0],['Zorlanıyorum',1],['Kontrol edemiyorum',2]];
const READY=[['Hemen, bugün bırakmaya hazırım','now'],['1–2 hafta içinde bir tarih belirleyip hazırlanmak istiyorum','date'],['Önce azaltmak istiyorum','reduce'],['Emin değilim, bana öner','unsure']];
function habitSteps(){return [
 {k:'type',q:'Neyi bırakmak istiyorsun?',sub:'Birden fazlaysa en çok zorlandığınla başla; sonra diğerlerini de ekleyebilirsin.',t:'one',o:Object.keys(TYPES).map(k=>[TYPES[k].n,k])},
 {k:'name',q:'Ona bir ad ver',t:'txt',ph:'Örn. Gece kaydırması',show:a=>a.type==='diger'},
 {k:'cnt',q:'Günde kaç sigara içiyorsun?',sub:'Ortalama bir günü düşün.',t:'num',unit:'adet',show:a=>a.type==='sigara'},
 {k:'vf',q:'Ne sıklıkla kullanıyorsun?',t:'one',o:[['Günde birkaç kez',0],['Saatte bir civarı',1],['Saatte birkaç kez',2],['Neredeyse sürekli elimde',3]],show:a=>a.type==='vape'},
 {k:'ttf',q:'Uyandıktan ne kadar sonra ilkini kullanıyorsun?',sub:'Bağımlılık düzeyinin en güçlü göstergelerinden biri.',t:'one',o:[['5 dakika içinde',3],['6–30 dakika',2],['31–60 dakika',1],['1 saatten sonra',0]],show:a=>NICT.includes(a.type)},
 {k:'tried',q:'Daha önce bırakmayı denedin mi?',t:'one',o:[['Hiç denemedim',0],['1–2 kez',1],['3 ya da daha fazla',2]],show:a=>NICT.includes(a.type)||a.type==='alkol'},
 {k:'a1',q:'Ne sıklıkla alkol alıyorsun?',t:'one',o:[['Hiç',0],['Ayda 1 ya da daha az',1],['Ayda 2–4 kez',2],['Haftada 2–3 kez',3],['Haftada 4 ya da daha fazla',4]],show:a=>a.type==='alkol'},
 {k:'a2',q:'İçtiğin bir günde genelde kaç birim içiyorsun?',sub:'1 birim ≈ 1 küçük bira, 1 kadeh şarap ya da 1 tek rakı.',t:'one',o:[['1–2',0],['3–4',1],['5–6',2],['7–9',3],['10 ya da daha fazla',4]],show:a=>a.type==='alkol'},
 {k:'a3',q:'Tek seferde 6 ya da daha fazla birim ne sıklıkla içiyorsun?',t:'one',o:[['Hiç',0],['Ayda 1’den az',1],['Ayda bir',2],['Haftada bir',3],['Her gün ya da neredeyse her gün',4]],show:a=>a.type==='alkol'},
 {k:'w1',q:'İçmediğinde titreme, terleme, kalp çarpıntısı, yoğun kaygı ya da sabah içme ihtiyacı oluyor mu?',sub:'Bu, fiziksel bağımlılık belirtisi olabilir.',t:'one',o:[['Hayır',0],['Evet',1]],show:a=>a.type==='alkol'},
 {k:'w2',q:'Daha önce bırakınca nöbet geçirdin mi ya da olmayan şeyler gördün/duydun mu?',t:'one',o:[['Hayır',0],['Evet',1]],show:a=>a.type==='alkol'&&a.w1===1},
 {k:'cnt',q:'Günde kaç tane / porsiyon?',sub:'Ortalama bir günü düşün.',t:'num',unit:'adet',show:a=>['seker','kafein','diger'].includes(a.type)},
 {k:'mins',q:'Günde yaklaşık kaç dakika?',sub:'Telefonunun ekran süresi bölümünden bakabilirsin.',t:'num',unit:'dk',show:a=>SCREEN.includes(a.type)},
 {k:'ctl',q:'Azaltmak istediğinde ne oluyor?',t:'one',o:CTL,show:a=>!NICT.includes(a.type)&&a.type!=='alkol'&&a.type!=='kumar'},
 {k:'imp',q:'Uykunu, işini ya da ilişkilerini etkiliyor mu?',t:'one',o:[['Hayır',0],['Biraz',1],['Çok',2]],show:a=>SCREEN.includes(a.type)},
 {k:'kf',q:'Ne sıklıkla oynuyorsun?',t:'one',o:[['Ayda bir ya da daha az',0],['Haftada birkaç kez',1],['Her gün',2]],show:a=>a.type==='kumar'},
 {k:'chase',q:'Kaybettiğini geri kazanmak için tekrar oynuyor musun?',t:'one',o:[['Hiç',0],['Bazen',1],['Çoğu zaman',2]],show:a=>a.type==='kumar'},
 {k:'debt',q:'Kumar yüzünden borcun var mı?',t:'one',o:[['Yok',0],['Biraz',1],['Ciddi borç',2]],show:a=>a.type==='kumar'},
 {k:'cost',q:'Günde ortalama ne kadar harcıyorsun?',sub:'Biriktirdiğin parayı hesaplamak için. Bilmiyorsan tahmin et ya da 0 yaz.',t:'num',unit:'₺',show:a=>!SCREEN.includes(a.type)},
 {k:'ready',q:'Ne zaman başlamak istiyorsun?',t:'one',o:READY}]}

function analyze(a){
  const T=TYPES[a.type]||TYPES.diger,r={methods:[],tips:[],warn:null};
  const M=(id,title,desc,why)=>({id,title,desc,why});
  const direct=M('direct','Direkt bırakma','Bir bırakma günü seçersin (bugün ya da en geç 2 hafta içinde). O güne kadar hazırlanır, o gün tamamen bırakırsın.','');
  const reduce=M('reduce','Azaltarak bırakma','Birkaç hafta boyunca her hafta günlük sınırın düşer; plan bitince bırakma günün gelir. Uygulama sınırını her gün söyler.','');
  const med=M('medical','Önce hekim','Bırakmayı bir hekimin gözetiminde planlarsın. O zamana kadar uygulama kullandığın miktarı kaydeder; tarih belirleyince sayaç başlar.','');
  if(NICT.includes(a.type)){
    const c=a.type==='sigara'?(a.cnt<=10?0:a.cnt<=20?1:a.cnt<=30?2:3):(a.vf||0);
    const s=c+(a.ttf||0);r.score=s;r.max=6;r.label=s<=1?'Düşük':s<=4?'Orta':'Yüksek';
    r.text=`Nikotin bağımlılığı düzeyin: ${r.label.toLowerCase()} (Sigara Ağırlık İndeksi ${s}/6). ${a.ttf>=2?'Sabah ilk 30 dakikada kullanman, nikotin seviyen düştüğünde bedeninin hızla istek ürettiğini gösteriyor.':'İlk kullanımı geciktirebilmen iyi bir işaret.'}`;
    direct.why='Büyük bir İngiltere çalışmasında 6. ayda direkt bırakanların %22’si, azaltarak bırakanların %15,5’i sigarasızdı.';
    reduce.why='Birçok çalışmayı birleştiren Cochrane incelemesi, sonunda bir bırakma günü olduğu sürece azaltarak bırakmanın da benzer sonuç verebileceğini buldu.';
    r.methods=[direct,reduce];
    r.rec=a.ready==='reduce'?'reduce':a.ready==='unsure'?(a.tried>=2&&s>=3?'reduce':'direct'):'direct';
    if(s>=3||a.cnt>=10)r.tips.push('Bağımlılık düzeyin destekten fayda görecek kadar yüksek. Nikotin replasmanı (bant ile birlikte sakız ya da pastil) yoksunluğu hafifletir ve şansını artırır. Hangisinin uygun olduğunu aile hekimine ya da eczacına sor; ALO 171 de yönlendirir.');
    if(a.tried>=1)r.tips.push('Daha önce denemiş olman bir avantaj: Neyin seni geri götürdüğünü biliyorsun. O anlar için Kriz › Planlarım bölümüne bir eğer–ise planı yaz.');
    r.tips.push('İlk hafta en zorudur; istekler genelde 3. gün ile 1. hafta arasında zirve yapar ve 2–4 haftada belirgin azalır.');
    r.base=a.type==='sigara'?a.cnt:0;r.unit='adet';
  }else if(a.type==='alkol'){
    const s=(a.a1||0)+(a.a2||0)+(a.a3||0);r.score=s;r.max=12;r.label=s<=4?'Düşük risk':s<=7?'Artan risk':'Yüksek risk';
    r.text=`AUDIT-C puanın ${s}/12: ${r.label.toLowerCase()}. ${a.w1?'Belirttiğin yoksunluk belirtileri fiziksel bağımlılık olabileceğini gösteriyor.':''}`;
    med.why='Alkole fiziksel bağımlılıkta aniden bırakmak nöbet ve deliryum gibi tehlikeli yoksunluğa yol açabilir. İngiltere sağlık servisi (NHS) yoksunluk belirtisi olanların bırakmadan önce tıbbi yardım almasını öneriyor.';
    direct.why='Fiziksel yoksunluk belirtin yoksa belirlediğin bir günde bırakmak güvenli ve net bir yoldur.';
    reduce.why='Haftaya alkolsüz günler ekleyerek ve günlük birim sınırını düşürerek azaltırsın; sonunda bırakma günün gelir.';
    if(a.w1||a.w2){r.methods=[med];r.rec='medical';r.warn=a.w2?'Geçmişte nöbet ya da halüsinasyon yaşadıysan tek başına bırakma. Bir hekime ya da bağımlılık merkezine başvur; ağır belirtide 112’yi ara.':'Yoksunluk belirtilerin var: bırakmadan ya da azaltmaya başlamadan önce bir hekime danış.'}
    else if(s>=8){r.methods=[med,reduce,direct];r.rec='medical'}
    else{r.methods=[direct,reduce];r.rec=a.ready==='reduce'?'reduce':'direct'}
    r.tips.push('Yeşilay Danışmanlık Merkezi (YEDAM, 115) ücretsiz destek verir; aile hekimin de seni bir AMATEM ya da bağımlılık merkezine yönlendirebilir.');
    r.tips.push('Sosyal ortamlar için cevabını hazırla: "Bu akşam içmiyorum" yeterli, açıklama borcun yok.');
    r.base=[1.5,3.5,5.5,8,10][a.a2||0];r.unit='birim';
  }else if(a.type==='kumar'){
    const s=(a.kf||0)+(a.chase||0)+(a.debt||0);r.score=s;r.max=6;r.label=s<=1?'Düşük':s<=3?'Orta':'Yüksek';
    r.text=`Kumar risk düzeyin: ${r.label.toLowerCase()}. ${a.chase?'Kaybı kovalamak, kumar bağımlılığının en tipik belirtilerinden biri.':''}`;
    direct.why='Kumarda kontrollü azaltma genelde işe yaramaz; uzmanlar tamamen bırakmayı ve paraya erişimi kısıtlamayı önerir.';
    r.methods=[direct];r.rec='direct';
    r.tips.push('Bugün: bahis sitelerini ve uygulamalarını sil, engelleme uygulaması kur, kartlarına harcama limiti koy ya da bir yakınına emanet et.');
    if(a.debt)r.tips.push('Borçlar için bir finansal danışmanla konuş; kaybı kumarla kapatmaya çalışmak borcu büyütür.');
    r.tips.push('YEDAM 115 kumar bağımlılığı için de ücretsiz destek verir.');
    r.base=0;r.unit='adet';
  }else{
    const scr=SCREEN.includes(a.type),s=(a.ctl||0)+(a.imp||0);r.score=s;r.max=scr?4:2;
    r.label=scr?(s<=1?'Düşük':s<=2?'Orta':'Yüksek'):(s===0?'Düşük':s===1?'Orta':'Yüksek');
    r.text=`Kontrol kaybı düzeyin: ${r.label.toLowerCase()}. ${scr?'Günde '+(a.mins||0)+' dakika, haftada yaklaşık '+fmt((a.mins||0)*7/60)+' saat ediyor.':''}`;
    if(a.type==='porno'){direct.why='Tetikleyici içerikte azaltma çoğu zaman yeniden başlamaya yol açar; net bir bırakma günü ve ortam düzenlemesi daha etkilidir.';r.methods=[direct,reduce];r.rec=a.ready==='reduce'?'reduce':'direct'}
    else if(scr){reduce.title='Kademeli sınır';reduce.desc='Günlük süren her hafta düşer. Bildirimler kapalı, uygulamalar ana ekrandan kaldırılmış olur.';reduce.why='Ekran alışkanlıkları için ani yasak yerine kademeli sınır daha sürdürülebilir olabilir.';direct.title='30 günlük ara';direct.why='Bir aylık tam ara, uygulamayla ilişkini sıfırlamana yardım eder; sonrasında bilinçli kullanıma dönebilirsin.';r.methods=[reduce,direct];r.rec=a.ready==='now'?'direct':'reduce'}
    else{reduce.why=a.type==='kafein'?'Kafeini aniden bırakmak 1–2 gün süren baş ağrısı ve yorgunluk yapabilir; kademeli azaltma bunu hafifletir.':'Damak tadı yaklaşık 2 haftada uyum sağlar; kademeli azaltmak isteği yönetmeyi kolaylaştırır.';direct.why='Kararlıysan net bir günde bırakmak da işe yarar.';r.methods=[reduce,direct];r.rec=a.ready==='now'?'direct':'reduce'}
    if(scr)r.tips.push('Bildirimleri kapat, uygulamayı ana ekrandan kaldır, ekranı gri tonlamaya al ve telefonu yatak odasının dışında şarj et.');
    if(a.type==='seker')r.tips.push('Her öğünde protein ve lif olsun; evde abur cubur bulundurma, yerine meyve ve yoğurt koy.');
    r.base=scr?(a.mins||60):(a.cnt||0);r.unit=scr?'dk':'adet';
  }
  if(!r.base&&r.methods.some(m=>m.id==='reduce'))r.methods=r.methods.filter(m=>m.id!=='reduce');
  if(!r.methods.find(m=>m.id===r.rec))r.rec=r.methods[0].id;
  r.weeks=r.score/r.max>=.7?4:2;
  return r;
}
const PREP=[['Bırakma tarihini belirle','Tamam: planın kuruldu.'],['Çevrene söyle','Bir kişiye "Bırakıyorum, zor anımda seni arayabilir miyim?" de.'],['Tetikleyicilerini yaz','Kriz › Planlarım bölümüne en az bir eğer–ise planı ekle.'],['Ortamı temizle','Evden, çantadan, arabadan malzemeyi çıkar; uygulamaları sil.'],['Desteği konuş','Hekime, eczacıya ya da danışma hattına (ALO 171, YEDAM 115) danış.'],['Bırakma gününü planla','O gün için dolu bir program yap: yürüyüş, antrenman, sevdiğin biriyle buluşma.']];
const RTIPS=['Ertele: İstek geldiğinde 10 dakika bekle. Çoğu zaman geçer.','En kolay vazgeçtiğinden başla; sabahın ilki en sona kalsın.','Planlı kullan: isteğe göre değil, belirlediğin saatlerde.','Kural koy: evde ve arabada yok.','Her kullanımdan önce bir bardak su iç ve 10 derin nefes al.','Kullanırken başka bir şey yapma: telefon, kahve yok. Bağı zayıflatır.','Yanında taşıma; her seferinde almak için zahmete gir.'];

/* ================= SİHİRBAZ ================= */
let WZ=null;
function startWizard(steps,title,onDone,init={}){WZ={steps,title,onDone,i:0,a:Object.assign({},init),hist:[]};$('#wiz').classList.add('on');nextVisible(0);renderWiz()}
function nextVisible(from){let i=from;while(i<WZ.steps.length&&WZ.steps[i].show&&!WZ.steps[i].show(WZ.a))i++;WZ.i=i}
function renderWiz(){
  if(WZ.i>=WZ.steps.length){WZ.onDone(WZ.a);return}
  const st=WZ.steps[WZ.i],vis=WZ.steps.filter(s=>!s.show||s.show(WZ.a)),pos=vis.indexOf(st)+1;
  let body='';
  if(st.t==='one')body=st.o.map(([l,v,s])=>`<button class="opt ${WZ.a[st.k]===v?'on':''}" data-a="wzOne" data-x="${esc(JSON.stringify(v))}">${esc(l)}${s?`<small>${esc(s)}</small>`:''}</button>`).join('');
  else if(st.t==='multi'){const cur=WZ.a[st.k]||[];body=st.o.map(([l,v])=>`<button class="opt ${cur.includes(v)?'on':''}" data-a="wzMulti" data-x="${esc(v)}">${esc(l)}</button>`).join('')+`<button class="b w" data-a="wzNext" style="margin-top:10px">Devam</button>`}
  else body=`<div class="row" style="flex-wrap:nowrap"><input id="wzIn" ${st.t==='num'?'type="number" inputmode="decimal" min="0"':''} placeholder="${esc(st.ph||'')}" value="${esc(WZ.a[st.k]??'')}">${st.unit?`<b>${st.unit}</b>`:''}</div><button class="b w" data-a="wzNext" style="margin-top:14px">Devam</button>`;
  $('#wizIn').innerHTML=`<div class="row sp"><button class="gh sm" data-a="${WZ.hist.length?'wzBack':'wzClose'}">${WZ.hist.length?'Geri':'Kapat'}</button><span class="mut">${esc(WZ.title)} · ${pos}/${vis.length}</span></div><div class="bar" style="margin:14px 0 26px"><i style="width:${(pos-1)/vis.length*100}%"></i></div><h1 style="font-size:28px">${esc(st.q)}</h1>${st.sub?`<p class="mut" style="margin-top:8px;font-size:15px">${esc(st.sub)}</p>`:''}<div style="margin-top:18px">${body}</div>`;
  $('#wiz').scrollTop=0;const inp=$('#wzIn');if(inp)setTimeout(()=>inp.focus(),50);
}
function wzAdvance(){WZ.hist.push(WZ.i);nextVisible(WZ.i+1);renderWiz()}

/* sonuç ekranı */
let RES=null;
function showResult(a){
  const r=analyze(a);RES={a,r,m:r.rec,date:a.ready==='now'?0:a.ready==='date'?7:3,weeks:r.weeks,reason:''};renderResult();
}
function renderResult(){
  const {a,r}=RES,T=TYPES[a.type]||TYPES.diger,pct=Math.min(100,r.score/r.max*100);
  const m=r.methods.find(x=>x.id===RES.m);
  let plan='';
  if(RES.m==='direct'){const q=addDays(day0(Date.now()),RES.date);plan=`<label>Bırakma günün</label><div class="chips">${[[0,'Bugün'],[1,'Yarın'],[3,'3 gün sonra'],[7,'1 hafta sonra'],[14,'2 hafta sonra']].map(([d,l])=>`<button class="${RES.date===d?'on':''}" data-a="resDate" data-x="${d}">${l}</button>`).join('')}</div><ol class="steps">${RES.date?`<li>${fdate(q)} gününe kadar 6 hazırlık adımını tamamla (Bugün ekranında tek tek çıkacak).</li><li>Bırakma günü sabahı sayaç başlar.</li>`:`<li>Sayaç şimdi başlıyor.</li><li>İlk 3 gün en zor kısım: istek gelince Kriz düğmesine bas.</li>`}<li>Her gün söz, görev, hareket ve kısa bir ders seni bekleyecek.</li></ol>`}
  else if(RES.m==='reduce'){const F=FACT[RES.weeks],u=r.unit==='dk'?' dk':' '+(r.unit==='birim'?'birim':(T.un||'adet'));plan=`<label>Plan süresi</label><div class="chips">${[2,3,4].map(w=>`<button class="${RES.weeks===w?'on':''}" data-a="resWeeks" data-x="${w}">${w} hafta</button>`).join('')}</div><ol class="steps">${F.map((f,i)=>`<li><b>${i+1}. hafta:</b> günde en fazla ${r.unit==='dk'?Math.max(5,Math.round(r.base*f/5)*5):Math.max(1,Math.round(r.base*f))}${u}</li>`).join('')}<li><b>${fdate(addDays(day0(Date.now()),RES.weeks*7))}:</b> bırakma günü. Sayaç başlar.</li></ol>${a.type==='alkol'?'<p class="mut">Haftada en az 2–3 alkolsüz gün ekle.</p>':''}`}
  else plan=`<ol class="steps"><li>Aile hekimine ya da bir bağımlılık merkezine başvur (YEDAM 115 yönlendirir).</li><li>Hekiminle güvenli bir bırakma planı ve tarihi belirle.</li><li>O zamana kadar içtiklerini uygulamaya kaydet; hekimine göstermen işine yarar.</li><li>Tarih belli olunca "Hekimle tarih belirledim" de, sayaç başlar.</li></ol>`;
  $('#wizIn').innerHTML=`<div class="row sp"><button class="gh sm" data-a="wzBackRes">Geri</button><span class="mut">Analizin</span></div>
  <h1 style="margin:18px 0 6px">${esc(a.name||T.n)} için planın</h1>
  <div class="card" style="margin-top:14px"><div class="row sp"><h3>Bağımlılık düzeyi</h3><span class="pill ${r.label.startsWith('Yüksek')?'w':r.label.startsWith('Düşük')?'ok':'b'}">${esc(r.label)}</span></div><div class="lvl"><i style="left:${Math.max(4,Math.min(96,pct))}%"></i></div><p style="margin:10px 0 0">${esc(r.text)}</p></div>
  ${r.warn?`<div class="card warnc"><b>Önemli</b><p style="margin:6px 0 0">${esc(r.warn)}</p></div>`:''}
  <h2 style="margin:20px 0 10px">Yöntemini seç</h2>
  ${r.methods.map(x=>`<button class="method ${x.id===RES.m?'on':''}" data-a="resM" data-x="${x.id}">${x.id===r.rec?'<span class="pill b">Sana önerilen</span>':''}<b>${esc(x.title)}</b>${esc(x.desc)}${x.why?`<span class="mut" style="display:block;margin-top:6px">${esc(x.why)}</span>`:''}</button>`).join('')}
  <div class="card"><h3>${esc(m.title)} adımları</h3>${plan}</div>
  ${r.tips.length?`<div class="card calm"><h3>Senin için ipuçları</h3><ul style="padding-left:20px;margin:8px 0 0">${r.tips.map(t=>`<li style="margin-bottom:6px">${esc(t)}</li>`).join('')}</ul></div>`:''}
  <label for="resReason">Neden bırakıyorsun? (isteğe bağlı)</label><input id="resReason" placeholder="Örn. Merdivenleri nefes nefese kalmadan çıkmak" value="${esc(RES.reason)}">
  <button class="b w" data-a="resGo" style="margin-top:16px">Bu planla başla</button>
  <p class="mut" style="margin-top:12px;font-size:13px">Bu analiz tarama amaçlıdır, tanı koymaz. Kullanılan ölçekler: Sigara Ağırlık İndeksi (HSI), AUDIT-C.</p>`;
  $('#wiz').scrollTop=0;
}
function createFromResult(){
  const {a,r}=RES,T=TYPES[a.type]||TYPES.diger,now=Date.now(),id=WZ&&WZ.edit?WZ.edit:'h'+now.toString(36);
  const old=S.habits.find(h=>h.id===id);
  const h=Object.assign(old||{id,best:0,bank:0,slips:[],logs:{},prep:{}},{type:a.type,name:(a.name||'').trim()||T.n,cost:+a.cost||0,
    min:SCREEN.includes(a.type)?+a.mins||0:T.min,units:a.type==='sigara'?+a.cnt||0:r.unit==='birim'?Math.round(r.base):['seker','kafein'].includes(a.type)?+a.cnt||0:0,lv:{s:r.score,m:r.max,l:r.label},ans:a});
  if(RES.m==='direct'){h.plan={kind:'direct'};h.start=RES.date?addDays(day0(now),RES.date)+6*HOUR:now}
  else if(RES.m==='reduce'){const b=day0(now);h.plan={kind:'reduce',base:r.base,unit:r.unit,weeks:RES.weeks,begin:b};h.start=addDays(b,RES.weeks*7)}
  else{h.plan={kind:'medical',pending:true,unit:r.unit};h.start=now}
  h.prep[0]=now;
  const rs=$('#resReason').value.trim();if(rs&&!S.reasons.includes(rs))S.reasons.push(rs);
  if(!old)S.habits.push(h);S.main=h.id;save();$('#wiz').classList.remove('on');WZ=null;location.hash='ana';render();
  toast(RES.m==='direct'&&!RES.date?'Sayacın başladı. Başarabilirsin.':'Planın hazır.');
}

/* ================= BUGÜN ================= */
function renderHome(){
  const now=new Date(),hr=now.getHours();
  $('#today').textContent=now.toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'long'});
  $('#hello').textContent=hr<5?'İyi geceler':hr<12?'Günaydın':hr<18?'İyi günler':'İyi akşamlar';
  $('#lvlPill').textContent='Seviye '+level(xp());
  const h=mainH();
  $('#habitChips').style.display=S.habits.length>1?'flex':'none';
  $('#habitChips').innerHTML=S.habits.map(x=>`<button class="${x===h?'':'gh'} sm" data-a="setMain" data-x="${x.id}">${esc(x.name)}</button>`).join('');
  const M=$('#mainCard');
  if(!h){M.innerHTML=`<div class="card brand"><h2 style="font-size:27px;max-width:18ch">Önce seni tanıyalım</h2><p style="margin:10px 0 16px;opacity:.95">2 dakikalık kısa bir analizle bağımlılık düzeyini ölçüp sana uygun bırakma yöntemini öneriyoruz: direkt bırakma, azaltarak bırakma ya da önce hekim desteği.</p><button class="wh" data-a="newHabit">Analize başla</button></div>`}
  else if(pending(h)){M.innerHTML=`<div class="card warnc"><div class="row sp"><span class="pill w">Önce hekim</span><button class="gh sm" data-a="editHabit" data-x="${h.id}">Düzenle</button></div><h2 style="margin:12px 0 6px">${esc(h.name)}: güvenli bırakma</h2><p>Bırakmayı bir hekimle planla. Aile hekimin ya da YEDAM (115) seni yönlendirir. O zamana kadar kullandığın miktarı kaydet.</p><div class="row" style="justify-content:space-between"><div><span class="mut">Bugün</span><div class="num" style="font-size:40px;font-weight:800">${h.logs[dkey(now)]||0} <span style="font-size:18px">${h.plan.unit||'adet'}</span></div></div><div class="tally"><button class="gh" data-a="logMinus" data-x="${h.id}">−</button><button data-a="logPlus" data-x="${h.id}">+1</button></div></div><button class="b w" data-a="medDate" data-x="${h.id}" style="margin-top:12px">Hekimle tarih belirledim</button></div>`}
  else if(!quitMode(h)&&h.plan.kind==='reduce'){
    const lim=limitFor(h),cnt=h.logs[dkey(now)]||0,over=cnt>lim,wk=Math.floor((day0(now)-h.plan.begin)/(7*DAY))+1,left=Math.ceil((h.start-day0(now))/DAY),dk=h.plan.unit==='dk';
    const Rr=110,C=2*Math.PI*Rr,pc=Math.min(1,cnt/lim);
    M.innerHTML=`<div class="card"><div class="row sp"><span class="pill b">${esc(h.name)} · azaltma ${wk}/${h.plan.weeks}. hafta</span><button class="gh sm" data-a="editHabit" data-x="${h.id}">Düzenle</button></div>
     <div class="ring" style="width:min(58vw,220px)"><svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="${Rr}" fill="none" stroke="var(--surf2)" stroke-width="16"/><circle cx="120" cy="120" r="${Rr}" fill="none" stroke="${over?'var(--warn)':'var(--brand)'}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pc)}"/></svg><div class="c"><b>${cnt}</b><small>/ ${lim}${dk?' dk':''} bugünkü sınır</small></div></div>
     <div class="tally">${dk?`<button class="gh" data-a="logMinus" data-x="${h.id}">Geri al</button><button data-a="logPlus" data-x="${h.id}" data-n="15">+15 dk</button><button data-a="logPlus" data-x="${h.id}" data-n="5">+5 dk</button>`:`<button class="gh" data-a="logMinus" data-x="${h.id}">Geri al</button><button data-a="logPlus" data-x="${h.id}" style="min-width:140px">+1 kullandım</button>`}</div>
     <p style="text-align:center;margin:12px 0 0;font-weight:600;color:${over?'var(--warn)':'inherit'}">${over?'Bugünkü sınırı aştın. Sorun değil; yarın yeniden dene.':cnt===lim?'Sınırına ulaştın. Bugün için yeter.':(lim-cnt)+(dk?' dk':'')+' hakkın kaldı'}</p>
     <p class="mut" style="text-align:center;margin:4px 0 0">Bırakma günü: ${fdate(h.start)} · ${left} gün</p>
     <div class="key" style="margin-bottom:0">${esc(RTIPS[Math.floor(day0(now)/DAY)%RTIPS.length])}</div></div>`}
  else if(!quitMode(h)){const l=dur(h.start-Date.now());M.innerHTML=`<div class="card brand"><div class="row sp"><span class="pill" style="background:#fff3;color:#fff">${esc(h.name)} · hazırlık</span><button class="wh sm" data-a="editHabit" data-x="${h.id}">Düzenle</button></div><p style="margin:14px 0 0;font-weight:600">Bırakma gününe</p><div class="num" style="font-size:64px;font-weight:800">${l.d?l.d+' gün':l.h+' sa '+l.m+' dk'}</div><p style="margin:0">${fdate(h.start)} · ${PREP.filter((p,i)=>h.prep[i]).length}/${PREP.length} hazırlık tamam</p><button class="wh" data-a="quitNow" data-x="${h.id}" style="margin-top:14px">Beklemeyeceğim, şimdi bırakıyorum</button></div>`}
  else{M.innerHTML=`<div class="card"><div class="row sp"><span class="pill b">${esc(h.name)} olmadan</span><button class="gh sm" data-a="slip" data-x="${h.id}">Kaydım</button></div><div class="ring" id="ring"></div><p class="mut" style="text-align:center;margin:0" id="ringNext"></p></div>`;renderRing()}
  /* bugün listesi */
  const k=dkey(now),items=[];
  if(h){
    const qm=quitMode(h),red=h.plan.kind==='reduce'&&!qm;
    items.push({done:!!S.pledges[k],t:red?'Bugün sınırımı aşmayacağım':'Sadece bugün kullanmayacağım',s:S.pledges[k]?pledgeStreak()+' günlük söz serisi':'Ömür boyu değil, sadece bugün için söz ver.',a:'pledge'});
    if(qm){const dn=Math.min(MISSIONS.length-1,Math.floor(clean(h)/DAY));items.push({done:!!S.missions[k],t:'Günün görevi',s:MISSIONS[dn],a:'mission'})}
    else if(!pending(h)){const i=PREP.findIndex((p,j)=>!h.prep[j]);if(i>=0)items.push({done:false,t:'Hazırlık: '+PREP[i][0],s:PREP[i][1],a:'prep',x:h.id+'|'+i})}
  }
  const ses=todaySession();
  items.push(ses?{done:ses.done,t:ses.done?'Bugünkü antrenman tamam':'Antrenman: '+ses.name,s:ses.done?'Harika, bedenin de iyileşiyor.':ses.min+' dk · '+ses.sub,a:'go',x:'spor'}:{done:weekDays(S)>0&&S.workouts.some(w=>dkey(w.t)===k),t:S.sp?'Dinlenme günü':'Spor planını oluştur',s:S.sp?'İstersen 20 dk yürüyüş yap.':'Hedefine göre haftalık plan kuralım.',a:'go',x:'spor'});
  const nl=LESSONS.find(l=>!S.lessons[l.id]);if(nl)items.push({done:false,t:'Ders: '+nl.t,s:'2–3 dakika · kısa sınav',a:'nextLesson'});
  items.push({done:!!S.checkins[k],t:'Günü değerlendir',s:S.checkins[k]?'Kaydedildi':'Ruh halin, isteğin ve kısa bir not',a:'dayDlg'});
  $('#todayCard').innerHTML=`<div class="row sp"><h2>Bugün</h2><span class="mut">${items.filter(i=>i.done).length}/${items.length}</span></div>`+items.map(i=>`<button class="todo ${i.done?'done':''}" data-a="${i.a}" ${i.x?`data-x="${esc(i.x)}"`:''}><span class="dot">${i.done?ic('check'):''}</span><span class="t"><b>${esc(i.t)}</b><small>${esc(i.s)}</small></span><span class="chev">›</span></button>`).join('');
  /* istatistik + kilometre taşları */
  if(h&&quitMode(h)){const days=clean(h)/DAY,T=TYPES[h.type]||TYPES.diger;
    $('#statsRow').innerHTML=`<div class="g3" style="margin-bottom:14px"><div class="stat"><b>${fmt(days*h.cost)} ₺</b><span>biriken</span></div><div class="stat"><b>${fmt(days*h.min/60)} sa</b><span>geri kazanılan</span></div><div class="stat"><b>${h.units?fmt(days*h.units):fmt(Math.floor((clean(h)+h.bank)/DAY))}</b><span>${h.units?(T.un||'adet')+' kullanılmadı':'toplam temiz gün'}</span></div></div>`;
    const list=msFor(h.type),hrs=clean(h)/HOUR,nIdx=list.findIndex(m=>m[0]>hrs);
    $('#msWrap').innerHTML=`<div class="row sp" style="margin:6px 0 10px"><h2>Bedeninde neler oluyor</h2><span class="mut">${list.filter(m=>m[0]<=hrs).length}/${list.length}</span></div><div class="hs" id="msRow">${list.map(m=>`<div class="ms ${m[0]<=hrs?'done':''}"><span class="mut">${msLabel(m[0])}</span><b>${m[1]}</b><p>${m[2]}</p></div>`).join('')}</div>`;
    if(nIdx>1){const el=$('#msRow').children[nIdx-1];requestAnimationFrame(()=>{$('#msRow').scrollLeft=el.offsetLeft-16})}
  }else{$('#statsRow').innerHTML='';$('#msWrap').innerHTML=''}
}
function renderRing(){
  const h=mainH(),el=$('#ring');if(!h||!el||!quitMode(h))return;
  const c=clean(h),hrs=c/HOUR,list=msFor(h.type),nx=list.find(m=>m[0]>hrs),pv=[...list].reverse().find(m=>m[0]<=hrs);
  const from=pv?pv[0]:0,pct=nx?(hrs-from)/(nx[0]-from):1,Rr=110,C=2*Math.PI*Rr,d=dur(c);
  el.innerHTML=`<svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="${Rr}" fill="none" stroke="var(--surf2)" stroke-width="16"/><circle cx="120" cy="120" r="${Rr}" fill="none" stroke="var(--brand)" stroke-width="16" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}"/></svg><div class="c"><b>${d.d}</b><span style="font-weight:700;font-size:17px">gün temiz</span><small>${String(d.h).padStart(2,'0')}:${String(d.m).padStart(2,'0')}:${String(d.s).padStart(2,'0')}</small></div>`;
  const n=$('#ringNext');if(nx){const l=dur((nx[0]-hrs)*HOUR);n.textContent='Sıradaki: '+nx[1]+' · '+(l.d?l.d+' gün ':'')+l.h+' sa '+l.m+' dk'}else n.textContent='Tüm kilometre taşlarını geçtin.';
}

/* ================= KRİZ ================= */
const SOS=[['nefes','Nefes'],['topraklama','5-4-3-2-1'],['sorf','Dürtü sörfü'],['oyun','Oyun'],['plan','Planlarım'],['kayit','Kaydet']];
let sosTab='nefes',breath={mode:'kutu',t:null},surf=null,game=null,cr={};
function renderSOS(){
  $('#sosSeg').innerHTML=SOS.map(([k,n])=>`<button class="${k===sosTab?'on':''}" data-a="sos" data-x="${k}">${n}</button>`).join('');
  const reasons=S.reasons.length?`<div class="card brand"><h3>Unutma, bunun için yapıyorsun</h3>${S.reasons.map(r=>`<p style="font-weight:600;font-size:17px;margin:8px 0 0">${esc(r)}</p>`).join('')}</div>`:'';
  const B=$('#sosBody');
  if(sosTab==='nefes'){
    const M={kutu:['Kutu nefesi','4 sn al · 4 tut · 4 ver · 4 tut.'],'478':['4-7-8','4 sn al · 7 tut · 8 ver. Kaygıyı hafifletir.'],ic:['İç çekiş','Burundan iki kısa nefes, ağızdan uzun ver. En hızlı rahatlama.']};
    B.innerHTML=`<div class="card" style="text-align:center"><div class="chips" style="justify-content:center">${Object.keys(M).map(m=>`<button class="${breath.mode===m?'on':''}" data-a="bmode" data-x="${m}">${M[m][0]}</button>`).join('')}</div><p class="mut" style="margin-top:12px">${M[breath.mode][1]}</p><div class="breath" id="breath">${breath.t?'':'Hazır'}</div><p class="mut" id="bCount"></p><button class="b" data-a="breath">${breath.t?'Durdur':'Başlat · 2 dakika'}</button></div>
    <div class="card row" style="flex-wrap:nowrap"><div style="flex:1"><b>İsteği bedende yak</b><div class="mut">5 dakikalık hızlı antrenman</div></div><button class="b sm" data-a="startProg" data-x="kriz">Başla</button></div>${reasons}`;
  }else if(sosTab==='topraklama'){
    const st=[[5,'gördüğün şey','Etrafına bak, 5 şeyin adını içinden söyle.'],[4,'dokunabildiğin şey','Kıyafetin, masa, telefonun… dokunuşu hisset.'],[3,'duyduğun ses','Uzak ve yakın sesleri ayırt et.'],[2,'kokladığın şey','Yoksa sevdiğin iki kokuyu hatırla.'],[1,'tadını aldığın şey','Bir yudum su iç ve tadına odaklan.']];const i=cr.g||0;
    B.innerHTML=`<div class="card calm" style="text-align:center">${i<5?`<div class="num" style="font-size:96px;font-weight:800;color:var(--calm)">${st[i][0]}</div><h2>${st[i][0]} ${st[i][1]}</h2><p style="margin:10px auto 16px;max-width:34ch">${st[i][2]}</p><button class="c" data-a="ground">Tamam, sıradaki</button>`:`<h2>Buradasın, şimdidesin</h2><p style="margin:10px 0 16px">Dikkatin isteğin dışına taşındı.</p><button class="c" data-a="groundReset">Baştan</button>`}<div class="bar" style="margin-top:16px"><i style="width:${i/5*100}%;background:var(--calm)"></i></div></div>${reasons}`;
  }else if(sosTab==='sorf'){
    const r=surf?surf.r:[],left=surf?Math.max(0,600-Math.floor((Date.now()-surf.t0)/1000)):600,wait=surf&&surf.next>Date.now()&&r.length;
    B.innerHTML=`<div class="card"><h3>10 dakika dalganın üstünde kal</h3><p class="mut" style="margin-top:6px">İsteği bedeninde nerede hissediyorsun? Her dakika 1–10 arası puanla ve dalganın sönüşünü izle.</p><div class="num" style="font-size:44px;font-weight:800;text-align:center;margin:10px 0">${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}</div><div class="wave">${r.length?r.map(v=>`<i style="height:${v*10}%"></i>`).join(''):'<p class="mut" style="margin:auto">Puanların burada dalga olarak görünecek.</p>'}</div>
     ${surf?`<div class="chips">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button data-a="surfRate" data-x="${n}" ${wait?'disabled':''}>${n}</button>`).join('')}</div><p class="mut" style="margin-top:8px">${wait?'Nefesine dön; bir dakika sonra yeniden puanla.':'Şu an kaç puan?'}</p><button class="gh w" data-a="surfEnd" style="margin-top:10px">Bitir ve kaydet</button>`:`<button class="c w" data-a="surfStart">Başlat</button>`}</div>${reasons}`;
  }else if(sosTab==='oyun'){
    B.innerHTML=`<div class="card" style="text-align:center"><h3>Yakala</h3><p class="mut" style="margin-top:6px">Yanan kareye dokun. 45 saniye.</p><div class="num" style="font-size:26px;font-weight:800;margin-top:8px" id="gInfo">${game?'':'Rekor: '+(S.gameBest||0)}</div><div class="game" id="gBoard">${Array.from({length:16},(_,i)=>`<button data-a="hit" data-x="${i}" aria-label="Kare ${i+1}"></button>`).join('')}</div><button class="b" data-a="gameStart">${game?'Yeniden başlat':'Başlat'}</button></div>`;
  }else if(sosTab==='plan'){
    B.innerHTML=`<div class="card"><h3>Eğer–ise planlarım</h3><p class="mut" style="margin-top:6px">Riskli anlar için kararı önceden ver.</p><div class="list">${S.plans.map((p,i)=>`<div><div style="flex:1"><span class="mut">Eğer</span> <b>${esc(p.i)}</b><br><span class="mut">ise</span> <b>${esc(p.t)}</b></div><button class="gh sm" data-a="delPlan" data-x="${i}">Sil</button></div>`).join('')||'<div class="mut">Henüz plan yok.</div>'}</div>
     <label for="pIf">Eğer…</label><input id="pIf" placeholder="yemekten sonra istek gelirse"><label for="pThen">…ise</label><input id="pThen" placeholder="hemen dişlerimi fırçalayıp 10 dk yürüyeceğim"><button class="b w" data-a="addPlan" style="margin-top:10px">Planı ekle</button>
     <label>Hazır örnekler</label><div class="chips">${[['kahve içerken istek gelirse','bardağı bitirip 10 derin nefes alacağım'],['biri teklif ederse','"Bıraktım, teşekkürler" diyeceğim'],['stres basarsa','Krizi söndür antrenmanını açacağım'],['gece canım sıkılırsa','telefonu bırakıp duş alacağım']].map(([a,b])=>`<button data-a="tplPlan" data-i="${esc(a)}" data-t="${esc(b)}">${esc(a)}</button>`).join('')}</div></div>`;
  }else{
    B.innerHTML=`<div class="card"><h3>İsteği kaydet</h3><p class="mut" style="margin-top:6px">Kayıtlar tetikleyicilerini ve riskli saatlerini gösterir.</p>
     <label>Şiddet</label><div class="chips">${[1,2,3,4,5].map(n=>`<button class="${cr.l===n?'on':''}" data-a="cr" data-f="l" data-x="${n}">${n}</button>`).join('')}</div>
     <label>Tetikleyici</label><div class="chips">${TRIG.map(n=>`<button class="${cr.tr===n?'on':''}" data-a="cr" data-f="tr" data-x="${n}">${n}</button>`).join('')}</div>
     <label>Ne yardım etti</label><div class="chips">${HELPED.map(n=>`<button class="${cr.he===n?'on':''}" data-a="cr" data-f="he" data-x="${n}">${n}</button>`).join('')}</div>
     <div class="row" style="margin-top:16px"><button class="b" data-a="crSave" data-x="1">Direndim</button><button class="gh" data-a="crSave" data-x="0">Direnemedim</button></div></div>`;
  }
}
function breathRun(){
  const P={kutu:[['Al',4,1],['Tut',4,1],['Ver',4,.55],['Tut',4,.55]],'478':[['Al',4,1],['Tut',7,1],['Ver',8,.55]],ic:[['Al',2,.85],['Bir daha al',1,1],['Uzun ver',6,.55]]}[breath.mode];
  let i=0;const end=Date.now()+120000;
  const step=()=>{const el=$('#breath');if(!el||Date.now()>end){stopBreath(true);return}const p=P[i%P.length];el.textContent=p[0];el.style.transition='transform '+p[1]+'s ease-in-out';el.style.transform='scale('+p[2]+')';const c=$('#bCount');if(c)c.textContent=Math.ceil((end-Date.now())/1000)+' sn kaldı';i++;breath.t=setTimeout(step,p[1]*1000)};
  breath.t=1;renderSOS();step();
}
function stopBreath(done){clearTimeout(breath.t);breath.t=null;if(sosTab==='nefes')renderSOS();if(done){const el=$('#breath');if(el)el.textContent='Aferin';buzz(200)}}
function gameTick(){
  if(!game)return;const left=Math.max(0,45-Math.floor((Date.now()-game.t0)/1000));
  if(left<=0){const sc=game.sc;game=null;if(sc>(S.gameBest||0)){S.gameBest=sc;save()}renderSOS();const gi=$('#gInfo');if(gi)gi.textContent='Skor: '+sc+' · rekor: '+(S.gameBest||0);return}
  game.hot=Math.floor(Math.random()*16);$$('#gBoard button').forEach((b,i)=>b.classList.toggle('hot',i===game.hot));
  const inf=$('#gInfo');if(inf)inf.textContent=game.sc+' puan · '+left+' sn';game.t=setTimeout(gameTick,Math.max(420,900-game.sc*12));
}

/* ================= SPOR ================= */
const GOALS=[['İstekle başa çıkmak, ruh halimi düzeltmek','istek','Kısa, sık seanslar; kriz anında hızlı antrenman.'],['Kilo vermek','kilo','Nabzı yüksek tutan devreler ve yürüyüş.'],['Güçlenmek, kas yapmak','guc','Vücut ağırlığıyla kuvvet ve merkez.'],['Kondisyon kazanmak, koşmak','kondisyon','9 haftada 30 dakika koşuya.'],['Esneklik ve duruş','esneklik','Esneme, mobilite, bel ve sırt sağlığı.']];
const SPSTEPS=[
 {k:'goal',q:'Spor ile ne yapmak istiyorsun?',t:'one',o:GOALS.map(g=>[g[0],g[1],g[2]])},
 {k:'lvl',q:'Şu an ne kadar hareketlisin?',t:'one',o:[['Hiç ya da çok az','yeni','Uzun süredir düzenli spor yapmadım'],['Ara sıra','ara','Haftada 1–2 kez yürüyüş ya da spor'],['Düzenli','duzenli','Haftada 3+ gün']]},
 {k:'days',q:'Haftada kaç gün ayırabilirsin?',sub:'Az ama sürekli, çok ama düzensizden iyidir.',t:'one',o:[['2 gün',2],['3 gün',3,'Başlangıç için en iyisi'],['4 gün',4],['5 gün',5]]},
 {k:'mins',q:'Bir seansa kaç dakika?',t:'one',o:[['10 dakika',10],['20 dakika',20],['30 dakika',30],['45 dakika',45]]},
 {k:'lim',q:'Dikkat etmen gereken bir durum var mı?',sub:'Birden fazla seçebilirsin.',t:'multi',o:[['Diz ağrısı ya da hassasiyeti','diz'],['Bel ya da sırt ağrısı','bel'],['Fazla kilo, zıplamak zor geliyor','kilo']]}];
const POOL={istek:['kriz','temel','walk','esneme','kardiyo'],kilo:['yag','walk','temel','kardiyo','walk'],guc:['temel','core','guc2','temel','core'],kondisyon:['c25','temel','c25','core','c25'],esneklik:['esneme','core','nazik','esneme','walk']};
const SLOTS={2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,4,5]};
function swapFor(id,sp){const L=sp.lim||[];
  if(sp.lvl==='yeni'){if(id==='guc2')id='temel';if(id==='yag'||id==='kardiyo')id='nazik'}
  if(L.includes('diz')||L.includes('kilo')){if(['kardiyo','yag','kriz','guc2','temel'].includes(id))id='nazik';if(id==='c25'&&L.includes('diz'))id='walk'}
  if(L.includes('bel')){if(id==='guc2'||id==='yag')id='core';if(id==='kardiyo')id='nazik'}
  return id}
function weekPlan(){const sp=S.sp;if(!sp)return [];const sl=SLOTS[sp.days]||SLOTS[3],pool=POOL[sp.goal]||POOL.istek;const w=Array(7).fill(null);sl.forEach((d,i)=>w[d]=swapFor(pool[i%pool.length],sp));return w}
function sessionOf(id){const sp=S.sp||{mins:20};
  if(id==='walk'){const m=Math.max(10,sp.mins);return {id,name:'Tempolu yürüyüş',sub:'ısınma + yürüyüş + soğuma',steps:[{m:'warm',s:300},{m:'walk',s:Math.max(300,(m-10)*60)},{m:'cool',s:300}]}}
  if(id==='c25'){let nx=null;for(let w=1;w<=9&&!nx;w++)for(let r=1;r<=3&&!nx;r++)if(!S.c25[w+'-'+r])nx=[w,r];if(!nx)nx=[9,3];return {id,name:'Koşu · hafta '+nx[0]+' koşu '+nx[1],sub:'0→5K planı',steps:c25Run(nx[0],nx[1]),c25:nx[0]+'-'+nx[1]}}
  const p=PROGS.find(x=>x.id===id)||PROGS[0],base=progMin(p.steps),k=Math.max(1,Math.min(3,Math.round(sp.mins/Math.max(base,1))));let st=[];for(let i=0;i<k;i++)st=st.concat(i?[{m:'rest',s:45}]:[],p.steps);
  return {id,name:p.n,sub:p.lv,steps:st}}
const SHORT={kriz:'Kriz',temel:'Vücut',core:'Merkez',kardiyo:'Kardiyo',guc2:'Güç',esneme:'Esneme',nazik:'Nazik',yag:'Yağ',walk:'Yürü',c25:'Koşu'};
const progMin=st=>Math.round(st.reduce((a,s)=>a+s.s,0)/60);
function todaySession(){if(!S.sp)return null;const di=(new Date().getDay()+6)%7,id=weekPlan()[di];if(!id)return null;const s=sessionOf(id);s.min=progMin(s.steps);s.done=S.workouts.some(w=>dkey(w.t)===dkey(Date.now()));return s}
let sportTab='plan',libOpen=null;
function renderSport(){
  $('#sportSeg').innerHTML=[['plan','Planım'],['prog','Programlar'],['c25','0→5K koşu'],['lib','Hareketler']].map(([k,n])=>`<button class="${k===sportTab?'on':''}" data-a="stab" data-x="${k}">${n}</button>`).join('');
  const B=$('#sportBody');
  if(sportTab==='plan'){
    if(!S.sp){B.innerHTML=`<div class="card brand"><div style="width:140px;height:140px;margin:-6px auto 6px;background:#fff;border-radius:28px;padding:6px">${FIG.svg('jj')}</div><h2 style="font-size:26px">Ne yapmak istiyorsun?</h2><p style="margin:8px 0 16px;opacity:.95">5 soruda hedefini, seviyeni ve zamanını öğrenip sana haftalık bir plan kuralım. Her hareketi animasyonla göstereceğiz.</p><button class="wh" data-a="spWiz">Planımı oluştur</button></div>`;return}
    const w=weekPlan(),di=(new Date().getDay()+6)%7,ws=weekStart(),ses=todaySession(),g=GOALS.find(x=>x[1]===S.sp.goal);
    const doneDays=new Set(S.workouts.filter(x=>x.t>=ws).map(x=>(new Date(x.t).getDay()+6)%7));
    const first=ses?ses.steps.find(s=>!['warm','rest','cool'].includes(s.m))||ses.steps[0]:null;
    B.innerHTML=`<div class="card"><div class="row sp"><span class="pill b">${esc(g?g[0]:'')}</span><button class="gh sm" data-a="spWiz">Değiştir</button></div>
     <div class="week">${['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map((n,i)=>`<div class="${doneDays.has(i)?'dn':w[i]?'pl':''} ${i===di?'td':''}"><b>${n}</b>${doneDays.has(i)?'✓':w[i]?SHORT[w[i]]||'Spor':'—'}</div>`).join('')}</div>
     <div class="row sp"><span class="mut">Bu hafta ${doneDays.size}/${S.sp.days} gün · ${fmt(weekMin(S))}/150 dk</span></div><div class="bar" style="margin-top:8px"><i style="width:${Math.min(100,doneDays.size/S.sp.days*100)}%"></i></div></div>
     ${ses?`<div class="card"><div class="mvc"><div class="f">${FIG.svg(first.m)}</div><div><span class="mut">Bugün${ses.done?' · tamamlandı':''}</span><h2 style="margin:2px 0 4px">${esc(ses.name)}</h2><span class="mut">${ses.min} dk · ${esc(ses.sub)}</span></div></div><button class="b w" data-a="startSes" data-x="${ses.id}" style="margin-top:14px">${ic('play','width:16px;height:16px;vertical-align:-2px')} ${ses.done?'Yine de yap':'Başla'}</button></div>`:`<div class="card"><h3>Bugün dinlenme günü</h3><p class="mut" style="margin:6px 0 12px">Kaslar dinlenirken güçlenir. İstersen hafif bir yürüyüş ya da esneme yap.</p><div class="row"><button class="gh" data-a="startSes" data-x="walk">Yürüyüş</button><button class="gh" data-a="startProg" data-x="esneme">Esneme</button></div></div>`}
     <button class="gh w" data-a="logDlg">Başka bir antrenmanı elle kaydet</button>
     <p class="mut" style="margin-top:12px">Ağrı değil, zorlanma hissi olmalı. Göğüs ağrısı, baş dönmesi ya da keskin eklem ağrısında dur.</p>`;
  }else if(sportTab==='prog'){
    B.innerHTML=PROGS.map(p=>{const mv=[...new Set(p.steps.filter(s=>s.m!=='rest').map(s=>s.m))];return `<div class="card"><div class="mvc"><div class="f">${FIG.svg(mv[0])}</div><div><span class="pill b">${p.lv}</span><h3 style="margin-top:6px">${p.n}</h3><span class="mut">${progMin(p.steps)} dk · ${mv.length} hareket</span></div></div><p class="mut" style="margin:10px 0 12px">${p.d}</p><button class="b" data-a="startProg" data-x="${p.id}">${ic('play','width:16px;height:16px;vertical-align:-2px')} Başla</button></div>`}).join('');
  }else if(sportTab==='c25'){
    let nx=null;for(let w=1;w<=9&&!nx;w++)for(let r=1;r<=3&&!nx;r++)if(!S.c25[w+'-'+r])nx=[w,r];const done=Object.keys(S.c25).length;
    B.innerHTML=`<div class="card brand"><h2>Sıfırdan 30 dakika koşuya</h2><p style="margin:8px 0 12px;opacity:.95">9 hafta, haftada 3 koşu. NHS Couch to 5K programından uyarlandı.</p><div class="bar" style="background:#fff4"><i style="background:#fff;width:${done/27*100}%"></i></div><p style="margin:8px 0 12px;font-weight:600">${done} / 27 koşu</p>${nx?`<button class="wh" data-a="startRun" data-x="${nx[0]}-${nx[1]}">${ic('play','width:16px;height:16px;vertical-align:-2px')} Hafta ${nx[0]} · koşu ${nx[1]}</button>`:'<b>Tebrikler, planı bitirdin!</b>'}</div>
     ${C25.map((set,wi)=>{const w=wi+1;return `<div class="card"><h3>Hafta ${w}</h3><div class="wk" style="margin-top:10px">${[1,2,3].map(r=>{const k=w+'-'+r;return `<button class="${S.c25[k]?'d':nx&&nx[0]===w&&nx[1]===r?'nx':''}" data-a="startRun" data-x="${k}">Koşu ${r}<br>${S.c25[k]?'tamam':progMin(c25Run(w,r))+' dk'}</button>`}).join('')}</div></div>`}).join('')}`;
  }else{
    B.innerHTML=`<p class="mut">Bir harekete dokun, nasıl yapıldığını gör.</p>`+Object.entries(MOVES).filter(([k])=>!['rest','walk','warm','cool'].includes(k)).map(([k,[n,d,e]])=>`<button class="card les" style="display:block;padding:14px" data-a="libOpen" data-x="${k}"><div class="mvc"><div class="f">${FIG.svg(k)}</div><div><h3>${n}</h3>${libOpen===k?'':`<span class="mut">${esc(d.slice(0,60))}…</span>`}</div></div>${libOpen===k?`<p style="margin:12px 0 4px">${d}</p>${e?`<p class="mut" style="margin:0">${e}</p>`:''}`:''}</button>`).join('');
  }
}
/* oynatıcı */
let PL=null,wake=null;
async function lockWake(on){try{if(on&&navigator.wakeLock)wake=await navigator.wakeLock.request('screen');else if(wake){wake.release();wake=null}}catch(e){}}
function openPlayer(name,steps,onDone){PL={name,steps,i:0,run:false,end:0,left:steps[0].s,onDone,t:null};$('#player').classList.add('on');renderPlayer(true)}
function plTick(){
  if(!PL||!PL.run)return;PL.left=Math.max(0,Math.ceil((PL.end-Date.now())/1000));
  if(PL.left<=3&&PL.left>0&&PL.left!==PL.lb){PL.lb=PL.left;beep(660)}
  if(PL.left<=0){PL.i++;if(PL.i>=PL.steps.length){finishPlayer(true);return}PL.left=PL.steps[PL.i].s;PL.end=Date.now()+PL.left*1000;const m=PL.steps[PL.i].m;beep(['rest','walk','cool'].includes(m)?520:880,.35);buzz([120,60,120]);renderPlayer(true);return}
  renderPlayer(false);
}
function finishPlayer(done){
  clearInterval(PL.t);lockWake(false);const p=PL;PL=null;
  if(done){beep(990,.5);buzz([200,100,200]);p.onDone(Math.max(1,Math.round(p.steps.reduce((a,s)=>a+s.s,0)/60)));
    $('#playerIn').innerHTML=`<div style="padding-top:10vh"><div class="ic" style="width:88px;height:88px;margin:auto;background:var(--ok);color:#fff;border-radius:28px">${ic('check','width:44px;height:44px')}</div><h1 style="margin-top:20px">Bitti!</h1><p style="margin:12px auto 20px;max-width:34ch;font-size:17px">${esc(p.name)} tamamlandı. Yeni kimliğine bir oy daha verdin. Su iç, nefesini topla.</p><button class="b" data-a="closePlayer">Kapat</button></div>`;
  }else $('#player').classList.remove('on');
}
function renderPlayer(full){
  if(!PL)return;const st=PL.steps[PL.i],mv=MOVES[st.m],total=PL.steps.reduce((a,s)=>a+s.s,0),done=PL.steps.slice(0,PL.i).reduce((a,s)=>a+s.s,0)+(st.s-PL.left);
  const easy=['rest','walk','warm','cool'].includes(st.m),col=easy?'var(--calm)':'var(--brand)',mm=Math.floor(PL.left/60),ss=PL.left%60,nx=PL.steps[PL.i+1];
  if(!full&&$('#plTime')){$('#plTime').textContent=PL.left>=60?mm+':'+String(ss).padStart(2,'0'):PL.left;$('#plBar').style.width=done/total*100+'%';$('#plPlay').textContent=PL.run?'Duraklat':'Başlat';return}
  $('#playerIn').innerHTML=`<div class="row sp"><button class="gh sm" data-a="stopPlayer">Bitir</button><b>${esc(PL.name)}</b><span class="mut">${PL.i+1}/${PL.steps.length}</span></div>
   <div class="bar" style="margin:14px 0 10px"><i id="plBar" style="width:${done/total*100}%"></i></div>
   <div class="pfig" style="box-shadow:inset 0 0 0 4px ${col}">${FIG.svg(st.m)}</div>
   <div class="time" id="plTime" style="color:${col}">${PL.left>=60?mm+':'+String(ss).padStart(2,'0'):PL.left}</div>
   <h1>${mv[0]}</h1><p style="margin:10px auto;max-width:44ch;font-size:16px">${mv[1]}</p>${mv[2]?`<p class="mut">${mv[2]}</p>`:''}
   <p style="font-weight:600;margin:12px 0">${nx?'Sıradaki: '+MOVES[nx.m][0]+' · '+(nx.s>=60?Math.round(nx.s/60)+' dk':nx.s+' sn'):'Son adım'}</p>
   <div class="row" style="justify-content:center"><button class="gh" data-a="plPrev">Geri</button><button class="b" id="plPlay" data-a="plPlay" style="min-width:140px">${PL.run?'Duraklat':'Başlat'}</button><button class="gh" data-a="plNext">Atla</button></div>`;
}
function addWorkout(n,p,min){S.workouts.push({t:Date.now(),p,n,min});if(S.workouts.length>800)S.workouts.shift();save()}

/* ================= AKADEMİ ================= */
let Q=null;
function renderAcad(){
  const n=Object.keys(S.lessons).length;$('#acTxt').textContent=n+' / '+LESSONS.length+' ders';$('#acBar').style.width=n/LESSONS.length*100+'%';
  $('#acXp').textContent=Object.values(S.lessons).reduce((a,v)=>a+(typeof v==='object'?v.sc:0),0)+' doğru';
  $('#units').innerHTML=ACAD.map(u=>`<div class="row sp" style="margin:18px 0 10px"><h2>${u.u}</h2><span class="mut">${u.ls.filter(l=>S.lessons[l.id]).length}/${u.ls.length}</span></div>${u.ls.map(l=>`<button class="les ${S.lessons[l.id]?'done':''}" data-a="openLesson" data-x="${l.id}"><span class="ic">${ic(S.lessons[l.id]?'check':'book')}</span><span style="flex:1"><b style="display:block">${l.t}</b><span class="mut">${l.q.length} soru</span></span><span class="chev">›</span></button>`).join('')}`).join('');
}
function openLesson(id){const l=LESSONS.find(x=>x.id===id);Q={l,i:-1,sc:0,ans:null};$('#reader').classList.add('on');$('#reader').scrollTop=0;renderReader()}
const nextLessonId=id=>{const i=LESSONS.findIndex(l=>l.id===id);return (LESSONS.slice(i+1).find(l=>!S.lessons[l.id])||{}).id};
function renderReader(){
  const {l,i}=Q,R=$('#readerIn');
  if(i<0){R.innerHTML=`<div class="row sp"><button class="gh sm" data-a="closeReader">Kapat</button><span class="mut">${ACAD.find(u=>u.ls.includes(l)).u}</span></div><h1 style="margin:18px 0 14px">${l.t}</h1><div class="reader">${l.b.map(p=>`<p>${p}</p>`).join('')}</div><div class="key">Akılda tut: ${l.k}</div><button class="c w" data-a="qStart">Sınava geç · ${l.q.length} soru</button>`;return}
  if(i>=l.q.length){const nx=nextLessonId(l.id);R.innerHTML=`<div style="text-align:center;padding-top:10vh"><div class="num" style="font-size:88px;font-weight:800;color:var(--calm)">${Q.sc}/${l.q.length}</div><h2>${Q.sc===l.q.length?'Mükemmel!':'Ders tamamlandı'}</h2><p class="mut" style="margin:10px 0 20px">+${15+Q.sc*10} puan</p><div class="row" style="justify-content:center">${nx?`<button class="c" data-a="openLesson" data-x="${nx}">Sıradaki ders</button>`:''}<button data-a="closeReader">Kapat</button></div></div>`;return}
  const q=l.q[i];
  R.innerHTML=`<div class="row sp"><button class="gh sm" data-a="closeReader">Kapat</button><span class="mut">Soru ${i+1}/${l.q.length}</span></div><div class="bar" style="margin:14px 0 24px"><i style="background:var(--calm);width:${i/l.q.length*100}%"></i></div><h2>${q[0]}</h2><div style="margin-top:14px">${q[1].map((o,j)=>`<button class="opt ${Q.ans!==null?(j===q[2]?'r':j===Q.ans?'x':''):''}" data-a="ans" data-x="${j}" ${Q.ans!==null?'disabled':''}>${o}</button>`).join('')}</div>${Q.ans!==null?`<p style="font-weight:600;margin-top:12px;color:${Q.ans===q[2]?'var(--ok)':'var(--warn)'}">${Q.ans===q[2]?'Doğru!':'Doğru cevap yeşil olan.'}</p><button class="c w" data-a="qNext">Devam</button>`:''}`;
}

/* ================= BEN ================= */
function renderMe(){
  const x=xp(),l=level(x),a=lvlXp(l),b=lvlXp(l+1);
  $('#lvl').textContent=l;$('#xpTxt').textContent=fmt(x)+' puan';$('#lvlTxt').textContent='Seviye '+(l+1)+' için '+fmt(b-x);$('#lvlBar').style.width=(x-a)/(b-a)*100+'%';
  const money=S.habits.reduce((s,h)=>s+(clean(h)+h.bank)/DAY*h.cost,0),res=S.cravings.filter(c=>c.res!==false).length;
  $('#meStats').innerHTML=`<div class="stat"><b>${Math.floor(maxClean(S)/DAY)} gün</b><span>en uzun seri</span></div><div class="stat"><b>${fmt(money)} ₺</b><span>toplam biriken</span></div><div class="stat"><b>${res}</b><span>direnilen istek</span></div><div class="stat"><b>${S.workouts.length}</b><span>antrenman</span></div>`;
  const KN={direct:'Direkt bırakma',reduce:'Azaltarak bırakma',medical:'Önce hekim'};
  $('#habitList').innerHTML=S.habits.map(h=>`<div><div class="ic" style="color:var(--brand)">${ic('flag')}</div><div style="flex:1"><b>${esc(h.name)}</b><div class="mut">${esc(KN[h.plan.kind]||'')}${h.lv?' · '+esc(h.lv.l):''} · ${quitMode(h)?Math.floor(clean(h)/DAY)+' gün temiz':pending(h)?'tarih bekleniyor':'bırakma: '+fdate(h.start)}${h.slips.length?' · '+h.slips.length+' kayma':''}</div></div><button class="gh sm" data-a="editHabit" data-x="${h.id}">Düzenle</button></div>`).join('')||'<div class="mut">Henüz alışkanlık yok.</div>';
  $('#reasonsCard').innerHTML=`<h2>Neden bırakıyorum</h2><p class="mut" style="margin-top:4px">Kriz ekranında karşına çıkar.</p><div class="list">${S.reasons.map((r,i)=>`<div><div class="ic" style="color:var(--brand)">${ic('star')}</div><div style="flex:1;font-weight:600">${esc(r)}</div><button class="gh sm" data-a="delReason" data-x="${i}">Sil</button></div>`).join('')}</div><div class="row" style="flex-wrap:nowrap;margin-top:8px"><input id="reasonIn" placeholder="Yeni bir sebep" aria-label="Yeni sebep"><button data-a="addReason">Ekle</button></div>`;
  const cur=S.habits.reduce((a2,h)=>a2+clean(h)/DAY*h.cost,0);
  $('#rewardCard').innerHTML=`<div class="row" style="flex-wrap:nowrap"><div class="ic" style="color:var(--brand)">${ic('gift')}</div><div style="flex:1"><h3>Ödül hedefi</h3><span class="mut">${S.reward?esc(S.reward.name)+' · '+fmt(Math.min(cur,S.reward.cost))+' / '+fmt(S.reward.cost)+' ₺':'Biriken parayla kendine bir ödül koy.'}</span></div></div>${S.reward?`<div class="bar" style="margin-top:12px"><i style="width:${Math.min(100,cur/S.reward.cost*100)}%"></i></div>`:''}<div class="g2" style="margin-top:12px"><input id="rwName" placeholder="Örn. Koşu ayakkabısı" value="${esc(S.reward?S.reward.name:'')}" aria-label="Ödül"><input id="rwCost" type="number" min="0" placeholder="Tutar ₺" value="${S.reward?S.reward.cost:''}" aria-label="Tutar"></div><button class="gh w" data-a="saveReward" style="margin-top:8px">Kaydet</button>`;
  const days=new Set(S.workouts.map(w=>dkey(w.t))),today=new Date();today.setHours(12,0,0,0);
  let hm='';for(let i=34;i>=0;i--){const d=new Date(today.getTime()-i*DAY);hm+=`<span class="${days.has(dkey(d))?'w':''} ${i===0?'t':''}">${d.getDate()}</span>`}
  const tc={};S.cravings.forEach(c=>{if(c.tr)tc[c.tr]=(tc[c.tr]||0)+1});S.habits.forEach(h=>h.slips.forEach(s=>{if(s.tr)tc[s.tr]=(tc[s.tr]||0)+1}));
  const te=Object.entries(tc).sort((p,q)=>q[1]-p[1]).slice(0,6),tm=te[0]?te[0][1]:1;
  const slots=[['Sabah',6,12],['Öğle',12,17],['Akşam',17,22],['Gece',22,30]],all=[...S.cravings.map(c=>c.t),...S.habits.flatMap(h=>h.slips.map(s=>s.t))];
  const sc=slots.map(s=>all.filter(t=>{let hh=new Date(t).getHours();if(hh<6)hh+=24;return hh>=s[1]&&hh<s[2]}).length),sm=Math.max(1,...sc);
  const ML=['','Çok kötü','Kötü','İdare','İyi','Çok iyi'];let mb='';
  for(let i=13;i>=0;i--){const d=new Date(today.getTime()-i*DAY),c=S.checkins[dkey(d)];mb+=`<div class="row" style="flex-wrap:nowrap;margin-bottom:5px"><span style="width:44px;font-size:13px" class="mut">${d.getDate()}.${d.getMonth()+1}</span><div class="bar" style="flex:1"><i style="width:${c&&c.mood?c.mood*20:0}%;background:${c&&c.mood>=4?'var(--ok)':c&&c.mood<=2?'var(--warn)':'var(--brand)'}"></i></div></div>`}
  $('#charts').innerHTML=`<h3>Son 35 gün hareket</h3><div class="heat" style="margin:10px 0 20px">${hm}</div><h3>Tetikleyicilerin</h3><div style="margin:10px 0 20px">${te.length?te.map(([k2,v])=>`<div style="margin-bottom:10px"><div class="row sp"><span>${esc(k2)}</span><b>${v}</b></div><div class="bar"><i style="width:${v/tm*100}%"></i></div></div>`).join(''):'<p class="mut">Kriz kayıtların burada görünecek.</p>'}</div>${all.length?`<h3>Saatlere göre istekler</h3><div style="margin:10px 0 20px">${slots.map((s,i)=>`<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><span style="width:60px;font-size:14px">${s[0]}</span><div class="bar" style="flex:1"><i style="width:${sc[i]/sm*100}%;background:var(--calm)"></i></div><b style="width:24px;text-align:right">${sc[i]}</b></div>`).join('')}</div>`:''}<h3>Ruh hali · 14 gün</h3><div style="margin-top:10px">${mb}</div>`;
  const notes=Object.entries(S.checkins).filter(([k2,v])=>v.note).sort((p,q)=>p[0]<q[0]?1:-1).slice(0,10);
  $('#journal').innerHTML=notes.map(([k2,v])=>`<div style="display:block"><span class="mut">${new Date(k2+'T12:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long'})}${v.mood?' · '+ML[v.mood]:''}</span><p style="margin:4px 0 0">${esc(v.note)}</p></div>`).join('')||'<div class="mut">Gün değerlendirmesine yazdığın notlar burada birikir.</div>';
  const got=BADGES.filter(([n,d,f])=>f(S)).length;$('#bdgCount').textContent=got+'/'+BADGES.length;
  $('#badges').innerHTML=BADGES.map(([n,d,f])=>`<div class="badge ${f(S)?'on':''}"><b>${n}</b><span>${d}</span></div>`).join('');
}
const BADGES=[
 ['İlk adım','İlk analizini yap',s=>s.habits.length>0],['Söz verdim','İlk günlük söz',s=>Object.keys(s.pledges).length>0],['Hazırım','Tüm hazırlık adımları',s=>s.habits.some(h=>Object.keys(h.prep||{}).length>=PREP.length)],
 ['24 saat','1 gün temiz',s=>maxClean(s)>=DAY],['Bir hafta','7 gün temiz',s=>maxClean(s)>=7*DAY],['Bir ay','30 gün temiz',s=>maxClean(s)>=30*DAY],['Alışkanlık','66 gün temiz',s=>maxClean(s)>=66*DAY],['Doksan','90 gün temiz',s=>maxClean(s)>=90*DAY],['Bir yıl','365 gün temiz',s=>maxClean(s)>=365*DAY],
 ['Ter','İlk antrenman',s=>s.workouts.length>=1],['On seans','10 antrenman',s=>s.workouts.length>=10],['Haftalık hedef','Bir haftada planını tuttur',s=>!!s.sp&&weekDays(s)>=s.sp.days],['150 dakika','Bir haftada 150 dk',s=>weekMin(s)>=150],
 ['İlk koşu','0→5K ilk koşu',s=>Object.keys(s.c25).length>=1],['5K','0→5K planını bitir',s=>Object.keys(s.c25).length>=27],
 ['Sörfçü','5 isteğe diren',s=>s.cravings.filter(c=>c.res!==false).length>=5],['Öğrenci','5 ders',s=>Object.keys(s.lessons).length>=5],['Bilge','Tüm dersler',s=>Object.keys(s.lessons).length>=LESSONS.length],
 ['Planlı','3 eğer–ise planı',s=>s.plans.length>=3],['Düzen','7 gün değerlendirmesi',s=>Object.keys(s.checkins).length>=7]];

/* ================= DİYALOGLAR ================= */
let dd={},slipTr=null,logKind='Yürüyüş';
const dlg=html=>{$('#dlgIn').innerHTML=html;$('#dlg').showModal()};
function dayDialog(){const k=dkey(Date.now()),ci=S.checkins[k]||{};dd={mood:ci.mood||0,crave:ci.crave||0,kept:ci.kept??null};
  const ch=(f,labels,cur)=>`<div class="chips">${labels.map((l,i)=>{const v=f==='kept'?(i===0):i+1;return `<button class="${cur===v?'on':''}" data-a="dd" data-f="${f}" data-x="${f==='kept'?(i===0?1:0):i+1}">${l}</button>`}).join('')}</div>`;
  dlg(`<div class="row sp"><h2>Günün nasıl geçti?</h2><button class="gh sm" data-a="closeDlg">Kapat</button></div><label>Ruh halin</label>${ch('mood',['Çok kötü','Kötü','İdare','İyi','Çok iyi'],dd.mood)}<label>İstek ne kadar güçlüydü?</label>${ch('crave',['Yok','Hafif','Orta','Güçlü','Çok güçlü'],dd.crave)}<label>Sözünü tuttun mu?</label>${ch('kept',['Evet','Hayır'],dd.kept)}<label for="ciNote">Not: ne zorladı, ne iyi geldi, neye minnettarsın?</label><textarea id="ciNote" rows="3">${esc(ci.note||'')}</textarea><button class="b w" data-a="saveDay" style="margin-top:12px">Kaydet</button>`)}
const localDT=t=>{const d=new Date(t);return dkey(t)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function editDialog(id){const h=S.habits.find(x=>x.id===id);if(!h)return;
  dlg(`<div class="row sp"><h2>${esc(h.name)}</h2><button class="gh sm" data-a="closeDlg">Kapat</button></div>
  <button class="b w" data-a="reAnalyze" data-x="${h.id}" style="margin-top:14px">Yeniden analiz et ve yöntemi değiştir</button>
  <label for="eName">Ad</label><input id="eName" value="${esc(h.name)}">
  <label for="eStart">${quitMode(h)?'Bıraktığın an':'Bırakma günü'}</label><input id="eStart" type="datetime-local" value="${localDT(h.start)}">
  <div class="g2"><div><label for="eCost">₺ / gün</label><input id="eCost" type="number" min="0" value="${h.cost}"></div><div><label for="eUnits">Adet / gün</label><input id="eUnits" type="number" min="0" value="${h.units}"></div></div>
  <div class="row sp" style="margin-top:18px"><button class="gh" data-a="delHabit" data-x="${h.id}" style="color:var(--warn)">Sil</button><button class="b" data-a="saveEdit" data-x="${h.id}">Kaydet</button></div>`)}

/* ================= EYLEMLER ================= */
const A={
 go:x=>{location.hash=x},closeDlg:()=>$('#dlg').close(),
 newHabit:()=>startWizard(habitSteps(),'Analiz',showResult),
 reAnalyze:x=>{const h=S.habits.find(y=>y.id===x);$('#dlg').close();startWizard(habitSteps(),'Analiz',showResult,h.ans||{type:h.type});WZ.edit=x},
 wzOne:x=>{const st=WZ.steps[WZ.i];WZ.a[st.k]=JSON.parse(x);wzAdvance()},
 wzMulti:x=>{const st=WZ.steps[WZ.i],c=WZ.a[st.k]=WZ.a[st.k]||[];const i=c.indexOf(x);i<0?c.push(x):c.splice(i,1);renderWiz()},
 wzNext:()=>{const st=WZ.steps[WZ.i];if(st.t==='num'||st.t==='txt'){const v=$('#wzIn').value.trim();if(st.t==='num'){if(v===''||isNaN(+v))return toast('Bir sayı yaz');WZ.a[st.k]=+v}else WZ.a[st.k]=v}wzAdvance()},
 wzBack:()=>{WZ.i=WZ.hist.pop();renderWiz()},wzClose:()=>{$('#wiz').classList.remove('on');WZ=null},
 wzBackRes:()=>{WZ.i=WZ.hist.pop();renderWiz()},
 resM:x=>{RES.m=x;renderResult()},resDate:x=>{RES.date=+x;RES.reason=$('#resReason').value;renderResult()},resWeeks:x=>{RES.weeks=+x;RES.reason=$('#resReason').value;renderResult()},
 resGo:()=>createFromResult(),
 spWiz:()=>startWizard(SPSTEPS,'Spor planı',a=>{S.sp={goal:a.goal,lvl:a.lvl,days:a.days,mins:a.mins,lim:a.lim||[]};save();$('#wiz').classList.remove('on');WZ=null;sportTab='plan';location.hash='spor';render();toast('Planın hazır')},S.sp||{}),
 setMain:x=>{S.main=x;save();renderHome()},
 editHabit:x=>editDialog(x),
 saveEdit:x=>{const h=S.habits.find(y=>y.id===x),t=new Date($('#eStart').value).getTime();h.name=$('#eName').value.trim()||h.name;if(t)h.start=t;h.cost=+$('#eCost').value||0;h.units=+$('#eUnits').value||0;save();$('#dlg').close();render();toast('Kaydedildi')},
 delHabit:(x,b)=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Emin misin? Tekrar bas';return}S.habits=S.habits.filter(h=>h.id!==x);if(S.main===x)S.main=null;save();$('#dlg').close();render();toast('Silindi')},
 logPlus:(x,b)=>{const h=S.habits.find(y=>y.id===x),k=dkey(Date.now()),n=+(b.dataset.n||1);h.logs[k]=(h.logs[k]||0)+n;save();renderHome();buzz(20);const lim=limitFor(h);if(lim&&h.logs[k]===lim)toast('Bugünkü sınırına ulaştın')},
 logMinus:x=>{const h=S.habits.find(y=>y.id===x),k=dkey(Date.now()),n=h.plan.unit==='dk'?5:1;h.logs[k]=Math.max(0,(h.logs[k]||0)-n);save();renderHome()},
 medDate:x=>dlg(`<h2>Bırakma tarihin</h2><p class="mut" style="margin-top:6px">Hekiminle belirlediğin tarihi gir.</p><input id="mdDate" type="datetime-local" value="${localDT(Date.now())}"><button class="b w" data-a="medSave" data-x="${x}" style="margin-top:12px">Kaydet</button>`),
 medSave:x=>{const h=S.habits.find(y=>y.id===x),t=new Date($('#mdDate').value).getTime();if(!t)return;h.plan={kind:'direct',unit:h.plan.unit};h.start=t;save();$('#dlg').close();render();toast('Tarih kaydedildi')},
 quitNow:x=>{const h=S.habits.find(y=>y.id===x);h.start=Date.now();h.plan.kind='direct';save();render();toast('Sayacın başladı')},
 prep:x=>{const [id,i]=x.split('|'),h=S.habits.find(y=>y.id===id);h.prep[i]=Date.now();save();renderHome();toast('Hazırlık adımı tamam · +10 puan');if(+i===2)location.hash='kriz',sosTab='plan',renderSOS()},
 slip:x=>{slipTr=null;dlg(`<h2>Kayma, son değil</h2><p style="margin-top:8px">En uzun serin ve toplam temiz günlerin saklanır. Sayaç şimdi yeniden başlar. Ne tetikledi?</p><div class="chips" id="slipTrig" style="margin:12px 0">${TRIG.map(t=>`<button data-a="slipTr" data-x="${t}">${t}</button>`).join('')}</div><textarea id="slipNote" rows="2" placeholder="Bir dahaki sefere o anda ne yapacağım?" aria-label="Plan"></textarea><div class="row sp" style="margin-top:14px"><button class="gh" data-a="closeDlg">Vazgeç</button><button class="b" data-a="confirmSlip" data-x="${x}">Sayacı yeniden başlat</button></div>`)},
 slipTr:(x,b)=>{slipTr=x;$$('#slipTrig button').forEach(y=>y.classList.toggle('on',y===b))},
 confirmSlip:x=>{const h=S.habits.find(y=>y.id===x);const c=clean(h);h.best=Math.max(h.best,c);h.bank+=c;h.slips.push({t:Date.now(),tr:slipTr});h.start=Date.now();const n=$('#slipNote').value.trim();if(n&&slipTr)S.plans.push({i:slipTr.toLocaleLowerCase('tr')+' olursa',t:n});save();$('#dlg').close();render();toast('Yeni başlangıç. Şimdi küçük, sağlıklı bir adım at')},
 pledge:()=>{const k=dkey(Date.now());if(S.pledges[k])return;S.pledges[k]=Date.now();save();renderHome();buzz(80);toast('Söz verildi. Sadece bugün.')},
 mission:()=>{const k=dkey(Date.now());S.missions[k]?delete S.missions[k]:S.missions[k]=Date.now();save();renderHome()},
 dayDlg:()=>dayDialog(),
 dd:(x,b)=>{const f=b.dataset.f;dd[f]=f==='kept'?x==='1':+x;b.parentNode.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===b))},
 saveDay:()=>{S.checkins[dkey(Date.now())]={mood:dd.mood||0,crave:dd.crave||0,kept:dd.kept,note:$('#ciNote').value.trim(),t:Date.now()};save();$('#dlg').close();renderHome();toast('Kaydedildi · +5 puan')},
 nextLesson:()=>{const l=LESSONS.find(x=>!S.lessons[x.id])||LESSONS[0];openLesson(l.id)},
 addReason:()=>{const v=$('#reasonIn').value.trim();if(!v)return;S.reasons.push(v);save();renderMe()},
 delReason:x=>{S.reasons.splice(+x,1);save();renderMe()},
 saveReward:()=>{const n=$('#rwName').value.trim(),c=+$('#rwCost').value;S.reward=n&&c?{name:n,cost:c}:null;save();renderMe();toast(S.reward?'Ödül hedefi kaydedildi':'Ödül hedefi kaldırıldı')},
 sos:x=>{sosTab=x;if(breath.t)stopBreath();if(game){clearTimeout(game.t);game=null}renderSOS()},
 bmode:x=>{breath.mode=x;if(breath.t)stopBreath();renderSOS()},breath:()=>{if(breath.t)stopBreath();else breathRun()},
 ground:()=>{cr.g=(cr.g||0)+1;buzz(40);renderSOS()},groundReset:()=>{cr.g=0;renderSOS()},
 surfStart:()=>{surf={t0:Date.now(),r:[],next:0};surf.iv=setInterval(()=>{if(!surf)return;if(Date.now()-surf.t0>=600000){A.surfEnd();return}if(sosTab==='sorf'&&location.hash.slice(1)==='kriz')renderSOS()},1000);renderSOS()},
 surfRate:x=>{surf.r.push(+x);surf.next=Date.now()+60000;renderSOS()},
 surfEnd:()=>{if(!surf)return;clearInterval(surf.iv);const r=surf.r;surf=null;if(r.length){S.cravings.push({t:Date.now(),l:Math.ceil(Math.max(...r)/2),tr:'',he:'Dürtü sörfü',res:true,wave:r});save();toast('Dalga geçti: '+r[0]+' → '+r[r.length-1])}renderSOS()},
 gameStart:()=>{clearTimeout(game&&game.t);game={t0:Date.now(),sc:0,hot:-1};gameTick()},
 hit:x=>{if(!game)return;if(+x===game.hot){game.sc++;game.hot=-1;buzz(20);$$('#gBoard button').forEach(b=>b.classList.remove('hot'));clearTimeout(game.t);game.t=setTimeout(gameTick,150)}},
 addPlan:()=>{const i=$('#pIf').value.trim(),t=$('#pThen').value.trim();if(!i||!t)return toast('İki alanı da doldur');S.plans.push({i,t});save();renderSOS();toast('Plan eklendi')},
 tplPlan:(x,b)=>{$('#pIf').value=b.dataset.i;$('#pThen').value=b.dataset.t},
 delPlan:x=>{S.plans.splice(+x,1);save();renderSOS()},
 cr:(x,b)=>{const f=b.dataset.f;cr[f]=f==='l'?+x:x;b.parentNode.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===b))},
 crSave:x=>{S.cravings.push({t:Date.now(),l:cr.l||0,tr:cr.tr||'',he:cr.he||'',res:x==='1'});if(S.cravings.length>500)S.cravings.shift();cr={};save();renderSOS();toast(x==='1'?'Direndin · +10 puan':'Kaydettin; bu da bir adım.')},
 stab:x=>{sportTab=x;libOpen=null;renderSport()},libOpen:x=>{libOpen=libOpen===x?null:x;renderSport()},
 startSes:x=>{const s=sessionOf(x);openPlayer(s.name,s.steps,m=>{if(s.c25)S.c25[s.c25]=Date.now();addWorkout(s.name,x,m);render()})},
 startProg:x=>{const p=PROGS.find(y=>y.id===x);openPlayer(p.n,p.steps,m=>{addWorkout(p.n,p.id,m);render()})},
 startRun:x=>{const [w,r]=x.split('-').map(Number);openPlayer('Hafta '+w+' · koşu '+r,c25Run(w,r),m=>{S.c25[x]=Date.now();addWorkout('0→5K · H'+w+' K'+r,'c25',m);render()})},
 logDlg:()=>{logKind='Yürüyüş';dlg(`<div class="row sp"><h2>Elle kaydet</h2><button class="gh sm" data-a="closeDlg">Kapat</button></div><label>Ne yaptın</label><div class="chips" id="logKind">${['Yürüyüş','Koşu','Bisiklet','Yüzme','Spor salonu','Takım sporu','Yoga','Diğer'].map((n,i)=>`<button class="${i===0?'on':''}" data-a="pick" data-x="${n}">${n}</button>`).join('')}</div><label for="logMin">Süre (dk)</label><input id="logMin" type="number" min="1" value="30" inputmode="numeric"><button class="b w" data-a="logManual" style="margin-top:12px">Kaydet</button>`)},
 pick:(x,b)=>{logKind=x;$$('#logKind button').forEach(y=>y.classList.toggle('on',y===b))},
 logManual:()=>{const m=+$('#logMin').value;if(!m)return;addWorkout(logKind,'manual',m);$('#dlg').close();render();toast('Kaydedildi · +25 puan')},
 plPlay:()=>{if(!PL)return;PL.run=!PL.run;if(PL.run){PL.end=Date.now()+PL.left*1000;clearInterval(PL.t);PL.t=setInterval(plTick,250);lockWake(true);beep(880)}else{clearInterval(PL.t);lockWake(false)}renderPlayer(false)},
 plNext:()=>{if(!PL)return;if(PL.i>=PL.steps.length-1){finishPlayer(true);return}PL.i++;PL.left=PL.steps[PL.i].s;PL.end=Date.now()+PL.left*1000;renderPlayer(true)},
 plPrev:()=>{if(!PL)return;PL.i=Math.max(0,PL.i-1);PL.left=PL.steps[PL.i].s;PL.end=Date.now()+PL.left*1000;renderPlayer(true)},
 stopPlayer:()=>{if(!PL)return;const half=PL.steps.slice(0,PL.i).reduce((a,s)=>a+s.s,0)>=PL.steps.reduce((a,s)=>a+s.s,0)/2;if(half)finishPlayer(true);else{finishPlayer(false);toast('Yarıdan önce bitirildi, kaydedilmedi')}},
 closePlayer:()=>$('#player').classList.remove('on'),
 openLesson:x=>openLesson(x),closeReader:()=>{$('#reader').classList.remove('on');render()},
 qStart:()=>{Q.i=0;Q.ans=null;renderReader();$('#reader').scrollTop=0},
 ans:x=>{Q.ans=+x;if(Q.ans===Q.l.q[Q.i][2]){Q.sc++;buzz(30)}else buzz([40,40,40]);renderReader()},
 qNext:()=>{Q.i++;Q.ans=null;if(Q.i>=Q.l.q.length){const prev=S.lessons[Q.l.id];S.lessons[Q.l.id]={t:Date.now(),sc:Math.max(Q.sc,prev&&typeof prev==='object'?prev.sc:0)};save()}renderReader()},
 copyBackup:async()=>{try{await navigator.clipboard.writeText(JSON.stringify(S));toast('Yedek kopyalandı. Bir notta sakla.')}catch(e){$('#restoreBox').style.display='block';$('#restoreIn').value=JSON.stringify(S);$('#restoreIn').select();toast('Metni elle kopyala')}},
 showRestore:()=>{const b=$('#restoreBox');b.style.display=b.style.display==='none'?'block':'none'},
 restore:()=>{try{const o=JSON.parse($('#restoreIn').value);if(!o||!o.v||!Array.isArray(o.habits))throw 0;S=norm(o);save();render();toast('Yedek geri yüklendi')}catch(e){toast('Bu metin geçerli bir yedek değil')}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const f=A[b.dataset.a];if(f){e.preventDefault();f(b.dataset.x,b)}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'){if(e.target.id==='reasonIn')A.addReason();if(e.target.id==='wzIn')A.wzNext()}});

/* ================= YÖNLENDİRME ================= */
const VIEWS=['ana','kriz','spor','akademi','ben'];
function route(){const v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'ana';$$('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));$$('nav.tab a').forEach(a=>a.classList.toggle('on',a.dataset.v===v));if(v==='kriz')renderSOS();if(v==='ben')renderMe();if(v==='ana')renderHome();if(v==='spor')renderSport()}
addEventListener('hashchange',()=>{route();window.scrollTo(0,0)});
function render(){renderHome();renderSOS();renderSport();renderAcad();renderMe()}
render();route();
setInterval(()=>{if(document.hidden)return;if((location.hash.slice(1)||'ana')==='ana')renderRing()},1000);
setInterval(()=>{if(document.hidden||$('#dlg').open)return;if((location.hash.slice(1)||'ana')==='ana')renderHome()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(PL&&PL.run)plTick();renderHome()}});
if('serviceWorker' in navigator&&location.protocol==='https:'&&!window.claude)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
