/* ---------- Vòng quay chọn quán ---------- */
const VEN=D.venues||[];
const TRIPL=L.layerGroup().addTo(map);
const CUN={viet:'Món Việt',han:'Món Hàn',nhat:'Món Nhật',thai:'Món Thái',trung:'Món Hoa',au:'Món Âu',nhanh:'Đồ ăn nhanh',chay:'Món chay'};
const prTxt=v=>v.prt||(PRN[v.pr]+(v.pe?' (ước tính)':''));
const PRN={1:'Dưới 100k',2:'100–200k',3:'200–300k',4:'300–500k',5:'Trên 500k'};
const KN={food:'Ăn uống',cafe:'Cà phê',fun:'Vui chơi',hotel:'Khách sạn / nhà nghỉ',park:'Công viên / đi dạo',cinema:'Rạp phim'};
const KCAT={food:'food',cafe:'cafe',fun:'cafe',hotel:'hotel',park:'cult',cinema:'cult'};
const TR={veh:(()=>{try{return localStorage.getItem('pdp_vehicle')||''}catch(_){return''}})(),pickBy:(()=>{try{return localStorage.getItem('pdp_pickby')==='me'?'me':'recv'}catch(_){return'recv'}})(),music:(()=>{try{return localStorage.getItem('pdp_music')||''}catch(_){return''}})(),muG:'',mU:(()=>{try{return JSON.parse(localStorage.getItem('pdp_music_u')||'{}')}catch(_){return{}}})(),preV:null,x:{},xo:{},first:'food',pick:null,pickN:'',rad:5,scope:'pick',who:'fam',n:4,partner:null,partnerN:'',cu:[],dish:[],pmax:0,sp:[],avoid:[],st:[],sets:[],si:0,respin:1,cur:null,legFrom:null,corridor:null};
const tKm=(a,b)=>dist(a,b)/1000;
const segD=(p,a,b)=>{const ax=a[1]*KX,ay=a[0]*KY,bx=b[1]*KX,by=b[0]*KY,px=p[1]*KX,py=p[0]*KY,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-t*dx,py-ay-t*dy)};
const lineD=(p,g)=>{let m=1e9;for(let i=1;i<g.length;i++)m=Math.min(m,segD(p,g[i-1],g[i]));return m};
async function osrmM(pts){try{const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),6000);
 const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${pts.map(p=>p[1]+','+p[0]).join(';')}?overview=full&geometries=geojson`,{signal:ctl.signal});clearTimeout(to);const j=await r.json();const R=j.routes[0];
 return{g:R.geometry.coordinates.map(([x,y])=>[y,x]),km:R.distance/1000,min:Math.max(2,Math.round(R.duration/60*1.25)),legs:R.legs.map(l=>({km:l.distance/1000,min:Math.max(1,Math.round(l.duration/60*1.25))})),real:true}}
 catch(_){const legs=pts.slice(1).map((p,i)=>{const km=tKm(pts[i],p)*1.35;return{km,min:Math.max(1,Math.round(km/22*60+2))}});return{g:pts,km:legs.reduce((a,l)=>a+l.km,0),min:legs.reduce((a,l)=>a+l.min,0),legs,real:false}}}
async function osrm(a,b){try{const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4500);
 const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`,{signal:ctl.signal});clearTimeout(to);const j=await r.json();const R=j.routes[0];
 return{g:R.geometry.coordinates.map(([x,y])=>[y,x]),km:R.distance/1000,min:Math.max(2,Math.round(R.duration/60*1.25)),real:true}}catch(_){const km=tKm(a,b)*1.35;return{g:[a,b],km,min:Math.max(2,Math.round(km/22*60+2)),real:false}}}
const OTHER_PH={cu:'VD: món Mường, món Lào, Ấn Độ',dish:'VD: bún chả, nem nướng, lẩu cá',sp:'VD: có chỗ cho trẻ em chơi, view hồ',avoid:'VD: hành, nội tạng, thịt chó',st:'VD: sinh tố, cacao, matcha'};
const chipRow=(name,opts,sel,multi)=>{const ox=TR.x[name]||'',oo=TR.xo[name]||ox;return `<div class="tchips" data-name="${name}" data-multi="${multi?1:0}">${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${multi?sel.includes(v):sel===v}">${t}</button>`).join('')}${multi&&OTHER_PH[name]?`<button type="button" class="toth" data-other="${name}" aria-pressed="${!!oo}">Khác…</button>`:''}</div>${multi&&OTHER_PH[name]?`<input class="tother" data-xname="${name}" ${oo?'':'hidden'} placeholder="${OTHER_PH[name]} – cách nhau bằng dấu phẩy" value="${esc(ox)}">`:''}`};
const SPK='pdp_saved_places';
// địa điểm người dùng đã dán từ Google Maps, thêm cố định cho mọi người dùng
const PLACES_EXTRA=[{n:'Xưởng gỗ Vinh Hà',s:'Từ Google Maps',c:[21.5942656,105.8284446]},{n:'Vũ Tô Hair Salon (tóc Vũ Tô)',s:'2 ngõ 125 Bắc Sơn · từ Google Maps',c:[21.5944336,105.8286452]}];
const svLoad=()=>{try{return JSON.parse(localStorage.getItem(SPK)||'[]')}catch(_){return[]}};
const svSave=a=>{try{localStorage.setItem(SPK,JSON.stringify(a.slice(0,60)))}catch(_){}};
const svGeneric=n=>/^(Mã vị trí|Vị trí từ link|Địa điểm từ link|Toạ độ)/.test(n||'');
function svAdd(x){if(!x||!x.c||x.local)return;const a=svLoad().filter(p=>dist(p.c,x.c)>15&&p.n!==x.n);a.unshift({n:x.n,s:/^-?\d+\.\d+,/.test(x.s||'')||/sai số/.test(x.s||'')?'Từ Google Maps':(x.s||''),c:[+x.c[0].toFixed(6),+x.c[1].toFixed(6)],t:Date.now()});svSave(a)}
function svRename(c,n){const a=svLoad();const p=a.find(p=>dist(p.c,c)<=15);if(p){p.n=n;svSave(a)}}
function svDel(c){svSave(svLoad().filter(p=>dist(p.c,c)>15))}
const xTerms=nm=>(TR.x[nm]||'').split(/[,;]/).map(x=>vnorm(x.trim())).filter(x=>x.length>1);
const hay=v=>v._h||(v._h=vnorm([v.n,(v.dish||[]).join(' '),(v.sig||[]).join(' '),(v.pop||[]).join(' '),(v.st||[]).join(' '),(v.sp||[]).join(' '),v.note||'',CUN[v.cu]||'',v.note||''].join(' | ')));
const xHit=(v,nm)=>xTerms(nm).some(t=>hay(v).includes(t));
/* “Một mình”: gợi ý bạn đi cùng (DỮ LIỆU MẪU – chưa có người dùng thật) */
/* 17/12: 54 nghệ sĩ Việt Nam và nước ngoài. Chỉ tên và giới tính là thật; nghề, sở thích, điểm nổi bật là hư cấu cho vui. */
const MATES=[{n:"Megan Fox",g:"Nữ",j:"Thầy dạy nấu ăn",l:"Hải sản tươi sống",h:"Thích đi biển"},{n:"Tom Cruise",g:"Nam",j:"Lái tàu hỏa",l:"Đồ ăn nhanh",h:"Có siêu xe"},{n:"Kim Ji-won",g:"Nữ",j:"Thợ chụp ảnh cưới",l:"Mì, phở",h:"Ăn ít tâm sự nhiều"},{n:"Cha Eun-woo",g:"Nam",j:"Nghệ nhân gốm",l:"Cà phê",h:"Ít nói"},{n:"Sơn Tùng M-TP",g:"Nam",j:"Người đưa thư",l:"Bánh xèo",h:"Ăn cay không chớp mắt"},{n:"Mỹ Tâm",g:"Nữ",j:"Thợ làm bánh mì",l:"Gà rán",h:"Cười rất to"},{n:"Hồ Ngọc Hà",g:"Nữ",j:"Thủ thư",l:"Ốc luộc",h:"Ăn ít tâm sự nhiều"},{n:"Đen Vâu",g:"Nam",j:"Cô giáo mầm non",l:"Bún chả",h:"Nuôi 3 con mèo"},{n:"Hà Anh Tuấn",g:"Nam",j:"Thợ sửa xe đạp",l:"Sushi",h:"Luôn đến sớm 10 phút"},{n:"Hoàng Thùy Linh",g:"Nữ",j:"Họa sĩ vẽ tranh tường",l:"Bánh mì pate",h:"Hay mời trà đá"},{n:"Trấn Thành",g:"Nam",j:"Người trông hải đăng",l:"Mì, phở",h:"Thích ngồi bàn gần cửa sổ"},{n:"Trường Giang",g:"Nam",j:"Barista pha cà phê",l:"Bánh cuốn nóng",h:"Hay cho người khác phần ngon nhất"},{n:"Ninh Dương Lan Ngọc",g:"Nữ",j:"Đầu bếp phở",l:"Chè khúc bạch",h:"Thích đi biển"},{n:"Chi Pu",g:"Nữ",j:"Nhà thám hiểm hang động",l:"Hải sản tươi sống",h:"Ít nói"},{n:"Bích Phương",g:"Nữ",j:"Huấn luyện viên yoga",l:"Trà sữa trân châu",h:"Kể chuyện cười dở mà duyên"},{n:"Noo Phước Thịnh",g:"Nam",j:"Đầu bếp làm bánh flan",l:"Kem dừa",h:"Thuộc lòng menu mọi quán"},{n:"Đông Nhi",g:"Nữ",j:"Hướng dẫn viên du lịch",l:"Xôi xéo",h:"Biết làm ảo thuật bằng đũa"},{n:"Isaac",g:"Nam",j:"Nông dân trồng dâu",l:"Lẩu nấm",h:"Đi đâu cũng mang ô"},{n:"Tóc Tiên",g:"Nữ",j:"Người làm vườn",l:"Pizza",h:"Nói chuyện như MC"},{n:"Văn Mai Hương",g:"Nữ",j:"Bán kem dạo",l:"Mì cay cấp 7",h:"Có siêu xe"},{n:"Erik",g:"Nam",j:"Thợ may áo dài",l:"Cà phê",h:"Hát karaoke cực hay"},{n:"Min",g:"Nữ",j:"Chủ quán bún chả",l:"Cơm tấm",h:"Chụp ảnh đồ ăn trước khi ăn"},{n:"Hoàng Dũng",g:"Nam",j:"Chủ tiệm trà sữa",l:"Dimsum",h:"Mê đi bộ đêm"},{n:"Hòa Minzy",g:"Nữ",j:"Cứu hộ bãi biển",l:"Đồ ăn nhanh",h:"Sưu tầm cốc cà phê"},{n:"Phương Mỹ Chi",g:"Nữ",j:"Chủ tiệm hoa",l:"Nướng than hoa",h:"Ăn cay không chớp mắt"},{n:"Soobin Hoàng Sơn",g:"Nam",j:"Người nuôi ong",l:"Bún bò",h:"Cười rất to"},{n:"Thùy Chi",g:"Nữ",j:"Chủ xe bánh cuốn",l:"Bánh tráng trộn",h:"Ăn ít tâm sự nhiều"},{n:"Tuấn Hưng",g:"Nam",j:"Thầy dạy nấu ăn",l:"Bánh xèo",h:"Nuôi 3 con mèo"},{n:"Lệ Quyên",g:"Nữ",j:"Lái tàu hỏa",l:"Gà rán",h:"Luôn đến sớm 10 phút"},{n:"Taylor Swift",g:"Nữ",j:"Thợ chụp ảnh cưới",l:"Ốc luộc",h:"Hay mời trà đá"},{n:"Ed Sheeran",g:"Nam",j:"Nghệ nhân gốm",l:"Bún chả",h:"Thích ngồi bàn gần cửa sổ"},{n:"Bruno Mars",g:"Nam",j:"Người đưa thư",l:"Sushi",h:"Hay cho người khác phần ngon nhất"},{n:"Adele",g:"Nữ",j:"Thợ làm bánh mì",l:"Bánh mì pate",h:"Thích đi biển"},{n:"Ariana Grande",g:"Nữ",j:"Thủ thư",l:"Mì, phở",h:"Ít nói"},{n:"Dua Lipa",g:"Nữ",j:"Cô giáo mầm non",l:"Bánh cuốn nóng",h:"Kể chuyện cười dở mà duyên"},{n:"Lisa",g:"Nữ",j:"Thợ sửa xe đạp",l:"Chè khúc bạch",h:"Thuộc lòng menu mọi quán"},{n:"Jennie",g:"Nữ",j:"Họa sĩ vẽ tranh tường",l:"Hải sản tươi sống",h:"Biết làm ảo thuật bằng đũa"},{n:"Rosé",g:"Nữ",j:"Người trông hải đăng",l:"Trà sữa trân châu",h:"Đi đâu cũng mang ô"},{n:"Jisoo",g:"Nữ",j:"Barista pha cà phê",l:"Kem dừa",h:"Nói chuyện như MC"},{n:"Song Joong-ki",g:"Nam",j:"Đầu bếp phở",l:"Xôi xéo",h:"Có siêu xe"},{n:"Lee Min-ho",g:"Nam",j:"Nhà thám hiểm hang động",l:"Lẩu nấm",h:"Hát karaoke cực hay"},{n:"Park Seo-joon",g:"Nam",j:"Huấn luyện viên yoga",l:"Pizza",h:"Chụp ảnh đồ ăn trước khi ăn"},{n:"IU",g:"Nữ",j:"Đầu bếp làm bánh flan",l:"Mì cay cấp 7",h:"Mê đi bộ đêm"},{n:"Son Ye-jin",g:"Nữ",j:"Hướng dẫn viên du lịch",l:"Cà phê",h:"Sưu tầm cốc cà phê"},{n:"Keanu Reeves",g:"Nam",j:"Nông dân trồng dâu",l:"Cơm tấm",h:"Ăn cay không chớp mắt"},{n:"Leonardo DiCaprio",g:"Nam",j:"Người làm vườn",l:"Dimsum",h:"Cười rất to"},{n:"Zendaya",g:"Nữ",j:"Bán kem dạo",l:"Đồ ăn nhanh",h:"Ăn ít tâm sự nhiều"},{n:"Tom Holland",g:"Nam",j:"Thợ may áo dài",l:"Nướng than hoa",h:"Nuôi 3 con mèo"},{n:"Emma Watson",g:"Nữ",j:"Chủ quán bún chả",l:"Bún bò",h:"Luôn đến sớm 10 phút"},{n:"Ryan Gosling",g:"Nam",j:"Chủ tiệm trà sữa",l:"Bánh tráng trộn",h:"Hay mời trà đá"},{n:"Scarlett Johansson",g:"Nữ",j:"Cứu hộ bãi biển",l:"Bánh xèo",h:"Thích ngồi bàn gần cửa sổ"},{n:"Thành Long",g:"Nam",j:"Chủ tiệm hoa",l:"Gà rán",h:"Hay cho người khác phần ngon nhất"},{n:"Châu Kiệt Luân",g:"Nam",j:"Người nuôi ong",l:"Ốc luộc",h:"Thích đi biển"},{n:"Dương Tử",g:"Nữ",j:"Chủ xe bánh cuốn",l:"Bún chả",h:"Ít nói"}];
function soloHTML(){if(TR.who!=='solo'||!TR.pick)return'';const m=TR.mate;
 let h=`<div class="tsolo"><button type="button" id="tSolo"><span aria-hidden="true">💬</span>Nếu buồn khi đi 1 mình, hãy để tôi giúp bạn !</button>`;
 if(m&&m.st==='scan')h+=`<div class="tmate scan"><span class="tmspin" aria-hidden="true"></span>Đang bốc thăm một nghệ sĩ ngẫu nhiên…</div>`;
 else if(m){const p=MATES[m.i];h+=`<div class="tmate"><div class="tmh">Đề xuất người phù hợp với bạn<span class="tdemo">trò chơi</span></div><dl>${[['Tên',p.n],['Giới tính',p.g],['Nghề',p.j],['Sở thích',p.l],['Điểm nổi bật',p.h]].map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><div class="tmnote">Trò chơi vui: nghề, sở thích và điểm nổi bật là hư cấu, không phải thông tin thật về nghệ sĩ.</div>
  ${m.st==='sent'?`<div class="tmok">✓ Đã gửi lời mời trong trò chơi tới ${esc(p.n)}. Đang bốc thăm kết quả…</div>`:m.st==='no'?`<div class="tmno">Lần bốc thăm này chưa ghép được với ${esc(p.n)}. Bấm nút phía trên để bốc người khác.</div>`:`<button type="button" id="tInvite">Gửi lời mời tới người ấy</button>`}</div>`}
 return h+'</div>'}
function reTrip(){const o=$('trip');if(!o||!o.classList.contains('on')||o.dataset.kind)return false;const b=o.querySelector('.tbody'),st=b?b.scrollTop:0;o.innerHTML=tripHTML();const b2=o.querySelector('.tbody');if(b2)b2.scrollTop=st;whoTheme();return true}
function nearRand(c,R){const r=R*Math.sqrt(.09+.91*Math.random()),a=Math.random()*2*Math.PI;return[+(c[0]+r*Math.cos(a)/111320).toFixed(6),+(c[1]+r*Math.sin(a)/(111320*Math.cos(c[0]*Math.PI/180))).toFixed(6)]}
function tPop(msg,ok){document.querySelectorAll('.tpop').forEach(x=>x.remove());const d=document.createElement('div');d.className='tpop'+(ok?' yes':'');d.setAttribute('role','alert');
 d.innerHTML=`<div class="tpopc"><div class="tpopi" aria-hidden="true">${ok?'💕':'😢'}</div><p>${esc(msg)}</p></div>`;document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));
 const off=()=>{d.classList.remove('on');setTimeout(()=>d.remove(),250)};d.addEventListener('click',off);setTimeout(off,ok?1700:2400)}
function mateAnswer(tok){const m=TR.mate;if(TR.mateTok!==tok||!m||TR.who!=='solo')return;const p=MATES[m.i];const yes=Math.random()<.5;
 tPop(yes?'Bốc thăm thành công: ghép đôi với '+p.n+' rồi!':'Bốc thăm lần này chưa ghép đôi được, thử lại nhé',yes);
 if(!yes){m.st='no';reTrip();return}
 setTimeout(()=>{if(TR.mateTok!==tok||TR.who!=='solo'||!TR.pick)return;const c=nearRand(TR.pick,1000);
  TR.partner=c;TR.partnerN='Vị trí của '+p.n;TR.corridor=null;TR.mate=null;TR.who='date';TR.scope='pick';
  osrm(TR.pick,c).then(R=>{if(TR.partner===c)TR.corridor=R.g});
  reTrip();drawTripPins();fitTrip([TR.pick,c]);if(window.DATING&&window.DATING.syncWho)window.DATING.syncWho();
  setTimeout(()=>{const s4=$('tSec4');if(s4){s4.scrollIntoView({block:'start',behavior:'smooth'});s4.classList.add('tflash');setTimeout(()=>s4.classList.remove('tflash'),1600)}},250);
  toast('💕 Đi hẹn hò với '+p.n+' – chọn món nhé')},1500)}
/* màu theo “Đi với ai?”: Gia đình xanh lá, Bạn bè cam vàng (Hẹn hò hồng sẵn có, Một mình giữ nguyên) */
function whoTheme(){const b=document.body.classList,on=!!window.TRIPMODE;b.toggle('who-fam',on&&TR.who==='fam');b.toggle('who-fri',on&&TR.who==='fri');b.toggle('who-date',on&&TR.who==='date')}
/* Hẹn hò: mỗi lần chạm, một loạt tim hồng bay lên rồi mờ dần (1,2 giây) – tắt khi hành trình đã hiện */
/* 16/12 (rà soát): chỉ khi đang ở Hẹn hò hoặc bảng Chơi zì đang chọn “Hẹn hò” – rời chế độ là tắt, không còn bay tim ở tab khác */
function heartsOn(){if(TR.journey||TR.route)return false;if(!(document.body.classList.contains('dating')||(window.TRIPMODE&&TR.who==='date')))return false;return!(window.DATING&&window.DATING.hasRoute&&window.DATING.hasRoute())}
function hearts(x,y){const w=document.createElement('div');w.className='hburst';w.style.left=x+'px';w.style.top=y+'px';let h='';
 for(let i=0;i<7;i++){const dx=Math.round((Math.random()*2-1)*46),dy=-Math.round(70+Math.random()*70),s=(.7+Math.random()*.6).toFixed(2),r=Math.round((Math.random()*2-1)*28),d=(Math.random()*.15).toFixed(2),c=['#ff4f9a','#ff7eb6','#f9a8d4','#e83e91'][i%4];
  h+=`<svg viewBox="0 0 24 24" style="--dx:${dx}px;--dy:${dy}px;--s:${s};--r:${r}deg;--d:${d}s;fill:${c}"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.6 2.2 4.5 6 4.5c2.3 0 3.6 1.3 4.5 2.6.3.4.6.4.9 0 .9-1.3 2.2-2.6 4.5-2.6 3.8 0 5.6 4.1 4 7.3C19.5 16.4 12 21 12 21z"/></svg>`}
 w.innerHTML=h;document.body.appendChild(w);setTimeout(()=>w.remove(),1250)}
/* giới hạn: 1 loạt tim mỗi 0,35 giây, tối đa 3 loạt cùng lúc, bỏ qua ngón thứ 2 khi chụm phóng to – kéo bản đồ không bị giật */
let hbT=0;document.addEventListener('pointerdown',e=>{if(e.button>0||!e.isPrimary||!heartsOn())return;const n=performance.now();if(n-hbT<350||document.querySelectorAll('.hburst').length>=3)return;hbT=n;hearts(e.clientX,e.clientY)},{capture:true,passive:true});
/* 16/12: chọn thời gian đi chơi (ngày, giờ, phút) – đổi xong thì thanh giờ của bản đồ chuyển theo, để số chỗ đỗ và gợi ý tính đúng lúc đó */
const WDN=['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];
const p2=n=>String(n).padStart(2,'0');
function whenDef(){const d=new Date(Date.now()+4*60000);let m=Math.ceil(d.getMinutes()/5)*5;if(m===60){d.setMinutes(0);d.setHours(d.getHours()+1);m=0}return{d:`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,h:d.getHours(),m}}
function whenTxt(w){const d=new Date(w.d+'T00:00');return isNaN(d)?'':`${WDN[d.getDay()]}, ${p2(d.getDate())}/${p2(d.getMonth()+1)}/${d.getFullYear()} lúc ${p2(w.h)}:${p2(w.m)}`}
function whenHTML(){const w=TR.when||(TR.when=whenDef());const t=new Date();const min=`${t.getFullYear()}-${p2(t.getMonth()+1)}-${p2(t.getDate())}`;
 return `<section class="tsec twhen"><h4>Thời gian đi chơi</h4><div class="dm-when tw3"><label>Ngày<input type="date" class="dm-ip" id="tWD" min="${min}" value="${w.d}"></label><label>Giờ<select class="dm-ip" id="tWH">${Array.from({length:24},(_,i)=>`<option value="${i}"${i===w.h?' selected':''}>${p2(i)} giờ</option>`).join('')}</select></label><label>Phút<select class="dm-ip" id="tWM">${Array.from({length:12},(_,i)=>i*5).map(m=>`<option value="${m}"${m===w.m?' selected':''}>${p2(m)} phút</option>`).join('')}</select></label></div><div class="tsel" id="tWT">${esc(whenTxt(w))}</div></section>`}
function whenApply(){const w=TR.when;if(!w)return;const d=new Date(w.d+'T00:00');if(isNaN(d))return;DAY=(d.getDay()+6)%7;const ds=$('day');if(ds)ds.value=DAY;setT(w.h*60+w.m)}
document.addEventListener('change',e=>{const t=e.target;if(!t||!['tWD','tWH','tWM'].includes(t.id))return;const w=TR.when||(TR.when=whenDef());
 if(t.id==='tWD'){if(!t.value)return;w.d=t.value}else if(t.id==='tWH')w.h=+t.value;else w.m=+t.value;
 const x=$('tWT');if(x)x.textContent=whenTxt(w);whenApply()});
/* 16/12: Hẹn hò 2 bước – người gửi chọn điểm đón, giờ, phong cách món, món mình không ăn được rồi tạo link;
   người nhận mở link: thấy lựa chọn đó, chọn món cụ thể + món mình không ăn được, rồi quay. Kết quả loại món cả 2 không ăn được. */
const AVL=[['spicy','Đồ cay'],['shell','Tôm, cua, ốc, sò'],['sea','Hải sản (cả cá)'],['alc','Quán nhậu'],['odd','Món lạ']];
const hqE=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const hqD=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')))));
/* 16/12 (lần 2): link thư mời ngắn "#h=" – toạ độ base36 lệch từ 21.5/105.8 (5 số lẻ), tên điểm mặc định/có sẵn trong dữ liệu ghi bằng mã, trường cách nhau "~". Vẫn đọc được link cũ "#hq=". */
const NMD=['Điểm chọn trên bản đồ','Vị trí của tôi','Nhà người ấy','Điểm đón','Điểm xuất phát'];
const NML=()=>[...VEN,...DEST,...PLACES_EXTRA];
const hqT=x=>encodeURIComponent(x).replace(/~/g,'%7E').replace(/^([*!])/,c=>c==='*'?'%2A':'%21');
const hqC=c=>Math.round((c[0]-21.5)*1e5).toString(36)+'.'+Math.round((c[1]-105.8)*1e5).toString(36);
const hqCD=s=>{const[a,b]=(s||'').split('.');const la=parseInt(a,36),lo=parseInt(b,36);return isNaN(la)||isNaN(lo)?null:[+(21.5+la/1e5).toFixed(5),+(105.8+lo/1e5).toFixed(5)]};
const hqN=(n,c)=>{if(!n)return'';const i=NMD.indexOf(n);if(i>=0)return'*'+i;const L=NML();const j=L.findIndex(x=>x&&x.n===n&&x.c&&dist(x.c,c)<80);return j>=0?'!'+j.toString(36):hqT(n.slice(0,60))};
const hqND=(s,c)=>{if(!s)return'';if(s[0]==='*')return NMD[+s.slice(1)]||'';if(s[0]==='!'){const x=NML()[parseInt(s.slice(1),36)];return x?x.n:''}try{return decodeURIComponent(s)}catch(_){return s}};
const okMail=s=>/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(String(s||'').trim());
const myMail=()=>{try{return localStorage.getItem('pdp_my_email')||''}catch(_){return''}};
/* 02/01/2027: link bản nháp trên raw.githack.com theo tên nhánh bị lưu tạm rất lâu (Messenger đọc phải khung xem trước cũ).
   Khi đang mở bản nháp theo tên nhánh, link thư mời trỏ tới đúng lần sửa mới nhất của nhánh (luôn là bản mới). Web chính thức không đổi gì. */
const HQ_GH=(()=>{const m=location.href.match(/^https:\/\/raw\.githack\.com\/([^/]+)\/([^/]+)\/([^/]+)\//);if(!m||/^[0-9a-f]{7,40}$/.test(m[3]))return null;
 const o={pre:m[0],own:m[1],repo:m[2],br:m[3],sha:''};fetch('https://api.github.com/repos/'+o.own+'/'+o.repo+'/commits/'+encodeURIComponent(o.br),{headers:{Accept:'application/vnd.github+json'}}).then(r=>r.ok?r.json():null).then(j=>{if(j&&/^[0-9a-f]{40}$/.test(j.sha||''))o.sha=j.sha.slice(0,12)}).catch(e=>console.warn('Không lấy được lần sửa mới nhất của bản nháp',e));return o})();
const hqBase=()=>HQ_GH&&HQ_GH.sha?HQ_GH.pre.replace(/\/[^/]+\/$/,'/'+HQ_GH.sha+'/'):location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,'');
const hqLink=()=>{const w=TR.when&&TR.when.d?TR.when.d.slice(2).replace(/-/g,'')+String(TR.when.h).padStart(2,'0')+String(TR.when.m).padStart(2,'0'):'';
 const f=[1,hqC(TR.pick),TR.partner?hqC(TR.partner):'',hqN(TR.pickN,TR.pick),TR.partner?hqN(TR.partnerN,TR.partner):'',w,TR.first==='food'?'':TR.first||'',(TR.cu||[]).join('.'),TR.pmax||'',(TR.st||[]).join('.'),(TR.avoid||[]).join('.'),TR.x.avoid?hqT(TR.x.avoid):'',TR.scope==='pick'?'':TR.scope||'','',TR.veh||'',...(TR.pickBy==='me'&&TR.preV?[hqN(TR.preV.n,TR.preV.c),hqC(TR.preV.c)]:['','']),...(()=>{const ms=muSel(),o=ms==='u'?muOwn():null;if(o)return['u',o.yt?'y'+o.yt:o.sc?'s'+encodeURIComponent(o.sc).replace(/~/g,'%7E'):'f'+encodeURIComponent(o.url).replace(/~/g,'%7E'),o.s||'',o.e||''];return[ms==='u'?'lm':ms]})()];
 return hqBase()+'moi.html?h='+f.join('~').replace(/~+$/,'')};
/* 23/12: rút gọn link bằng is.gd (JSONP, không cần máy chủ riêng); lỗi thì thử v.gd, vẫn lỗi thì dùng link dài */
/* 02/01/2027: link thư mời có chữ LoveMessage (vd is.gd/LoveMessage_k3x9p) cho dễ tin; trùng tên thì thử tên khác, rồi mới dùng link ngắn thường */
function shortLink(u,ms=3500){const one=(h,alias)=>new Promise(res=>{const cb='__sl'+Date.now()+Math.floor(Math.random()*1e4),s=document.createElement('script');let done=false;const end=v=>{if(done)return;done=true;try{delete window[cb]}catch(_){window[cb]=undefined}s.remove();res(v)};window[cb]=d=>end(d&&d.shorturl||'');s.onerror=()=>end('');s.src='https://'+h+'/create.php?format=json&callback='+cb+'&url='+encodeURIComponent(u)+(alias?'&shorturl='+alias:'');document.head.appendChild(s);setTimeout(()=>end(''),ms)});
 const love=/moi\.html/.test(u),al=()=>'LoveMessage_'+Math.random().toString(36).slice(2,7);
 const tryH=h=>love?one(h,al()).then(r=>r||one(h,al())).then(r=>r||one(h)):one(h);
 return tryH('is.gd').then(r=>r||tryH('v.gd')).then(r=>r||u)}
window.PDP_shortLink=shortLink;
const hqP=h=>{const f=h.split('~');const L=s=>s?s.split('.'):[];const A=hqCD(f[1]),B=f[2]?hqCD(f[2]):null;if(!A)return null;const w=f[5]&&/^\d{10}$/.test(f[5])?{d:'20'+f[5].slice(0,2)+'-'+f[5].slice(2,4)+'-'+f[5].slice(4,6),h:+f[5].slice(6,8),m:+f[5].slice(8,10)}:null;
 let ax='';try{ax=f[11]?decodeURIComponent(f[11]):''}catch(_){ax=f[11]}
 return{A,B,An:hqND(f[3],A),Bn:B?hqND(f[4],B):'',w,f:f[6]||'food',cu:L(f[7]),pm:+f[8]||0,st:L(f[9]),av:L(f[10]),ax,sc:f[12]||'pick',veh:/^(car|moto|bike|walk)$/.test(f[14]||'')?f[14]:'',se:(()=>{try{const m=f[13]?decodeURIComponent(f[13]):'';return okMail(m)?m:''}catch(_){return''}})(),pv:(()=>{const c=f[16]?hqCD(f[16]):null;if(!c||!f[15])return null;const n=hqND(f[15],c);return n?{n,c}:null})(),mu:/^(0|u|[a-z]\d|lm|vn|nn|sd)$/.test(f[17]||'')?f[17]:'',mur:(()=>{if(f[17]!=='u'||!f[18])return null;const s=Math.min(36000,+f[19]||0),e=Math.min(36000,+f[20]||0),o={s,e:e>s?e:0};
  if(f[18][0]==='y'&&/^[A-Za-z0-9_-]{11}$/.test(f[18].slice(1)))return{...o,yt:f[18].slice(1)};if(f[18][0]==='s'){let u='';try{u=decodeURIComponent(f[18].slice(1))}catch(_){u=''}if(/^https:\/\/(on\.)?soundcloud\.com\/[^\s"'<>]+$/i.test(u))return{...o,sc:u}}if(f[18][0]==='f'){let u='';try{u=decodeURIComponent(f[18].slice(1))}catch(_){u=''}if(/^https:\/\/[^\s"'<>]+$/i.test(u))return{...o,url:u}}return null})()}};
/* 02/01/2027: gửi thư mời kèm tiêu đề (Messenger cần để dựng khung xem trước có ảnh + tiêu đề), không gửi thêm câu chữ trong tin nhắn */
const HQ_TT='Love message ❤️';
async function hqShare(u){try{if(navigator.share&&isMobile()){await navigator.share({title:HQ_TT,url:u});return}}catch(_){return}
 try{await navigator.clipboard.writeText(u);toast('Đã sao chép thư mời – dán gửi người ấy nhé')}catch(_){const i=$('tHqU');if(i){const d=i.closest('details');if(d)d.open=true;i.select();toast('Chọn sẵn link rồi, bấm sao chép nhé')}}}
async function hqRead(){const m=location.hash.match(/^#hq=([A-Za-z0-9_-]+)/),n=location.hash.match(/^#h=(1~[^#]+)/);if(!m&&!n)return;let p;try{p=n?hqP(n[1]):hqD(m[1])}catch(_){p=null}if(!p){toast('Link thư mời bị lỗi');return}
 if(!p||!Array.isArray(p.A))return;if(!Array.isArray(p.B))p.B=null;resetPts();
 Object.assign(TR,{who:'date',role:'recv',pick:p.A,pickN:p.An||'Điểm xuất phát',partner:p.B,partnerN:p.B?(p.Bn==='Nhà người ấy'?'Nhà bạn':(p.Bn||'Điểm đón')):'',veh:p.veh||'',needB:!p.B,noPick:false,rvTold:false,rvOk:false,rvMailed:false,rvK:null,inviterMail:p.se||'',preV:p.pv||null,preSkip:false,musicR:p.mu==='u'&&!p.mur?'':p.mu||'',mUR:p.mur||null,nk:null,rk:null,first:p.f||'food',cuS:p.cu||[],cu:[],cuAny:false,dishAny:false,pmax:p.pm||0,st:p.st||[],avoidS:p.av||[],avoidSX:p.ax||'',avoid:[],dish:[],scope:p.sc||'pick',x:{},xo:{},sendURL:''});
 if(p.w&&p.w.d){TR.when=p.w;whenApply()}if(window.DATING&&window.DATING.setAB)window.DATING.setAB(TR.pick,TR.pickN,TR.partner,TR.partnerN);
 openTrip();drawTripPins();if(TR.partner){fitTrip([TR.pick,TR.partner]);corr(TR.pick,TR.partner)}else map.setView(TR.pick,14);loveSplash()}
function hqHTML(){const f=TR.first,w=TR.when;const row=(t,v)=>`<div><dt>${t}</dt><dd>${v}</dd></div>`;
 const av=[...(TR.avoidS||[]).map(a=>AVN[a]||a),...(TR.avoidSX?[TR.avoidSX]:[])];
 const pr=f==='food'?{1:'Dưới 100k',2:'Dưới 200k',3:'Dưới 300k',4:'Dưới 500k',9:'Trên 500k'}[TR.pmax]:{1:'Dưới 50k',2:'Dưới 100k'}[TR.pmax];
 return `<section class="tsec thqr"><h4>Người ấy đã chọn trước</h4><dl class="thqd">${row('Đón bạn ở (B)',esc(TR.partner?(TR.partnerN||'Điểm đón'):'Bạn tự chọn'))}${row('Người ấy đi từ (A)',esc(TR.pickN||''))}${w?row('Thời gian',esc(whenTxt(w))):''}${row('Đi đâu',esc(KN[f]||''))}${f==='food'?row('Phong cách món',esc((TR.cuS||[]).length?TR.cuS.map(c=>CUN[c]).join(', '):'Tất cả')):TR.st.length?row(f==='cafe'?'Đồ uống':'Muốn chơi',esc(TR.st.map(x=>({cinema:'Xem phim',park:'Công viên, đi dạo'})[x]||x).join(', '))):''}${pr?row('Chi phí/người',pr):''}${f==='food'?row('Người ấy không ăn được',esc(av.length?av.join(', '):'Không có')):''}${row('Phạm vi hẹn hò',esc(SCOPEN[TR.scope]||''))}</dl></section>`}
/* 16/12 lần 4: bảng thư mời bên NGƯỜI NHẬN – tối giản, 2 kiểu (thiệp nhỏ / thư tay) chọn ngẫu nhiên nhưng cố định theo từng link */
const rvTh=()=>{let h=7;for(const ch of location.hash)h=(h*31+ch.charCodeAt(0))>>>0;return h%2?'letter':'card'};
/* lý do khách quan để rủ đi chơi: ngày lễ gần ngày hẹn → cuối tuần → thời tiết theo mùa ở Thái Nguyên (không lấy thời tiết thật) */
function rvWhy(){const w=TR.when,f=TR.first;const d=w&&w.d?new Date(w.d+'T12:00'):new Date();const m=d.getMonth()+1,day=d.getDate(),wd=d.getDay(),md=m*100+day;
 const H=[[1210,1225,'Phố đang lên đèn Giáng sinh, lung linh lắm'],[1226,1231,'Năm mới sắp sang, phố rộn ràng hẳn lên'],[101,103,'Năm mới rồi, mở đầu bằng một buổi thật vui'],[210,214,'Lễ tình nhân sắp đến rồi'],[305,308,'Sắp 8/3 rồi'],[428,501,'Được nghỉ lễ 30/4 – 1/5'],[830,902,'Được nghỉ lễ Quốc khánh'],[1017,1020,'Sắp 20/10 rồi'],[1028,1031,'Halloween, phố đông vui lắm']];
 const hit=H.find(([a,b])=>md>=a&&md<=b);if(hit)return hit[2];
 if(wd===0||wd===6||(wd===5&&w&&w.h>=17))return 'Cuối tuần rồi, thưởng cho cả tuần một chút';
 if(m===12||m<=2)return 'Thái Nguyên dạo này se lạnh, hợp '+(f==='cafe'?'một ly gì đó ấm':f==='fun'?'ra ngoài cho ấm lòng':'một bữa ấm nóng');
 if(m<=4)return 'Tiết xuân dễ chịu, hợp ra ngoài một chút';
 if(m<=8)return 'Trời hè oi, tối ra ngoài hóng gió là vừa';
 return 'Thu Thái Nguyên dịu mát, đi đâu cũng đẹp'}
const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const CAL={pad:n=>String(n).padStart(2,'0'),
 at(K,add){const[y,m,d]=K.t.slice(0,10).split('-').map(Number);const x=new Date(y,m-1,d,+K.t.slice(11,13),+K.t.slice(14,16)+(add||0));return x},
 f(x){const p=CAL.pad;return `${x.getFullYear()}${p(x.getMonth()+1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`},
 desc(K){return[K.b?'🚗 Đón ở: '+K.b+(K.bc?' https://www.google.com/maps/search/?api=1&query='+K.bc[0]+','+K.bc[1]:''):'Gặp nhau ở quán',K.p?'📍 '+K.p+(K.c?' https://www.google.com/maps/search/?api=1&query='+K.c[0]+','+K.c[1]:''):''].filter(Boolean).join('\n')},
 ics(K){const q=s=>String(s||'').replace(/\\/g,'\\\\').replace(/[,;]/g,m=>'\\'+m).replace(/\n/g,'\\n');const al=(m,tx)=>['BEGIN:VALARM','TRIGGER:-PT'+m+'M','ACTION:DISPLAY','DESCRIPTION:'+q(tx),'END:VALARM'];
  return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PDP//Hen ho//VI','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+K.t.replace(/\D/g,'')+'-'+Math.random().toString(36).slice(2,8)+'@pdp','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+CAL.f(CAL.at(K)),'DTEND:'+CAL.f(CAL.at(K,K.d||120)),'SUMMARY:'+q(K.n),'LOCATION:'+q(K.p?K.p+', Thái Nguyên':'Thái Nguyên'),'DESCRIPTION:'+q(CAL.desc(K)),...al(720,'Còn 12 tiếng nữa là tới buổi hẹn 💗'),...al(60,'Còn 1 tiếng nữa là tới buổi hẹn 💗'),'END:VEVENT','END:VCALENDAR'].join('\r\n')},
 open(K){const s=CAL.ics(K);if(isIOS()){location.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(s);return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/calendar;charset=utf-8'}));a.download='lich-hen.ics';document.body.appendChild(a);a.click();a.remove()}catch(_){}},
 gcal(K,guest){const u=new URLSearchParams({action:'TEMPLATE',text:K.n,dates:CAL.f(CAL.at(K))+'/'+CAL.f(CAL.at(K,K.d||120)),ctz:'Asia/Ho_Chi_Minh',details:CAL.desc(K),location:K.p?K.p+', Thái Nguyên':''});if(guest)u.set('add',guest);return 'https://calendar.google.com/calendar/render?'+u}};
window.PDP_CAL=CAL;
function rvMakeK(){const a=window.DATING&&window.DATING.apptK?window.DATING.apptK():null;const w=TR.when;const p=CAL.pad;
 const date=w&&w.d?w.d:(a&&a.date)||new Date().toISOString().slice(0,10);const min=w&&w.d?w.h*60+w.m:(a?a.start%1440:19*60);
 const K={t:date+'T'+p(Math.floor(min/60))+':'+p(min%60),d:(a&&a.dur)||120,n:'Hẹn hò 💗'+(a&&a.C?' – '+a.C.n:''),p:a&&a.C?a.C.n:'',c:a&&a.C?a.C.c:null,b:TR.partner?(TR.partnerN||'Điểm đón'):'',bc:TR.partner||null};return K}
async function rvApi(body){const api=window.PDP_API;if(!api)return null;try{const r=await fetch(api,{method:'POST',body:JSON.stringify(body)});return r.ok?await r.json():null}catch(_){return null}}
function rvAccHTML(){const K=TR.rvK,ios=isIOS(),srv=!!window.PDP_API,im=TR.inviterMail;const when=K?CAL.at(K):null;const p=CAL.pad;
 const wt=when?`${p(when.getHours())}:${p(when.getMinutes())}, ${['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'][when.getDay()]} ${p(when.getDate())}/${p(when.getMonth()+1)}`:'';
 const mail=`<div class="rvmail"><input id="tRvMail" type="email" inputmode="email" autocomplete="email" placeholder="Gmail của bạn" value="${esc(TR.rvMail||'')}" aria-label="Gmail của bạn"><button type="button" id="tRvGcal">Lên lịch qua Gmail</button></div><p class="rvhint">${srv?'Mình sẽ gửi mail nhắc bạn trước giờ hẹn 12 tiếng.':'Google Lịch sẽ nhắc bạn theo cài đặt của Google Lịch.'}${im?' Người ấy cũng được mời vào lịch này.':''}</p>`;
 return `<div class="rvacc"><div class="rvdone" role="status"><b>Bạn đã đồng ý 💗</b><span>${esc(K&&K.p?K.p:'Buổi hẹn')}${wt?', '+wt:''}</span></div>
 <ol class="rvsteps"><li class="rvstep ${TR.rvMailed?'rvok':'rvcur'}"><span class="rvn" aria-hidden="true">${TR.rvMailed?'✓':'1'}</span><div class="rvsb"><h5>Báo cho người ấy</h5>${TR.rvMailed?'<p class="rvval">Đã tự gửi tin vào Gmail của người ấy</p><p class="rvhint">Muốn nhắn thêm thì gửi thư qua tin nhắn:</p>':'<p class="rvhint">Bấm nút dưới, chọn Messenger/Zalo và gửi cho người ấy.</p>'}<button type="button" class="${TR.rvMailed?'tself':'rvsend rvsm'}" data-dm="appinv">💌 Gửi thư đồng ý qua tin nhắn</button></div></li>
 <li class="rvstep rvcur"><span class="rvn" aria-hidden="true">2</span><div class="rvsb"><h5>Lên lịch hẹn</h5>${ios?`<button type="button" class="rvcal" id="tRvIcs">📅 Thêm vào Lịch iPhone</button><p class="rvhint">Lịch sẽ nhắc bạn trước 12 tiếng và trước 1 tiếng. Không thấy hiện Lịch? Bấm ⋯ rồi chọn Mở bằng Safari.</p><details class="rvmore"><summary>Hoặc lên lịch qua Gmail</summary>${mail}</details>`:mail}</div></li></ol></div>`}
const rvDone=()=>!!(window.DATING&&window.DATING.hasDest&&window.DATING.hasDest());
/* 26/12: tìm đường đi kèm chạy nền – không bắt bảng chờ máy chủ chỉ đường (trước bị khựng ~2 giây) */
function corr(a,b){const k=TR._ck=(TR._ck||0)+1;osrm(a,b).then(R=>{if(TR._ck===k)TR.corridor=R.g}).catch(()=>{})}
function rvB(){if(TR.role==='recv'&&window.DATING&&window.DATING.setB)window.DATING.setB(TR.partner,TR.partnerN)}
/* ---------- 29/12 · Kniusocute: thư mời bên người nhận – thiệp mời gọn + màn "Bạn muốn đi đâu nhỉ?" ----------
   Chỉ đổi cách trình bày: mọi nút giữ đúng id/luồng cũ (tRvGps, tPartner, tPartnerQ, tRvSelf, tRvRe, tPvOk,
   tRvOk, tSpin, tHqX, data-dm="appt"); chọn quán vẫn qua chooseVenue() như vòng quay. */
const IVI={cal:'M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zM5 9h14v11H5zm2 2v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2zm-8 4v2h2v-2zm4 0v2h2v-2z',
 pin:'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z',
 wal:'M4 6a2 2 0 0 1 2-2h11v3h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2 0v1h9V6zm0 3v9h12V9zm9 3h3v3h-3z',
 car:'M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11a2 2 0 0 1 2 2v5h-2v2h-2.5v-2h-9v2H5v-2H3v-5a2 2 0 0 1 2-2zm2.1 0h9.8l-1.1-3.5a.7.7 0 0 0-.7-.5H8.9a.7.7 0 0 0-.7.5z',
 srch:'M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
 back:'M15.4 6.4 14 5l-7 7 7 7 1.4-1.4L9.8 12z',x:'M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z',
 plus:'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',filt:'M3 5h18v2l-7 7v5l-4 2v-7L3 7z',ok:'M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L21 7.5 19.6 6z',spark:'M9.5 2l1.7 4.6a3 3 0 0 0 1.8 1.8L17.5 10l-4.5 1.6a3 3 0 0 0-1.8 1.8L9.5 18l-1.7-4.6a3 3 0 0 0-1.8-1.8L1.5 10l4.5-1.6a3 3 0 0 0 1.8-1.8z',
 heart:'M12 21s-7.5-4.6-9.6-9.3C.9 8.4 3 4.5 6.7 4.5c2 0 3.4 1.1 5.3 3 1.9-1.9 3.3-3 5.3-3 3.7 0 5.8 3.9 4.3 7.2C19.5 16.4 12 21 12 21z'};
const ivS=(k,c)=>`<svg class="${c||''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IVI[k]}"/></svg>`;
const KEM={viet:'🍜',han:'🍲',nhat:'🍣',thai:'🌶️',trung:'🥟',au:'🍕',nhanh:'🥖',chay:'🥗'};
const vEmo=v=>v.k==='food'?(KEM[v.cu]||'🍽️'):v.k==='cafe'?'☕':v.k==='cinema'?'🎬':v.k==='park'?'🌳':'🎡';
/* danh sách gợi ý: dùng đúng bộ lọc của vòng quay (buildPool); có chữ tìm thì tìm theo tên trong cùng loại địa điểm */
function rvList(){const q=(TR.rvQ||'').trim().toLowerCase();
 if(q){const nq=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();const qq=nq(q);return VEN.filter(v=>kindOk(v,TR.first)&&nq(v.n).includes(qq)).slice(0,12)}
 const P=buildPool();return [...P.full,...P.sug].sort((a,b)=>(b.r||0)*Math.log10((b.rc||1)+1)-(a.r||0)*Math.log10((a.rc||1)+1)).slice(0,20)}
/* easter egg nút phụ: chỉ đổi chữ, không đồng ý / từ chối hộ ai */
const RV_TK=['Ơ, suy nghĩ gì lâu vậy nè? 🤔','Nghĩ lâu quá quán hết chỗ á!','Thật ra cậu cũng muốn đi mà, đúng hông?','Nút hồng bên trên dễ bấm hơn đó 👆','Mình hứa đến đúng giờ luôn!','Chỉ một buổi thôi mà, đi nha?','Cho cậu thêm 5 giây… 5… 4… 3…','Tim mình đập nhanh quá rồi nè 💓','Bấm nhiều thế này là có ý rồi đó nha!','Thôi, mình chờ câu trả lời của cậu ♡'];
function rvPickHTML(){const L2=rvList();const sel=TR.rvSel;if(sel&&!TR.rvQ&&!L2.some(v=>v.n===sel.n))L2.unshift(sel);TR.rvL=L2;
 return `<div class="thead rvhd"><div class="thtx"><h3>${rvTh()==='letter'?'Thư mời':'Lời mời nhỏ'} <span class="rvh" aria-hidden="true">♥</span></h3></div><button class="tclose" id="tClose" aria-label="Đóng">${ivS('x')}</button></div>
 <div class="tbody rv ivwrap"><section class="ivc ivp ivin">
  <div class="ivtop"><div class="ivph"><button type="button" class="ivib" id="tRvPickBack" aria-label="Quay lại thư mời">${ivS('back')}</button><div><h2 class="ivt">Bạn muốn đi đâu nhỉ? ♡</h2></div></div>
  <label class="ivq">${ivS('srch')}<input id="rvQ" type="search" autocomplete="off" placeholder="Tìm quán ăn, địa điểm…" value="${esc(TR.rvQ||'')}" aria-label="Tìm quán ăn, địa điểm"></label></div>
  <div class="ivmap${TR.rvBig?' big':''}" id="rvMap" aria-label="Bản đồ các quán gợi ý"><button type="button" class="ivmx" id="rvMapX" aria-label="${TR.rvBig?'Thu nhỏ bản đồ':'Phóng to bản đồ'}">${TR.rvBig?'Thu nhỏ':'Phóng to'}</button></div>
  <div class="ivtools"><button type="button" class="ivjk" id="tSpin">${ivS('spark')}<span><b>Quay jackpot chọn quán</b><small>${(TR.cuS||[]).length&&!(TR.cu||[]).length?'Lượt đầu ưu tiên '+esc(TR.cuS.map(c=>CUN[c]).filter(Boolean).join(', '))+' như người ấy chọn':'Quay ngẫu nhiên trong các quán hợp bộ lọc'}</small></span></button>
   ${TR.first==='food'?`<details class="ivf"${TR.rvF?' open':''}><summary><span>${ivS('filt')}Muốn chọn món khác?</span><small>${rvFsum()}</small></summary>${rvOpts()}</details>`:''}</div>
  <div id="rvLwrap"${TR.rvQ||TR.rvSel?'':' hidden'}><h4 class="ivlh" id="rvLh">${TR.rvQ?'Kết quả tìm':'Quán bạn chọn'}</h4><div id="rvLw">${rvLw()}</div></div>
 </section></div>
 <div class="tfoot ivfoot ivpf"><p class="ivsel" id="rvSelT">${sel?`Đã chọn: <b>${esc(sel.n)}</b>`:'Quay jackpot hoặc tìm tên quán để chọn'}</p><button type="button" class="ivcta" id="tRvPickOk"${sel?'':' aria-disabled="true"'}>${ivS('ok')}Xác nhận địa điểm này</button></div>`}
/* danh sách: mặc định 3 quán, "Xem tất cả" mở vùng cuộn riêng */
function rvLw(){const L2=TR.rvL||[],all=TR.rvAll||!!TR.rvQ,si=TR.rvSel?L2.findIndex(v=>v.n===TR.rvSel.n):-1;
 let show=TR.rvQ?L2:si>=0?[L2[si]]:[];
 return `<ul class="ivl${all&&L2.length>3?' all':''}" id="rvL">${rvLi(show,TR.rvSel,L2)}</ul>`}
const rvFsum=()=>{const n=(TR.cuAny?0:(TR.cu||[]).length)+(TR.dishAny?0:(TR.dish||[]).length)+(TR.avoid||[]).length;return n?`Đang lọc ${n} mục`:'Món, phong cách, món không ăn được'};
const rvLi=(L2,sel,FULL)=>L2.length?L2.map(v=>{const on=sel&&sel.n===v.n,i=(FULL||L2).indexOf(v);return `<li><button type="button" class="ivli${on?' on':''}" data-rvsel="${i}" aria-pressed="${!!on}" aria-label="${on?'Đã chọn':'Chọn'} ${esc(v.n)}"><span class="ivth" aria-hidden="true">${vEmo(v)}</span><span class="ivlt"><b>${esc(v.n)}</b><small>${esc(vSub(v))}</small></span><span class="ivplus">${ivS(on?'ok':'plus')}</span></button></li>`}).join(''):`<li class="ivempty">${TR.rvQ?'Không thấy quán nào tên như vậy – thử gõ ngắn hơn nhé.':'Chưa có quán khớp – thử bỏ bớt bộ lọc món.'}</li>`;
function rvOpts(){const f=TR.first;const ANY=[['_any','Zì cũng đượt']];
 return `${f==='food'?`<div class="rvs"><h6>Phong cách món bạn thích</h6>${chipRow('cu',[...ANY,...Object.entries(CUN)],TR.cuAny?['_any']:TR.cu,1)}</div><div class="rvs"><h6>Bạn thèm món gì?</h6>${chipRow('dish',[...ANY,...['Lẩu','Nướng','Hải sản','Gà','Bò','Dê','Cá','Phở','Bún/miến','Cơm/món Việt','Buffet','Pizza/mì Ý','Sushi','Ăn vặt'].map(x=>[x,x])],TR.dishAny?['_any']:TR.dish,1)}</div><div class="rvs"><h6>Không muốn ăn/Dị ứng</h6>${chipRow('avoid',AVL,TR.avoid,1)}</div>`:''}`}
function rvCardHTML(){const f=TR.first,w=TR.when,th=rvTh(),done=rvDone(),P=TR.partner,ask=!!TR.needB&&!P&&!TR.noPick;
 const av=[...(TR.avoidS||[]).map(a=>AVN[a]||a),...(TR.avoidSX?[TR.avoidSX]:[])],cuS=(TR.cuS||[]).map(c=>CUN[c]).filter(Boolean);
 const pr=f==='food'?{1:'Dưới 100k',2:'Dưới 200k',3:'Dưới 300k',4:'Dưới 500k',9:'Trên 500k'}[TR.pmax]:{1:'Dưới 50k',2:'Dưới 100k'}[TR.pmax];
 const kindT={food:'Đi ăn',cafe:'Đi cà phê',fun:'Đi chơi'}[f];
 const PV=TR.preV&&!TR.preSkip,C=done&&window.DATING.apptK?window.DATING.apptK().C:null,pvV=PV?pvFind():null;
 const place=C?C.n:PV?TR.preV.n:'';const placeSub=C?'':PV&&pvV?vSub(pvV):kindT;
 const row=(ic,l,v,side,extra)=>`<div class="ivr">${ivS(ic,'ivic')}<div class="ivrv"><small>${l}</small><b>${v}</b>${extra||''}</div>${side||''}</div>`;
 const chg=`<button type="button" class="ivchg" data-rvpick>${place?'Mình muốn<br>đi chỗ khác ♡':'Chọn quán ♡'}</button>`;
 const pick=ask?`<div class="ivask" id="rvS1"><p><b>Bạn muốn được đón ở đâu?</b> Người ấy chưa biết chỗ bạn.</p>
  <div class="rvbig"><button type="button" id="tRvGps"><i aria-hidden="true">📍</i>Chỗ tôi đang đứng</button><button type="button" id="tPartner"><i aria-hidden="true">🗺️</i>Chạm chọn trên bản đồ</button></div>
  <div class="tsearch rvq"><input id="tPartnerQ" data-for="partner" autocomplete="off" placeholder="Hoặc gõ địa chỉ, dán link Google Maps" aria-label="Địa chỉ đón bạn"><div class="tsug" hidden></div></div>
  <button type="button" class="rvlnk" id="tRvSelf">Không cần đón, mình tự đến quán</button></div>`:'';
 const notes=[...(av.length?[`🌶️ Người ấy không ăn: ${esc(av.join(', '))}`]:[]),...(cuS.length?[`🍽️ Người ấy thích: ${esc(cuS.join(', '))}`]:[])];
 const cta=ask?`<button type="button" class="ivcta off" id="rvAskGo">${ivS('heart')}Chọn chỗ đón trước nhé</button>`
  :done?`<button type="button" class="ivcta lv" id="tRvOk">${ivS('heart')}Đồng ý đi cùng mình</button>`
  :PV?`<button type="button" class="ivcta lv" id="tPvOk">${ivS('heart')}Đồng ý đi cùng mình</button>`
  :`<button type="button" class="ivcta lv" data-rvpick>${ivS('heart')}Đồng ý &amp; chọn quán</button>`;
 return `<div class="thead rvhd"><div class="thtx"><h3>${th==='letter'?'Thư mời':'Lời mời nhỏ'} <span class="rvh" aria-hidden="true">♥</span></h3></div><button class="tclose" id="tClose" aria-label="Đóng">${ivS('x')}</button></div>
 <div class="tbody rv ivwrap"><article class="ivc ivin">
  <span class="ivenv" aria-hidden="true"><i>♥</i></span>
  <h2 class="ivt">Có người muốn hẹn bạn đi chơi!</h2>
  <p class="ivm">“${esc(rvWhy().normalize('NFC'))}. Đi cùng mình nhé?” ♡</p>
  <div class="ivi">
   ${w?row('cal','Thời gian',esc(whenTxt(w).replace(' lúc ',' · '))):''}
   ${ask?'':row('car','Đón bạn',P?esc(TR.partnerN||'Điểm đón'):'Bạn tự đến quán',`<button type="button" class="ivchg sm" id="tRvRe">${P?'Đổi':'Nhờ đón'}</button>`)}
  </div>${pick}
  <div class="ivi${ask?' ivoff':''}">
   ${row('pin','Địa điểm',place?esc(place):'<span class="ivmu">Bạn chọn giúp nhé</span>',chg,placeSub?`<span class="ivrs">${esc(placeSub)}</span>`:'')}
   ${done?`<div class="rvit ivit" id="rvIt">${window.DATING.rvItin()}</div>`:''}
   ${pr?row('wal','Chi phí dự kiến',esc(pr)+'/người'):''}
  </div>
  ${notes.length?`<div class="ivn"><h5>! Lưu ý nhỏ</h5>${notes.map(n=>`<p>${n}</p>`).join('')}</div>`:''}
 </article></div>
 <div class="tfoot ivfoot">${cta}<button type="button" class="ivsec" id="tRvThink" aria-live="polite"><span class="ivtk">${TR.rvTk?RV_TK[Math.min(TR.rvTk,RV_TK.length)-1]:'Để mình suy nghĩ thêm'}</span></button>
  <p class="ivend">Một lời mời nhỏ, một niềm vui lớn ♡</p>
  ${done?'<div class="ivlinks"><button type="button" data-dm="appt">Đổi giờ, thêm vào lịch</button></div>':''}</div>`}
/* bản đồ nhỏ trong màn chọn quán */
let RVM=null;
function rvMapInit(){const el=$('rvMap');if(!el||el._m)return;if(RVM){try{RVM.remove()}catch(_){}RVM=null}
 const m=L.map(el,{zoomControl:false,attributionControl:true,scrollWheelZoom:false,tap:true});el._m=1;RVM=m;
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:16,maxZoom:19,attribution:'© Esri'}).addTo(m);
 m._g=L.layerGroup().addTo(m);rvMapDraw();setTimeout(()=>m.invalidateSize(),60)}
function rvMapDraw(){const m=RVM;if(!m||!m._g)return;m._g.clearLayers();const L2=TR.rvL||[],sel=TR.rvSel,B=[];const vis=TR.rvQ?null:new Set(sel?[sel.n]:[]);
 const me=TR.partner||null;if(me){L.circleMarker(me,{radius:7,color:'#fff',weight:2,fillColor:'#1689E8',fillOpacity:1}).bindTooltip('Chỗ đón bạn').addTo(m._g);B.push(me)}
 L2.forEach((v,i)=>{if(vis&&!vis.has(v.n))return;const on=sel&&sel.n===v.n;const ic=L.divIcon({className:'',iconSize:on?[34,40]:[24,30],iconAnchor:on?[17,40]:[12,30],html:`<div class="ivpin${on?' on':''}">${on?'♥':''}</div>`});
  L.marker(v.c,{icon:ic,title:v.n,zIndexOffset:on?1000:0}).on('click',()=>rvSelect(i)).addTo(m._g);B.push(v.c)});
 if(B.length){if(sel&&!m._fit)m.setView(sel.c,15);else m.fitBounds(L.latLngBounds(B),{padding:[22,22],maxZoom:15})}}
function rvLRe(){const w=$('rvLw'),l=$('rvL'),sc=l?l.scrollTop:0;if(w)w.innerHTML=rvLw();const l2=$('rvL');if(l2)l2.scrollTop=sc;const h=$('rvLh');if(h)h.textContent=TR.rvQ?'Kết quả tìm':'Quán bạn chọn';const wr=$('rvLwrap');if(wr)wr.hidden=!(TR.rvQ||TR.rvSel)}
function rvSelect(i){const v=(TR.rvL||[])[i];if(!v)return;TR.rvSel=TR.rvSel&&TR.rvSel.n===v.n?null:v;rvLRe();const b=$('tRvPickOk');if(b)b.toggleAttribute('aria-disabled',!TR.rvSel);const st=$('rvSelT');if(st)st.innerHTML=TR.rvSel?`Đã chọn: <b>${esc(TR.rvSel.n)}</b>`:'Chạm + để chọn một quán';rvMapDraw();if(TR.rvSel&&RVM)RVM.panTo(TR.rvSel.c)}
/* đổi bộ lọc trong màn chọn quán → cập nhật danh sách, ghim, dòng tóm tắt */
document.addEventListener('click',e=>{if(e.target.closest('.ivf .tchips button'))setTimeout(()=>{if(!TR.rvPick)return;TR.rvL=rvList();rvLRe();rvMapDraw();const sm=document.querySelector('.ivf summary small');if(sm)sm.textContent=rvFsum()},0)});
new MutationObserver(()=>{if($('rvMap'))rvMapInit();else if(RVM){try{RVM.remove()}catch(_){}RVM=null}}).observe($('trip'),{childList:true});
function pvFind(){const p=TR.preV;if(!p)return null;return NML().find(x=>x&&x.n===p.n&&x.c&&dist(x.c,p.c)<120)||null}
function rvHTML(){const f=TR.first,w=TR.when,th=rvTh(),done=rvDone(),P=TR.partner,ask=!!TR.needB&&!P&&!TR.noPick;
 const av=[...(TR.avoidS||[]).map(a=>AVN[a]||a),...(TR.avoidSX?[TR.avoidSX]:[])];
 const pr=f==='food'?{1:'dưới 100k',2:'dưới 200k',3:'dưới 300k',4:'dưới 500k',9:'trên 500k'}[TR.pmax]:{1:'dưới 50k',2:'dưới 100k'}[TR.pmax];
 const what=[{food:'Đi ăn',cafe:'Đi cà phê',fun:'Đi chơi'}[f],f==='food'&&(TR.cuS||[]).length?TR.cuS.map(c=>CUN[c]).join(', '):f!=='food'&&TR.st.length?TR.st.map(x=>({cinema:'Xem phim',park:'Đi dạo'})[x]||x).join(', '):'',pr?pr+'/người':''].filter(Boolean).join(', ');
 const row=(t,v)=>`<div class="rvr"><dt>${t}</dt><dd>${v}</dd></div>`;
 const k=TR.rk||f;const NX=k==='food'?[['cafe','☕ Cà phê'],['fun','🎡 Vui chơi']]:k==='cafe'?[['food','🍽️ Ăn uống'],['fun','🎡 Vui chơi']]:[['food','🍽️ Ăn uống'],['cafe','☕ Cà phê']];
 const ANY=[['_any','Zì cũng đượt']];const cuS=(TR.cuS||[]).map(c=>CUN[c]).filter(Boolean);
 const more=f==='food'?chipRow('dish',[...ANY,...['Lẩu','Nướng','Hải sản','Gà','Bò','Dê','Cá','Phở','Bún/miến','Cơm/món Việt','Buffet','Pizza/mì Ý','Sushi','Ăn vặt'].map(x=>[x,x])],TR.dishAny?['_any']:TR.dish,1):f==='cafe'?chipRow('pmax',[[1,'Dưới 50k'],[2,'Dưới 100k'],[0,'Không giới hạn']],TR.pmax,0):'';
 const cuRow=f==='food'?`<div class="rvs"><h6>Phong cách món bạn thích <small>không bắt buộc</small></h6>${cuS.length?`<p class="rvfrom">Người ấy đã chọn: <b>${esc(cuS.join(', '))}</b>. Bạn chọn khác thì máy ưu tiên lựa chọn của bạn.</p>`:''}${chipRow('cu',[...ANY,...Object.entries(CUN)],TR.cuAny?['_any']:TR.cu,1)}</div>`:'';
 const opts=`${cuRow}${more?`<div class="rvs"><h6>${f==='food'?'Bạn thèm món gì?':'Giá đồ uống'} <small>không bắt buộc</small></h6>${more}</div>`:''}${f==='food'?`<div class="rvs"><h6>Không muốn ăn/Dị ứng</h6>${chipRow('avoid',AVL,TR.avoid,1)}</div>`:''}`;
 const st=(n,on,cls,body)=>`<li class="rvstep ${cls}"${n===1?' id="rvS1"':''}><span class="rvn" aria-hidden="true">${on?'✓':n}</span><div class="rvsb">${body}</div></li>`;
 const s1=ask?st(1,0,'rvcur',`<h5>Bạn muốn được đón ở đâu?</h5><p class="rvhint">Người ấy chưa biết chỗ bạn, chọn giúp một nơi nhé.</p>
  <div class="rvbig"><button type="button" id="tRvGps"><i aria-hidden="true">📍</i>Chỗ tôi đang đứng</button><button type="button" id="tPartner"><i aria-hidden="true">🗺️</i>Chạm chọn trên bản đồ</button></div>
  <div class="tsearch rvq"><input id="tPartnerQ" data-for="partner" autocomplete="off" placeholder="Hoặc gõ địa chỉ, dán link Google Maps" aria-label="Địa chỉ đón bạn"><div class="tsug" hidden></div></div>
  <button type="button" class="rvlnk" id="tRvSelf">Không cần đón, mình tự đến quán</button>`)
  :st(1,1,'rvok',`<h5>${P?'Người ấy sẽ đón bạn ở':'Hai bạn gặp nhau ở quán'}</h5><p class="rvval">${P?esc(TR.partnerN||'Điểm đón'):'Bạn tự đến'}${w?`, ${esc(whenTxt(w))}`:''}</p><span class="rved"><button type="button" id="tRvRe">${P?'Đổi chỗ đón':'Nhờ người ấy đón'}</button>${P?'<button type="button" id="tPartnerX">Không cần đón</button>':''}</span>`);
 const PV=TR.preV&&!TR.preSkip,pvV=PV?pvFind():null;
 if(PV){const pvSub=pvV?[pvV.k==='food'?CUN[pvV.cu]:KN[pvV.k],pvV.r?'★ '+String(pvV.r).replace('.',','):''].filter(Boolean).join(' · '):'';
  const sP=done?'':st(2,0,ask?'rvwait':'rvcur',`<h5>Người ấy đã chọn sẵn quán</h5><div class="rvpv"><b>${esc(TR.preV.n)}</b>${pvSub?`<small>${esc(pvSub)}</small>`:''}</div><button type="button" class="rvjack${ask?' rvoff':''}" id="tPvOk"><span class="rvjt">${ask?'Chọn chỗ đón ở bước 1 trước':'♡ Đồng ý quán này'}</span></button><button type="button" class="rvlnk" id="tPvNo">Muốn đổi? Tự chọn quán khác</button>`);
  var s2pv=sP}
 const s2=PV?'':opts?st(2,done,done?'rvok':ask?'rvwait':'rvcur',done?`<details class="rvmore"><summary>Món đã chọn <small>bấm để đổi</small></summary>${opts}</details>`:`<h5>Chọn món cho bạn</h5>${opts}`):'';
 const n3=PV?2:opts?3:2;
 const s3=st(n3,done,done?'rvok':ask?'rvwait':'rvcur',done?`<h5>Nơi hẹn đã chọn</h5><div class="rvit" id="rvIt">${window.DATING.rvItin()}</div><div class="rvnx"><p>Sau đó đi đâu tiếp?</p><div class="rvnb">${NX.map(([k,t])=>`<button type="button" data-rvn="${k}">${t}</button>`).join('')}</div></div>`:`<h5>Tìm quán cho hai đứa</h5><button type="button" class="rvjack${ask?' rvoff':''}" id="tSpin"><i class="rvsp s1" aria-hidden="true">✦</i><i class="rvsp s2" aria-hidden="true">✧</i><i class="rvsp s3" aria-hidden="true">✦</i><span class="rvjt">${ask?'Chọn chỗ đón ở bước 1 trước':'✨ Gợi ý quán cho hai đứa'}</span><span class="rvjs">${ask?'Xong bước 1 là bấm được':'Quay jackpot, chọn một chỗ bạn thích'}</span></button>`);
 const s4=!done?'':st(n3+1,0,'rvcur rvlast',`<h5>Đồng ý và gửi lại cho người ấy</h5><p class="rvhint">${done?'Bước cuối rồi! Bấm nút hồng: người ấy được báo, lịch hẹn tự lên.':'Làm xong các bước trên là gửi được.'}</p>`);
 if(done&&!TR.rvTold){TR.rvTold=true;setTimeout(()=>{toast('Xong rồi! Bấm “Đồng ý & gửi lại cho người ấy” nhé 💌');const b=document.querySelector('#trip .rvsend');if(b)b.scrollIntoView({block:'nearest',behavior:'smooth'})},450)}
 if(!TR.rvOk)return TR.rvPick?rvPickHTML():rvCardHTML();
 if(TR.rvOk)return `<div class="thead rvhd"><div class="thtx"><h3>Hẹn rồi nhé <span class="rvh" aria-hidden="true">♥</span></h3></div><button class="tclose" id="tClose" aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button></div><div class="tbody rv rv-${th}">${rvAccHTML()}</div><div class="tfoot"><button type="button" class="tself" id="tRvBack">Đổi quán, đổi chỗ đón</button></div>`;
 return `<div class="thead rvhd"><div class="thtx"><h3>${th==='letter'?'Thư mời':'Lời mời nhỏ'} <span class="rvh" aria-hidden="true">♥</span></h3></div><button class="tclose" id="tClose" aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button></div>
 <div class="tbody rv rv-${th}">${done?'<div class="rvdone" role="status"><b>Xong rồi 💗</b><span>Còn một bước: gửi thư đồng ý để người ấy biết.</span></div>':''}
 <div class="rvl">${th==='letter'?'<span class="rvseal" aria-hidden="true">♥</span>':''}
 <p class="rvhi">${th==='letter'?'Gửi bạn,':'Có người muốn hẹn bạn đi chơi'}</p><p class="rvwhy">${esc(rvWhy().normalize('NFC'))}. Đi cùng mình nhé?</p>
 <dl class="rvd">${w?row('Khi nào',esc(whenTxt(w))):''}${row('Đi đâu',esc(what+(TR.preV&&!TR.preSkip?' · '+TR.preV.n:'')))}${f==='food'&&av.length?row('Người ấy không ăn',esc(av.join(', '))):''}</dl>
 ${th==='letter'?'<p class="rvsign">Người ấy ♡</p>':''}</div>
 <p class="rvguide">Chỉ vài bước nhỏ thôi:</p><ol class="rvsteps">${s1}${PV&&!done?s2pv:s2+s3}${s4}</ol>
 </div><div class="tfoot">${done?`<button type="button" class="rvsend" id="tRvOk"><span>💗 Đồng ý &amp; gửi lại cho người ấy</span></button><div class="rvsub"><button type="button" class="tself" data-dm="appt">Đổi giờ, thêm vào lịch</button><button type="button" class="tself" id="tSpin">Gợi ý quán khác</button></div>`:''}<button type="button" class="tself rvx" id="tHqX">Tự chọn lại từ đầu</button></div>`}
const tripHTML=()=>{if(TR.who==='date'&&TR.role==='recv')return rvHTML();const f=TR.first;const adv=!!(TR.adv||TR.dish.length||(f==='cafe'&&TR.pmax));
 let main='',more='';
 if(f==='food'){main=`<div class="tlab">Phong cách món</div>${chipRow('cu',[['_any','Zì cũng đượt'],...Object.entries(CUN)],TR.cu.length?TR.cu:['_any'],1)}
  <div class="tlab">Chi phí/người</div>${chipRow('pmax',[[1,'<100k'],[2,'<200k'],[3,'<300k'],[4,'<500k'],[9,'>500k'],[0,'Không giới hạn']],TR.pmax,0)}`;
  more=`<div class="tlab">Món muốn ăn</div>${chipRow('dish',['Lẩu','Nướng','Hải sản','Gà','Bò','Dê','Cá','Phở','Bún/miến','Cơm/món Việt','Buffet','Pizza/mì Ý','Sushi','Ăn vặt'].map(x=>[x,x]),TR.dish,1)}
`}
 else if(f==='cafe'){main=`<div class="tlab">Đồ uống</div>${chipRow('st',['Cà phê','Trà / trà sữa','Specialty','Kem / nước ép'].map(x=>[x,x]),TR.st,1)}`;
  more=`<div class="tlab">Chi phí/người</div>${chipRow('pmax',[[1,'Dưới 50k'],[2,'Dưới 100k'],[0,'Không giới hạn']],TR.pmax,0)}`}
 else main=`<div class="tlab">Muốn chơi gì</div>${chipRow('st',[['Karaoke','Karaoke'],['Bi-a / Pickleball','Bi-a, pickleball'],['cinema','Xem phim'],['park','Công viên, đi dạo, bảo tàng']],TR.st,1)}`;
 const D=TR.who==='date',RV=D&&TR.role==='recv',SD=D&&!RV;
 const avRow=l=>f==='food'?`<div class="tlab">${l}</div>${chipRow('avoid',AVL,TR.avoid,1)}`:'';
 return `<div class="thead"><span class="thic"><svg viewBox="0 0 24 24"><path d="M7 2h1.5v7a2.5 2.5 0 0 1-1.75 2.4V22h-1.5V11.4A2.5 2.5 0 0 1 3.5 9V2H5v6h.75V2h1.5v6H8zM17 2c2 0 3.5 2.2 3.5 5.5 0 2.4-1 4-2.5 4.4V22h-1.5V2z"/></svg></span><div class="thtx"><h3>Hôm nay Chơi zì</h3><p>${RV?'Người ấy đã chọn trước – đến lượt bạn chọn món rồi quay':SD?'Bạn chọn trước, rồi gửi link để người ấy chọn tiếp và quay':'Khám phá địa điểm phù hợp với sở thích của bạn'}</p></div><button class="tclose" id="tClose" aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button></div>
 <div class="tbody">
 ${RV?hqHTML():''}${RV?'':(()=>{const p=lpLoad();if(!p||!p.t)return'';const m=lpSummary(p);return `<div class="tplan"><div class="tpi"><b>Kế hoạch gần nhất</b><span title="${esc(m.full)}">${esc(m.line)}${p.dest?' · '+esc(p.dest.n):''}</span></div><button type="button" class="tpb" id="tPlan">${TR.planUsed?'Điền lại':'Dùng lại'}</button>${p.dest&&p.pick?`<button type="button" class="tpb sec" id="tPlanGo" title="Đi lại ${esc(p.dest.n)}">Đi lại</button>`:''}<button type="button" class="tpx" id="tPlanX" aria-label="Xoá kế hoạch gần nhất">×</button></div>`})()}
 ${RV?'':whenHTML()}
 ${RV?'':` <section class="tsec"><h4>1. Đi với ai?</h4>${chipRow('who',[['fam','Gia đình'],['fri','Bạn bè'],['date','Hẹn hò'],['solo','Một mình']],TR.who,0)}
 ${TR.who==='fam'||TR.who==='fri'?`<div class="tnum"><span>Số người</span><button type="button" data-n="-1">−</button><b>${TR.n}</b><button type="button" data-n="1">+</button><small>${TR.n>=5?'Sẽ ưu tiên quán rộng, có phòng riêng hoặc bàn lớn':''}</small></div>`:''}
 </section>${soloHTML()}
  <section class="tsec"><h4>2. Bạn muốn đi đâu?</h4>${chipRow('first',[['food','Ăn uống'],['cafe','Cà phê'],['fun','Vui chơi']],TR.first,0)}</section>
 <section class="tsec"><h4>3. Điểm xuất phát${D?' (A)':''}</h4><div class="tpick"><button type="button" id="tGps">Vị trí của tôi</button><button type="button" id="tMap">Chọn trên bản đồ</button></div>
 <div class="tsearch"><input id="tPlace" data-for="pick" autocomplete="off" placeholder="Nhập địa chỉ xuất phát" value="${esc(TR.pick&&!NMD.includes(TR.pickN)?TR.pickN:'')}"><div class="tsug" hidden></div></div>
 <div class="tsel">${TR.pick?`Đã chọn: <b>${esc(TR.pickN||'điểm trên bản đồ')}</b>${TR.pickSaved?' · đã lưu cho lần sau':''}`:'Chưa chọn điểm xuất phát'}</div>${TR.pick&&TR.pickSaved&&svGeneric(TR.pickN)?`<div class="tren"><input id="tRenN" placeholder="Đặt tên để lần sau dễ tìm (VD: Nhà mình)"><button type="button" id="tRen">Lưu tên</button></div>`:''}
 </section>
 ${D?`<section class="tsec tsecB"><h4>4. Nhà người ấy (B) <span class="topt">Không bắt buộc</span></h4>${SD&&!TR.partner?'<p class="tnote">Biết nhà người ấy thì chọn để tính đường đón. Chưa biết thì cứ để trống, người ấy sẽ tự chọn khi mở thư mời.</p>':''}<div class="tpick"><button type="button" id="tPartner">${TR.partner?'Đổi trên bản đồ':'Chọn trên bản đồ'}</button>${TR.partner?'<button type="button" id="tPartnerX">Bỏ chọn</button>':''}</div><div class="tsearch"><input id="tPartnerQ" data-for="partner" autocomplete="off" placeholder="Nhập địa chỉ nhà người ấy" value="${esc(TR.partner&&!NMD.includes(TR.partnerN)?TR.partnerN:'')}"><div class="tsug" hidden></div></div><div class="tsel">${TR.partner?`Đã chọn: <b>${esc(TR.partnerN||'Nhà người ấy')}</b>`:'Chưa chọn – người ấy sẽ tự chọn'}</div>${TR.partner?`<div class="tlab">Phạm vi hẹn hò</div>${chipRow('scope',[['pick','Quanh điểm xuất phát'],['partner','Quanh nhà người ấy'],['route','Dọc đường A → B'],['all','Cả 3 vùng']],TR.scope,0)}`:''}</section>`:''}
 <section class="tsec"><h4>${D?5:4}. Phương tiện di chuyển</h4>${chipRow('veh',Object.entries(VEH).map(([k,[i,n]])=>[k,i+' '+n]),TR.veh,0)}</section>`}
 <section class="tsec" id="tSec4"><h4>${RV?'Bạn chọn thêm':(D?6:5)+'. '+(f==='food'?'Sở thích ăn uống':f==='cafe'?'Đồ uống':'Hoạt động')}</h4>${SD?`${main}${avRow('Không muốn ăn/Dị ứng <small>người ấy sẽ thấy</small>')}<div class="tsel">${f==='fun'?'Gửi link để người ấy xem và quay.':'Món cụ thể (lẩu, nướng…) và món người ấy không ăn được: để người ấy chọn khi mở link.'}</div>`:RV?(more||avRow('x')?`${more?more.replace('Món muốn ăn','Món bạn muốn ăn'):''}${avRow('Không muốn ăn/Dị ứng')}`:'<div class="tsel">Không cần chọn thêm, bấm quay luôn.</div>'):`${main}${avRow('Không muốn ăn/Dị ứng')}${more?`<details class="tadv"${adv?' open':''}><summary>Nâng cao</summary>${more}</details>`:''}`}</section>
 ${SD?musHTML():''}
 ${SD&&TR.sendURL?`<section class="tsec thq" id="tHq"><h4>Thư mời gửi người ấy</h4><a class="thqa" href="${esc(TR.sendURL)}" target="_blank" rel="noopener">💌 Thư mời gửi người ấy</a><details class="thqd"><summary>Xem link</summary><input readonly class="dm-ip" id="tHqU" value="${esc(TR.sendURL)}"></details><div class="tpick"><button type="button" id="tHqC">Sao chép</button><button type="button" id="tHqS">Gửi qua…</button></div><div class="tsel">${TR.partner?'':'Bạn chưa chọn nhà người ấy nên người ấy sẽ tự chọn chỗ đón. '}Người ấy mở link sẽ thấy lựa chọn của bạn, chọn thêm món và món không ăn được, rồi quay. Đổi lựa chọn thì bấm tạo lại link.</div></section>`:''}
 </div><div class="tfoot">${SD?`<div class="tpby" role="radiogroup" aria-label="Ai chọn quán?"><span>Ai chọn quán?</span><div class="tpbs"><button type="button" role="radio" data-pby="recv" aria-checked="${TR.pickBy!=='me'}">Để người ấy chọn</button><button type="button" role="radio" data-pby="me" aria-checked="${TR.pickBy==='me'}">Tôi chọn sẵn</button></div></div>${TR.pickBy==='me'&&!TR.preV?`<button class="tspin" id="tSpin"><span class="tsl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 2l1.7 4.6a3 3 0 0 0 1.8 1.8L17.5 10l-4.5 1.6a3 3 0 0 0-1.8 1.8L9.5 18l-1.7-4.6a3 3 0 0 0-1.8-1.8L1.5 10l4.5-1.6a3 3 0 0 0 1.8-1.8zM18.5 1l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9zM18 14l1 2.6 2.6 1-2.6 1L18 21.2l-1-2.6-2.6-1 2.6-1z"/></svg><b>Quay chọn quán</b></span><small>Chọn xong rồi mới tạo link gửi người ấy</small><svg class="tsa" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 5.3 11.8 6.7l4.3 4.3H4v2h12.1l-4.3 4.3 1.4 1.4L20 12z"/></svg></button>`:`${TR.pickBy==='me'?`<div class="tpv"><span class="tpvi" aria-hidden="true">♡</span><span class="tpvt"><small>Quán bạn chọn</small><b>${esc(TR.preV.n)}</b></span><button type="button" id="tPvRe">Đổi quán</button></div>`:''}<div class="tsendw"><i class="thrt h1">♥</i><i class="thrt h2">♥</i><i class="thrt h3">♥</i><i class="thrt h4">♥</i><button class="tspin tsend" id="tSend"><span class="tsl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg><b>${TR.pickBy==='me'?(TR.sendURL?'Tạo lại link thư mời':'Tạo link gửi người ấy'):(TR.sendURL?'Tạo lại link jackpot':'Tạo link jackpot gửi người ấy')}</b></span><small>${TR.pickBy==='me'?'(kèm quán bạn đã chọn)':'(để người ấy chọn địa điểm)'}</small><svg class="tsa" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 5.3 11.8 6.7l4.3 4.3H4v2h12.1l-4.3 4.3 1.4 1.4L20 12z"/></svg></button></div>`}`:`<button class="tspin" id="tSpin"><span class="tsl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 2l1.7 4.6a3 3 0 0 0 1.8 1.8L17.5 10l-4.5 1.6a3 3 0 0 0-1.8 1.8L9.5 18l-1.7-4.6a3 3 0 0 0-1.8-1.8L1.5 10l4.5-1.6a3 3 0 0 0 1.8-1.8zM18.5 1l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9zM18 14l1 2.6 2.6 1-2.6 1L18 21.2l-1-2.6-2.6-1 2.6-1z"/></svg><b>Hôm nay chơi gì?</b></span><small>${RV?'Quay jackpot – loại món cả 2 không ăn được':'Tìm địa điểm phù hợp &amp; quay chọn'}</small><svg class="tsa" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 5.3 11.8 6.7l4.3 4.3H4v2h12.1l-4.3 4.3 1.4 1.4L20 12z"/></svg></button>`}${RV?'<button type="button" class="tself" id="tHqX">Tự chọn lại từ đầu</button>':''}</div>`};
function setTripMode(on){window.TRIPMODE=!!on;document.body.classList.toggle('tripmode',!!on);
 const show={lot:['tong','bai','dd','hh'].includes(VIEW),fuel:['tong','nl'].includes(VIEW),ev:['tong','nl'].includes(VIEW),dest:['tong','dd','ks'].includes(VIEW),open:['tong','trong'].includes(VIEW)};
 for(const k in show)(show[k]&&!on)?grp[k].addTo(map):grp[k].remove();if(typeof venSync==='function')venSync();
 const b=$('tripExit');if(b)b.hidden=!on;whoTheme()}
/* thao tác “chạm vào bản đồ để chọn điểm” đang chờ: huỷ khi chuyển chế độ, để cú chạm sau không bị bắt nhầm */
function cancelMapPick(){if(TR.mp){map.off('click',TR.mp);TR.mp=null}}
function exitTrip(){cancelMapPick();closeTrip();closeSlot();TR.cur=null;TR.journey=false;TR.route=null;TRIPL.clearLayers();setTripMode(false);if(DESTI!=null&&VIEW==='dd')destBox();else render()}
/* 16/12: đổi “Đi với ai?” = chọn mới hoàn toàn: xoá mọi điểm đã chọn trên bản đồ của lựa chọn trước */
function resetPts(){const had=!!TR.cur;closeSlot();TR.pick=null;TR.pickN='';TR.pickSaved=false;TR.partner=null;TR.partnerN='';TR.corridor=null;TR.scope='pick';TR.sets=[];TR.si=0;TR.respin=1;TR.cur=null;TR.legFrom=null;TR.legFromN=null;TR.route=null;TR.journey=false;TR.next=null;TR.pool=null;TRIPL.clearLayers();if(window.DATING&&window.DATING.clearPts)window.DATING.clearPts();if(had)render()}
/* 02/01/2027 (Hoàng): người gửi thư mời chọn xong điểm xuất phát → tự cuộn xuống mục Nhà người ấy, tránh bấm chọn điểm xuất phát lần 2 */
function toPartnerSec(){if(TR.who!=='date'||TR.role==='recv'||!TR.pick)return;requestAnimationFrame(()=>{const o=$('trip'),b=o&&o.querySelector('.tbody'),sec=o&&o.querySelector('.tsecB');if(!b||!sec)return;
 const top=b.scrollTop+sec.getBoundingClientRect().top-b.getBoundingClientRect().top-8;b.scrollTo({top:Math.max(0,top),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 sec.classList.remove('tflash');void sec.offsetWidth;sec.classList.add('tflash');setTimeout(()=>sec.classList.remove('tflash'),1600)})}
function openTrip(){setTripMode(true);const o=$('trip');o.innerHTML=tripHTML();o.classList.add('on');document.body.classList.add('tripon');whoTheme()}
function closeTrip(){$('trip').classList.remove('on');document.body.classList.remove('tripon')}
function score(v,from){let s=(xHit(v,'dish')||xHit(v,'cu')?.8:0)+(xHit(v,'sp')||xHit(v,'st')?.4:0)+(v.r||3.5)*1.2+Math.log10((v.rc||0)+1)*.9-tKm(from,v.c)*.18;
 if(v.k==='food'){const big=TR.n>=5&&(TR.who==='fam'||TR.who==='fri');
  if(TR.who==='fam'){s+=v.fam*.6+(v.dish.length>=2||v.dish.includes('Buffet')||v.dish.includes('Cơm/món Việt')?.4:0)-(v.alc?.8:0)}
  if(TR.who==='fri'){s+=v.young*.4+(v.rc>=150?.3:0)+(v.r>=4.4?.3:0)}
  if(TR.who==='date'){s+=v.young*.5+(v.r>=4.4?.5:0)+(['Lãng mạn','Ấm cúng','Yên tĩnh','Sang trọng'].some(x=>v.sp.includes(x))?.5:0)-(v.alc?1:0)}
  if(big)s+=v.grp*.6+(v.sp.includes('Rộng rãi')?.4:0);if(TR.sp.length)s+=TR.sp.filter(x=>v.sp.includes(x)).length*.3}
 else if(TR.who==='date'&&v.sp)s+=(v.sp.includes('Ấm cúng')||v.sp.includes('Thoáng mát'))?.4:0;
 return s}
const DKW={'Lẩu':['lau','hotpot','hot pot'],'Nướng':['nuong','bbq','grill'],'Hải sản':['hai san','tom','cua','ghe','muc','hau','oc '],'Gà':['ga '],'Bò':['bo '],'Dê':['de '],'Cá':['ca '],'Phở':['pho'],'Bún/miến':['bun','mien'],'Cơm/món Việt':['com '],'Buffet':['buffet'],'Pizza/mì Ý':['pizza','mi y','spaghetti'],'Sushi':['sushi'],'Ăn vặt':['an vat','tokbokki','banh trang','nem ','banh mi','banh bao','tao pho','xien']};
const hayW=v=>' '+hay(v).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ')+' ';
const cuL=()=>{const S=TR.role==='recv'?(TR.cuS||[]):[];return TR.cu.length?[...new Set([...TR.cu,...S])]:S.length?S:TR.cu};
const cuTier=v=>TR.role==='recv'&&TR.cu.length&&(TR.cuS||[]).length?(TR.cu.includes(v.cu)?1:0):0;
const VEH={car:['🚗','Ô tô'],moto:['🛵','Xe máy'],bike:['🚲','Xe đạp'],walk:['🚶','Đi bộ']};
const vehBase=()=>TR.partner||TR.pick;
function carSpots(v){if(v._carK===PDP.getT())return v._car;let n=0,lot=0;const c=v.c,T=PDP.getT();
 for(const s of PDP.SL){if(Math.abs(s.c[0]-c[0])>.0019||Math.abs(s.c[1]-c[1])>.0021)continue;if(dist(s.c,c)<=200&&PDP.usable(PDP.stat(s.p,T)))n++}
 for(const l of PDP.LOTS||[])if(dist(l.c,c)<=300)lot++;v._carK=T;v._car={n,lot};return v._car}
function vehFit(v){const k=TR.veh;if(!k||k==='moto'||!v.c)return 1;if(k==='car'){const s=carSpots(v);return s.n>=3||s.lot?1:0}
 const b=vehBase();if(!b)return 1;const d=dist(b,v.c)/1000;return d<=(k==='walk'?1.5:4)?1:0}
function vehNote(v){const k=TR.veh;if(!k||!v.c)return'';const[ic]=VEH[k];
 if(k==='car'){const s=carSpots(v);return `${ic} Đỗ ô tô: ${s.n>=30?'nhiều chỗ trong 200 m':s.n>=3?s.n+' chỗ trong 200 m':'ít chỗ đỗ gần quán'}${s.lot?', có bãi xe gần':''}`}
 if(k==='moto')return `${ic} Đi xe máy, gửi xe trước quán`;
 const b=vehBase();if(!b)return'';const d=dist(b,v.c)/1000,sp=k==='walk'?4.5:13;return `${ic} Cách ${d.toFixed(1).replace('.',',')} km, ${k==='walk'?'đi bộ':'đạp xe'} khoảng ${Math.max(1,Math.round(d/sp*60))} phút`}
const tierR=v=>dishTier(v)*4+cuTier(v)*2+vehFit(v);
const dishTier=v=>{if(!(TR.dish.length||xTerms('dish').length))return 2;const nm=' '+vnorm(v.n).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ')+' ';
 if(TR.dish.some(x=>(v.dish||[]).includes(x)||(DKW[x]||[]).some(k=>nm.includes(' '+k.trim()+' ')))||xTerms('dish').some(t=>nm.includes(t)))return 2;return dishHit(v)?1:0};
const dishHit=v=>{const h=hayW(v);return TR.dish.some(x=>(v.dish||[]).includes(x)||(DKW[x]||[]).some(k=>h.includes(' '+k.trim()+' ')||(k.trim().includes(' ')&&h.includes(' '+k.trim()))))||xHit(v,'dish')};
const SEAKW=['hai san','tom','cua','ghe','muc','hau','ngao','so diep','oc ','bach tuoc','ca hoi','sashimi','sushi'];
const seaHit=v=>{const h=hayW(v);return !!v.sea||SEAKW.some(k=>h.includes(' '+k.trim()+' '))};
// ---- phạm vi tìm kiếm & tiêu chí ----
const SHELLKW=['tom','cua','ghe','oc','hen','so','ngao','hau','muc','bach tuoc','tom hum','so diep','sushi','sashimi'];
const FISHKW=['ca','ca hoi','ca bien','ca chep','ca lang','ca tam','ca kho','ca nuong','lau ca','cha ca'];
const kwHit=(v,L)=>{const h=hayW(v);return L.some(k=>h.includes(' '+k+' '))};
const shellHit=v=>kwHit(v,SHELLKW)||/hải sản|hai san/.test(hay(v));
const seaAllHit=v=>!!v.sea||shellHit(v)||kwHit(v,FISHKW);
const avoidHit=v=>{for(const a of new Set([...TR.avoid,...(TR.avoidS||[])])){if(a==='sea'?seaAllHit(v):a==='shell'?shellHit(v):v[a])return true}return xHit(v,'avoid')||(TR.avoidSX?TR.avoidSX.split(/[,;]/).map(k=>vnorm(k).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean).some(k=>hayW(v).includes(' '+k+' ')):false)};
const AVN={spicy:'đồ cay',sea:'hải sản (gồm cả cá)',shell:'tôm, cua, ốc, sò…',alc:'quán nhậu',odd:'món lạ'};
const SCOPEN={next:'quanh điểm vừa chọn',pick:'quanh điểm xuất phát',partner:'quanh nhà người ấy',route:'dọc đường đón → nhà người ấy',all:'cả 3 vùng'};
const scopeOf=()=>TR.partner&&TR.who==='date'?TR.scope:'pick';
function inArea(v,r){const sc=scopeOf();const buf=1000+(r-TR.rad)*1000;
 const a=TR.pick&&tKm(TR.pick,v.c)<=r,b=TR.partner&&tKm(TR.partner,v.c)<=r,c=TR.corridor&&lineD(v.c,TR.corridor)<=buf;
 return sc==='pick'?a:sc==='partner'?b:sc==='route'?c:(a||b||c)}
const areaFrom=v=>{const sc=scopeOf();if(sc==='partner')return TR.partner;if(sc==='all'&&TR.partner&&tKm(TR.partner,v.c)<tKm(TR.pick,v.c))return TR.partner;return TR.pick};
function kindOk(v,kind){if(kind==='fun'){const st=TR.st;if(st.length)return (st.includes('cinema')&&v.k==='cinema')||(st.includes('park')&&v.k==='park')||(v.k==='fun'&&st.some(x=>(v.st||[]).includes(x)));return ['fun','cinema','park'].includes(v.k)}return v.k===kind}
function fullOk(v,kind){TR.sp=[];if(TR.x)TR.x.sp='';const big=TR.n>=5&&(TR.who==='fam'||TR.who==='fri');
 if(kind==='food'){if(v.wed&&!(TR.n>=10))return false;if(avoidHit(v))return false;
  if((TR.dish.length||xTerms('dish').length)&&!dishHit(v))return false;
  if((cuL().length||xTerms('cu').length)&&!(cuL().includes(v.cu)||xHit(v,'cu')))return false;if(TR.pmax&&(TR.pmax===9?!(v.pr>=5):v.pr>TR.pmax))return false;
  if(TR.who==='fam'&&v.odd)return false;if((TR.sp.length||xTerms('sp').length)&&!(TR.sp.some(x=>v.sp.includes(x))||xHit(v,'sp')))return false;if(big&&!v.grp)return false}
 if(kind==='cafe'){if((TR.st.length||xTerms('st').length)&&!(TR.st.some(x=>v.st.includes(x))||xHit(v,'st')))return false;
  if(TR.pmax&&(TR.pmax===9?!(v.pr>=5):v.pr>TR.pmax))return false;if((TR.sp.length||xTerms('sp').length)&&!(TR.sp.some(x=>v.sp.includes(x))||xHit(v,'sp')))return false}
 return true}
// Tìm ≥9 nơi (3 lần quay; dùng lại kế hoạch cũ thì ≥6 nơi mới + 3 nơi cũ) khớp đủ tiêu chí: bắt đầu từ bán kính đã chọn, mỗi lần +1 km tới 10 km; thiếu thì bù bằng "gợi ý".
function buildPool(){TR.rad=5;const kind=TR.first;const EX=new Set(TR.prevUse?TR.prevShown:[]);const NEED=EX.size?6:9;const cnt=a=>a.filter(v=>!EX.has(v.n)).length;let r=Math.min(TR.rad,10),full=[];
 for(;;){full=VEN.filter(v=>kindOk(v,kind)&&inArea(v,r)&&fullOk(v,kind));if(cnt(full)>=NEED||r>=10)break;r=Math.min(10,r+1)}
 let sug=[];
 if(cnt(full)<NEED){const have=new Set([...full.map(v=>v.n),...EX]);const base=VEN.filter(v=>v.k===(kind==='fun'?v.k:kind)&&kindOk(v,kind)&&inArea(v,10)&&!have.has(v.n)&&!(kind==='food'&&avoidHit(v))&&!(kind==='food'&&(TR.dish.length||xTerms('dish').length)&&!dishHit(v))&&!(kind==='cafe'&&(TR.st.length||xTerms('st').length)&&!(TR.st.some(x=>v.st.includes(x))||xHit(v,'st')))&&!(v.wed&&!(TR.n>=10)));
  const byRc=[...base].sort((a,b)=>(b.rc||0)-(a.rc||0)).slice(0,3);const rest=base.filter(v=>!byRc.includes(v)).sort((a,b)=>(b.r||0)-(a.r||0)||(b.rc||0)-(a.rc||0));
  sug=[...byRc,...rest].slice(0,NEED-cnt(full))}
 const KL={food:'quán',cafe:'quán cà phê',fun:'chỗ vui chơi'}[kind];const km=x=>String(+x.toFixed(1)).replace('.',',');
 let note='';if(r>TR.rad&&cnt(full)>=NEED)note=`Trong ${km(TR.rad)} km chưa đủ ${NEED} ${KL} khớp hết tiêu chí nên mình mở rộng lên ${km(r)} km.`;
 if(sug.length)note=`Trong 10 km chỉ có ${full.length} ${KL} khớp hết tiêu chí. Thêm ${sug.length} ${KL} gợi ý vẫn đúng món bạn muốn ăn và tránh món ${TR.role==='recv'?'cả 2':'bạn'} không ăn được (bỏ qua phong cách, giá).`;
 TR.pool={full,sug,r,note,scope:scopeOf()};return TR.pool}
function pick3(){const P=TR.pool||buildPool();const k=TR.sets.length;const used=new Set(TR.sets.flatMap(s=>s.out).map(v=>v.n));
 const prev=TR.prevUse?TR.prevShown:[];const ex=new Set([...used,...(k<2?prev:[])]);
 if(prev.length&&k===2){const cand=prev.filter(n=>!used.has(n)).map(n=>VEN.find(v=>v.n===n)).filter(Boolean);for(let i=cand.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cand[i],cand[j]]=[cand[j],cand[i]]}
  if(cand.length>=3)return{out:cand.slice(0,3).map(v=>({...v,_prev:1})),relax:'Lần quay cuối: 3 nơi chọn ngẫu nhiên trong 9 nơi đã gợi ý ở lần lên kế hoạch trước.',n:P.full.length,r:P.r}}
 const left=P.full.filter(v=>!ex.has(v.n));
 if(TR.role==='recv'&&k===0&&!TR.next&&!(TR.cu||[]).length&&(TR.cuS||[]).length){const ss=left.filter(v=>TR.cuS.includes(v.cu)).map(v=>({v,s:score(v,areaFrom(v))+tierR(v)*5})).sort((a,b)=>b.s-a.s).slice(0,3).map(x=>x.v);
  if(ss.length===3)return{out:ss,relax:'Lượt đầu: 3 quán hợp phong cách người ấy đã chọn ('+TR.cuS.map(c=>CUN[c]).filter(Boolean).join(', ')+').',n:P.full.length,r:P.r}}
 const top=TR.next?0:Math.max(0,...left.map(tierR));let pool=left.filter(v=>TR.next||tierR(v)===top).map(v=>({v,s:TR.next?(v.r||3.5)*1.2+Math.log10((v.rc||0)+1)*.9-tKm(TR.next.from,v.c)*.35:score(v,areaFrom(v))})).sort((a,b)=>b.s-a.s).slice(0,14);const out=[];
 const rest=TR.next?[]:left.filter(v=>tierR(v)<top).map(v=>({v,s:score(v,areaFrom(v))+tierR(v)*5})).sort((a,b)=>b.s-a.s);
 while(out.length<3&&pool.length){const w=pool.map((x,i)=>1/(i+2));const tot=w.reduce((a,b)=>a+b,0);let r=Math.random()*tot,i=0;for(;i<w.length;i++){r-=w[i];if(r<=0)break}out.push(pool.splice(Math.min(i,pool.length-1),1)[0].v)}
 for(const x of rest){if(out.length>=3)break;out.push(x.v)}
 for(const v of [...P.sug].sort((a,b)=>dishTier(b)-dishTier(a))){if(out.length>=3)break;if(!ex.has(v.n)&&!out.some(o=>o.n===v.n))out.push({...v,_sug:1})}
 if(out.length<3){for(const v of [...P.full,...P.sug]){if(out.length>=3)break;if(!used.has(v.n)&&!out.some(o=>o.n===v.n))out.push(v)}}
 return{out,relax:P.note,n:P.full.length,r:P.r}}
// ---- điểm đến tiếp theo: quay số quanh điểm hiện tại ----
const NKL={food:'quán ăn',cafe:'quán cà phê',fun:'chỗ vui chơi',cinema:'rạp phim',park:'công viên, chỗ đi dạo',hotel:'khách sạn, nhà nghỉ'};
function startNext(kind){const cur=TR.cur;if(!cur)return;const from=cur.c;const NEED=9;let r=5,list=[];
 const ok=v=>v.n!==cur.n&&(kind==='fun'?v.k==='fun':v.k===kind)&&!(v.k==='food'&&(avoidHit(v)||(v.wed&&!(TR.n>=10))));
 for(;;){list=VEN.filter(v=>ok(v)&&tKm(from,v.c)<=r);if(list.length>=NEED||r>=10)break;r++}
 if(!list.length){toast(`Không có ${NKL[kind]} nào trong 10 km quanh ${cur.n}`);return}
 const sc=v=>(v.r||3.5)*1.2+Math.log10((v.rc||0)+1)*.9-tKm(from,v.c)*.35;list.sort((a,b)=>sc(b)-sc(a));
 TR.next={kind,from,fromN:cur.n};TR.prevUse=false;
 TR.pool={full:list,sug:[],r,note:r>5?`Trong 5 km chưa đủ 9 ${NKL[kind]} nên mình mở rộng lên ${r} km.`:'',scope:'next'};
 TR.sets=[];TR.si=0;const s1=pick3();TR.sets=[s1];TR.respin=2;spinView('idle')}
// ---- kế hoạch gần nhất ----
const LPK='pdp_last_plan';const PF=['first','pick','pickN','rad','scope','who','n','partner','partnerN','cu','dish','pmax','sp','avoid','st','x','xo'];
const lpLoad=()=>{try{return JSON.parse(localStorage.getItem(LPK)||'null')}catch(_){return null}};
const lpSave=p=>{try{localStorage.setItem(LPK,JSON.stringify(p))}catch(_){}};
function lpStore(extra){if(TR.next&&extra==='spin')return;const p=lpLoad()||{};const crit=JSON.parse(JSON.stringify(Object.fromEntries(PF.map(k=>[k,TR[k]]))));
 if(extra==='confirm'){lpSave({...crit,t:Date.now(),shown:p.shown||[],shownPick:p.shownPick||null,dest:null,pending:[]});return}
 if(extra==='spin'){const q=lpLoad()||{};q.pending=TR.sets.flatMap(s=>s.out).map(v=>v.n);if(q.pending.length>=9||TR.sets.length>=3){q.shown=q.pending.slice(0,9);q.shownPick=TR.pick}lpSave(q);return}
 if(extra&&extra.dest){const q=lpLoad()||{};q.dest={n:extra.dest.n,c:extra.dest.c};if(q.pending&&q.pending.length){q.shown=q.pending.slice(-9);q.shownPick=TR.pick}lpSave(q)}}
function lpSummary(p){const KN2={food:'Đi ăn',cafe:'Cà phê',fun:'Vui chơi'},WN={fam:'Gia đình',fri:'Bạn bè',date:'Hẹn hò',solo:'Một mình'};
 const a=[KN2[p.first],p.pickN?'Đón: '+p.pickN:'',WN[p.who]+(p.who==='fam'||p.who==='fri'?' '+p.n+' người':''),p.who==='date'&&p.partnerN?'Người ấy: '+p.partnerN:'',[...(p.cu||[]).map(c=>CUN[c]),...(p.dish||[]),p.x&&p.x.dish].filter(Boolean).join(', '),(p.avoid||[]).length?'Tránh: '+p.avoid.map(a=>AVN[a]).join(', '):''].filter(Boolean);
 const short=[KN2[p.first],p.pickN,[...(p.dish||[]),p.x&&p.x.dish].filter(Boolean).join(', ')||[...(p.cu||[]).map(c=>CUN[c])].join(', '),WN[p.who]].filter(Boolean);const d=new Date(p.t);return{line:short.join(' · '),full:a.join(' · '),when:d.toLocaleDateString('vi-VN')+' '+d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}}
function lpApply(){const p=lpLoad();if(!p)return;PF.forEach(k=>{if(p[k]!==undefined)TR[k]=JSON.parse(JSON.stringify(p[k]))});TR.prevShown=p.shown||[];TR.prevPick=p.shownPick;TR.planUsed=true;TR.corridor=null;
 $('trip').innerHTML=tripHTML();drawTripPins();if(TR.pick)map.panTo(TR.pick);toast('Đã điền sẵn kế hoạch gần nhất')}
// ---- chỗ đỗ quanh một điểm (≤200 m hoặc đủ 10 chỗ) ----
function parkAt(c,NEED=10,MAX=200){const ok=[];SL.forEach(s=>{const dd=dist(s.c,c);if(dd<=MAX){const st=stat(s.p);if(usable(st))ok.push({s,dd,fr:1-occAt(s.i)})}});ok.sort((a,b)=>a.dd-b.dd);
 const ST=[50,80,100,120,140,160,180,200].filter(x=>x<=MAX);const fIn=r=>ok.reduce((a,x)=>a+(x.dd<=r?x.fr:0),0);const R=ST.find(r=>fIn(r)>=NEED)||MAX;const top=ok.filter(x=>x.dd<=R);
 const gm=new Map(),GR=[];top.forEach(x=>{const k=x.s.p.seg.id+':'+x.s.p.side;let g=gm.get(k);if(!g){g={seg:x.s.p.seg,side:x.s.p.side,n:0,f:0,d:x.dd,c:x.s.c};gm.set(k,g);GR.push(g)}g.n++;g.f+=x.fr});
 return{R,f:Math.round(fIn(R)),n:top.length,top,GR}}
function vSub(v){const d=TR.pick?tKm(TR.pick,v.c):0;const a=[];if(v.k==='food')a.push(CUN[v.cu],prTxt(v));else if(v.st)a.push(v.st.join(', '));else a.push(KN[v.k]);if(TR.pick)a.push(d.toFixed(1).replace('.',',')+' km');return a.filter(Boolean).join(' · ')}
function vCard(v,i){const sig=v.sig&&v.sig.length?`<div class="tsig"><b>Món nổi bật:</b> ${esc(v.sig.join(', '))}</div>`:v.dish?`<div class="tsig"><b>Món chủ đạo:</b> ${esc(v.dish.join(', '))}</div>`:'';
 return `<div class="tcard${v._sug?' sug':''}" data-i="${i}"><div class="tcn">${v._sug?'<span class="tsugb">Gợi ý</span>':''}${v._prev?'<span class="tsugb tprevb">Đã gợi ý lần trước</span>':''}${esc(v.n)}</div>${v._sug?'<div class="tcm">Đúng món bạn muốn, nhưng chưa khớp phong cách hoặc giá</div>':''}<div class="tcm">${v.r?`★ ${String(v.r).replace('.',',')} (${fmt(v.rc)} đánh giá) · `:''}${esc(vSub(v))}</div>${sig}${v.note?`<div class="tcm">${v.chk?'⚠ ':''}${esc(v.note)}</div>`:''}${v.sp&&v.sp.length?`<div class="ttags"><b>Đặc điểm:</b>${v.sp.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}${vehNote(v)?`<div class="tveh${vehFit(v)?'':' tvehx'}">${esc(vehNote(v))}${vehFit(v)?'':' · hơi bất tiện'}</div>`:''}<div class="tcb"><button class="tdet" type="button" data-vd="${i}">Xem chi tiết</button><button class="tgo" data-go="${i}">Chọn địa điểm này</button></div></div>`}
function doRespin(){if(!TR.respin){toast('Đã hết lượt quay');return}const r=pick3();if(!r.out.length){TR.respin=0;toast('Đã hết quán phù hợp trong 10 km – xem lại các lần quay trước');spinView('show');return}TR.respin--;TR.sets.push(r);TR.si=TR.sets.length-1;lpStore('spin');spinView()}
function openSlot(){let m=$('slotM');if(!m){m=document.createElement('div');m.id='slotM';m.className='slotm';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Vòng quay chọn quán');document.body.appendChild(m)}m.classList.add('on');document.body.classList.add('sloton');return m}
function closeSlot(){$('slotM')?.classList.remove('on');document.body.classList.remove('sloton')}
function spinView(mode='spin'){const S=TR.sets[TR.si];if(mode!=='idle')S._shown=1;const m=openSlot();const KL=TR.next?NKL[TR.next.kind]:{food:'quán ăn',cafe:'quán cà phê',fun:'chỗ vui chơi'}[TR.first];
 m.innerHTML=`<div class="slotc" data-state="${mode==='idle'?'idle':'spinning'}"><div class="shd"><span class="shic"><svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.4C.9 8.1 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6l1 1.6 1-1.6c.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.6 4.2 7.1C19.5 16.4 12 21 12 21z"/></svg></span><b>${mode==='idle'?'Sẵn sàng quay':'Đang tìm địa điểm hoàn hảo cho bạn…'}</b><small>${mode==='idle'?'Quay để khám phá bất ngờ nhé!':'Kết quả là các nơi khớp tiêu chí của bạn'}</small></div><button class="tclose sx" id="sClose" aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button>
 <div class="sbox"><div class="slot big"><div class="sl-top">7 7 7</div><div class="reels">${[0,1,2].map(i=>`<div class="reel"><div class="strip" id="strip${i}">${mode==='idle'?'<div>?</div>':''}</div></div>`).join('')}</div><div class="sl-led"></div></div>
 <button class="lever" id="sLever" aria-label="${mode==='idle'?'Quay':'Quay tiếp'}" ${mode==='idle'||TR.respin?'':'disabled'} title="${mode==='idle'?'Kéo để quay':TR.respin?`Kéo để quay tiếp (còn ${TR.respin} lần)`:'Hết lượt quay'}"><span></span></button></div>
 <div class="smsg" id="sMsg">${mode==='idle'?`${TR.next?`Có <b>${TR.pool.full.length}</b> ${KL} trong ${String(TR.pool.r).replace('.',',')} km quanh <b>${esc(TR.next.fromN)}</b>.`:(()=>{const P=TR.pool||{full:[],sug:[]};const tot=P.full.length+P.sug.length;const km=String(S.r).replace('.',',');return P.sug.length?`Đã có <b>${tot} lựa chọn</b> cho 3 lần quay: <b>${P.full.length}</b> ${KL} khớp hết tiêu chí trong ${km} km ${SCOPEN[P.scope||'pick']} + <b>${P.sug.length}</b> ${KL} gợi ý.<br><small>Quán gợi ý vẫn đúng món bạn muốn ăn, tránh món ${TR.role==='recv'?'cả 2':'bạn'} không ăn được; chỉ bỏ qua phong cách, giá.</small>`:`Đã có <b>${tot} lựa chọn</b> khớp hết tiêu chí trong ${km} km ${SCOPEN[P.scope||'pick']}.${S.relax?'<br><small>'+esc(S.relax)+'</small>':''}`})()}<br><b class="spull">Kéo cần hoặc bấm Quay!</b>`:TR.si?'3 lựa chọn mới':'3 lựa chọn cho bạn'}</div>
 ${mode==='idle'?`<button class="tspin sgo" id="sGo">Quay!</button>`:''}
 ${S.relax&&mode!=='idle'?`<div class="tnote">${esc(S.relax)}</div>`:''}<div id="tCards" class="tcards"></div>
 <div class="tacts" id="tActs" hidden><button id="tAgain" class="tpri" ${TR.respin?'':'disabled'}>${TR.respin?`Quay tiếp (còn ${TR.respin} lần)`:'Hết lượt quay'}</button><button id="tOne">Chọn giúp tôi 1 nơi</button>${TR.sets.length>1?TR.sets.map((x,i)=>`<button data-set="${i}" aria-pressed="${i===TR.si}">Lần ${i+1}</button>`).join(''):''}<button id="tEdit">‹ Quay lại tiêu chí</button></div></div>`;
 if(mode==='idle')return;
 for(let i=S.out.length;i<3;i++){const st=$('strip'+i);if(st)st.innerHTML='<div>—</div>'}
 const all=VEN.filter(v=>v.k===S.out[0]?.k||v.k===TR.first);const reduce=mode==='show'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 S.out.forEach((v,i)=>{const st=$('strip'+i);const names=[];if(!reduce)for(let k=0;k<18;k++)names.push(all[Math.floor(Math.random()*all.length)]?.n||'…');names.push(v.n);st.innerHTML=names.map(n=>`<div>${esc(n)}</div>`).join('');
  st.style.transition='none';st.style.transform='translateY(0)';void st.offsetHeight;
  st.style.transition=reduce?'none':`transform ${2+i*.5}s cubic-bezier(.15,.85,.25,1)`;st.style.transform=`translateY(-${(names.length-1)*72}px)`});
 if(!reduce){const lv=$('sLever');lv&&lv.classList.add('pull')}
 setTimeout(()=>{$('tCards').innerHTML=S.out.map(vCard).join('');$('tActs').hidden=false;const sc=m.querySelector('.slotc');if(sc)sc.dataset.state='done';m.querySelectorAll('.reel').forEach((r,i)=>{if(S.out[i]){r.setAttribute('role','button');r.tabIndex=0;r.title='Chọn '+S.out[i].n;r.setAttribute('aria-label','Chọn '+S.out[i].n)}});drawTripPins(S.out);if(!reduce)m.querySelector('.slot').classList.add('win')},reduce?30:3050)}
const pinI=(cls,lab,inner)=>L.divIcon({className:'',iconSize:[0,0],html:`<div class="tpin ${cls}"><span class="tp-ring"></span><span class="tp-pin"><svg viewBox="0 0 38 50"><path d="M19 1C9.1 1 1 9 1 18.9 1 32 19 49 19 49s18-17 18-30.1C37 9 28.9 1 19 1z" fill="var(--pc)" stroke="#fff" stroke-width="2"/><circle cx="19" cy="18.5" r="11" fill="#fff"/>${inner}</svg></span>${lab?`<span class="tp-lab">${lab}</span>`:''}</div>`});
const IC_START='<path d="M19 10.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm-5.5 15c0-3 2.5-5 5.5-5s5.5 2 5.5 5z" fill="var(--pc)"/>',IC_LOVE='<path d="M19 27s-7.5-4.6-7.5-9.4A4 4 0 0 1 19 15a4 4 0 0 1 7.5 2.6C26.5 22.4 19 27 19 27z" fill="var(--pc)"/>',IC_NUM=n=>`<text x="19" y="23.5" text-anchor="middle" font-size="14" font-weight="800" fill="var(--pc)" font-family="Be Vietnam Pro,system-ui,sans-serif">${n}</text>`;
const startLab=()=>TR.role==='recv'&&TR.who==='date'?'Người ấy xuất phát':'Xuất phát'+(TR.pickN&&!/^Vị trí của tôi|Điểm chọn/.test(TR.pickN)?': '+esc(TR.pickN):'');
function drawTripPins(list){if(window.DATING&&DATING.adopt)DATING.adopt();TRIPL.clearLayers();const DT=document.body.classList.contains('dating')||TR.who==='date';if(TR.pick&&!DT)L.marker(TR.pick,{icon:pinI('start',startLab(),IC_START),zIndexOffset:2000,tk:1}).addTo(TRIPL);
 if(TR.partner&&!DT)L.marker(TR.partner,{icon:pinI('love',TR.role==='recv'?'Đón bạn ở đây':'Nhà người ấy',IC_LOVE),zIndexOffset:1900,tk:1}).addTo(TRIPL);
 if(TR.corridor&&!DT)L.polyline(TR.corridor,{color:'#c2185b',weight:4,opacity:.5,dashArray:'6 8',tk:1}).addTo(TRIPL);
 (list||[]).forEach((v,i)=>L.marker(v.c,{icon:pinI('num','',IC_NUM(i+1)),zIndexOffset:1800}).bindTooltip(esc(v.n),{direction:'top',className:'htip'}).addTo(TRIPL));
 const pts=[TR.pick,TR.partner,...(list||[]).map(v=>v.c)].filter(Boolean);if(pts.length>1&&!isMobile())map.fitBounds(L.latLngBounds(pts),{paddingTopLeft:[420,80],paddingBottomRight:[440,90]})}
function destIdx(v){let i=DEST.findIndex(d=>d.n===v.n);if(i<0){DEST.push({n:v.n,k:vSub(v),cat:KCAT[v.k],c:v.c,rt:v.r,rc:v.rc,tier:v.rc>=200?'nhieu':v.rc>=30?'tb':'it',trip:1});i=DEST.length-1;if(typeof nearPois==='function')nearPois()}return i}
function rvConfirm(){TR.rvK=rvMakeK();TR.rvOk=true;if(isIOS())CAL.open(TR.rvK);reTrip();
 if(window.PDP_API&&TR.inviterMail){rvApi({action:'hen_ok',k:TR.rvK,s_email:TR.inviterMail}).then(r=>{if(r&&r.ok){TR.rvMailed=true;reTrip();toast('Đã báo cho người ấy qua Gmail 💗')}})}}
/* người nhận đang ở màn chọn quán: quán từ vòng quay chỉ được tick sẵn, chưa chốt – người nhận vẫn bấm "Xác nhận địa điểm này" */
function rvJpTick(v){if(!v)return false;TR.rvSel=v;TR.rvQ='';closeSlot();openTrip();toast('♡ Đã tick '+v.n+' – bấm "Xác nhận địa điểm này" để chốt');return true}
async function chooseVenue(v,from){if(!from&&TR.role==='recv'&&TR.rvPick&&!TR.rvOk){rvJpTick(v);return}if(!from&&TR.who==='date'&&TR.role!=='recv'&&TR.pickBy==='me'){TR.preV={n:v.n,c:v.c.slice()};TR.sendURL='';closeSlot();openTrip();toast('♡ Đã chọn sẵn '+v.n+' – giờ tạo link gửi người ấy');setTimeout(()=>{const b=$('tSend');if(b)b.scrollIntoView({block:'nearest',behavior:'smooth'})},120);return}
 if(window.DATING&&window.DATING.onChoose&&window.DATING.onChoose(v,from))return;TR.legFromN=from?(TR.cur?.n||'Điểm trước'):null;closeTrip();closeSlot();if(!from)lpStore({dest:v});TR.cur=v;TR.legFrom=from||TR.pick;TR.route=null;TR.journey=false;const i=destIdx(v);TRIPL.clearLayers();
 if(TR.legFrom)L.marker(TR.legFrom,{icon:pinI('start',TR.legFrom===TR.pick?startLab():'Từ: '+esc(TR.legFromN||'điểm trước'),IC_START),zIndexOffset:2000}).addTo(TRIPL);
 if(TR.who==='date'&&TR.partner&&TR.legFrom===TR.pick)L.marker(TR.partner,{icon:pinI('love','Nhà người ấy',IC_LOVE),zIndexOffset:1900}).addTo(TRIPL);
 L.marker(v.c,{icon:pinI('dest',esc(v.n),IC_NUM('★')),zIndexOffset:1800}).addTo(TRIPL);setTripMode(true);window.NOFLY=1;showDest(i);window.NOFLY=0;fitTrip([TR.legFrom,TR.who==='date'&&TR.legFrom===TR.pick?TR.partner:null,v.c])}
function fitTrip(pts){pts=pts.filter(Boolean);if(!pts.length)return;const m=isMobile();
 map.flyToBounds(L.latLngBounds(pts),{duration:.7,maxZoom:15.5,paddingTopLeft:[m?30:360,m?90:110],paddingBottomRight:[m?30:60,m?window.innerHeight*.5:120]})}
const jPts=()=>{const p=[TR.legFrom];if(TR.who==='date'&&TR.partner&&TR.legFrom===TR.pick)p.push(TR.partner);p.push(TR.cur.c);return p};
const LEGC={love:'#E83E91',food:'#1689E8',pick:'#F472B6',next:['#af52de','#ff9500','#34c759','#5856d6']};
async function startJourney(){if(!TR.cur||!TR.legFrom)return;TR.journey=true;TR.route=null;destBox();const pts=jPts(),cur0=TR.cur;
 const legs=await Promise.all(pts.slice(1).map((p,i)=>osrm(pts[i],p)));
 if(!TR.cur||TR.cur!==cur0||!TR.journey||!window.TRIPMODE)return;
 const via=pts.length===3,isNext=TR.legFrom!==TR.pick;const nc=LEGC.next[(TR.hop=(TR.hop||0)+(isNext?1:0))%LEGC.next.length];
 TR.route={g:legs.flatMap(l=>l.g),km:legs.reduce((a,l)=>a+l.km,0),min:legs.reduce((a,l)=>a+l.min,0),real:legs.every(l=>l.real),
  legs:legs.map((l,i)=>({km:l.km,min:l.min,g:l.g,color:via&&i===0?LEGC.pick:via&&i===1?LEGC.love:isNext?nc:LEGC.food}))};
 drawRoute();destBox();
 fitTrip([...TR.route.g,NEAR?L.latLng(TR.cur.c).toBounds(NEAR.R*2).getNorthEast():null])}
function partnerPark(){const pk=parkAt(TR.partner);TR.ppk=pk;
 return `<div class="jpark"><div class="jpk-h"><i></i>Chỗ đỗ đón người ấy<b>${pk.n?`~${pk.f} trống · ${pk.R} m`:'Không có ô đỗ'}</b></div>${pk.n?`<ul class="jlist">${pk.GR.slice(0,3).map(o=>`<li><button data-go="${o.c[0]},${o.c[1]},19"><div><b>${esc(o.seg.road)}</b><span>cách ${Math.round(o.d)} m · ${o.side===1?'bên phải':'bên trái'} hướng ${esc(o.seg.to)}</span></div><em>~${Math.round(o.f)}/${o.n}</em></button></li>`).join('')}</ul>`:`<p class="jnote">Trong 200 m không có ô đỗ hợp lệ – nên dừng nhanh đón rồi đi.</p>`}</div>`}
function drawRoute(){TRIPL.clearLayers();const R=TR.route;if(!TR.cur)return;
 if(R){const segs=R.legs&&R.legs[0]&&R.legs[0].g?R.legs:[{g:R.g,color:LEGC.food}];segs.forEach(l=>L.polyline(l.g,{color:'#fff',weight:10,opacity:.95}).addTo(TRIPL));
  segs.forEach(l=>{L.polyline(l.g,{color:l.color,weight:6,opacity:.95}).addTo(TRIPL);L.polyline(l.g,{color:'#fff',weight:1.6,opacity:.75,dashArray:'2 12'}).addTo(TRIPL)})}
 L.marker(TR.legFrom,{icon:pinI('start',TR.legFrom===TR.pick?startLab():'Từ: '+esc(TR.legFromN||'điểm trước'),IC_START),zIndexOffset:2000}).addTo(TRIPL);
 if(R&&jPts().length===3){L.marker(TR.partner,{icon:pinI('love','Đón người ấy',IC_LOVE),zIndexOffset:1900}).addTo(TRIPL);const pk=parkAt(TR.partner);
  L.circle(TR.partner,{radius:pk.R,color:'#c2185b',weight:1.5,dashArray:'6 6',fillColor:'#c2185b',fillOpacity:.05,interactive:false}).addTo(TRIPL);
  pk.top.forEach(x=>L.circleMarker(x.s.c,{radius:3.2,color:'#fff',weight:1,fillColor:x.fr>.5?'#16a34a':x.fr>.25?'#f9a825':'#d32f2f',fillOpacity:1,interactive:false}).addTo(TRIPL));
  L.marker(L.latLng(TR.partner[0]-pk.R/KY,TR.partner[1]),{icon:L.divIcon({className:'',iconSize:[0,0],html:`<div class="rlab" style="background:#c2185b">${pk.R} m · ~${pk.f} chỗ trống (ước tính)</div>`}),interactive:false}).addTo(TRIPL)}
 L.marker(TR.cur.c,{icon:pinI('dest',esc(TR.cur.n),IC_NUM('★')),zIndexOffset:1800}).addTo(TRIPL)}
const NEXTK=[['cafe','Cà phê'],['fun','Vui chơi'],['cinema','Rạp phim'],['park','Công viên, đi dạo'],['hotel','Khách sạn, nhà nghỉ'],['food','Ăn uống']];
function tripBox(){if(!TR.cur||DEST[DESTI]?.n!==TR.cur.n)return'';const R=TR.route,v=TR.cur;
 const pts=TR.legFrom?jPts():[];const fmtK=k=>k.toFixed(1).replace('.',',');const via=pts.length===3;
 const gdir=TR.legFrom?`https://www.google.com/maps/dir/?api=1&origin=${TR.legFrom[0]},${TR.legFrom[1]}&destination=${v.c[0]},${v.c[1]}${via?`&waypoints=${TR.partner[0]},${TR.partner[1]}`:''}&travelmode=driving`:'';
 const estKm=pts.length>1?pts.slice(1).reduce((a,p,i)=>a+tKm(pts[i],p),0)*1.35:0;
 const sub=[v.k==='food'?CUN[v.cu]:KN[v.k],v.k==='food'?prTxt(v)+'/người':'',v.r?`★ ${String(v.r).replace('.',',')} · ${fmt(v.rc)} đánh giá`:''].filter(Boolean).join(' · ');
 let h=`<div class="tripbox"><section class="jc"><header class="jc-hd"><small>${TR.journey?'Đang đi tới':'Điểm đến đã chọn'}</small><h3>${esc(v.n)}</h3><p>${esc(sub)}</p></header>`;
 if(TR.legFrom){
  const lc=i=>R&&R.legs&&R.legs[i]?R.legs[i].color:'';const stp=(c,lab,name,meta,col)=>`<li class="js ${c}"${col?` style="--lc:${col}"`:''}><i></i><div><small>${lab}</small><b>${esc(name)}</b>${meta?`<em>${meta}</em>`:''}</div></li>`;
  const L0=R&&R.legs?R.legs[0]:null,L1=R&&R.legs&&via?R.legs[1]:null;
  h+=`<ol class="jroute">${stp('s','Xuất phát',TR.legFrom===TR.pick?(TR.pickN||'Điểm xuất phát'):(TR.legFromN||'Điểm trước'))}${via?stp('l','Đón người ấy',TR.partnerN||'Nhà người ấy',L0?`${fmtK(L0.km)} km · ${L0.min} phút`:'',lc(0)):''}${stp('d','Điểm đến',v.n,via&&L1?`${fmtK(L1.km)} km · ${L1.min} phút`:(!via&&L0?`${fmtK(L0.km)} km · ${L0.min} phút`:''),lc(via?1:0))}</ol>`;
  const km=R?R.km:estKm,mn=R?R.min:Math.max(2,Math.round(estKm/22*60+2));
  h+=`<div class="jstats"><div><b>${fmtK(km)}</b><span>km${R&&R.real?'':' (ước)'}</span></div><div><b>${mn}</b><span>phút</span></div><div>${NEAR&&NEAR.here?'<b>Tại quán</b><span>chỗ đỗ</span>':`<b>${NEAR?'~'+Math.round(NEAR.top.reduce((a,x)=>a+x.fr,0)):'–'}</b><span>chỗ đỗ trống</span>`}</div></div>`;
  if(!TR.journey)h+=`<button class="jbtn pri" data-trip="go"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Bắt đầu hành trình</button>`;
  else{h+=`<a class="jbtn pri" target="_blank" rel="noopener" href="${gdir}"><svg viewBox="0 0 24 24"><path d="M21.7 11.3 12.7 2.3a1 1 0 0 0-1.4 0l-9 9a1 1 0 0 0 0 1.4l9 9a1 1 0 0 0 1.4 0l9-9a1 1 0 0 0 0-1.4zM14 14.5V12h-4v3H8v-4a1 1 0 0 1 1-1h5V7.5l3.5 3.5z"/></svg>Dẫn đường bằng Google Maps</a>
   <div class="jgrid"><button class="jbtn" data-trip="park">Chỗ đỗ ở quán${NEAR?NEAR.here?' · tại quán':` · ${NEAR.R} m`:''}</button>${via?`<button class="jbtn" data-trip="ppark">Chỗ đỗ nhà người ấy</button>`:''}</div>${via?partnerPark():''}`}
  {const on=JS.cur&&JS.cur.status==='ACTIVE';h+=`<button class="jbtn jsh${on?' on':''}" data-trip="share"><svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>${on?'Đang chia sẻ hành trình · xem':TR.who==='solo'?'Báo người thân':'Chia sẻ hành trình'}</button>`}
 }else h+=`<p class="jnote">Chưa có điểm xuất phát. Mở "Hôm nay Chơi zì" để chọn điểm xuất phát.</p>`;
 const dishes=v.sig&&v.sig.length?v.sig:v.dish||[];
 if(dishes.length||v.note)h+=`<dl class="jinfo">${dishes.length?`<div><dt>${v.sig&&v.sig.length?'Món nổi bật':'Món chủ đạo'}</dt><dd>${esc(dishes.join(', '))}</dd></div>`:''}${v.note?`<div><dt>Ghi chú</dt><dd>${v.chk?'⚠ ':''}${esc(v.note)}</dd></div>`:''}</dl>`;
 h+=`<div class="jlinks"><button data-trip="open">Quay lại vòng quay</button><button data-trip="exit">Thoát hành trình</button></div></section>`;
 h+=`<section class="jnext"><h4>Điểm đến tiếp theo <small>chọn loại để quay</small></h4><div class="jseg" data-name="nextk">${NEXTK.map(([k,t])=>`<button data-nk="${k}" aria-pressed="${TR.nk===k}">${t}</button>`).join('')}</div>`;

 return h+'</section></div>'}
document.addEventListener('click',async e=>{const t=e.target;
 if(t.closest('#tripFab')){openTrip();return}
 if(t.closest('#tripExit')){exitTrip();return}
 if(!t.closest('#trip')&&!t.closest('.tripbox')&&!t.closest('#slotM'))return;
 if(t.closest('#sGo')||(t.closest('#sLever')&&!TR.sets[TR.si]?._shown)){if(TR.sets[TR.si])TR.sets[TR.si]._shown=1;spinView('spin');return}
 if(t.closest('#sLever')){const lv=t.closest('#sLever');if(lv.disabled||!TR.respin){toast('Đã hết lượt quay');return}doRespin();return}
 if(t.closest('#sClose')){if(TR.role==='recv'&&TR.rvPick&&!TR.rvOk){const w=[...document.querySelectorAll('#tCards .tcard:not(.out)')];const S=TR.sets&&TR.sets[TR.si];if(w.length===1&&S&&rvJpTick(S.out[+w[0].dataset.i]))return}closeSlot();if(TR.who==='date'&&TR.role==='recv'){TR.next=null;openTrip();return}if(!TR.cur)setTripMode(false);return}
 const rvn=t.closest('[data-rvn]');if(rvn){if(!TR.cur)return;TR.rk=rvn.dataset.rvn;closeTrip();startNext(rvn.dataset.rvn);return}
 const ot=t.closest('[data-other]');if(ot){const nm=ot.dataset.other,inp=document.querySelector(`.tother[data-xname="${nm}"]`);const on=inp.hidden;inp.hidden=!on;ot.setAttribute('aria-pressed',on);TR.xo[nm]=on;if(on)inp.focus();else{TR.x[nm]='';inp.value=''}return}
 const ch=t.closest('.tchips button');if(ch&&ch.parentElement.dataset.name!=='nextk'){const row=ch.parentElement,nm=row.dataset.name,multi=row.dataset.multi==='1';let v=ch.dataset.v;if(nm==='pmax')v=+v;const prevWho=TR.who;
  if(multi&&v==='_any'){TR[nm]=[];TR[nm+'Any']=!TR[nm+'Any'];if(TR.x)TR.x[nm]='';if(TR.xo)TR.xo[nm]='';reTrip();return}
  if(multi){TR[nm+'Any']=false;const a=TR[nm];const j=a.indexOf(v);j<0?a.push(v):a.splice(j,1)}else{TR[nm]=v;if(nm==='veh'){try{localStorage.setItem('pdp_vehicle',v)}catch(_){}}if(nm==='first'){TR.st=[];TR.sp=[];TR.pmax=0;TR.x={};TR.xo={}}}
  if(nm==='who'&&v!=='solo'){TR.mate=null;TR.mateTok=(TR.mateTok||0)+1}if(nm==='who'&&v!==prevWho){const kp=[TR.pick,TR.pickN,TR.pickSaved];resetPts();[TR.pick,TR.pickN,TR.pickSaved]=kp;if(TR.pick)setTimeout(()=>{drawTripPins();if(window.DATING&&window.DATING.adopt)window.DATING.adopt()},60);TR.role=null;TR.avoidS=[];TR.avoidSX='';TR.sendURL='';TR.preV=null}if(nm==='first'&&TR.role!=='recv'&&TR.preV){TR.preV=null;TR.sendURL=''}if(nm==='first'||nm==='who'||nm==='veh'){const sb=document.querySelector('#trip .tbody'),st=sb?sb.scrollTop:0;$('trip').innerHTML=tripHTML();whoTheme();if(nm==='veh'){const nb=document.querySelector('#trip .tbody');if(nb)nb.scrollTop=st}}else row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',multi?TR[nm].includes(nm==='pmax'?+b.dataset.v:b.dataset.v):String(TR[nm])===b.dataset.v));return}
 const nb=t.closest('[data-n]');if(nb&&t.closest('.tnum')){TR.n=Math.max(1,Math.min(30,TR.n+ +nb.dataset.n));$('trip').innerHTML=tripHTML();return}
 if(t.closest('#tRen')){const n=$('tRenN').value.trim();if(!n){toast('Nhập tên');return}svRename(TR.pick,n);TR.pickN=n;$('trip').innerHTML=tripHTML();drawTripPins();toast('Đã lưu tên: '+n);return}
 const svp=t.closest('[data-svp]');if(svp){const p=svLoad()[+svp.dataset.svp];if(p){TR.pick=p.c;TR.pickN=p.n;TR.pickSaved=false;if(TR.partner){corr(p.c,TR.partner)}$('trip').innerHTML=tripHTML();drawTripPins();map.panTo(p.c);toast('Đã chọn: '+p.n);toPartnerSec()}return}
 const svx=t.closest('[data-svx]');if(svx){const p=svLoad()[+svx.dataset.svx];if(p){svDel(p.c);$('trip').innerHTML=tripHTML();toast('Đã xoá: '+p.n)}return}
 if(t.closest('#tClose')){closeTrip();if(!TR.cur)setTripMode(false);afterTripClose();return}
 if(t.closest('#tGps')){if(!navigator.geolocation){toast('Trình duyệt không cho lấy vị trí');return}toast('Đang lấy vị trí của bạn…');navigator.geolocation.getCurrentPosition(p=>{TR.pick=[p.coords.latitude,p.coords.longitude];TR.pickN='Vị trí của tôi';$('trip').innerHTML=tripHTML();drawTripPins();toPartnerSec()},()=>toast('Không lấy được vị trí. Hãy chọn trên bản đồ.'),{enableHighAccuracy:true,timeout:8000});return}
 if(t.closest('#tMap')||t.closest('#tPartner')){const isP=!!t.closest('#tPartner'),RV=TR.role==='recv';closeTrip();toast(isP?(RV?'Chạm vào bản đồ tại chỗ bạn muốn được đón':'Chạm vào bản đồ tại nhà người ấy'):'Chạm vào bản đồ tại điểm xuất phát');
  cancelMapPick();TR.mp=async ev=>{TR.mp=null;const c=[+ev.latlng.lat.toFixed(5),+ev.latlng.lng.toFixed(5)];if(isP){TR.partner=c;TR.partnerN=RV?'Điểm chọn trên bản đồ':'Nhà người ấy';rvB();if(TR.pick){corr(TR.pick,c)}}else{TR.pick=c;TR.pickN='Điểm chọn trên bản đồ';if(TR.partner){corr(c,TR.partner)}}drawTripPins();openTrip();if(!isP)toPartnerSec()};map.once('click',TR.mp);return}
 if(t.closest('#tPartnerX')){TR.noPick=true;TR.partner=null;TR.corridor=null;rvB();$('trip').innerHTML=tripHTML();drawTripPins();return}
 if(t.closest('#tSolo')){const prev=TR.mate?TR.mate.i:-1;let i;do{i=Math.floor(Math.random()*MATES.length)}while(i===prev);TR.mate={i,st:'scan'};const tok=TR.mateTok=(TR.mateTok||0)+1;reTrip();
  setTimeout(()=>{if(TR.mateTok!==tok||!TR.mate)return;TR.mate.st='show';reTrip()},900);return}
 if(t.closest('#tInvite')){const m=TR.mate;if(!m)return;m.st='sent';const tok=TR.mateTok=(TR.mateTok||0)+1;reTrip();toast('Đã gửi lời mời tới '+MATES[m.i].n);setTimeout(()=>mateAnswer(tok),2000);return}
 {const mp=t.closest('[data-mup]');if(mp){lvPreview(mp.dataset.mup);return}if(t.closest('#tMuFind')){muFind();return}const mg=t.closest('[data-mug]');if(mg){TR.muG=TR.muG==='own'&&TR.music!=='u'?'':mg.dataset.mug;reTrip();const sb=document.querySelector('.tmg [aria-selected="true"]');if(sb)sb.scrollIntoView({inline:'center',block:'nearest'});return}
  const mu=t.closest('[data-mu]');if(mu){const v=mu.dataset.mu;if(v==='u'&&!muOwn()){toast('Dán link bài trên SoundCloud trước đã');return}TR.music=v;if(v!=='u')TR.muG='';if(TR.music==='0'&&LV.pv)lvStop();if(TR.sendURL)TR.sendURL='';try{localStorage.setItem('pdp_music',TR.music)}catch(e){console.warn(e)}reTrip();return}}
 {const pb=t.closest('[data-pby]');if(pb){const v=pb.dataset.pby==='me'?'me':'recv';if(v!==TR.pickBy){TR.pickBy=v;TR.sendURL='';try{localStorage.setItem('pdp_pickby',v)}catch(_){}reTrip()}return}}
 if(t.closest('#tPvRe')){TR.preV=null;TR.sendURL='';reTrip();setTimeout(()=>{const b=$('tSpin');b&&b.click()},60);return}
 if(t.closest('#tPvNo')){TR.preSkip=true;reTrip();return}
 if(t.closest('#tPvOk')){if(TR.needB&&!TR.partner&&!TR.noPick){toast('Chọn chỗ đón bạn trước đã nhé (bước 1)');const s=$('rvS1');if(s)s.scrollIntoView({block:'center',behavior:'smooth'});return}
  const v=pvFind()||{n:TR.preV.n,c:TR.preV.c.slice(),k:TR.first||'food'};chooseVenue(v);if(rvDone())rvConfirm();return}
 if(t.closest('#tRvThink')){const tk=TR.rvTk||0;if(tk<RV_TK.length){TR.rvTk=tk+1;const b=$('tRvThink'),sp=b&&b.querySelector('.ivtk');if(sp){sp.classList.remove('sw');void sp.offsetWidth;sp.textContent=RV_TK[tk];sp.classList.add('sw')}return}closeTrip();toast('Không sao, cứ suy nghĩ thêm nhé ♡ Mở lại link này lúc nào cũng được.');return}
 if(t.closest('#rvAskGo')){toast('Chọn chỗ đón bạn trước đã nhé');const s=$('rvS1');if(s)s.scrollIntoView({block:'center',behavior:'smooth'});return}
 if(t.closest('[data-rvpick]')){if(TR.needB&&!TR.partner&&!TR.noPick){toast('Chọn chỗ đón bạn trước đã nhé');const s=$('rvS1');if(s)s.scrollIntoView({block:'center',behavior:'smooth'});return}TR.rvPick=true;TR.rvSel=null;TR.rvQ='';reTrip();return}
 if(t.closest('#tRvPickBack')){TR.rvPick=false;reTrip();return}
 if(t.closest('#rvAll')){TR.rvAll=!TR.rvAll;rvLRe();rvMapDraw();return}
 if(t.closest('#rvMapX')){e.stopPropagation();TR.rvBig=!TR.rvBig;const m=$('rvMap'),b=$('rvMapX');if(m)m.classList.toggle('big',TR.rvBig);if(b){b.textContent=TR.rvBig?'Thu nhỏ':'Phóng to';b.setAttribute('aria-label',TR.rvBig?'Thu nhỏ bản đồ':'Phóng to bản đồ')}setTimeout(()=>{if(RVM){RVM.invalidateSize();rvMapDraw()}},280);return}
 if(t.closest('.ivf summary')){setTimeout(()=>{const d=document.querySelector('.ivf');TR.rvF=!!(d&&d.open)},0)}
 {const rs=t.closest('[data-rvsel]');if(rs){rvSelect(+rs.dataset.rvsel);return}}
 if(t.closest('#tRvPickOk')){const v=TR.rvSel;if(!v){toast('Chạm chọn một quán trong danh sách trước nhé');return}TR.rvPick=false;TR.preSkip=true;chooseVenue(v);reTrip();return}
 if(t.closest('#tSend')){if(LV.pv)lvStop();if(TR.music==='u'&&!muOwn()){toast('Link nhạc của bạn chưa dùng được – sửa link hoặc chọn nhạc khác');return}if(!TR.pick){toast('Chọn điểm xuất phát (A) trước đã');return}if(TR.pickBy==='me'&&!TR.preV){toast('Quay chọn quán trước đã');return}
  toast('Đang tạo link thư mời…');TR.sendURL=await shortLink(hqLink());if(!TR.partner)setTimeout(()=>toast('Chưa có nhà người ấy – người ấy sẽ tự chọn khi mở thư'),1600);reTrip();const h=$('tHq');if(h)h.scrollIntoView({block:'center',behavior:'smooth'});hqShare(TR.sendURL);return}
 if(t.closest('#tHqC')){const u=TR.sendURL;try{await navigator.clipboard.writeText(u);toast('Đã sao chép thư mời')}catch(_){const i=$('tHqU');if(i){const d=i.closest('details');if(d)d.open=true;i.select();document.execCommand&&document.execCommand('copy');toast('Đã chọn link, sao chép giúp mình nhé')}}return}
 if(t.closest('#tHqS')){const u=TR.sendURL;if(navigator.share){try{await navigator.share({title:HQ_TT,url:u})}catch(e){console.warn(e)}}else hqShare(u);return}
 if(t.closest('#tHqX')){TR.role=null;TR.preV=null;TR.preSkip=false;TR.rvOk=false;TR.rvK=null;TR.cuS=[];TR.cu=[];TR.needB=false;TR.noPick=false;TR.avoidS=[];TR.avoidSX='';try{history.replaceState(null,'',location.href.split('#')[0])}catch(_){}resetPts();$('trip').innerHTML=tripHTML();whoTheme();return}
 if(t.closest('#tRvOk')){rvConfirm();return}
 if(t.closest('#tRvIcs')){CAL.open(TR.rvK||rvMakeK());return}
 if(t.closest('#tRvBack')){TR.rvOk=false;reTrip();return}
 if(t.closest('#tRvGcal')){const i=$('tRvMail'),m=i?i.value.trim():'';if(m&&!okMail(m)){toast('Gmail chưa đúng, xem lại giúp mình nhé');i.focus();return}TR.rvMail=m;const K=TR.rvK||rvMakeK();
  window.open(CAL.gcal(K,TR.inviterMail),'_blank','noopener');
  if(window.PDP_API&&m)rvApi({action:'hen_ok',k:K,r_email:m}).then(r=>toast(r&&r.ok?'Đã hẹn: mình sẽ gửi mail nhắc trước 12 tiếng':'Chưa gửi được mail nhắc, lịch Google vẫn nhắc bạn'));else toast('Bấm Lưu trên Google Lịch là xong');return}
 if(t.closest('#tRvSelf')){TR.noPick=true;TR.partner=null;TR.corridor=null;rvB();reTrip();drawTripPins();return}
 if(t.closest('#tRvRe')){TR.needB=true;TR.noPick=false;TR.partner=null;TR.corridor=null;rvB();reTrip();drawTripPins();return}
 if(t.closest('#tRvGps')){if(!navigator.geolocation){toast('Máy chưa cho lấy vị trí – chạm chọn trên bản đồ nhé');return}toast('Đang tìm chỗ bạn đứng…');navigator.geolocation.getCurrentPosition(async p=>{TR.partner=[+p.coords.latitude.toFixed(5),+p.coords.longitude.toFixed(5)];TR.partnerN='Vị trí của tôi';TR.noPick=false;rvB();reTrip();drawTripPins();if(TR.pick){corr(TR.pick,TR.partner)}},()=>toast('Không lấy được vị trí – chạm chọn trên bản đồ nhé'),{enableHighAccuracy:true,timeout:8000});return}
 if(t.closest('#tSpin')){
  if(TR.role==='recv'&&TR.needB&&!TR.partner&&!TR.noPick){toast('Chọn chỗ đón bạn trước đã nhé (bước 1)');const s=$('rvS1');if(s){s.classList.remove('rvwarn');void s.offsetWidth;s.classList.add('rvwarn');s.scrollIntoView({block:'center',behavior:'smooth'})}return}
  if(!TR.pick){toast('Chọn điểm xuất phát trước đã');const ts=document.querySelector('#trip .tsel');if(ts){ts.classList.add('terr');ts.textContent='Chưa chọn điểm xuất phát – hãy chọn trước';ts.scrollIntoView({block:'center',behavior:'smooth'})}return}if(TR.partner&&!TR.corridor){corr(TR.pick,TR.partner)}
  TR.prevUse=!!(TR.planUsed&&TR.prevShown&&TR.prevShown.length&&TR.prevPick&&TR.pick&&dist(TR.prevPick,TR.pick)<=300);if(!TR.prevUse){const p=lpLoad();if(p&&p.shown&&p.shown.length&&p.shownPick&&TR.pick&&dist(p.shownPick,TR.pick)<=300){TR.prevShown=p.shown;TR.prevUse=true}}
  TR.next=null;lpStore('confirm');TR.pool=null;TR.sets=[];buildPool();const r=pick3();if(!r.out.length){toast('Không tìm được nơi nào phù hợp. Thử nới bán kính hoặc bỏ bớt tiêu chí.');return}
  TR.sets=[r];TR.si=0;TR.respin=2;lpStore('spin');closeTrip();spinView('idle');return}
 if(t.closest('#tAgain')){doRespin();return}
 const sn=t.closest('[data-set]');if(sn){TR.si=+sn.dataset.set;spinView('show');return}
 if(t.closest('#tPlanX')){try{localStorage.removeItem(LPK)}catch(_){}TR.planUsed=false;TR.prevShown=[];$('trip').innerHTML=tripHTML();toast('Đã xoá kế hoạch gần nhất');return}
 if(t.closest('#tPlan')){lpApply();return}
 if(t.closest('#tPlanGo')){const p=lpLoad();lpApply();const v=VEN.find(x=>x.n===p.dest.n)||{n:p.dest.n,c:p.dest.c,k:'food',dish:[],sp:[]};chooseVenue(v);return}
 if(t.closest('#tPrev')){TR.si=TR.si?0:TR.sets.length-1;spinView('show');return}
 if(t.closest('#tEdit')){closeSlot();openTrip();return}
 if(t.closest('#tOne')){const cs=[...document.querySelectorAll('#tCards .tcard')];if(cs.filter(c=>!c.classList.contains('out')).length<=1)return;const keep=Math.floor(Math.random()*cs.length);cs.forEach((c,i)=>{if(i!==keep)c.classList.add('out')});cs[keep].classList.add('win');toast('Chốt: '+TR.sets[TR.si].out[keep].n);return}
 const rl=t.closest('#slotM .slotc:not([data-state="spinning"]):not([data-state="idle"]) .reel');if(rl){const i=[...rl.parentNode.children].indexOf(rl);const b=$('slotM').querySelector('.tgo[data-go="'+i+'"]');if(b){b.click();return}}
 const go=t.closest('[data-go]');if(go&&t.closest('#slotM')){closeSlot();const v=TR.sets[TR.si].out[+go.dataset.go];if(TR.next){const f=TR.next.from;TR.next=null;TR.nk=null;chooseVenue(v,f)}else chooseVenue(v);return}
 if(t.closest('[data-trip="exit"]')){exitTrip();return}
 const jg=t.closest('.tripbox [data-go]');if(jg){const[a,b,z]=jg.dataset.go.split(',').map(Number);map.flyTo([a,b],z||18,{duration:.6});return}
 if(t.closest('[data-trip="go"]')){startJourney();return}
 if(t.closest('[data-trip="share"]')){jsOpen(JS.cur&&JS.cur.status==='ACTIVE'?null:jsInfoTrip());return}
 if(t.closest('[data-trip="ppark"]')){if(TR.partner)flyB(L.latLng(TR.partner).toBounds((TR.ppk?.R||150)*2.3));return}
 if(t.closest('[data-trip="park"]')){const d=DEST[DESTI];if(d&&NEAR)flyB(L.latLng(d.c).toBounds(NEAR.R*2.3));return}
 if(t.closest('[data-trip="open"]')){TR.legFrom=TR.pick;if(TR.sets.length)spinView('show');else openTrip();return}
 const nk=t.closest('[data-nk]');if(nk){TR.nk=nk.dataset.nk;startNext(TR.nk);return}
 const nx=t.closest('[data-next]');if(nx){const v=VEN.find(x=>x.n===nx.dataset.next);if(v){const from=TR.cur.c;TR.nk=null;chooseVenue(v,from)}return}
});
document.addEventListener('input',e=>{if(e.target.id==='rvQ'){TR.rvQ=e.target.value;TR.rvL=rvList();rvLRe();rvMapDraw();return}if(e.target.matches('.tother'))TR.x[e.target.dataset.xname]=e.target.value;if(e.target.matches('.tsearch input'))geoSuggest(e.target);if(e.target.id==='tRad'){TR.rad=+e.target.value;$('tRadV').textContent=String(TR.rad).replace('.',',')+' km'}});
/* lớp hiển thị các quán top 80% */
const VCOL={food:'#e65100',cafe:'#8d5524',fun:'#6a1b9a',hotel:'#00838f',park:'#2e7d32',cinema:'#ad1457'};
const VENL=L.layerGroup();VEN.forEach(v=>L.circleMarker(v.c,{radius:4.5,color:'#fff',weight:1.5,fillColor:VCOL[v.k],fillOpacity:.95}).bindTooltip(`<b>${esc(v.n)}</b><br>${v.r?`★ ${String(v.r).replace('.',',')} (${fmt(v.rc)} đánh giá) · `:''}${esc(v.k==='food'?CUN[v.cu]+' · '+prTxt(v):KN[v.k])}${v.sig&&v.sig.length?'<br>Món nổi bật: '+esc(v.sig.join(', ')):''}`,{direction:'top',className:'htip'}).on('click',()=>{TR.nk=null;chooseVenue(v,TR.pick)}).addTo(VENL));
const venSync=()=>{const on=!window.TRIPMODE&&!document.body.classList.contains('dating')&&map.getZoom()>=(isMobile()?16:15);on?VENL.addTo(map):VENL.remove()};map.on('zoomend',venSync);venSync();

/* ---- tìm địa chỉ bất kỳ (như Google Maps) ---- */
const vnorm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
let geoT=null,geoSeq=0;
const OLC_A='23456789CFGHJMPQRVWX',OLC_R=[20,1,.05,.0025,.000125];
function olcDecode(code){code=code.replace('+','').toUpperCase();let la=-90,ln=-180,sl=0,sn=0;
 for(let i=0;i<5&&2*i+1<code.length;i++){const a=OLC_A.indexOf(code[2*i]),b=OLC_A.indexOf(code[2*i+1]);if(a<0||b<0)return null;la+=a*OLC_R[i];ln+=b*OLC_R[i];sl=sn=OLC_R[i]}
 if(code.length>10){const g=OLC_A.indexOf(code[10]);if(g<0)return null;sl=OLC_R[4]/5;sn=OLC_R[4]/4;la+=Math.floor(g/4)*sl;ln+=(g%4)*sn}
 return[la+sl/2,ln+sn/2]}
function olcRecover(short,ref){const s=short.toUpperCase(),sep=s.indexOf('+');if(sep<0)return null;if(sep>=8)return olcDecode(s);
 const pad=8-sep,res=Math.pow(20,2-pad/2),half=res/2;let la=ref[0]+90,ln=ref[1]+180,pre='';
 for(let i=0;pre.length<pad;i++){const a=Math.floor(la/OLC_R[i]),b=Math.floor(ln/OLC_R[i]);la-=a*OLC_R[i];ln-=b*OLC_R[i];pre+=OLC_A[a]+OLC_A[b]}
 const c=olcDecode(pre.slice(0,pad)+s);if(!c)return null;let[x,y]=c;
 if(ref[0]+half<x&&x-res>=-90)x-=res;else if(ref[0]-half>x&&x+res<=90)x+=res;
 if(ref[1]+half<y)y-=res;else if(ref[1]-half>y)y+=res;return[x,y]}
const GKEY=(window.GMAPS_KEY||'').trim();
const TN_BOX=[21.30,105.40,22.80,106.30];
const inTN=c=>c[0]>=TN_BOX[0]&&c[0]<=TN_BOX[2]&&c[1]>=TN_BOX[1]&&c[1]<=TN_BOX[3];
function parseCoord(q){let m=q.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||q.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||q.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/)||q.match(/^\s*(-?\d{1,2}\.\d{3,})\s*[, ]\s*(-?\d{2,3}\.\d{3,})\s*$/);
 return m?[+m[1],+m[2]]:null}
async function geoGoogle(q){if(!GKEY)return[];try{const r=await fetch('https://places.googleapis.com/v1/places:autocomplete',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':GKEY},
 body:JSON.stringify({input:q,languageCode:'vi',regionCode:'vn',locationRestriction:{rectangle:{low:{latitude:TN_BOX[0],longitude:TN_BOX[1]},high:{latitude:TN_BOX[2],longitude:TN_BOX[3]}}}})});const j=await r.json();
 return (j.suggestions||[]).filter(x=>x.placePrediction).map(x=>{const p=x.placePrediction;return{n:p.structuredFormat?.mainText?.text||p.text.text,s:p.structuredFormat?.secondaryText?.text||'',pid:p.placeId,g:1}})}catch(_){return[]}}
async function gPlaceLoc(pid){try{const r=await fetch(`https://places.googleapis.com/v1/places/${pid}`,{headers:{'X-Goog-Api-Key':GKEY,'X-Goog-FieldMask':'location'}});const j=await r.json();return j.location?[j.location.latitude,j.location.longitude]:null}catch(_){return null}}
async function geoRemote(q){const sl=q.match(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)\/[A-Za-z0-9_\-?=&.%]+/);
 if(sl){const first=q.split(/\n/).map(x=>x.trim()).filter(x=>x&&!/^https?:/.test(x))[0];const RES=(window.GLINK_RESOLVER||'').trim();
  if(RES){try{const c=new AbortController();setTimeout(()=>c.abort(),12000);const j=await (await fetch(RES+'?u='+encodeURIComponent(sl[0]),{signal:c.signal})).json();
   let cc=j.lat?[+j.lat,+j.lng]:parseCoord(j.url||'');let nm=(String(j.url||'').match(/\/place\/([^/@]+)/)||[])[1];try{nm=nm&&decodeURIComponent(nm.replace(/\+/g,' '))}catch(_){}
   if(cc)return[{n:first||nm||j.name||'Địa điểm từ link Google Maps',s:'Từ link chia sẻ Google Maps',c:cc}]}catch(_){}}
  return[{n:'Chưa đọc được link chia sẻ này',s:'Mở link trên trình duyệt rồi copy địa chỉ trang Google Maps (dạng google.com/maps/place/…) dán lại vào đây',c:null,bad:1}]}
 const pm=q.match(/(?:^|\s)([23456789CFGHJMPQRVWX]{2,8}\+[23456789CFGHJMPQRVWX]{2,3})(?=\s|,|$)/i);
 if(pm){const ref=/b[aắ]c k[aạ]n|ba b[eể]|ch[oợ] [đd][oồ]n|ng[aâ]n s[oơ]n|p[aá]c n[aặ]m|na r[iì]|b[aạ]ch th[oô]ng|ch[oợ] m[oớ]i/i.test(q)?[22.15,105.83]:[21.59,105.83];const c=olcRecover(pm[1],ref);
  if(c)return[{n:'Mã vị trí '+pm[1].toUpperCase(),s:(q.replace(pm[1],'').replace(/^[\s,]+/,'')||'Từ Google Maps')+' · sai số ≤ 14 m',c}]}
 if(/google\.[a-z.]+\/maps\/search\//.test(q)&&!/!3d-?\d/.test(q)){let sq=(q.match(/\/maps\/search\/([^/@?]+)/)||[])[1]||'';try{sq=decodeURIComponent(sq.replace(/\+/g,' '))}catch(_){}
  const warn={n:'Link này là trang tìm kiếm, chưa có vị trí địa điểm',s:'Trong Google Maps, chạm vào tên "'+sq+'" để mở trang địa điểm (link đổi thành …/maps/place/…), rồi copy lại link dán vào đây',c:null,bad:1};
  const more=sq?await geoRemote(sq):[];return[warn,...more.filter(x=>x.c)]}
 const pc=parseCoord(q);let pn=(q.match(/\/place\/([^/@]+)/)||[])[1];try{pn=pn&&decodeURIComponent(pn.replace(/\+/g,' '))}catch(_){}
 if(pc)return[{n:pn||'Vị trí từ link đã dán',s:pc.map(x=>x.toFixed(5)).join(', '),c:pc}];
 const g=await geoGoogle(q);if(g.length)return g;const out=[];
 try{const r=await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=21.59&lon=105.83&limit=10&lang=default&bbox=${TN_BOX[1]},${TN_BOX[0]},${TN_BOX[3]},${TN_BOX[2]}`);const j=await r.json();
  j.features.forEach(f=>{const p=f.properties,c=f.geometry.coordinates;if(p.state&&!/th[aá]i nguy[eê]n/i.test(p.state))return;const sub=[p.housenumber&&p.street?p.housenumber+' '+p.street:p.street,p.district,p.city||p.county,p.state].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i&&x!==p.name).join(', ');out.push({n:p.name||sub,s:sub,c:[c[1],c[0]]})})}catch(_){}
 if(out.length<2){try{const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=vn&accept-language=vi&bounded=1&viewbox=${TN_BOX[1]},${TN_BOX[2]},${TN_BOX[3]},${TN_BOX[0]}&q=${encodeURIComponent(q)}`);const j=await r.json();
  j.forEach(x=>{if(!/Thái Nguyên/.test(x.display_name))return;const parts=x.display_name.split(', ');out.push({n:parts[0],s:parts.slice(1,4).join(', '),c:[+x.lat,+x.lon]})})}catch(_){}}
 return out.filter(x=>inTN(x.c))}
function geoSuggest(inp){const q=inp.value.trim(),box=inp.nextElementSibling;clearTimeout(geoT);if(q.length<2){box.hidden=true;return}
 const nq=vnorm(q);const seen=new Set();const loc=[...svLoad().map(p=>({n:p.n,s:'Đã lưu'+(p.s?' · '+p.s:''),c:p.c,local:1,sv:1})),...PLACES_EXTRA.map(p=>({...p,local:1})),...DEST.map(d=>({n:d.n,s:CATS[d.cat]?.[0]||'',c:d.c,local:1})),...VEN.map(v=>({n:v.n,s:KN[v.k],c:v.c,local:1}))].filter(x=>{if(seen.has(x.n)||!vnorm(x.n).includes(nq))return false;seen.add(x.n);return true}).slice(0,5);
 const draw=(rem,busy)=>{const all=[...loc,...rem.filter(r=>!seen.has(r.n))];box.hidden=false;box.innerHTML=all.map((x,i)=>`<button type="button" data-gi="${i}"><b>${esc(x.n)}</b><span>${esc(x.s||'')}</span></button>`).join('')+(busy?'<div class="tsm">Đang tìm thêm địa chỉ…</div>':(all.length?'':'<div class="tsm">Không tìm thấy trong tỉnh Thái Nguyên.</div>')+(GKEY||/https?:\/\//.test(q)?'':`<div class="tsm">Không thấy? <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(q+' Thái Nguyên')}">Tìm "${esc(q)}" trên Google Maps</a>, chạm vào đúng địa điểm, đợi trang địa điểm mở ra rồi copy link (hoặc mã vị trí dạng HRVH+QF) dán vào ô này.</div>`));box._list=all};
 const isLink=/https?:\/\/|[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2}/i.test(q);
 draw([],true);const my=++geoSeq;geoT=setTimeout(async()=>{const rem=await geoRemote(q);if(my!==geoSeq)return;
  if(isLink&&rem.length===1&&rem[0].c){box.hidden=true;pickGeo(inp,rem[0]);return}
  draw(rem,false)},isLink?0:380)}
async function pickGeo(inp,x){inp.value=x.n;svAdd(x);if(inp.dataset.for!=='partner')TR.pickSaved=!x.local;else TR.partnerSaved=!x.local;
 if(inp.dataset.for==='partner'){TR.partner=x.c;TR.partnerN=x.n;rvB();if(TR.pick){corr(TR.pick,x.c)}}
 else{TR.pick=x.c;TR.pickN=x.n;if(TR.partner){corr(x.c,TR.partner)}}
 $('trip').innerHTML=tripHTML();drawTripPins();map.panTo(x.c);toast(x.local?'Đã chọn: '+x.n:'Đã chọn và lưu lại: '+x.n);if(inp.dataset.for!=='partner')toPartnerSec()}
document.addEventListener('click',async e=>{const b=e.target.closest('.tsug [data-gi]');if(!b)return;const box=b.parentElement,inp=box.previousElementSibling,x=box._list[+b.dataset.gi];if(x.bad)return;box.hidden=true;if(x.pid&&!x.c){x.c=await gPlaceLoc(x.pid);if(!x.c){toast('Không lấy được vị trí địa điểm này');return}}
 pickGeo(inp,x)});
window.TRIP={TR,buildPool,pick3};
/* cầu nối cho chế độ Hẹn hò: dùng lại bản đồ, định tuyến, mô hình chỗ đỗ, dữ liệu quán – không nhân bản logic */
window.PDP=Object.assign(window.PDP||{},{map,D,VEN,LOTS,SL,P,DEST,CATS,stat,usable,occAt,dist,KX,KY,osrm,osrmM,geoRemote,parseCoord,setView,setT,setBase,
 getView:()=>VIEW,getT:()=>T,getDay:()=>DAY,setDay:d=>{DAY=d;$('day').value=d;setT(T)},getBase:()=>BK,DAYN,hm,RUSH,openPanel,closePanel,head,fly,flyB,toast,esc,fmt,isMobile,
 grp,hitL,VENL,TRIPL,FUEL_PRICE,openTrip,exitTrip,closeTrip,closeSlot,setTripMode,TR,gmap,KCAT});

/* ---------- Chia sẻ hành trình cho người thân ----------
   Link xem: track.html#k=<id>.<khoá>  (có máy chủ – vị trí cập nhật liên tục)
             track.html#j=<dữ liệu>    (không có máy chủ – ảnh chụp hành trình + vị trí lúc gửi)
   Không gửi vị trí điểm xuất phát (thường là nhà) trừ khi người dùng bật; khi tắt, cắt bỏ 300 m đầu đường đi. */
const SH_API='/*INVITE_API*/';
const JS={K:'pdp_jshare',KC:'pdp_jshare_cur',cfg:null,info:null,cur:null,watch:null,last:null,lastPush:0,busy:false,near:false,wl:null,err:0};
function jsCfg(){if(!JS.cfg){try{JS.cfg=JSON.parse(localStorage.getItem(JS.K)||'{}')}catch(_){JS.cfg={}}JS.cfg=Object.assign({name:'',start:false,pos:true,live:true,back:''},JS.cfg)}return JS.cfg}
function jsSaveCfg(){try{localStorage.setItem(JS.K,JSON.stringify(Object.assign({},JS.cfg,{back:''})))}catch(_){}}
function jsSaveCur(){try{JS.cur?localStorage.setItem(JS.KC,JSON.stringify(JS.cur)):localStorage.removeItem(JS.KC)}catch(_){}}
try{JS.cur=JSON.parse(localStorage.getItem(JS.KC)||'null');if(JS.cur&&(JS.cur.exp<Date.now()||JS.cur.status!=='ACTIVE'))JS.cur=null}catch(_){JS.cur=null}
const jsB64=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const jsHM=ms=>{const d=new Date(ms);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const jsR5=c=>[+(+c[0]).toFixed(5),+(+c[1]).toFixed(5)];
async function jsApi(b){const r=await fetch(SH_API,{method:'POST',body:JSON.stringify(b)});if(!r.ok)throw new Error('http '+r.status);return r.json()}
/* rút gọn đường đi còn ≤ 90 điểm; nếu giấu điểm xuất phát thì bỏ đoạn trong 300 m đầu */
function jsGeom(g,from,hide){if(!g||g.length<2)return[];let a=g.map(p=>Array.isArray(p)?p:[p.lat,p.lng]);
 if(hide&&from){const i=a.findIndex(p=>dist(p,from)>300);a=i<0?[]:a.slice(i)}
 if(a.length>90){const st=(a.length-1)/89,o=[];for(let i=0;i<90;i++)o.push(a[Math.round(i*st)]);a=o}return a.map(jsR5)}
function jsInfoTrip(){const v=TR.cur;if(!v||!TR.legFrom)return null;const R=TR.route;const pts=jPts();const via=pts.length===3;
 const km=R?R.km:pts.slice(1).reduce((a,p,i)=>a+tKm(pts[i],p),0)*1.35,min=R?R.min:Math.max(2,Math.round(km/22*60+2));
 return{who:TR.who,from:{n:TR.legFrom===TR.pick?(TR.pickN||'Điểm xuất phát'):(TR.legFromN||'Điểm trước'),c:TR.legFrom},via:via?{n:'Đón người đi cùng'}:null,
  to:{n:v.n,c:v.c,sub:v.k==='food'?CUN[v.cu]:KN[v.k]},g:R?R.g:[TR.legFrom,v.c],km,min}}
function jsOpen(info){info=info||jsInfoTrip();if(!info&&!JS.cur){toast('Chọn điểm đến trước đã');return}if(info)JS.info=info;jsCfg();
 let m=$('jsM');if(!m){m=document.createElement('div');m.id='jsM';m.className='jsm';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Chia sẻ hành trình');document.body.appendChild(m);
  m.addEventListener('click',jsClick);m.addEventListener('input',e=>{const t=e.target;if(t.id==='jsName')JS.cfg.name=t.value.slice(0,30);if(t.id==='jsBack')JS.cfg.back=t.value})
  m.addEventListener('change',e=>{const t=e.target;if(t.dataset.k){JS.cfg[t.dataset.k]=t.checked;jsSaveCfg();jsDraw()}})}
 jsDraw();m.classList.add('on');document.body.classList.add('json')}
function jsClose(){$('jsM')?.classList.remove('on');document.body.classList.remove('json')}
function jsAgo(t){const s=Math.max(0,Math.round((Date.now()-t)/1000));return s<60?s+' giây trước':Math.round(s/60)+' phút trước'}
function jsDraw(){const m=$('jsM');if(!m)return;const c=jsCfg(),I=JS.info,cur=JS.cur;const K=x=>x.toFixed(1).replace('.',',');
 const tog=(k,t,s,dis)=>`<label class="jstg${dis?' dis':''}"><input type="checkbox" data-k="${k}"${c[k]&&!dis?' checked':''}${dis?' disabled':''}><span><b>${t}</b><small>${s}</small></span><i></i></label>`;
 let h=`<div class="jsc"><div class="jshd"><span class="jsic">📍</span><div><h3>Chia sẻ hành trình</h3><p>Gửi cho người thân để họ biết bạn đang đi đâu</p></div><button class="jsx" data-js="x" aria-label="Đóng">✕</button></div><div class="jsbd">`;
 if(cur){const live=!!cur.owner;
  h+=`<div class="jsok">${cur.status==='ACTIVE'?(live?'🟢 Đang chia sẻ vị trí trực tiếp':'✅ Đã tạo link hành trình'):cur.status==='ARRIVED'?'✅ Đã báo tới nơi an toàn':'Đã dừng chia sẻ'}</div>
  <div class="jsrt"><b>${esc(cur.to)}</b><small>Xuất phát ${jsHM(cur.dep)} · dự kiến tới ${jsHM(cur.eta)}${cur.back?` · về ${esc(cur.back)}`:''}</small></div>`;
  if(live&&cur.status==='ACTIVE')h+=`<div class="jsst">${JS.watch!=null?`${JS.last&&JS.last.home?'<b>Chưa gửi vị trí</b> – bạn còn gần điểm xuất phát (giấu để không lộ nhà), sẽ gửi khi đã đi xa hơn 300 m':`Vị trí gửi lần cuối: <b>${JS.last?jsAgo(JS.last.t):'đang lấy vị trí…'}</b>`}`:'<b>Đang tạm dừng gửi vị trí</b> – bấm “Tiếp tục gửi vị trí”'}${JS.near?'<br>📍 Có vẻ bạn đã tới nơi – bấm “Đã tới nơi an toàn”.':''}</div>`;
  h+=`<div class="jsurl" id="jsUrl">${esc(cur.url)}</div><div class="jsrow"><button class="jsbtn" data-js="send">Gửi lại link</button><button class="jsbtn" data-js="copy">Sao chép link</button></div>`;
  if(cur.status==='ACTIVE'){if(live&&JS.watch==null)h+=`<button class="jsbtn pri" data-js="resume">Tiếp tục gửi vị trí</button>`;
   h+=`<button class="jsbtn pri" data-js="arrived">✓ Đã tới nơi an toàn</button><button class="jsbtn ghost" data-js="stop">Dừng chia sẻ</button>`}
  else h+=`<button class="jsbtn ghost" data-js="new">Chia sẻ hành trình khác</button>`;
  h+=`<p class="jsnote">${live?'Người thân mở link thấy đường đi, điểm đến và chấm vị trí của bạn (cập nhật khoảng 30 giây/lần). Hãy giữ trang này mở – khi tắt màn hình hoặc chuyển ứng dụng, trình duyệt có thể ngừng gửi vị trí. Tự dừng sau 12 giờ.':'Link chỉ chứa hành trình và vị trí lúc bấm gửi, không cập nhật liên tục. Khi tới nơi, bấm “Đã tới nơi an toàn” để nhắn lại cho người thân.'}</p>`}
 else if(I){const dep=Date.now(),eta=dep+I.min*60e3;
  h+=`<div class="jsrt"><b>${esc(I.from.n)} → ${esc(I.to.n)}</b><small>${K(I.km)} km · khoảng ${I.min} phút · tới nơi khoảng ${jsHM(eta)}</small></div>
  <label class="jsf"><span>Tên của bạn <small>(người thân thấy)</small></span><input id="jsName" maxlength="30" placeholder="VD: Kniu" value="${esc(c.name)}"></label>
  <label class="jsf"><span>Dự kiến về lúc <small>(không bắt buộc)</small></span><input id="jsBack" type="time" value="${esc(c.back)}"></label>
  ${tog('live','Cập nhật vị trí liên tục',SH_API?'Người thân thấy bạn đang ở đâu trên đường, tới khi bạn bấm “Đã tới nơi”':'Cần bật máy chủ chia sẻ của trang – hiện chỉ gửi được vị trí lúc bấm gửi',!SH_API)}
  ${tog('pos','Kèm vị trí hiện tại','Lấy vị trí GPS của bạn lúc gửi')}
  ${tog('start','Hiện điểm xuất phát trên bản đồ','Tắt thì chỉ ghi tên “'+I.from.n+'”, và không gửi vị trí khi bạn còn trong 300 m quanh đó')}
  <button class="jsbtn pri" data-js="create"${JS.busy?' disabled':''}>${JS.busy?'Đang tạo link…':'📤 Gửi cho người thân'}</button>
  <p class="jsnote">Bạn chọn người nhận trong Zalo, Messenger, tin nhắn… Ứng dụng không tự gửi. Chỉ ai có link mới xem được.</p>`}
 m.innerHTML=h+'</div></div>';jsBar()}
function jsBar(){let b=$('jsBar');const on=JS.cur&&JS.cur.status==='ACTIVE'&&JS.cur.owner;
 if(!on){b&&b.remove();return}if(!b){b=document.createElement('button');b.id='jsBar';b.type='button';b.className='jsbar';b.onclick=()=>jsOpen(null);document.body.appendChild(b)}
 b.classList.toggle('off',JS.watch==null);b.innerHTML=`<i></i>${JS.watch!=null?'Đang chia sẻ vị trí':'Chia sẻ vị trí đang tạm dừng'}`}
function jsGps(){return new Promise(res=>{if(!navigator.geolocation)return res(null);navigator.geolocation.getCurrentPosition(p=>res({c:jsR5([p.coords.latitude,p.coords.longitude]),acc:Math.round(p.coords.accuracy||0),t:Date.now()}),()=>res(null),{enableHighAccuracy:true,timeout:9000,maximumAge:30000})})}
function jsText(cur){const who=cur.name||'Mình';return `📍 ${who} đang đi tới ${cur.to}, xuất phát lúc ${jsHM(cur.dep)}, dự kiến tới khoảng ${jsHM(cur.eta)}${cur.back?`, về khoảng ${cur.back}`:''}. Xem ${cur.owner?'đường đi và vị trí trực tiếp':'hành trình'}: ${cur.url}`}
async function jsSend(text,url){try{if(navigator.share){await navigator.share({title:'Hành trình của tôi',text});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text);toast('Đã chép tin nhắn – dán gửi cho người thân nhé')}catch(_){toast('Sao chép link ở ô bên trên')}}
async function jsCreate(){const I=JS.info,c=jsCfg();if(!I||JS.busy)return;JS.busy=true;jsDraw();jsSaveCfg();
 let pos=c.pos?await jsGps():null;if(c.pos&&!pos)toast('Không lấy được vị trí – vẫn gửi hành trình');
 const hide=!c.start&&I.from.c?jsR5(I.from.c):null;/* giấu điểm xuất phát → không gửi vị trí khi còn trong 300 m quanh đó */
 if(pos&&hide&&dist(pos.c,hide)<300)pos=null;
 const dep=Date.now(),eta=dep+I.min*60e3;
 const pub={v:1,name:c.name.trim(),who:I.who,from:{n:I.from.n,c:c.start?jsR5(I.from.c):null},via:I.via,to:{n:I.to.n,c:jsR5(I.to.c),sub:I.to.sub||''},
  g:jsGeom(I.g,I.from.c,!c.start),km:+I.km.toFixed(2),min:I.min,dep,eta,back:c.back||''};
 const base=location.href.split('#')[0].replace(/[^/]*$/,'')+'track.html';let cur=null;
 if(SH_API&&c.live){try{const r=await jsApi({action:'trk_create',pub,pos,hours:12});if(!r||!r.ok)throw 0;
   cur={id:r.id,owner:r.owner_token,url:base+'#k='+r.token,exp:r.expires_at,status:'ACTIVE'}}catch(_){toast('Máy chủ chưa phản hồi – gửi link hành trình (không cập nhật liên tục)')}}
 if(!cur)cur={id:'s'+dep,url:base+'#j='+jsB64(Object.assign({},pub,{pos})),exp:dep+12*36e5,status:'ACTIVE'};
 Object.assign(cur,{name:pub.name,to:I.to.n,toC:pub.to.c,dep,eta,back:pub.back,hide});JS.cur=cur;JS.near=false;JS.busy=false;JS.last=pos;jsSaveCur();
 if(cur.owner)jsWatch();jsDraw();jsSend(jsText(cur),cur.url)}
async function jsPush(pos,status){const cur=JS.cur;if(!cur||!cur.owner)return;try{const r=await jsApi({action:'trk_push',owner_token:cur.owner,pos,status});
  if(r&&r.status&&r.status!=='ACTIVE'){cur.status=r.status;jsSaveCur();jsUnwatch()}JS.err=0}catch(_){if(++JS.err===3)toast('Mạng yếu – vị trí chưa gửi được, sẽ thử lại')}}
function jsWatch(){if(!navigator.geolocation||JS.watch!=null)return;
 JS.watch=navigator.geolocation.watchPosition(p=>{const pos={c:jsR5([p.coords.latitude,p.coords.longitude]),acc:Math.round(p.coords.accuracy||0),t:Date.now()};
  const moved=JS.last?dist(JS.last.c,pos.c):1e9,dt=Date.now()-JS.lastPush;
  if(JS.cur&&JS.cur.toC&&dist(pos.c,JS.cur.toC)<80&&!JS.near){JS.near=true;toast('Có vẻ bạn đã tới nơi – nhớ bấm “Đã tới nơi an toàn”')}
  if(JS.cur&&JS.cur.hide&&dist(pos.c,JS.cur.hide)<300){JS.last=Object.assign({},pos,{home:1});if($('jsM')?.classList.contains('on'))jsDraw();return}
  if(dt>=28000||(moved>60&&dt>=8000)){JS.lastPush=Date.now();JS.last=pos;jsPush(pos)}
  if($('jsM')?.classList.contains('on'))jsDraw()},
  e=>{if(e&&e.code===1){toast('Chưa có quyền vị trí – bật quyền vị trí cho trình duyệt rồi bấm “Tiếp tục gửi vị trí”');jsUnwatch();jsDraw()}},{enableHighAccuracy:true,maximumAge:10000,timeout:30000});
 try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>JS.wl=l).catch(()=>{})}catch(_){}
 jsBar()}
function jsUnwatch(){if(JS.watch!=null){navigator.geolocation.clearWatch(JS.watch);JS.watch=null}try{JS.wl&&JS.wl.release()}catch(_){}JS.wl=null;jsBar()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&JS.watch!=null&&JS.cur&&JS.cur.owner&&navigator.wakeLock&&!JS.wl)navigator.wakeLock.request('screen').then(l=>JS.wl=l).catch(()=>{})});
async function jsEnd(status){const cur=JS.cur;if(!cur)return;
 if(cur.owner){let pos=status==='ARRIVED'?(await jsGps())||JS.last:null;if(pos&&(pos.home||(cur.hide&&dist(pos.c,cur.hide)<300)))pos=null;await jsPush(pos,status)}
 cur.status=status;jsUnwatch();jsSaveCur();jsDraw();
 if(status==='ARRIVED'){if(!cur.owner)jsSend(`✅ ${cur.name||'Mình'} đã tới ${cur.to} an toàn rồi nhé (${jsHM(Date.now())}).`);else toast('Đã báo người thân: bạn tới nơi an toàn ✓')}
 else toast('Đã dừng chia sẻ vị trí')}
function jsClick(e){const t=e.target;if(t===$('jsM')){jsClose();return}const b=t.closest('[data-js]');if(!b)return;const a=b.dataset.js;
 if(a==='x')jsClose();else if(a==='create')jsCreate();else if(a==='send')jsSend(jsText(JS.cur),JS.cur.url);
 else if(a==='copy'){navigator.clipboard?.writeText(JS.cur.url).then(()=>toast('Đã chép link'),()=>toast('Giữ ngón tay lên link để chép'))}
 else if(a==='arrived')jsEnd('ARRIVED');else if(a==='stop')jsEnd('STOPPED');else if(a==='resume')jsWatch(),jsDraw();
 else if(a==='new'){JS.cur=null;jsSaveCur();if(!JS.info)JS.info=jsInfoTrip();if(!JS.info){jsClose();toast('Chọn điểm đến trước đã');return}jsDraw()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('jsM')?.classList.contains('on'))jsClose()});
if(JS.cur&&JS.cur.owner)setTimeout(jsBar,0);
window.JSHARE={open:jsOpen,info:jsInfoTrip};
window.addEventListener('hashchange',()=>{if(/^#hq?=/.test(location.hash))hqRead()});setTimeout(hqRead,400);

/* ===== 02/01/2027 (Kniusocute): MÀN CHÀO NGƯỜI NHẬN – RUBY HEART =====
   Viên ruby trái tim 3D vẽ bằng canvas (tự dựng khối nhiều mặt cắt, xoay + nghiêng + đập lub-dub, ánh sáng chạy trên mặt cắt),
   nền đỏ rượu vang với cánh hồng, tim nhỏ, hạt sáng. Bấm "Xem thư mời": tim đập nhanh → tụ năng lượng → nổ thành hạt sáng + pháo hoa
   → hiện thư mời (khoảng 2,8 giây). Nhạc do người gửi chọn (soundtrack tự soạn, phát bằng Web Audio, không dùng file nhạc ngoài).
   Link cũ chưa có nhạc: giữ cách cũ (ngẫu nhiên 1 trong 5 giai điệu hộp nhạc). */
const LV_SONGS=[ // giai điệu hộp nhạc cũ – [nhịp (giây/phách), nốt giai điệu MIDI (0 = nghỉ), hợp âm mỗi 4 phách]
 [.34,[72,76,79,76,74,77,81,77,72,76,79,84,83,79,76,0, 71,74,79,74,72,76,79,76,69,72,76,81,79,77,76,0],[[60,64,67],[62,65,69],[60,64,67],[55,59,62],[55,59,62],[60,64,67],[57,60,64],[53,57,60]]],
 [.3,[76,74,72,74,76,76,76,0,74,74,74,0,76,79,79,0, 76,74,72,74,76,76,76,72,74,74,76,74,72,0,0,0],[[60,64,67],[60,64,67],[55,59,62],[60,64,67],[60,64,67],[60,64,67],[55,59,62],[60,64,67]]],
 [.32,[67,72,74,76,74,72,69,67,65,69,72,74,72,69,67,0, 67,72,76,79,77,76,74,72,71,72,74,76,72,0,0,0],[[60,64,67],[57,60,64],[53,57,60],[55,59,62],[60,64,67],[52,55,59],[53,57,60],[55,59,62]]],
 [.36,[79,0,76,77,79,0,84,83,81,0,77,79,81,0,79,77, 76,0,72,74,76,0,79,77,76,74,72,71,72,0,0,0],[[60,64,67],[60,64,67],[53,57,60],[53,57,60],[57,60,64],[55,59,62],[53,57,60],[60,64,67]]],
 [.28,[72,74,76,79,81,79,76,74,72,74,76,72,69,72,74,0, 74,76,79,81,84,81,79,76,77,76,74,72,74,72,0,0],[[60,64,67],[57,60,64],[60,64,67],[55,59,62],[55,59,62],[57,60,64],[53,57,60],[60,64,67]]]];
/* hợp âm (MIDI) dùng cho soundtrack */
const LVC={C:[48,52,55],Am:[45,48,52],F:[41,45,48],G:[43,47,50],Em:[40,43,47],Dm:[38,41,45],Cmaj7:[48,52,55,59],Fmaj7:[41,45,48,52],Am7:[45,48,52,55],Dm7:[38,41,45,48],Gs:[43,48,50]};
/* soundtrack tự soạn cho web (thuộc dự án, không lời). bt: giây/phách · cl: số phách mỗi hợp âm · arp: nốt rải (chỉ số trong hợp âm, -1 = nghỉ) · mel: giai điệu theo từng hợp âm [phách, nốt, độ dài phách] */
const LV_TRACKS=[
 {id:'p1',g:'piano',n:'Ánh nến',bt:.3,cl:8,prog:['C','Am','F','G','C','Am','Dm','G'],arp:[0,2,3,4,3,2,1,2],ar:'piano',pad:'',
  mel:[[[0,76,4],[4,79,4]],[[0,76,4],[4,72,4]],[[0,77,4],[4,76,4]],[[0,74,4],[4,71,4]],[[0,72,4],[4,76,4]],[[0,81,4],[4,79,4]],[[0,77,4],[4,76,4]],[[0,74,6]]],ld:'piano'},
 {id:'p2',g:'piano',n:'Lời thì thầm',bt:.34,cl:8,prog:['Am','F','C','G','Am','F','C','G'],arp:[0,1,2,4,5,4,2,1],ar:'piano',pad:'',
  mel:[[[0,72,3],[4,76,4]],[[0,77,3],[4,72,4]],[[0,76,3],[4,79,4]],[[0,74,3],[4,71,4]],[[0,76,3],[4,81,4]],[[0,77,3],[4,81,4]],[[0,79,3],[4,76,4]],[[0,74,6]]],ld:'piano'},
 {id:'o1',g:'orch',n:'Vũ điệu hoa hồng',bt:.36,cl:6,prog:['C','G','Am','Em','F','C','Dm','G'],arp:[0,-1,3,4,3,4],ar:'pluck',pad:'str',
  mel:[[[0,76,2],[2,77,2],[4,79,2]],[[0,79,2],[2,77,2],[4,74,2]],[[0,76,2],[2,72,2],[4,76,2]],[[0,79,2],[2,76,2],[4,71,2]],[[0,77,2],[2,76,2],[4,72,2]],[[0,76,2],[2,79,2],[4,84,2]],[[0,81,2],[2,77,2],[4,74,2]],[[0,79,2],[2,77,2],[4,74,2]]],ld:'flute'},
 {id:'o2',g:'orch',n:'Mùa yêu',bt:.5,cl:4,prog:['F','G','Em','Am','Dm','G','C','C'],arp:[0,2,4,2],ar:'pluck',pad:'str',
  mel:[[[0,81,2],[2,77,2]],[[0,79,2],[2,74,2]],[[0,76,2],[2,79,2]],[[0,81,2],[2,76,2]],[[0,77,2],[2,74,2]],[[0,74,2],[2,71,2]],[[0,72,2],[2,76,2]],[[0,79,4]]],ld:'flute'},
 {id:'d1',g:'dream',n:'Giấc mơ pha lê',bt:.38,cl:8,prog:['Cmaj7','Fmaj7','Am7','Gs','Cmaj7','Fmaj7','Dm7','Gs'],arp:[0,-1,2,-1,3,1,-1,4],ar:'bell',pad:'air',echo:1,
  mel:[[[0,83,4],[4,79,4]],[[0,81,4],[4,76,4]],[[0,79,4],[4,76,4]],[[0,74,4],[4,71,4]],[[0,84,4],[4,79,4]],[[0,81,4],[4,77,4]],[[0,77,4],[4,74,4]],[[0,79,6]]],ld:'bell'},
 {id:'d2',g:'dream',n:'Sao băng',bt:.3,cl:8,prog:['Am','F','C','G','Am','F','Dm','Gs'],arp:[4,5,6,5,4,3,2,3],ar:'bell',pad:'air',echo:1,
  mel:[[[0,76,6]],[[0,77,6]],[[0,79,6]],[[0,79,6]],[[0,81,6]],[[0,77,6]],[[0,74,6]],[[0,74,6]]],ld:'air'},
 {id:'c1',g:'cute',n:'Hộp nhạc tình yêu',old:0},
 {id:'c2',g:'cute',n:'Kẹo bông',old:1},
 {id:'c3',g:'cute',n:'Đi dạo cuối tuần',old:4}];
const LV_G={piano:'Romantic Piano',orch:'Love & Orchestral',dream:'Dreamy',cute:'Sweet & Cute'};
const LV_SRC='Tự soạn cho Bản đồ đỗ xe PDP';
/* 02/01/2027 (Hoàng): người gửi chỉ chọn CHỦ ĐỀ nhạc nền; mỗi chủ đề 5 bài đang hot trên TikTok Việt Nam (video chính chủ trên YouTube, phát bằng trình phát nhúng của YouTube);
   mỗi lần mở thư bốc ngẫu nhiên 1 bài. s = giây bắt đầu phát */
const LV_TH=[
 {id:'lm',n:'Lãng mạn',ic:'🌹',d:'Da diết, tình cảm',L:[['gJAbDSse5WM','Tìm em','Hngle ft. Bảo Anh'],['UH21OnJwxZE','Thiên đường với người thương','Phương Mỹ Chi x DTAP'],['cthtCRmTcgA','Ai ngoài anh','VSTRA'],['6uVJqD2hSGQ','Em','Binz ft. SOOBIN'],['SEFIsuiDTm8','I love you','Bùi Công Nam']]},
 {id:'vn',n:'Vui nhộn',ic:'🎈',d:'Lầy lội, dễ thương',L:[['RM-LMRqL5zE','Gián đáng iu hông?','Lâm Thằn Lằn'],['qJhts_cgrqY','Ăm chã húi','Lâm Thằn Lằn'],['dTZGuJACBWg','Gái Tây gốc Việt','Nicole Nguyễn ft. Tommy Tèo'],['LetDNcvopbg','Có công mài "Sắc"','Ngô Lan Hương'],['kslj9TEGFWs','Thuyền xuân','Bùi Công Nam']]},
 {id:'nn',n:'Ngọt ngào',ic:'🍬',d:'Nhẹ nhàng, thả thính',L:[['IpACtwUQukI','Ngủ ngon nhé vợ tương lai','Duy Tuyên'],['gl8aW3AVg4g','Đợi anh ngỏ lời','Tanie ft. KhangG-B'],['ZCK1oCdV_LI','Sao mình chưa nắm tay nhau','Yan Nguyễn'],['9ahqkyKvbAQ','Ngày hai ta sát vai','Lê Thu Thảo x NVC'],['8sVtL0o-v7U','Người im lặng gặp người hay nói','HIEUTHUHAI']]},
 {id:'sd',n:'Sôi động',ic:'⚡',d:'Bắt tai, quẩy tưng bừng',L:[['KIvToUOc2Tc','SUPERCAR','Sơn Tùng M-TP'],['VX_6k5Hwu2U','Anh đã xứng đáng với em chưa?','Negav'],['hIT55NwJ1eY','Zombie V4','Bloodring'],['FsC4_f2eRGc','Ngày lành tháng tốt','Jack – J97'],['zWZHnfoVV3w','Có công mài "Sắc" (Afrobeats)','Ngô Lan Hương']]}];
const lvTh=id=>LV_TH.find(t=>t.id===id)||null;
/* bốc 1 bài trong chủ đề, khác bài lần mở trước */
function lvThPick(th){let i=Math.floor(Math.random()*th.L.length);try{const last=localStorage.getItem('pdp_lv_last');if(th.L.length>1&&th.L[i][0]===last)i=(i+1+Math.floor(Math.random()*(th.L.length-1)))%th.L.length;localStorage.setItem('pdp_lv_last',th.L[i][0])}catch(e){console.warn(e)}
 const [yt,n,a]=th.L[i];return{id:th.id,yt,s:0,e:0,n,a}}
/* đổi mọi bài về một dạng: danh sách sự kiện theo phách */
function lvSeq(tr){if(tr.seq)return tr.seq;let ev=[],steps;
 if(tr.old!=null||tr.mel0){const [bt,mel,ch]=LV_SONGS[tr.old!=null?tr.old:tr.mel0];tr.bt=bt;steps=mel.length;
  mel.forEach((n,i)=>{if(n){ev.push([i,'box',n,3.2,.16]);}if(i%4===0){const c=ch[(i/4)%ch.length];c.forEach((m,k)=>ev.push([i+k*.09,'soft',m,4,.028]))}})}
 else{steps=tr.prog.length*tr.cl;tr.prog.forEach((cn,ci)=>{const c=LVC[cn],T=[...c,...c.map(x=>x+12),...c.map(x=>x+24)],b=ci*tr.cl;
   ev.push([b,'bass',c[0]-12,tr.cl*.95,.12]);if(tr.pad)ev.push([b,tr.pad,c,tr.cl,.05]);
   tr.arp.forEach((k,j)=>{if(k>=0&&j<tr.cl)ev.push([b+j,tr.ar,T[k]+12,1.6,tr.ar==='bell'?.05:.06])});
   (tr.mel[ci]||[]).forEach(([s,n,d])=>ev.push([b+s,tr.ld,n,d,tr.ld==='flute'?.07:.11]))})}
 tr.steps=steps;tr.len=steps*tr.bt;tr.seq=ev.sort((a,b)=>a[0]-b[0]);return tr.seq}
const lvDur=tr=>{lvSeq(tr);const s=Math.round(tr.len);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}; // độ dài 1 lượt, hết bài tự lặp lại
const lvTrack=id=>LV_TRACKS.find(t=>t.id===id)||null;
const LV={ac:null,on:false,song:null,timer:0,step:0,t0:0,raf:0,muted:false,pv:'',ei:0,ck:0};window.PDP_LV=LV; // để kiểm tra nhạc trong máy thử
function lvAudio(){if(LV.ac)return LV.ac;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
 const ac=new A(),out=ac.createGain();out.gain.value=.5;out.connect(ac.destination);
 const dl=ac.createDelay(1),fb=ac.createGain(),wet=ac.createGain();dl.delayTime.value=.33;fb.gain.value=.36;wet.gain.value=.32;dl.connect(fb).connect(dl);dl.connect(wet).connect(out);
 Object.assign(LV,{ac,out,echo:dl});return ac}
/* các "nhạc cụ" tổng hợp bằng Web Audio */
function lvVoice(kind,m,t,d,g,echo){const ac=LV.ac,f=440*Math.pow(2,(m-69)/12),dest=LV.out;
 const env=(o,gn,a,dec,type)=>{const v=ac.createGain();v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(gn,t+a);
   if(type==='sus'){v.gain.setValueAtTime(gn,t+Math.max(a,d-.35));v.gain.linearRampToValueAtTime(0,t+d)}else v.gain.exponentialRampToValueAtTime(.0006,t+dec);
   o.connect(v);v.connect(dest);if(echo)v.connect(LV.echo);o.start(t);o.stop(t+Math.max(d,dec)+.1);return v};
 const osc=(type,fr)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=fr;return o};
 if(kind==='piano'){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;const o=osc('triangle',f);o.connect(lp);const v=ac.createGain();v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.006);v.gain.exponentialRampToValueAtTime(.0006,t+d*.9+.8);lp.connect(v);v.connect(dest);if(echo)v.connect(LV.echo);o.start(t);o.stop(t+d+1);
  env(osc('sine',f*2),g*.25,.004,.5)}
 else if(kind==='box'){env(osc('sine',f),g,.012,1.1);env(osc('triangle',f*2),g*.22,.01,.5)}
 else if(kind==='soft'){env(osc('sine',440*Math.pow(2,(m-69)/12)),g,.02,d)}
 else if(kind==='bell'){env(osc('sine',f),g,.004,2.4);env(osc('sine',f*2.76),g*.3,.003,.8);env(osc('sine',f*5.4),g*.12,.002,.35)}
 else if(kind==='pluck'){env(osc('triangle',f),g,.004,.6)}
 else if(kind==='bass'){env(osc('sine',f),g,.02,d+.4)}
 else if(kind==='flute'){const o=osc('sine',f),lfo=osc('sine',5.2),lg=ac.createGain();lg.gain.value=f*.006;lfo.connect(lg).connect(o.frequency);lfo.start(t);lfo.stop(t+d+.2);env(o,g,.07,0,'sus');env(osc('sine',f*2),g*.12,.08,d)}
}
/* pad (str/air) cần start/stop dao động: làm gọn ở đây để không rò rỉ nút âm thanh */
function lvPad(kind,ch,t,D,g,echo){const ac=LV.ac;(Array.isArray(ch)?ch:[ch]).forEach(n=>{const fr=440*Math.pow(2,(n+12-69)/12),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=kind==='str'?1300:900;
  const v=ac.createGain(),G=g*(kind==='str'?.5:.9);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(G,t+.35);v.gain.setValueAtTime(G,t+Math.max(.4,D-.4));v.gain.linearRampToValueAtTime(0,t+D+.1);
  lp.connect(v);v.connect(LV.out);if(echo)v.connect(LV.echo);
  [-6,6].forEach(c=>{const o=ac.createOscillator();o.type=kind==='str'?'sawtooth':'triangle';o.frequency.value=fr*Math.pow(2,c/1200);o.connect(lp);o.start(t);o.stop(t+D+.2)})})}
function lvTick(){if(!LV.on||!LV.ac)return;const tr=LV.song,ev=lvSeq(tr),ac=LV.ac;
 while(LV.t0<ac.currentTime+.7){const loop=Math.floor(LV.ei/ev.length),e=ev[LV.ei%ev.length],at=LV.t0+(loop*tr.steps+e[0])*tr.bt;if(at>ac.currentTime+.7)break;
  const [,k,n,d,g]=e;if(k==='str'||k==='air')lvPad(k,n,at,d*tr.bt,g,tr.echo);else lvVoice(k,n,at,d*tr.bt,g,tr.echo&&k!=='bass');LV.ei++}
 LV.timer=setTimeout(lvTick,160)}
/* id: mã bài người gửi chọn · '' = chưa chọn (ngẫu nhiên như cũ) · '0' = không dùng nhạc */
function lvPick(id){if(id==='0')return null;if(id==='u'&&TR.mUR)return{id:'u',...TR.mUR};const th=lvTh(id);if(th)return lvThPick(th);return lvTrack(id)||{id:'x',old:Math.floor(Math.random()*LV_SONGS.length)}}
/* iPhone gạt nút im lặng thì Web Audio bị tắt tiếng: xin phiên âm thanh kiểu "phát nhạc" (Safari 17+)
   và chạy kèm 1 đoạn âm thanh im lặng qua thẻ <audio> (cách cũ cho iOS/Messenger) – phải gọi trong lúc người dùng chạm */
function lvUnlock(){try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch(e){console.warn('Không đặt được phiên âm thanh',e)}
 try{if(!LV.sil){const n=4000,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
   w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
   const a=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));a.loop=true;a.setAttribute('playsinline','');a.setAttribute('x-webkit-airplay','deny');LV.sil=a}
  const p=LV.sil.play();if(p&&p.catch)p.catch(e=>console.warn('Chưa mở được âm thanh',e))}catch(e){console.warn('Không mở được âm thanh',e)}}
function lvPlay(tr){if(LV.muted&&!tr)return;try{lvUnlock();const sg=tr||LV.song||lvPick(TR.musicR||'');
  if(sg&&(sg.url||sg.yt||sg.sc)){if(LV.on&&LV.song!==sg)lvStop(1);LV.song=sg;LV.on=true;lvExtPlay(sg);lvBtn();return}
  if(!lvAudio())return;if(LV.ac.state==='suspended')LV.ac.resume().then(lvBtn).catch(e=>console.warn('Trình duyệt chưa cho phát nhạc',e));
  if(tr&&LV.on&&LV.song!==tr)lvStop(1);if(LV.on)return;LV.song=tr||LV.song||lvPick(TR.musicR||'');if(!LV.song)return;
  lvSeq(LV.song);LV.on=true;LV.ei=0;LV.t0=LV.ac.currentTime+.08;LV.out.gain.cancelScheduledValues(LV.ac.currentTime);LV.out.gain.setValueAtTime(0,LV.ac.currentTime);LV.out.gain.linearRampToValueAtTime(.5,LV.ac.currentTime+.9);lvTick();lvBtn()}
 catch(err){console.warn('Không phát được nhạc',err)}}
function lvStop(quiet){LV.on=false;clearTimeout(LV.timer);lvExtPause();if(LV.sil)try{LV.sil.pause()}catch(e){console.warn(e)}if(LV.ac&&LV.out){const n=LV.ac.currentTime;LV.out.gain.cancelScheduledValues(n);LV.out.gain.setValueAtTime(LV.out.gain.value,n);LV.out.gain.linearRampToValueAtTime(0,n+.25);
  LV.ac.suspend&&setTimeout(()=>{if(!LV.on&&LV.ac.state==='running')LV.ac.suspend().catch(e=>console.warn(e))},400)}if(!quiet){LV.pv='';lvBtn()}}
function lvBtn(){const on=LV.song&&(LV.song.url||LV.song.yt||LV.song.sc)?LV.on&&lvExtPlaying():LV.on&&LV.ac&&LV.ac.state!=='suspended';document.querySelectorAll('.lvmu').forEach(b=>{b.textContent=on?'🔊':'🔇';b.setAttribute('aria-label',on?'Tắt nhạc':'Bật nhạc')});
 document.querySelectorAll('.rhsw').forEach(b=>b.setAttribute('aria-checked',on?'true':'false'));
 document.querySelectorAll('[data-mup]').forEach(b=>{const on=LV.on&&LV.pv===b.dataset.mup;b.classList.toggle('on',on);b.setAttribute('aria-label',(on?'Dừng nghe thử ':'Nghe thử ')+b.dataset.n);b.innerHTML=on?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>'})}
const lvLive=()=>LV.song&&(LV.song.url||LV.song.yt||LV.song.sc)?LV.on&&lvExtPlaying():LV.on&&LV.ac&&LV.ac.state==='running';
function lvMuteToggle(){if(lvLive()){LV.muted=true;lvStop()}else{LV.muted=false;lvPlay()}}
/* nghe thử ở phía người gửi */
function lvPreview(id){const th=lvTh(id),tr=id==='u'?muOwn():th?(LV.on&&LV.pv===id?LV.song:lvThPick(th)):lvTrack(id);if(!tr){if(id==='u'){const st=$('tMuSt');if(st){st.textContent='Dán link nhạc trước đã';st.className='tmst bad'}}return}if(id==='u'&&tr.yt)LV.ytMount=null;if(LV.on&&LV.pv===id){lvStop();return}LV.muted=false;lvPlay(tr);LV.pv=id;lvBtn();if(th){const nw=$('tMuNow');if(nw)nw.innerHTML='Đang nghe thử: <b>'+esc(tr.n)+'</b> – '+esc(tr.a)}
 clearInterval(LV.pvChk);LV.pvChk=setInterval(()=>{const tr2=$('trip');if(!document.getElementById('tMus')||!tr2||!tr2.classList.contains('on')||!LV.pv){if(LV.pv)lvStop();clearInterval(LV.pvChk)}},700)}
/* 02/01/2027 (Hoàng): chỉ còn chọn 1 trong 4 chủ đề nhạc nền hoặc tự chọn bài trên SoundCloud; bỏ nút không dùng nhạc */
const muSel=()=>(lvTh(TR.music)||TR.music==='u')?TR.music:'lm';
function musHTML(){const sel=muSel(),th=lvTh(sel),o=sel==='u'?muOwn():null;
 const card=t=>{const on=sel===t.id;return `<div class="tmc tmth${on?' on':''}" data-mu="${t.id}" role="radio" aria-checked="${on}" tabindex="0"><button type="button" class="tmp" data-mup="${t.id}" data-n="chủ đề ${esc(t.n)}" aria-label="Nghe thử chủ đề ${esc(t.n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg></button><span class="tmt"><b><i aria-hidden="true">${t.ic}</i> ${esc(t.n)}</b><small>${esc(t.d)}</small></span><span class="tmk" aria-hidden="true">${on?'✓':''}</span></div>`};
 const own=sel==='u';
 return `<section class="tsec tmus" id="tMus"><h4>7. Chọn nhạc nền cho lời mời ♡</h4><p class="tnote">Chọn một chủ đề: mỗi lần người ấy mở thư sẽ phát ngẫu nhiên 1 bài đang hot trên TikTok Việt Nam.</p>
  <div class="tml tmgrid" role="radiogroup" aria-label="Chủ đề nhạc nền">${LV_TH.map(card).join('')}</div>
  <div class="tmsel" id="tMuNow">${th?`Chủ đề <b>${esc(th.n)}</b>: ${th.L.map(x=>esc(x[1])).join(', ')}`:own?(o?`Đang dùng bài bạn chọn${(TR.mU||{}).t?': <b>'+esc(TR.mU.t)+'</b>':''}`:'Bạn chưa chọn bài – tìm bài trên SoundCloud rồi dán link vào ô dưới'):''}</div>
  <button type="button" class="tmownbtn${own?' on':''}" data-mug="own" aria-expanded="${own||TR.muG==='own'}"><i aria-hidden="true">🔍</i> Tự chọn bài hát (tìm trên SoundCloud)</button>
  ${own||TR.muG==='own'?musOwnHTML():''}
  <div class="tmyt" id="tMuYT" hidden></div></section>`}
/* ===== 02/01/2027 (Kniusocute): NHẠC NGƯỜI GỬI TỰ DÁN LINK (file .mp3/.m4a hoặc YouTube) + CHỌN ĐOẠN PHÁT =====
   File nhạc phát bằng thẻ <audio> (kêu cả khi iPhone gạt im lặng). YouTube phát bằng trình phát nhỏ của YouTube (YouTube không cho giấu trình phát).
   Link nào không phát được thì người nhận tự nghe nhạc hộp nhạc có sẵn. */
const muT=s=>{s=String(s==null?'':s).trim();if(!s)return 0;const m=s.match(/^(\d{1,3})(?::(\d{1,2}))?$/);if(!m)return NaN;return m[2]!=null?(+m[1])*60+(+m[2]):+m[1]};
const muF=n=>{n=Math.max(0,Math.round(n||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
function muParse(raw){const s=String(raw||'').trim();if(!s)return null;
 const sc=s.match(/https:\/\/(?:(?:www|m)\.)?soundcloud\.com\/[^\s?#]+|https:\/\/on\.soundcloud\.com\/[A-Za-z0-9]+/);if(sc)return{sc:sc[0].replace(/\/\/(www|m)\.soundcloud/,'//soundcloud')};
 if(!/^https?:\/\//i.test(s)&&!/\.(com|vn|be|net)\//i.test(s))return{q:s};
 const y=s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/);if(y){const t=s.match(/[?&]t=(\d+)/);return{yt:y[1],t0:t?+t[1]:0}}
 if(!/^https:\/\/[^\s]+$/i.test(s))return{bad:1};let u=s;
 const g=s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]{10,})/);if(g)u='https://drive.google.com/uc?export=download&id='+g[1];
 if(/dropbox\.com\//.test(u))u=u.replace(/([?&])dl=0/,'$1raw=1').replace(/([?&])dl=1/,'$1raw=1');return{url:u}}
const muOwn=()=>{const m=TR.mU||{},p=muParse(m.src);if(!p||p.bad||p.q)return null;const s=isNaN(muT(m.s))?0:(String(m.s||'').trim()?muT(m.s):p.t0||0),e=isNaN(muT(m.e))?0:muT(m.e);return{id:'u',url:p.url||'',yt:p.yt||'',sc:p.sc||'',s,e:e>s?e:0}};
function muSave(){try{localStorage.setItem('pdp_music_u',JSON.stringify(TR.mU||{}))}catch(e){console.warn(e)}}
/* trình phát ngoài */
function lvExtPlaying(){const S=LV.song;if(!S)return false;if(S.sc)return !!LV.scP;if(S.yt)return LV.ytS===1||LV.ytS===3;return !!(LV.ua&&!LV.ua.paused)}
function lvExtPause(){try{if(LV.ua)LV.ua.pause();if(LV.sc)LV.sc.pause();if(LV.yt&&LV.yt.pauseVideo)LV.yt.pauseVideo()}catch(e){console.warn(e)}}
function lvExtFail(msg){console.warn('Không phát được nhạc tự dán',msg);const st=$('tMuSt');if(LV.pv){LV.on=false;LV.pv='';if(st){st.textContent='✗ Bài này không phát được – chọn bài khác trên SoundCloud';st.className='tmst bad'}lvBtn();return}
 if(TR.role==='recv'&&LV.song&&(LV.song.yt||LV.song.sc||LV.song.url)){LV.on=false;LV.song=lvPick('');const y=$('lvYT');if(y)y.remove();lvPlay()}}
function lvExtPlay(S){if(S.sc){lvSC(S);return}if(S.yt){lvYT(S);return}
 let a=LV.ua;if(!a||a.dataset.src!==S.url){if(a)a.pause();a=new Audio();a.preload='auto';a.setAttribute('playsinline','');a.dataset.src=S.url;a.src=S.url;LV.ua=a;
  a.addEventListener('timeupdate',()=>{const c=LV.song;if(c&&c.url===a.dataset.src&&c.e&&a.currentTime>=c.e)a.currentTime=c.s||0});
  a.addEventListener('ended',()=>{const c=LV.song;a.currentTime=(c&&c.s)||0;if(LV.on)a.play().catch(e=>console.warn(e))});
  ['play','pause','playing'].forEach(ev=>a.addEventListener(ev,lvBtn));a.addEventListener('error',()=>lvExtFail(a.error))}
 const go=()=>{if(a.currentTime<(S.s||0)||(S.e&&a.currentTime>=S.e))a.currentTime=S.s||0};if(a.readyState>=1)go();else a.addEventListener('loadedmetadata',go,{once:true});
 const p=a.play();if(p&&p.catch)p.catch(e=>{console.warn('Trình duyệt chưa cho phát nhạc',e);lvBtn()})}
/* YouTube: nạp thư viện trình phát khi cần; mount = chỗ đặt khung phát */
function lvYTApi(){return new Promise(res=>{if(window.YT&&window.YT.Player)return res();const old=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{if(old)old();res()};
 if(!document.getElementById('ytApi')){const s=document.createElement('script');s.id='ytApi';s.src='https://www.youtube.com/iframe_api';s.onerror=()=>lvExtFail('không tải được YouTube');document.head.appendChild(s)}})}
function lvYT(S,mount){mount=mount||$('lvYT')||$('tMuYT');if(!mount)return;LV.ytWant=true;
 if(LV.yt&&LV.ytId===S.yt&&LV.ytMount===mount&&LV.ytReady){try{const c=LV.yt.getCurrentTime();if(c<S.s||(S.e&&c>=S.e))LV.yt.seekTo(S.s||0,true);LV.yt.playVideo()}catch(e){console.warn(e)}lvYTHint();return}
 if(LV.yt&&LV.yt.destroy)try{LV.yt.destroy()}catch(e){console.warn(e)}LV.sc=null;LV.scUrl='';mount.classList.remove('sc');LV.yt=null;LV.ytReady=false;LV.ytId=S.yt;LV.ytMount=mount;mount.hidden=false;mount.innerHTML='<div></div>';
 lvYTApi().then(()=>{LV.yt=new YT.Player(mount.firstChild,{videoId:S.yt,width:'100%',height:'100%',playerVars:{playsinline:1,controls:0,rel:0,fs:0,iv_load_policy:3,disablekb:1,start:S.s||0},
  events:{onReady:ev=>{LV.ytReady=true;if(LV.ytWant&&LV.on){ev.target.seekTo(S.s||0,true);ev.target.playVideo()}lvYTHint()},
   onStateChange:ev=>{LV.ytS=ev.data;if(ev.data===0&&LV.on){LV.yt.seekTo(LV.song.s||0,true);LV.yt.playVideo()}if(ev.data===1)mount.classList.remove('tap');lvBtn()},
   onError:ev=>lvExtFail('YouTube lỗi '+ev.data)}})});
 clearInterval(LV.ytLoop);LV.ytLoop=setInterval(()=>{const c=LV.song;if(!LV.yt||!LV.ytReady||!c||!c.yt||!c.e)return;try{if(LV.yt.getCurrentTime()>=c.e)LV.yt.seekTo(c.s||0,true)}catch(e){console.warn(e);clearInterval(LV.ytLoop)}},400)}
/* iPhone/Messenger thường không cho trang tự bấm phát YouTube: nhắc chạm thẳng vào khung phát */
function lvYTHint(){clearTimeout(LV.ytH);LV.ytH=setTimeout(()=>{const m=LV.ytMount;if(m&&LV.on&&!lvExtPlaying())m.classList.add('tap')},1500)}
/* 02/01/2027 (Hoàng): phát bài người gửi tự chọn trên SoundCloud bằng trình phát nhúng chính thức của SoundCloud */
function lvSCApi(){return new Promise((res,rej)=>{if(window.SC&&SC.Widget)return res();let s=$('scApi');if(!s){s=document.createElement('script');s.id='scApi';s.src='https://w.soundcloud.com/player/api.js';document.head.appendChild(s)}
 s.addEventListener('load',()=>res(),{once:true});s.addEventListener('error',()=>rej(new Error('api')),{once:true})})}
function lvSC(S,mount){mount=mount||$('lvYT')||$('tMuYT');if(!mount)return;LV.ytWant=true;
 if(LV.sc&&LV.scUrl===S.sc&&LV.ytMount===mount&&LV.scReady){try{LV.sc.getPosition(p=>{if(p<(S.s||0)*1000||(S.e&&p>=S.e*1000))LV.sc.seekTo((S.s||0)*1000)});LV.sc.play()}catch(e){console.warn(e)}lvYTHint();return}
 if(LV.yt&&LV.yt.destroy)try{LV.yt.destroy()}catch(e){console.warn(e)}LV.yt=null;LV.ytReady=false;LV.ytId='';
 LV.sc=null;LV.scReady=false;LV.scP=false;LV.scUrl=S.sc;LV.ytMount=mount;mount.hidden=false;mount.classList.add('sc');
 mount.innerHTML='<iframe allow="autoplay" title="Trình phát SoundCloud" src="https://w.soundcloud.com/player/?url='+encodeURIComponent(S.sc)+'&auto_play=false&hide_related=true&show_comments=false&show_reposts=false&show_teaser=false&visual=false&show_artwork=true&color=%23e83e91"></iframe>';
 const ifr=mount.firstChild;lvSCApi().then(()=>{if(mount.firstChild!==ifr)return;const w=SC.Widget(ifr),E=SC.Widget.Events;LV.sc=w;
  w.bind(E.READY,()=>{LV.scReady=true;if(LV.ytWant&&LV.on){if(S.s)w.seekTo(S.s*1000);w.play()}lvYTHint()});
  w.bind(E.PLAY,()=>{LV.scP=true;mount.classList.remove('tap');lvBtn()});w.bind(E.PAUSE,()=>{LV.scP=false;lvBtn()});
  w.bind(E.FINISH,()=>{LV.scP=false;const c=LV.song;if(LV.on&&c&&c.sc){w.seekTo((c.s||0)*1000);w.play()}lvBtn()});
  w.bind(E.PLAY_PROGRESS,d=>{const c=LV.song;if(c&&c.sc&&c.e&&d.currentPosition>=c.e*1000)w.seekTo((c.s||0)*1000)});
  w.bind(E.ERROR,()=>lvExtFail('SoundCloud lỗi'))}).catch(err=>lvExtFail('không tải được SoundCloud: '+err))}
function musOwnHTML(){const m=TR.mU||{},p=muParse(m.src),on=TR.music==='u',ok=p&&!p.bad&&!p.q;
 return `<div class="tmown${on?' on':''}"><div class="tmurow"><input id="tMuU" type="text" enterkeyhint="search" autocomplete="off" placeholder="Gõ tên bài hát, hoặc dán link SoundCloud" value="${esc(m.src||'')}" aria-label="Tên bài hát hoặc link SoundCloud"><button type="button" class="tmfind" id="tMuFind">Tìm</button></div>
  <div class="tmst${m.src&&p&&p.bad?' bad':''}" id="tMuSt">${muStTxt(p)}</div>
  <div class="tmurow2"><button type="button" class="tmp" data-mup="u" data-n="bài bạn chọn" aria-label="Nghe thử bài bạn chọn"${ok?'':' disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg></button>
  <div class="tmseg"><label>Phát từ <input id="tMuS" inputmode="numeric" autocomplete="off" placeholder="0:00" value="${esc(m.s||'')}"></label><label>đến <input id="tMuE" inputmode="numeric" autocomplete="off" placeholder="hết bài" value="${esc(m.e||'')}"></label></div>
  <button type="button" class="tmuse${on?' on':''}" data-mu="u" aria-pressed="${on}"${ok?'':' disabled'}>${on?'✓ Đang dùng':'Dùng bài này'}</button></div></div>`}
const muStTxt=p=>!p?'Gõ tên bài rồi bấm Tìm: SoundCloud mở ra, chọn bài → Chia sẻ → Sao chép liên kết → quay lại dán vào ô trên':p.q?'Bấm Tìm để tìm “'+esc(p.q)+'” trên SoundCloud, rồi dán link bài vào ô trên':p.bad?'Link chưa đúng – dán link bài trên SoundCloud':p.sc?((TR.mU||{}).t?'✓ '+esc(TR.mU.t):'Bài trên SoundCloud · bấm ▶ để nghe thử'):p.yt?'YouTube · bấm ▶ để nghe thử':'File nhạc · bấm ▶ để nghe thử';
document.addEventListener('keydown',e=>{if(e.target.id==='tMuU'&&e.key==='Enter'){e.preventDefault();muFind()}});
function muFind(){const v=(($('tMuU')||{}).value||'').trim();const p=muParse(v);if(p&&!p.q&&!p.bad){toast('Đã có link bài – bấm ▶ để nghe thử');return}
 window.open('https://soundcloud.com/search/sounds?q='+encodeURIComponent(v),'_blank','noopener')}
/* kiểm tra nhanh file nhạc: đọc độ dài bài */
function muCheck(){const st=$('tMuSt');if(!st)return;const p=muParse((TR.mU||{}).src),ok=p&&!p.bad&&!p.q;document.querySelectorAll('.tmuse,.tmown [data-mup]').forEach(b=>b.disabled=!ok);
 if(!p||p.q||p.bad){st.innerHTML=muStTxt(p);st.className='tmst'+(p&&p.bad?' bad':'');return}
 if(p.sc){st.textContent='Đang kiểm tra bài trên SoundCloud…';st.className='tmst';const k=++LV.ck;
  fetch('https://soundcloud.com/oembed?format=json&url='+encodeURIComponent(p.sc)).then(r=>r.ok?r.json():Promise.reject(r.status)).then(d=>{if(k!==LV.ck)return;TR.mU.t=String(d.title||'').slice(0,90);muSave();st.textContent='✓ '+(TR.mU.t||'Phát được');st.className='tmst ok'})
  .catch(err=>{if(k!==LV.ck)return;console.warn('SoundCloud không nhận link',err);st.textContent='✗ SoundCloud không mở được bài này (bài riêng tư hoặc link sai) – chọn bài khác';st.className='tmst bad';document.querySelectorAll('.tmuse,.tmown [data-mup]').forEach(b=>b.disabled=true)});return}
 if(!p){st.textContent='Dán link file nhạc (.mp3, .m4a) hoặc link YouTube';st.className='tmst';return}if(p.bad){st.textContent='Link chưa đúng – cần link bắt đầu bằng https://';st.className='tmst bad';return}
 if(p.yt){st.textContent='YouTube · bấm ▶ để nghe thử';st.className='tmst';return}
 st.textContent='Đang kiểm tra link…';st.className='tmst';const a=new Audio();a.preload='metadata';const k=++LV.ck;
 a.addEventListener('loadedmetadata',()=>{if(k!==LV.ck)return;const d=a.duration;st.textContent='✓ Phát được'+(isFinite(d)?' · bài dài '+muF(d):'');st.className='tmst ok';a.src=''});
 a.addEventListener('error',()=>{if(k!==LV.ck)return;st.textContent='✗ Link này không phát được. Cần link tải thẳng file nhạc (.mp3, .m4a)';st.className='tmst bad'});a.src=p.url}
document.addEventListener('input',e=>{const id=e.target.id;if(id!=='tMuU'&&id!=='tMuS'&&id!=='tMuE')return;TR.mU=TR.mU||{};TR.mU[{tMuU:'src',tMuS:'s',tMuE:'e'}[id]]=e.target.value;if(id==='tMuU')delete TR.mU.t;muSave();
 if(LV.pv==='u')lvStop();if(id==='tMuU'){clearTimeout(LV.ckT);LV.ckT=setTimeout(muCheck,500)}});
document.addEventListener('change',e=>{const id=e.target.id;if(id!=='tMuU'&&id!=='tMuS'&&id!=='tMuE')return;const s=muT((TR.mU||{}).s),en=muT((TR.mU||{}).e);const st=$('tMuSt');
 if(st&&(isNaN(s)||isNaN(en)||(en&&en<=s))){st.textContent='Giờ phát chưa đúng – ghi dạng phút:giây, VD 0:45 đến 1:20';st.className='tmst bad'}
 if(TR.music==='u'&&TR.sendURL){TR.sendURL='';reTrip()}});
/* ---------- Ruby 3D: viên ruby trái tim giác cắt kiểu đá quý – gờ mỏng, mặt vương có vòng sao + mặt bàn phẳng, mặt đáy nhọn; 200 mặt cắt lớn ---------- */
function rhMesh(){/* dáng tim: 2 thuỳ tròn đầy + khe giữa nông + mũi ngắn thon (hợp của 2 hình tròn và bao lồi phần dưới) */
 /* 02/01/2027: dáng căng tròn, béo hơn (thuỳ to, mũi ngắn tròn) */
 const cL=[-.41,.27],cR=[.41,.27],r=.63,tip=[0,-.78],tr=.14,C=[0,.1];
 const hull=(pts)=>{pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(const p of pts.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))};
 const hp=[];for(let i=0;i<=40;i++){const a=Math.PI+i/40*Math.PI;hp.push([cL[0]+Math.cos(a)*r,cL[1]+Math.sin(a)*r],[cR[0]+Math.cos(a)*r,cR[1]+Math.sin(a)*r],[tip[0]+Math.cos(a)*tr,tip[1]+Math.sin(a)*tr])}
 const H=hull(hp),inPoly=(x,y)=>{let s=0;for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length],c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(c<0)return false}return true};
 const inside=(x,y)=>Math.hypot(x-cL[0],y-cL[1])<=r||Math.hypot(x-cR[0],y-cR[1])<=r||inPoly(x,y);
 const edge=a=>{let lo=0,hi=1.6;for(let k=0;k<30;k++){const m=(lo+hi)/2;inside(C[0]+Math.cos(a)*m,C[1]+Math.sin(a)*m)?lo=m:hi=m}return[C[0]+Math.cos(a)*lo,C[1]+Math.sin(a)*lo]};
 /* điểm gờ: chia theo độ dài đường viền cho mặt cắt đều nhau */
 const dense=Array.from({length:720},(_,i)=>edge(Math.PI/2-i/720*Math.PI*2)),L=[0];for(let i=1;i<=dense.length;i++)L.push(L[i-1]+Math.hypot(dense[i%720][0]-dense[i-1][0],dense[i%720][1]-dense[i-1][1]));
 const N=20,at=f=>{const d=f*L[720];let i=L.findIndex(v=>v>=d);i=Math.max(1,i);const k=(d-L[i-1])/(L[i]-L[i-1]||1),a=dense[i-1],b=dense[i%720];return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]};
 const ring=(s,z,off)=>Array.from({length:N},(_,i)=>{const [x,y]=at(((i+off)/N)%1);return[C[0]+(x-C[0])*s,C[1]+(y-C[1])*s,z]});
 const G=.045,Gt=ring(1,G,0),Gb=ring(1,-G,0),T=[],Tb=[C[0],C[1],.36],Cu=[C[0],C[1]-.05,-.58];
 for(let i=0;i<N;i++){const j=(i+1)%N;T.push([Gt[i],Gt[j],Gb[j]],[Gt[i],Gb[j],Gb[i]])}
 /* phần vương (mặt trên): gờ → vòng sao → mặt bàn phẳng; phần đáy: gờ → vòng giữa → chóp nhọn */
 const K1=ring(.74,.22,.5),K2=ring(.44,.36,0);
 for(let i=0;i<N;i++){const j=(i+1)%N;T.push([Gt[i],Gt[j],K1[i]],[K1[i],Gt[j],K1[j]],[K1[i],K1[j],K2[j]],[K2[i],K1[i],K2[j]],[K2[i],K2[j],Tb])}
 const P1=ring(.62,-.3,.5);
 for(let i=0;i<N;i++){const j=(i+1)%N;T.push([Gb[i],Gb[j],P1[i]],[P1[i],Gb[j],P1[j]],[P1[i],P1[j],Cu])}
 const tris=T.map((t,k)=>{const c=[0,1,2].map(a=>(t[0][a]+t[1][a]+t[2][a])/3),u=t[1].map((v,i)=>v-t[0][i]),w=t[2].map((v,i)=>v-t[0][i]);
  let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);const o=[c[0]-C[0],c[1]-C[1],c[2]*2];if(n[0]*o[0]+n[1]*o[1]+n[2]*o[2]<0)n=n.map(v=>-v);
  return{p:t,c,n,j:((k*37)%13)/13,tb:k>=N*2+N*4&&k<N*7,gd:k<N*2}});
 const Gn=Gt.map(v=>{const x=v[0]-C[0],y=v[1]-C[1],l=Math.hypot(x,y,.6)||1;return[x/l,y/l,.6/l]});
 return{T:tris,Gt,Gb,Gn,C}}
function loveSplash(){if($('lvS'))return;const rm=matchMedia('(prefers-reduced-motion: reduce)').matches,muOff=TR.musicR==='0';if(muOff)LV.muted=true;
 const d=document.createElement('div');d.id='lvS';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Bạn nhận được một thư mời');
 d.innerHTML=`<canvas id="lvC" aria-hidden="true"></canvas><div class="rhdim" aria-hidden="true"></div><div class="rhflash" aria-hidden="true"></div>
  <div class="rhtop"><span>Lời mời nhỏ <i aria-hidden="true">♥</i></span></div>
  <div class="lvmid"><div class="rhspace" aria-hidden="true"></div>
   <h2 class="lvt">Người ấy muốn gửi tới bạn một lời mời đặc biệt ❤️</h2>
   <button type="button" class="lvgo" id="lvGo"><svg class="rhenv" viewBox="0 0 32 24" aria-hidden="true"><rect x="1.5" y="2" width="29" height="20" rx="3" fill="#fff" stroke="#f3a9c6" stroke-width="1.4"/><path d="M2.5 3.5 16 14 29.5 3.5" fill="none" stroke="#e7a0bd" stroke-width="1.4"/><path d="M16 17.6c-3.2-2.2-5-3.8-5-5.7a2.6 2.6 0 0 1 5-1 2.6 2.6 0 0 1 5 1c0 1.9-1.8 3.5-5 5.7z" fill="#e0245e"/></svg><span>Xem thư mời</span></button>
   ${muOff?'':'<button type="button" class="rhsw" role="switch" aria-checked="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3v12.6A3.5 3.5 0 1 1 17 12.5V7.2L9 8.9v8.7A3.5 3.5 0 1 1 7 14.5V5.3z"/></svg><span>Bật nhạc nền</span><i aria-hidden="true"></i></button>'}
   <p class="rhfoot">Một lời mời nhỏ, một niềm vui lớn ♡</p></div>`;
 document.body.appendChild(d);document.body.classList.add('lvon');
 {const sg=muOff?null:(LV.song||lvPick(TR.musicR||''));LV.song=sg;if(sg&&(sg.yt||sg.sc)&&!$('lvYT')){const y=document.createElement('div');y.id='lvYT';y.className='lvyt';y.setAttribute('aria-label',sg.sc?'Trình phát nhạc SoundCloud':'Trình phát nhạc YouTube');document.body.appendChild(y);(sg.sc?lvSC:lvYT)(sg,y);LV.ytWant=false}}
 const cv=$('lvC'),cx=cv.getContext&&cv.getContext('2d');
 if(!cx){const h=document.createElement('div');h.className='lvheart';h.innerHTML=lvRuby();d.querySelector('.rhspace').appendChild(h)}
 let W=0,H=0,dpr=Math.min(2,devicePixelRatio||1),S=120,HX=0,HY=0;
 const size=()=>{W=innerWidth;H=innerHeight;if(!cx)return;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cx.setTransform(dpr,0,0,dpr,0,0);
  const sp=d.querySelector('.rhspace').getBoundingClientRect();S=Math.max(74,Math.min(W*.31,sp.height*.34,160)*1.15);HX=W/2;HY=sp.top+sp.height*.5};
 size();addEventListener('resize',()=>{size();seed()});
 const M=rhMesh();let lite=(navigator.hardwareConcurrency||4)<=4;
 const R=(a,b)=>a+Math.random()*(b-a);
 /* ảnh con (vẽ sẵn 1 lần cho nhẹ): tim thuỷ tinh, cánh hồng, đốm sáng mờ. Làm mờ bằng bóng đổ – chạy được cả Safari cũ */
 const spr=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');fn(g,w,h);return c};
 const hpath=(g,x,y,s)=>{g.beginPath();g.moveTo(x,y+s*.32);g.bezierCurveTo(x-s*.62,y-s*.08,x-s*.36,y-s*.62,x,y-s*.26);g.bezierCurveTo(x+s*.36,y-s*.62,x+s*.62,y-s*.08,x,y+s*.32);g.closePath()};
 const blurred=(w,h,b,fn)=>spr(w,h,(g,W2,H2)=>{g.shadowColor='#000';g.translate(-2000,0);g.shadowOffsetX=2000;g.shadowBlur=b;fn(g,W2,H2)});
 const glassDraw=(g,w)=>{const s=w*.8,x=w/2,y=w*.52;hpath(g,x,y,s);const gr=g.createLinearGradient(x-s/2,y-s/2,x+s/2,y+s/2);gr.addColorStop(0,'rgba(255,200,220,.62)');gr.addColorStop(.5,'rgba(240,80,130,.42)');gr.addColorStop(1,'rgba(150,10,50,.5)');g.fillStyle=gr;g.fill();
  g.lineWidth=w*.03;g.strokeStyle='rgba(255,215,230,.85)';g.stroke();g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.ellipse(x-s*.2,y-s*.22,s*.09,s*.045,-.6,0,6.28);g.fill()};
 const SG=spr(96,96,(g,w)=>glassDraw(g,w)),SGb=spr(96,96,(g,w)=>{g.filter='blur(5px)';g.fillStyle='rgba(255,90,140,.6)';hpath(g,w/2,w*.52,w*.62);g.fill()});
 const petalDraw=(g,w,h)=>{g.beginPath();g.moveTo(w*.5,h*.06);g.bezierCurveTo(w*.98,h*.2,w*.92,h*.82,w*.5,h*.96);g.bezierCurveTo(w*.12,h*.8,w*.02,h*.3,w*.5,h*.06);const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ff4d72');gr.addColorStop(.6,'#d0103a');gr.addColorStop(1,'#8a0726');g.fillStyle=gr;g.fill()};
 const SP=spr(60,80,petalDraw);
 const SB=spr(80,80,(g,w)=>{const gr=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);gr.addColorStop(0,'rgba(255,110,150,.5)');gr.addColorStop(.7,'rgba(255,60,110,.18)');gr.addColorStop(1,'rgba(255,60,110,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)});
 /* hạt nền: tim thuỷ tinh (gần rõ, xa mờ), cánh hồng, đốm bokeh, bụi sáng, sao lấp lánh */
 const motes=[],petals=[],hs=[],bok=[],stars=[],near=[],parts=[],sparks=[];
 const seed=()=>{[motes,petals,hs,bok,stars,near].forEach(a=>a.length=0);const k=rm?.4:lite?.7:1;
  for(let i=0;i<70*k;i++)motes.push({x:R(0,W),y:R(0,H),r:R(.6,1.9),vx:R(-.06,.06),vy:R(-.2,-.04),tw:R(0,6.28)});
  for(let i=0;i<20*k;i++)hs.push(newHeart(1));
  for(let i=0;i<18*k;i++)petals.push(newPetal(1));
  for(let i=0;i<(rm?0:5);i++)near.push({x:R(0,W),y:R(0,H),s:R(34,70),vx:R(-.15,.15),vy:R(-.3,-.1),a:R(.1,.22)});
  for(let i=0;i<12*k;i++)bok.push({x:R(0,W),y:R(0,H),s:R(20,70),a:R(.15,.45),vy:R(-.08,-.02),tw:R(0,6.28)});
  for(let i=0;i<16*k;i++)stars.push({x:R(0,W),y:R(0,H*.9),s:R(3,7),tw:R(0,6.28),sp:R(.02,.05)})};
 /* 02/01/2027: cánh hồng rơi theo đường zíc zắc hoặc xoắn ốc; tim nhỏ bay từ dưới lên, lên cao thì mờ dần */
 function newPetal(init){const spi=Math.random()<.5;return{x:R(0,W),bx:R(0,W),y:init?R(-H*.1,H):R(-60,-20),s:R(14,28),a:R(0,6.28),va:R(-.03,.03),vy:R(.35,.8),spi,ph:R(0,6.28),w:R(.025,.05),rad:R(18,46),dir:Math.random()<.5?-1:1,vx:R(.5,1.1),amp:R(28,70),ox:0}}
 function newHeart(init){const z=Math.random();return{x:R(0,W),y:init?R(H*.15,H+40):H+R(20,60),z,s:10+z*24,vy:-(0.45+z*.9),w:R(0,6.28),r:R(-.3,.3),bl:z<.3}}
 const star=(x,y,s,a)=>{cx.globalAlpha=a;cx.fillStyle='#fff';cx.beginPath();cx.moveTo(x,y-s);cx.quadraticCurveTo(x,y,x+s,y);cx.quadraticCurveTo(x,y,x,y+s);cx.quadraticCurveTo(x,y,x-s,y);cx.quadraticCurveTo(x,y,x,y-s);cx.fill()};
 /* sao kim cương 4 cánh: hiện rồi tắt ngẫu nhiên (xoay 45° lúc sáng nhất), kèm chớp sáng nhỏ trắng/hồng */
 const bursts=[],burstAdd=(x,y,s,hot)=>{if(bursts.length<(lite?14:26))bursts.push({x,y,s,t:0,d:R(.55,1.1),hot,c:Math.random()<.35?'255,170,200':'255,255,255'})};
 const burstDraw=(b,k)=>{const a=k<.45?k/.45:1-(k-.45)/.55,s=b.s*(.3+.9*a),rot=k*Math.PI/4;cx.save();cx.translate(b.x,b.y);cx.rotate(rot);cx.globalAlpha=Math.max(0,a);
  const g1=cx.createRadialGradient(0,0,0,0,0,s*.55);g1.addColorStop(0,`rgba(${b.c},1)`);g1.addColorStop(.3,`rgba(${b.c},.55)`);g1.addColorStop(1,'rgba(255,80,140,0)');cx.fillStyle=g1;cx.fillRect(-s*.55,-s*.55,s*1.1,s*1.1);
  for(const [w,h] of [[s*.09,s*2.1],[s*2.1,s*.09],[s*.05,s*1.1],[s*1.1,s*.05]]){const l=w>h?cx.createLinearGradient(-w/2,0,w/2,0):cx.createLinearGradient(0,-h/2,0,h/2);l.addColorStop(0,'rgba(255,255,255,0)');l.addColorStop(.5,`rgba(${b.c},.95)`);l.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=l;cx.fillRect(-w/2,-h/2,w,h);cx.rotate(w===s*.05||h===s*.05?0:0)}
  cx.restore()};
 const heartP=(x,y,s,a,c)=>{cx.globalAlpha=a;cx.fillStyle=c;hpath(cx,x,y,s);cx.fill()};
 /* dải lụa đỏ trong suốt uốn chậm */
 const RIB=[[[-.1,.1],[.2,.18],[.25,.32],[.02,.42],34],[[1.1,.18],[.82,.28],[.85,.42],[1.05,.5],26],[[1.1,.62],[.7,.7],[.78,.86],[.4,.98],44],[[-.1,.74],[.15,.78],[.2,.9],[-.05,1.02],30]];
 const ribbon=(r,T,i)=>{const [p0,p1,p2,p3,wd]=r,o=Math.sin(T*.35+i*1.7)*.025,P=p=>[p[0]*W,(p[1]+o)*H],A=P(p0),B=P([p1[0]+o,p1[1]]),C2=P([p2[0]-o,p2[1]]),D=P(p3),w=wd*(W/400);
  const gr=cx.createLinearGradient(A[0],A[1],D[0],D[1]);gr.addColorStop(0,'rgba(200,20,60,0)');gr.addColorStop(.45,'rgba(225,40,85,.32)');gr.addColorStop(1,'rgba(200,20,60,0)');
  cx.globalAlpha=1;cx.fillStyle=gr;cx.beginPath();cx.moveTo(A[0],A[1]);cx.bezierCurveTo(B[0],B[1],C2[0],C2[1],D[0],D[1]);cx.lineTo(D[0]+w*.4,D[1]+w);cx.bezierCurveTo(C2[0]+w,C2[1]+w*1.3,B[0]+w*.8,B[1]+w*1.5,A[0],A[1]+w*.6);cx.closePath();cx.fill();
  cx.strokeStyle='rgba(255,140,170,.22)';cx.lineWidth=1.2;cx.beginPath();cx.moveTo(A[0],A[1]);cx.bezierCurveTo(B[0],B[1],C2[0],C2[1],D[0],D[1]);cx.stroke()};
 /* nhịp tim lub-dub (độc lập với vòng quay) */
 let per=.95,ph=0;const env=p=>Math.exp(-Math.pow((p-.06)/.055,2))+.62*Math.exp(-Math.pow((p-.27)/.06,2));
 /* chuyển cảnh mở thư */
 let rv=0,exploded=false,shake=0;const dim=d.querySelector('.rhdim'),fl=d.querySelector('.rhflash');
 const rot3=(v,ry,rx,rz)=>{let [x,y,z]=v,c=Math.cos(ry),s=Math.sin(ry);[x,z]=[x*c+z*s,-x*s+z*c];c=Math.cos(rz);s=Math.sin(rz);[x,y]=[x*c-y*s,x*s+y*c];c=Math.cos(rx);s=Math.sin(rx);[y,z]=[y*c-z*s,y*s+z*c];return[x,y,z]};
 const proj=(v,ry,rx,rz,sc,cam)=>{const [x,y,z]=rot3(v,ry,rx,rz),f=3.6/(3.6-z*sc);return[HX+x*S*sc*cam*f,HY-y*S*sc*cam*f,z]};
 const explode=(ry,rx,rz,sc,cam)=>{exploded=true;shake=rm?0:1;const n=rm?0:lite?1400:(W<600?2200:3200),per=Math.ceil(n/M.T.length);
  M.T.forEach(f=>{const q=proj(f.c,ry,rx,rz,sc,cam);for(let i=0;i<per;i++){const a=Math.atan2(q[1]-HY,q[0]-HX)+R(-.5,.5),v=R(2,10)*(W<600?1:1.25);parts.push({x:q[0]+R(-6,6),y:q[1]+R(-6,6),vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:R(.7,1),c:['#ff2a5f','#ff7aa8','#ffd1e0','#ffffff','#e0103f'][(i+f.j*10|0)%5],s:R(1.4,3.4),h:Math.random()<.08})}});
  if(!rm)showFw();
  fl.style.transition='none';fl.style.opacity=rm?'.35':'.85';requestAnimationFrame(()=>{fl.style.transition='opacity .5s ease-out';fl.style.opacity='0'});sfx('boom')};
 /* 02/01/2027: màn pháo hoa kết show – ~16 quả nhiều màu trong 2,2 giây: cúc có đuôi, mẫu đơn, vòng tròn, hình trái tim, liễu vàng rủ */
 const FWC=[['#ff4f9a','#ffc2da'],['#ffd166','#fff3c4'],['#9b5cff','#e3d0ff'],['#4fd1ff','#d6f6ff'],['#ff3b3b','#ffd0d0'],['#ffffff','#ffe3f0'],['#3dff9e','#d4ffe9'],['#ff8a3d','#ffe1c7']];
 const fwBurst=(x,y,type,ci)=>{const [c1,c2]=FWC[ci%FWC.length],big=W<600?.8:1.1,n=lite?60:100;
  if(type==='heart'){for(let i=0;i<n;i++){const t=i/n*6.28,hx=16*Math.pow(Math.sin(t),3),hy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));sparks.push({x,y,vx:hx*.26*big,vy:hy*.26*big,l:1,c:i%2?c1:c2,dr:.93,g:.012,tr:1})}return}
  if(type==='ring'){for(let i=0;i<n*.7;i++){const a=i/(n*.7)*6.28,v=4.6*big;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.55,l:1,c:c1,dr:.955,g:.02,tr:1})}return}
  if(type==='willow'){for(let i=0;i<n;i++){const a=R(0,6.28),v=R(1,3.6)*big;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.5,c:'#ffd166',dr:.965,g:.045,tr:1,gl:1})}return}
  for(let i=0;i<n;i++){const a=R(0,6.28),v=(type==='peony'?R(3,5.2):R(1.5,6))*big;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.1,c:Math.random()<.7?c1:c2,dr:.96,g:.03,tr:type==='mum'?1:0,cr:type==='mum'&&Math.random()<.15})}};
 const showFw=()=>{const T2=['mum','heart','peony','ring','willow','heart','mum','peony','heart','ring','willow','mum','heart','peony','willow','heart'];
  T2.forEach((tp,k)=>setTimeout(()=>{if(!$('lvS'))return;const x=W*R(.12,.88),y=H*R(.08,.42);fwBurst(x,y,tp,k+(Math.random()*3|0));if(k%3===0)sfx('pop')},60+k*140+R(0,80)))};
 /* âm thanh chuyển cảnh (chỉ khi đang bật nhạc) */
 const sfx=k=>{if(!LV.on||!LV.ac||LV.muted)return;try{const ac=LV.ac,t=ac.currentTime;
  if(k==='pop'){const len=ac.sampleRate*.35,b=ac.createBuffer(1,len,ac.sampleRate),da=b.getChannelData(0);for(let i=0;i<len;i++)da[i]=(Math.random()*2-1)*Math.pow(1-i/len,4);const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=.1;s.connect(g).connect(ac.destination);s.start(t);return}
  if(k==='rise'){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(880,t+1.3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08,t+1.1);g.gain.linearRampToValueAtTime(0,t+1.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+1.4)}
  else{const len=ac.sampleRate*.9,b=ac.createBuffer(1,len,ac.sampleRate),da=b.getChannelData(0);for(let i=0;i<len;i++)da[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);
   const s=ac.createBufferSource(),lp=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;lp.type='lowpass';lp.frequency.value=1800;g.gain.value=.22;s.connect(lp).connect(g).connect(ac.destination);s.start(t);
   const o=ac.createOscillator(),g2=ac.createGain();o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(40,t+.5);g2.gain.setValueAtTime(.25,t);g2.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g2).connect(ac.destination);o.start(t);o.stop(t+.7)}}catch(e){console.warn('Không phát được hiệu ứng âm thanh',e)}};
 let t0=0,last=0,slow=0,fr=0,ang=0;
 const loop=ts=>{if(!$('lvS')||!cx)return;const t=ts/1000;if(!t0)t0=t;const dt=Math.min(3,(ts-(last||ts))/16.7);last=ts;
  if(fr<40){fr++;if(dt>1.5)slow++;if(fr===40&&slow>14&&!lite){lite=true;dpr=1;size();seed()}}
  const T=t-t0,rt=rv?t-rv:0;cx.setTransform(dpr,0,0,dpr,0,0);cx.globalCompositeOperation='source-over';cx.globalAlpha=1;cx.clearRect(0,0,W,H);
  if(shake>0){cx.translate(R(-5,5)*shake,R(-5,5)*shake);shake=Math.max(0,shake-.045*dt)}
  const tp=rv?Math.max(.42,per-rt*.6):per;ph+=dt/60/tp;if(ph>=1)ph-=1;const e=rm?0:env(ph);
  const charge=rv?Math.min(1,rt/1.35):0,cam=1+(rv?.14*Math.pow(Math.min(1,Math.max(0,(rt-.6)/.75)),2):0),sc=1+.06*e+.03*charge;
  const mov=!rm||!T;
  /* vệt sáng từ trên chiếu xuống sau tim + sàn phản chiếu */
  cx.globalCompositeOperation='lighter';
  let gr=cx.createRadialGradient(HX,HY-S*.6,0,HX,HY-S*.6,S*2.4);gr.addColorStop(0,`rgba(255,70,120,${(.16+.1*charge).toFixed(3)})`);gr.addColorStop(1,'rgba(255,60,110,0)');cx.save();cx.translate(HX,HY-S*.6);cx.scale(.38,1);cx.translate(-HX,-(HY-S*.6));cx.fillStyle=gr;cx.beginPath();cx.arc(HX,HY-S*.6,S*2.4,0,6.28);cx.fill();cx.restore();
  const fy=H*.9;gr=cx.createRadialGradient(HX,fy,0,HX,fy,W*.6);gr.addColorStop(0,'rgba(255,90,140,.28)');gr.addColorStop(.35,'rgba(230,40,90,.1)');gr.addColorStop(1,'rgba(200,20,60,0)');cx.save();cx.translate(HX,fy);cx.scale(1,.12);cx.translate(-HX,-fy);cx.fillStyle=gr;cx.beginPath();cx.arc(HX,fy,W*.6,0,6.28);cx.fill();cx.restore();
  /* đốm bokeh + hào quang sau tim */
  for(const b of bok){if(mov){b.y+=b.vy*dt;b.tw+=.01*dt;if(b.y<-80){b.y=H+60;b.x=R(0,W)}}cx.globalAlpha=b.a*(.7+.3*Math.sin(b.tw));cx.drawImage(SB,b.x-b.s/2,b.y-b.s/2,b.s,b.s)}
  if(!exploded){gr=cx.createRadialGradient(HX,HY,S*.3,HX,HY,S*(2.3+charge));gr.addColorStop(0,`rgba(255,50,100,${(.32+.2*e+.5*charge).toFixed(3)})`);gr.addColorStop(.4,`rgba(210,20,70,${(.14+.08*e+.2*charge).toFixed(3)})`);gr.addColorStop(1,'rgba(120,0,40,0)');cx.globalAlpha=1;cx.fillStyle=gr;cx.fillRect(0,0,W,H)}
  cx.globalCompositeOperation='source-over';
  /* dải lụa, cánh hồng nhỏ, tim thuỷ tinh */
  RIB.forEach((r,i)=>ribbon(r,mov?T:0,i));
  for(let i=0;i<petals.length;i++){let p=petals[i];p.ph+=p.w*dt;p.a+=p.va*dt;
   if(p.spi){p.y+=(p.vy+Math.sin(p.ph)*.35)*dt;p.x=p.bx+Math.cos(p.ph)*p.rad;p.a+=.02*dt}else{p.ox+=p.dir*p.vx*dt;if(Math.abs(p.ox)>p.amp){p.dir*=-1;p.ox=Math.sign(p.ox)*p.amp}p.y+=p.vy*dt;p.x=p.bx+p.ox}
   if(p.y>H+40)p=petals[i]=newPetal(0);cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.scale(1,.55+.45*Math.abs(Math.cos(p.ph)));cx.globalAlpha=.88;cx.drawImage(SP,-p.s*.38,-p.s/2,p.s*.75,p.s);cx.restore()}
  for(let i=0;i<hs.length;i++){let h=hs[i];h.y+=h.vy*dt;h.w+=.02*dt;if(h.y<-40)h=hs[i]=newHeart(0);const x=h.x+Math.sin(h.w)*12*(.4+h.z),up=Math.max(0,Math.min(1,h.y/H));
   cx.save();cx.translate(x,h.y);cx.rotate(h.r+Math.sin(h.w)*.18);cx.globalAlpha=(h.bl?.6:.4+.5*h.z)*Math.pow(up,.8);cx.drawImage(h.bl?SGb:SG,-h.s/2,-h.s/2,h.s,h.s);cx.restore()}
  /* bụi sáng (khi tụ năng lượng bị hút về tim) + sao */
  cx.globalCompositeOperation='lighter';
  for(const m of motes){if(charge&&!exploded){m.vx+=(HX-m.x)*.0009*charge*dt;m.vy+=(HY-m.y)*.0009*charge*dt;m.vx*=.96;m.vy*=.96}
   if(mov){m.x+=m.vx*dt;m.y+=m.vy*dt;m.tw+=.05*dt;if(m.y<-5){m.y=H+5;m.x=R(0,W)}}const near=Math.max(0,1-Math.hypot(m.x-HX,m.y-HY)/(S*3));
   cx.globalAlpha=Math.min(1,.3+.35*Math.sin(m.tw)+.5*e*near+.4*charge);cx.fillStyle='#ffc9da';cx.fillRect(m.x-m.r/2,m.y-m.r/2,m.r,m.r)}
  for(const s of stars){if(mov)s.tw+=s.sp*dt;const a=Math.max(0,Math.sin(s.tw));if(a>.05)star(s.x,s.y,s.s*a,a*.9)}
  cx.globalCompositeOperation='source-over';
  if(!exploded){
   /* quay tròn quanh trục Y (liên tục), nghiêng nhẹ X/Z; mở thư thì quay nhanh dần */
   if(!rm)ang+=dt/60*(0.62+charge*5.5);const fixA=window.PDP_RH_ANG,ry=typeof fixA==='number'?fixA:rm?.45:ang,rx=typeof fixA==='number'?0:rm?.1:.14*Math.sin(T*.6)-.04,rz=typeof fixA==='number'?0:rm?0:.06*Math.sin(T*.43);
   const L=[-.45,.55,.7],L2=[.75,-.1,-.65]; // đèn chính trước-trái-trên, đèn viền hồng phía sau-phải
   /* vòng sáng quỹ đạo (2 vòng) + bụi sáng chạy theo vòng; vẽ nửa sau trước tim, nửa trước sau tim */
   const rings=[[1.42,.2,-.16,1],[1.3,.16,-.1,-1.3]],ringAt=(rr,a)=>{const [k,e2,tl]=rr,X=Math.cos(a)*k*S*cam,Y=Math.sin(a)*k*S*cam*e2;return[HX+X*Math.cos(tl)-Y*Math.sin(tl),HY+S*.05+X*Math.sin(tl)+Y*Math.cos(tl)]};
   const ringDraw=(back)=>{cx.globalCompositeOperation='lighter';for(const rr of rings){const [k,e2,tl,spd]=rr;cx.save();cx.translate(HX,HY+S*.05);cx.rotate(tl);
     for(const [lw,al] of [[9,.05],[4,.13],[1.4,.55]]){cx.globalAlpha=al*(.75+.35*e+.5*charge);cx.strokeStyle='#ff9dbd';cx.lineWidth=lw;cx.beginPath();cx.ellipse(0,0,k*S*cam,k*S*cam*e2,0,back?Math.PI:0,back?Math.PI*2:Math.PI);cx.stroke()}cx.restore();
     for(let i=0;i<26;i++){const a=(i/26)*6.28+T*spd*.5*(1+charge*4);const s2=Math.sin(a);if(back?s2>0:s2<=0)continue;const [x,y]=ringAt(rr,a);cx.globalAlpha=.3+.6*Math.abs(Math.sin(i*1.7+T*2));cx.fillStyle='#ffe0ea';cx.fillRect(x-1,y-1,2,2)}
     const ha=(T*spd*(1+charge*4))%6.28,hs2=Math.sin(ha);if(back?hs2<=0:hs2>0){const [x,y]=ringAt(rr,ha);gr=cx.createRadialGradient(x,y,0,x,y,10);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,120,160,0)');cx.globalAlpha=1;cx.fillStyle=gr;cx.fillRect(x-10,y-10,20,20)}}
     cx.globalCompositeOperation='source-over'};
   ringDraw(1);
   const F=M.T.map(f=>{const n=rot3(f.n,ry,rx,rz),q=f.p.map(v=>proj(v,ry,rx,rz,sc,cam));return{f,n,q,z:(q[0][2]+q[1][2]+q[2][2])/3}}).sort((a,b)=>a.z-b.z);
   const shade=(o,front)=>{let n=o.n;if(!front)n=n.map(v=>-v);const dif=Math.max(0,n[0]*L[0]+n[1]*L[1]+n[2]*L[2]),rim=Math.max(0,n[0]*L2[0]+n[1]*L2[1]+n[2]*L2[2]),h=[L[0],L[1],L[2]+1],hl=Math.hypot(...h),sp=Math.pow(Math.max(0,(n[0]*h[0]+n[1]*h[1]+n[2]*h[2])/hl),22)*(o.f.gd?.25:1);/* gờ mỏng: không loé trắng thành vạch dọc khi nhìn nghiêng */const fres=Math.pow(1-Math.abs(o.n[2]),2),j=o.f.j,glow=.3*e+.7*charge;
    let r,g,b,a;if(front){const k=Math.min(1,Math.pow(dif,1.3)*(.6+.8*j)+glow*.2);r=85+170*k+20*fres+50*rim;g=0+14*k+6*fres+10*rim+14*glow;b=22+32*k+18*fres+30*rim+10*glow;r+=190*sp;g+=170*sp;b+=178*sp;a=(o.f.tb?.55:.84)+.16*sp}
    else{const k=.2+.8*Math.pow(dif,.8)*(.45+1.1*j);r=105+145*k;g=2+26*k*j+12*glow;b=24+38*k;a=1}
    return[`rgba(${Math.min(255,r|0)},${Math.min(255,g|0)},${Math.min(255,b|0)},${Math.min(1,a).toFixed(3)})`,`rgb(${Math.min(255,r|0)},${Math.min(255,g|0)},${Math.min(255,b|0)})`,sp]};
   const tri=o=>{cx.beginPath();cx.moveTo(o.q[0][0],o.q[0][1]);cx.lineTo(o.q[1][0],o.q[1][1]);cx.lineTo(o.q[2][0],o.q[2][1]);cx.closePath()};
   /* mặt phía sau (nhìn xuyên lớp ruby): tô kín, viền mỗi mặt bằng chính màu của nó để các mặt liền khít, không lộ khe sáng */
   cx.globalAlpha=1;cx.lineJoin='round';cx.lineWidth=1;const sil=[];
   for(const o of F)if(o.n[2]<=0){const [c,cs]=shade(o,0);cx.fillStyle=c;cx.strokeStyle=cs;tri(o);cx.fill();cx.stroke()}
   /* phản chiếu bên trong: lặp lại các mặt đáy nhỏ hơn, cộng sáng – như ánh sáng dội trong đá */
   if(!lite){cx.save();cx.translate(HX,HY);cx.scale(.84,.84);cx.translate(-HX,-HY);cx.globalCompositeOperation='lighter';cx.globalAlpha=.2;for(const o of F)if(o.n[2]<=0&&o.f.j>.45){cx.fillStyle=shade(o,0)[1];tri(o);cx.fill()}cx.restore();cx.globalCompositeOperation='source-over';cx.globalAlpha=1}
   /* ánh sáng phát ra từ bên trong viên ruby (mạnh lên theo nhịp tim) */
   cx.globalCompositeOperation='lighter';const ig=cx.createRadialGradient(HX-S*.15,HY-S*.2,0,HX,HY,S*1.05*cam);ig.addColorStop(0,`rgba(255,120,160,${(.24+.34*e+.6*charge).toFixed(3)})`);ig.addColorStop(.45,`rgba(255,30,80,${(.12+.18*e+.3*charge).toFixed(3)})`);ig.addColorStop(1,'rgba(255,0,60,0)');cx.fillStyle=ig;cx.beginPath();cx.arc(HX,HY,S*1.05*cam,0,6.28);cx.fill();cx.globalCompositeOperation='source-over';
   /* mặt phía trước: không vẽ đường kẻ trắng; chỉ viền bằng màu mặt để khít nhau */
   const hot=[];for(const o of F)if(o.n[2]>0){const [c,cs,sp]=shade(o,1);cx.fillStyle=c;tri(o);cx.fill();cx.globalAlpha=.55;cx.strokeStyle=cs;cx.lineWidth=.9;cx.stroke();cx.globalAlpha=1;sil.push(o);if(sp>.55)hot.push(o)}
   /* vùng viên đá (gộp các mặt trước) – dùng để giữ bóng láng và vệt sáng nằm trong viên đá */
   const clipGem=()=>{cx.beginPath();for(const o of sil){cx.moveTo(o.q[0][0],o.q[0][1]);cx.lineTo(o.q[1][0],o.q[1][1]);cx.lineTo(o.q[2][0],o.q[2][1]);cx.closePath()}cx.clip()};
   cx.save();clipGem();cx.globalCompositeOperation='lighter';
    /* bóng láng mềm theo hướng đèn (đi theo viên đá khi quay, không phải vạch cố định) */
    const lz=Math.cos(ry),gx=HX+(-.42*lz-.3*Math.sin(ry))*S*cam,gy=HY-S*.4*cam,gl=cx.createRadialGradient(gx,gy,0,gx,gy,S*.6*cam);gl.addColorStop(0,`rgba(255,230,238,${(.26+.1*e).toFixed(3)})`);gl.addColorStop(.4,'rgba(255,150,185,.1)');gl.addColorStop(1,'rgba(255,120,160,0)');cx.fillStyle=gl;cx.fillRect(gx-S*1.2,gy-S*1.2,S*2.4,S*2.4);
    /* vệt sáng thỉnh thoảng lướt chéo qua các mặt cắt */
    const sw=(T%4.2)/1.1;if(sw<1&&!rm){const x=HX+(-1.6+3.2*sw)*S*cam;const lg=cx.createLinearGradient(x-S*.35,0,x+S*.35,0);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,225,235,.42)');lg.addColorStop(1,'rgba(255,255,255,0)');cx.save();cx.translate(x,HY);cx.rotate(.5);cx.translate(-x,-HY);cx.fillStyle=lg;cx.fillRect(x-S*.35,HY-S*2,S*.7,S*4);cx.restore()}
   cx.restore();cx.globalCompositeOperation='source-over';cx.globalAlpha=1;
   /* mặt cắt bắt đèn: thỉnh thoảng loé sao 4 cánh ngay trên mặt đó */
   if(!rm&&hot.length&&Math.random()<.06*dt){const o=hot[(Math.random()*hot.length)|0];const q=[0,1].map(a=>(o.q[0][a]+o.q[1][a]+o.q[2][a])/3);burstAdd(q[0],q[1],R(9,17),1)}
   if(!rm&&Math.random()<.025*dt)burstAdd(R(W*.06,W*.94),R(H*.05,H*.6),R(6,12),0);
   if(!rm&&Math.random()<(.05+.12*e)*dt){const a=R(0,6.28),rr=S*R(.9,1.7);burstAdd(HX+Math.cos(a)*rr,HY+Math.sin(a)*rr*.85,R(5,13),0)}
   ringDraw(0);
   cx.globalCompositeOperation='lighter';for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.t+=dt/60;const k=b.t/b.d;if(k>=1){bursts.splice(i,1);continue}burstDraw(b,k)}cx.globalCompositeOperation='source-over';cx.globalAlpha=1;
   cx.globalCompositeOperation='lighter';for(const p of near){if(mov){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y<-80){p.y=H+70;p.x=R(0,W)}}cx.globalAlpha=p.a*(1+.5*e);cx.drawImage(SB,p.x-p.s/2,p.y-p.s/2,p.s,p.s)}cx.globalCompositeOperation='source-over';cx.globalAlpha=1;
   if(charge>.4&&!rm){cx.save();cx.translate(HX,HY);cx.rotate(-T*3);cx.globalCompositeOperation='lighter';cx.globalAlpha=(charge-.4)*1.2;cx.strokeStyle='#ffe0ea';cx.lineWidth=1.6;cx.setLineDash([10,14]);cx.beginPath();cx.arc(0,0,S*1.6*cam,0,6.28);cx.stroke();cx.restore();cx.globalCompositeOperation='source-over'}
   if(rv&&rt>=1.35)explode(ry,rx,rz,sc,cam)}
  /* tia sáng, hạt nổ, pháo hoa */
  if(exploded){const et=rt-1.35;cx.globalCompositeOperation='lighter';
   /* tim bay lên suốt màn pháo hoa (như lúc nhận lời cầu hôn) */
   if(et<1.9&&!rm&&Math.random()<.6*dt)parts.push({x:R(0,W),y:H+10,vx:R(-.5,.5),vy:R(-6.5,-3.5),l:1,c:Math.random()<.35?'#ffffff':'#ff5f95',s:2,h:1,hs:R(10,20),up:1});
   if(et<.7&&!rm){cx.save();cx.translate(HX,HY);for(let i=0;i<16;i++){cx.rotate(Math.PI/8);cx.globalAlpha=Math.max(0,.5*(1-et/.7));const g2=cx.createLinearGradient(0,0,0,-H*.8*Math.min(1,et*3));g2.addColorStop(0,'rgba(255,220,235,.9)');g2.addColorStop(1,'rgba(255,80,130,0)');cx.fillStyle=g2;cx.beginPath();cx.moveTo(-3,0);cx.lineTo(3,0);cx.lineTo(0,-H*.8*Math.min(1,et*3));cx.fill()}cx.restore()}
   for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.up){p.vy*=.995;p.x+=Math.sin(p.y*.03)*.6*dt;p.l=Math.min(1,Math.max(0,p.y/H)*1.6)}else{p.vx*=.955;p.vy=p.vy*.955+.04*dt;p.l-=(p.h?.008:.011)*dt}if(p.up&&p.y<-20)p.l=0;if(p.l<=0){parts.splice(i,1);continue}
    if(p.h)heartP(p.x,p.y,p.hs||(p.hs=R(8,16)),p.l,p.c==='#ffffff'?'#ffffff':'#ff6f9c');else{cx.globalAlpha=p.l;cx.fillStyle=p.c;cx.fillRect(p.x,p.y,p.s,p.s)}}
   for(let i=sparks.length-1;i>=0;i--){const p=sparks[i],px=p.x,py=p.y,dr=p.dr||.98;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.g||.03)*dt;p.vx*=dr;p.vy*=dr;p.l-=(p.gl?.009:.012)*dt;if(p.l<=0){sparks.splice(i,1);continue}
    const a=Math.min(1,p.l);if(p.tr){cx.globalAlpha=a*.55;cx.strokeStyle=p.c;cx.lineWidth=p.gl?1.4:1.8;cx.beginPath();cx.moveTo(px-(p.x-px)*2.5,py-(p.y-py)*2.5);cx.lineTo(p.x,p.y);cx.stroke()}
    const tw=p.gl||p.cr?(Math.random()<.5?1:.35):1;cx.globalAlpha=a*tw;cx.fillStyle=p.c;cx.beginPath();cx.arc(p.x,p.y,p.gl?1.6:2.4,0,6.28);cx.fill();
    if(p.cr&&p.l<.55&&!p.sp){p.sp=1;for(let k=0;k<4;k++){const an=k*Math.PI/2+R(-.3,.3);sparks.push({x:p.x,y:p.y,vx:Math.cos(an)*2,vy:Math.sin(an)*2,l:.6,c:'#fff',dr:.95,g:.02})}}}
   cx.globalCompositeOperation='source-over'}
  cx.globalAlpha=1;LV.raf=requestAnimationFrame(loop)};
 if(cx){seed();LV.raf=requestAnimationFrame(loop)}
 /* nhạc: thử phát ngay (trình duyệt chặn thì chờ lần chạm đầu tiên) */
 if(!muOff){try{if(lvAudio()){LV.ac.resume().then(()=>{if(LV.ac.state==='running'&&!LV.muted)lvPlay()}).catch(e=>console.warn('Chưa được phát nhạc tự động',e))}}catch(e){console.warn(e)}}
 /* iPhone chỉ cho mở âm thanh khi nhấc tay (touchend/click), không phải lúc vừa chạm */
 ['touchend','click'].forEach(ev=>d.addEventListener(ev,e=>{if(!e.target.closest('.rhsw')&&!LV.muted&&!muOff)lvPlay()},{passive:true}));
 const sw=d.querySelector('.rhsw');if(sw)sw.addEventListener('click',e=>{e.stopPropagation();lvMuteToggle()});lvBtn();
 $('lvGo').addEventListener('click',()=>{if(rv)return;if(!LV.muted&&!muOff)lvPlay();const go=$('lvGo');go.classList.add('go');go.disabled=true;
  const end=()=>{d.classList.add('out');document.body.classList.remove('lvon');setTimeout(()=>{cancelAnimationFrame(LV.raf);removeEventListener('resize',size);d.remove();if(!muOff)lvFloatMute()},650)};
  if(rm||!cx){d.classList.add('fast');end();return}
  rv=performance.now()/1000;d.classList.add('rv');dim.style.opacity='1';sfx('rise');setTimeout(()=>{dim.style.opacity='0'},1500);setTimeout(end,3500)});
 setTimeout(()=>$('lvGo')&&$('lvGo').focus({preventScroll:true}),300)}
/* nút tắt/bật nhạc nhỏ khi đang đọc thư (không reset bài); đóng thư thì tắt nhạc */
function lvFloatMute(){if($('lvMu2'))return;const b=document.createElement('button');b.type='button';b.id='lvMu2';b.className='lvmu lvmu2';b.addEventListener('click',lvMuteToggle);document.body.appendChild(b);lvBtn();
 const chk=setInterval(()=>{const tr=$('trip');if(!tr||!tr.classList.contains('on')||TR.role!=='recv'){lvStop();b.remove();const y=$('lvYT');if(y)y.remove();clearInterval(chk)}},800)}
document.addEventListener('keydown',e=>{const c=e.target.closest&&e.target.closest('.tmc[data-mu]');if(c&&e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();c.click()}});
/* dự phòng khi máy không vẽ được canvas: trái tim ruby tĩnh (SVG) */
function lvRuby(){const N=28,P=t=>{const x=16*Math.pow(Math.sin(t),3),y=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));return[50+x*2.85,50+y*2.85]};
 const O=[],I=[],C=[50,48];for(let i=0;i<N;i++){const t=i/N*Math.PI*2,[x,y]=P(t);O.push([x,y]);I.push([C[0]+(x-C[0])*.52,C[1]+(y-C[1])*.52])}
 const L=[-.55,-.75],shade=(pts)=>{const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length-C[0],cy=pts.reduce((a,p)=>a+p[1],0)/pts.length-C[1],d=Math.hypot(cx,cy)||1,k=(cx/d*L[0]+cy/d*L[1]);return k};
 const col=(k,j)=>{const l=Math.round(30+k*22+(j%2?6:-4)),s=88;return `hsl(${350+(j%3)},${s}%,${Math.max(14,Math.min(68,l))}%)`},pt=a=>a.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ');let f='';
 for(let i=0;i<N;i++){const j=(i+1)%N,q1=[I[i],O[i],O[j]],q2=[I[i],O[j],I[j]];f+=`<polygon points="${pt(q1)}" fill="${col(shade(q1)*1.1,i)}"/><polygon points="${pt(q2)}" fill="${col(shade(q2),i+1)}"/>`}
 for(let i=0;i<N;i++){const j=(i+1)%N,t=[C,I[i],I[j]];f+=`<polygon points="${pt(t)}" fill="${col(shade(t)*.6+.35,i)}"/>`}
 const sp=[[34,30],[62,26],[44,58],[70,48],[28,46]].map(([x,y],i)=>`<g class="lvspk" style="--d:${(i*.37).toFixed(2)}s" transform="translate(${x} ${y})"><path d="M0-6L1.2-1.2 6 0 1.2 1.2 0 6-1.2 1.2-6 0-1.2-1.2z" fill="#fff"/></g>`).join('');
 return `<svg viewBox="0 0 100 100"><defs><linearGradient id="lvrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g stroke="rgba(255,200,215,.35)" stroke-width=".35" stroke-linejoin="round">${f}</g><polygon points="${pt(O)}" fill="url(#lvrg)" stroke="rgba(255,220,230,.7)" stroke-width=".8"/>${sp}</svg>`}
/* tim trắng hồng bay lên từ nút Đồng ý */
setInterval(()=>{const b=document.querySelector('.ivcta.lv:not(.off)');if(!b||!b.offsetParent||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const h=document.createElement('i');h.className='lvfly';h.textContent='♥';h.style.left=(8+Math.random()*84)+'%';h.style.color=Math.random()<.5?'#fff':'#ffd0e4';h.style.fontSize=(10+Math.random()*10)+'px';h.style.setProperty('--dx',(Math.random()*40-20)+'px');
 b.appendChild(h);setTimeout(()=>h.remove(),1700)},380);
