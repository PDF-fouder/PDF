/* ---------- Vòng quay chọn quán ---------- */
const VEN=D.venues||[];
const TRIPL=L.layerGroup().addTo(map);
const CUN={viet:'Món Việt',han:'Món Hàn',nhat:'Món Nhật',thai:'Món Thái',trung:'Món Hoa',au:'Món Âu',nhanh:'Đồ ăn nhanh',chay:'Món chay'};
const prTxt=v=>v.prt||(PRN[v.pr]+(v.pe?' (ước tính)':''));
const PRN={1:'Dưới 100k',2:'100–200k',3:'200–300k',4:'300–500k',5:'Trên 500k'};
const KN={food:'Ăn uống',cafe:'Cà phê',fun:'Vui chơi',hotel:'Khách sạn / nhà nghỉ',park:'Công viên / đi dạo',cinema:'Rạp phim'};
const KCAT={food:'food',cafe:'cafe',fun:'cafe',hotel:'hotel',park:'cult',cinema:'cult'};
const TR={veh:(()=>{try{return localStorage.getItem('pdp_vehicle')||''}catch(_){return''}})(),pickBy:(()=>{try{return localStorage.getItem('pdp_pickby')==='me'?'me':'recv'}catch(_){return'recv'}})(),preV:null,x:{},xo:{},first:'food',pick:null,pickN:'',rad:5,scope:'pick',who:'fam',n:4,partner:null,partnerN:'',cu:[],dish:[],pmax:0,sp:[],avoid:[],st:[],sets:[],si:0,respin:1,cur:null,legFrom:null,corridor:null};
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
const hqLink=()=>{const w=TR.when&&TR.when.d?TR.when.d.slice(2).replace(/-/g,'')+String(TR.when.h).padStart(2,'0')+String(TR.when.m).padStart(2,'0'):'';
 const f=[1,hqC(TR.pick),TR.partner?hqC(TR.partner):'',hqN(TR.pickN,TR.pick),TR.partner?hqN(TR.partnerN,TR.partner):'',w,TR.first==='food'?'':TR.first||'',(TR.cu||[]).join('.'),TR.pmax||'',(TR.st||[]).join('.'),(TR.avoid||[]).join('.'),TR.x.avoid?hqT(TR.x.avoid):'',TR.scope==='pick'?'':TR.scope||'','',TR.veh||'',...(TR.pickBy==='me'&&TR.preV?[hqN(TR.preV.n,TR.preV.c),hqC(TR.preV.c)]:[])];
 return location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,'')+'moi.html?h='+f.join('~').replace(/~+$/,'')};
/* 23/12: rút gọn link bằng is.gd (JSONP, không cần máy chủ riêng); lỗi thì thử v.gd, vẫn lỗi thì dùng link dài */
/* 02/01/2027: link thư mời có chữ LoveMessage (vd is.gd/LoveMessage_k3x9p) cho dễ tin; trùng tên thì thử tên khác, rồi mới dùng link ngắn thường */
function shortLink(u,ms=3500){const one=(h,alias)=>new Promise(res=>{const cb='__sl'+Date.now()+Math.floor(Math.random()*1e4),s=document.createElement('script');let done=false;const end=v=>{if(done)return;done=true;try{delete window[cb]}catch(_){window[cb]=undefined}s.remove();res(v)};window[cb]=d=>end(d&&d.shorturl||'');s.onerror=()=>end('');s.src='https://'+h+'/create.php?format=json&callback='+cb+'&url='+encodeURIComponent(u)+(alias?'&shorturl='+alias:'');document.head.appendChild(s);setTimeout(()=>end(''),ms)});
 const love=/moi\.html/.test(u),al=()=>'LoveMessage_'+Math.random().toString(36).slice(2,7);
 const tryH=h=>love?one(h,al()).then(r=>r||one(h,al())).then(r=>r||one(h)):one(h);
 return tryH('is.gd').then(r=>r||tryH('v.gd')).then(r=>r||u)}
window.PDP_shortLink=shortLink;
const hqP=h=>{const f=h.split('~');const L=s=>s?s.split('.'):[];const A=hqCD(f[1]),B=f[2]?hqCD(f[2]):null;if(!A)return null;const w=f[5]&&/^\d{10}$/.test(f[5])?{d:'20'+f[5].slice(0,2)+'-'+f[5].slice(2,4)+'-'+f[5].slice(4,6),h:+f[5].slice(6,8),m:+f[5].slice(8,10)}:null;
 let ax='';try{ax=f[11]?decodeURIComponent(f[11]):''}catch(_){ax=f[11]}
 return{A,B,An:hqND(f[3],A),Bn:B?hqND(f[4],B):'',w,f:f[6]||'food',cu:L(f[7]),pm:+f[8]||0,st:L(f[9]),av:L(f[10]),ax,sc:f[12]||'pick',veh:/^(car|moto|bike|walk)$/.test(f[14]||'')?f[14]:'',se:(()=>{try{const m=f[13]?decodeURIComponent(f[13]):'';return okMail(m)?m:''}catch(_){return''}})(),pv:(()=>{const c=f[16]?hqCD(f[16]):null;if(!c||!f[15])return null;const n=hqND(f[15],c);return n?{n,c}:null})()}};
const HQ_T='Người ấy có lời mời gửi tới bạn trong bức thư ❤️ Bấm vào để đọc nhé';
async function hqShare(u){try{if(navigator.share&&isMobile()){await navigator.share({title:HQ_T,text:HQ_T,url:u});return}}catch(_){return}
 try{await navigator.clipboard.writeText(HQ_T+'\n'+u);toast('Đã sao chép thư mời – dán gửi người ấy nhé')}catch(_){const i=$('tHqU');if(i){const d=i.closest('details');if(d)d.open=true;i.select();toast('Chọn sẵn link rồi, bấm sao chép nhé')}}}
async function hqRead(){const m=location.hash.match(/^#hq=([A-Za-z0-9_-]+)/),n=location.hash.match(/^#h=(1~[^#]+)/);if(!m&&!n)return;let p;try{p=n?hqP(n[1]):hqD(m[1])}catch(_){p=null}if(!p){toast('Link thư mời bị lỗi');return}
 if(!p||!Array.isArray(p.A))return;if(!Array.isArray(p.B))p.B=null;resetPts();
 Object.assign(TR,{who:'date',role:'recv',pick:p.A,pickN:p.An||'Điểm xuất phát',partner:p.B,partnerN:p.B?(p.Bn==='Nhà người ấy'?'Nhà bạn':(p.Bn||'Điểm đón')):'',veh:p.veh||'',needB:!p.B,noPick:false,rvTold:false,rvOk:false,rvMailed:false,rvK:null,inviterMail:p.se||'',preV:p.pv||null,preSkip:false,nk:null,rk:null,first:p.f||'food',cuS:p.cu||[],cu:[],cuAny:false,dishAny:false,pmax:p.pm||0,st:p.st||[],avoidS:p.av||[],avoidSX:p.ax||'',avoid:[],dish:[],scope:p.sc||'pick',x:{},xo:{},sendURL:''});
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
 const svp=t.closest('[data-svp]');if(svp){const p=svLoad()[+svp.dataset.svp];if(p){TR.pick=p.c;TR.pickN=p.n;TR.pickSaved=false;if(TR.partner){corr(p.c,TR.partner)}$('trip').innerHTML=tripHTML();drawTripPins();map.panTo(p.c);toast('Đã chọn: '+p.n)}return}
 const svx=t.closest('[data-svx]');if(svx){const p=svLoad()[+svx.dataset.svx];if(p){svDel(p.c);$('trip').innerHTML=tripHTML();toast('Đã xoá: '+p.n)}return}
 if(t.closest('#tClose')){closeTrip();if(!TR.cur)setTripMode(false);afterTripClose();return}
 if(t.closest('#tGps')){if(!navigator.geolocation){toast('Trình duyệt không cho lấy vị trí');return}toast('Đang lấy vị trí của bạn…');navigator.geolocation.getCurrentPosition(p=>{TR.pick=[p.coords.latitude,p.coords.longitude];TR.pickN='Vị trí của tôi';$('trip').innerHTML=tripHTML();drawTripPins()},()=>toast('Không lấy được vị trí. Hãy chọn trên bản đồ.'),{enableHighAccuracy:true,timeout:8000});return}
 if(t.closest('#tMap')||t.closest('#tPartner')){const isP=!!t.closest('#tPartner'),RV=TR.role==='recv';closeTrip();toast(isP?(RV?'Chạm vào bản đồ tại chỗ bạn muốn được đón':'Chạm vào bản đồ tại nhà người ấy'):'Chạm vào bản đồ tại điểm xuất phát');
  cancelMapPick();TR.mp=async ev=>{TR.mp=null;const c=[+ev.latlng.lat.toFixed(5),+ev.latlng.lng.toFixed(5)];if(isP){TR.partner=c;TR.partnerN=RV?'Điểm chọn trên bản đồ':'Nhà người ấy';rvB();if(TR.pick){corr(TR.pick,c)}}else{TR.pick=c;TR.pickN='Điểm chọn trên bản đồ';if(TR.partner){corr(c,TR.partner)}}drawTripPins();openTrip()};map.once('click',TR.mp);return}
 if(t.closest('#tPartnerX')){TR.noPick=true;TR.partner=null;TR.corridor=null;rvB();$('trip').innerHTML=tripHTML();drawTripPins();return}
 if(t.closest('#tSolo')){const prev=TR.mate?TR.mate.i:-1;let i;do{i=Math.floor(Math.random()*MATES.length)}while(i===prev);TR.mate={i,st:'scan'};const tok=TR.mateTok=(TR.mateTok||0)+1;reTrip();
  setTimeout(()=>{if(TR.mateTok!==tok||!TR.mate)return;TR.mate.st='show';reTrip()},900);return}
 if(t.closest('#tInvite')){const m=TR.mate;if(!m)return;m.st='sent';const tok=TR.mateTok=(TR.mateTok||0)+1;reTrip();toast('Đã gửi lời mời tới '+MATES[m.i].n);setTimeout(()=>mateAnswer(tok),2000);return}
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
 if(t.closest('#tSend')){if(!TR.pick){toast('Chọn điểm xuất phát (A) trước đã');return}if(TR.pickBy==='me'&&!TR.preV){toast('Quay chọn quán trước đã');return}
  toast('Đang tạo link thư mời…');TR.sendURL=await shortLink(hqLink());if(!TR.partner)setTimeout(()=>toast('Chưa có nhà người ấy – người ấy sẽ tự chọn khi mở thư'),1600);reTrip();const h=$('tHq');if(h)h.scrollIntoView({block:'center',behavior:'smooth'});hqShare(TR.sendURL);return}
 if(t.closest('#tHqC')){const u=TR.sendURL;try{await navigator.clipboard.writeText(HQ_T+'\n'+u);toast('Đã sao chép thư mời')}catch(_){const i=$('tHqU');if(i){const d=i.closest('details');if(d)d.open=true;i.select();document.execCommand&&document.execCommand('copy');toast('Đã chọn link, sao chép giúp mình nhé')}}return}
 if(t.closest('#tHqS')){const u=TR.sendURL;if(navigator.share){try{await navigator.share({title:HQ_T,text:HQ_T,url:u})}catch(_){}}else hqShare(u);return}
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
 $('trip').innerHTML=tripHTML();drawTripPins();map.panTo(x.c);toast(x.local?'Đã chọn: '+x.n:'Đã chọn và lưu lại: '+x.n)}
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

/* ===== 02/01/2027: MÀN CHÀO NGƯỜI NHẬN THƯ MỜI =====
   Tim lớn đập thình thịch, tim bay ngập trời, pháo hoa, đôi thỏ con nắm tay đi dạo dưới màn hình, nhạc hộp nhạc (5 giai điệu tự soạn, chọn ngẫu nhiên).
   Bấm "Xem thư mời" mới hiện thư + bản đồ. Trình duyệt chỉ cho phát nhạc sau lần chạm đầu tiên, nên nhạc bật khi chạm màn hình hoặc bấm nút. */
const LV_SONGS=[ // [nhịp (giây/phách), nốt giai điệu MIDI (0 = nghỉ), hợp âm mỗi 4 phách] – giai điệu tự soạn cho web
 [.34,[72,76,79,76,74,77,81,77,72,76,79,84,83,79,76,0, 71,74,79,74,72,76,79,76,69,72,76,81,79,77,76,0],[[60,64,67],[62,65,69],[60,64,67],[55,59,62],[55,59,62],[60,64,67],[57,60,64],[53,57,60]]],
 [.3,[76,74,72,74,76,76,76,0,74,74,74,0,76,79,79,0, 76,74,72,74,76,76,76,72,74,74,76,74,72,0,0,0],[[60,64,67],[60,64,67],[55,59,62],[60,64,67],[60,64,67],[60,64,67],[55,59,62],[60,64,67]]],
 [.32,[67,72,74,76,74,72,69,67,65,69,72,74,72,69,67,0, 67,72,76,79,77,76,74,72,71,72,74,76,72,0,0,0],[[60,64,67],[57,60,64],[53,57,60],[55,59,62],[60,64,67],[52,55,59],[53,57,60],[55,59,62]]],
 [.36,[79,0,76,77,79,0,84,83,81,0,77,79,81,0,79,77, 76,0,72,74,76,0,79,77,76,74,72,71,72,0,0,0],[[60,64,67],[60,64,67],[53,57,60],[53,57,60],[57,60,64],[55,59,62],[53,57,60],[60,64,67]]],
 [.28,[72,74,76,79,81,79,76,74,72,74,76,72,69,72,74,0, 74,76,79,81,84,81,79,76,77,76,74,72,74,72,0,0],[[60,64,67],[57,60,64],[60,64,67],[55,59,62],[55,59,62],[57,60,64],[53,57,60],[60,64,67]]]];
const LV={ac:null,on:false,song:null,timer:0,step:0,t0:0,raf:0,muted:false};
function lvNote(ctx,out,f,t,d,g,type){const o=ctx.createOscillator(),v=ctx.createGain();o.type=type;o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.012);v.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(v).connect(out);o.start(t);o.stop(t+d+.05)}
function lvPlay(){if(LV.muted)return;try{if(!LV.ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;LV.ac=new A();LV.out=LV.ac.createGain();LV.out.gain.value=.5;LV.out.connect(LV.ac.destination)}
  if(LV.ac.state==='suspended')LV.ac.resume();if(LV.on)return;LV.on=true;LV.song=LV.song||LV_SONGS[Math.floor(Math.random()*LV_SONGS.length)];LV.step=0;LV.t0=LV.ac.currentTime+.08;lvTick();lvBtn()}
 catch(err){console.warn('Không phát được nhạc',err)}}
function lvTick(){if(!LV.on||!LV.ac)return;const [bt,mel,ch]=LV.song,ctx=LV.ac,mf=n=>440*Math.pow(2,(n-69)/12);
 while(LV.t0<ctx.currentTime+.6){const i=LV.step%mel.length,n=mel[i];
  if(n){lvNote(ctx,LV.out,mf(n),LV.t0,1.1,.16,'sine');lvNote(ctx,LV.out,mf(n+12),LV.t0,.5,.035,'triangle')}
  if(i%4===0){const c=ch[(i/4)%ch.length];c.forEach((m,k)=>lvNote(ctx,LV.out,mf(m),LV.t0+k*.03,bt*4,.028,'sine'))}
  LV.step++;LV.t0+=bt}
 LV.timer=setTimeout(lvTick,150)}
function lvStop(){LV.on=false;clearTimeout(LV.timer);lvBtn()}
function lvBtn(){document.querySelectorAll('.lvmu').forEach(b=>{b.textContent=LV.on?'🔊':'🔇';b.setAttribute('aria-label',LV.on?'Tắt nhạc':'Bật nhạc');b.classList.toggle('lvhint',!LV.on&&!LV.muted)})}
function lvMuteToggle(){if(LV.on){LV.muted=true;lvStop()}else{LV.muted=false;lvPlay()}}
/* 10 thú con tự vẽ (không dùng nhân vật có bản quyền): nắm tay nhau nhảy qua lại ở mép dưới màn hình */
const LV_PETS=[['bunny','#fff','#ffc7dc','#ff6fa8'],['bear','#c98b5e','#e8b48c','#7cc4ff'],['chick','#ffe066','#ffb347','#ff6fa8'],['pig','#ffb7c9','#ff8fab','#a78bfa'],['panda','#fff','#2f2a33','#34d399'],
 ['fox','#ff9a4d','#fff','#60a5fa'],['hamster','#f5d2a0','#fff2dc','#f472b6'],['penguin','#3b4a6b','#fff','#fbbf24'],['frog','#8fdc7a','#fff','#f87171'],['lamb','#fff7e6','#f4d9b0','#818cf8']];
function lvPet([k,c1,c2,sc],i){const st='#e7b9cc',eye='<circle cx="25" cy="37" r="2.1" fill="#4a3340"/><circle cx="35" cy="37" r="2.1" fill="#4a3340"/><circle cx="25.7" cy="36.3" r=".7" fill="#fff"/><circle cx="35.7" cy="36.3" r=".7" fill="#fff"/>',
 mouth='<path d="M28 42.5q2 1.8 4 0" stroke="#4a3340" stroke-width="1.3" fill="none" stroke-linecap="round"/>',blush='<ellipse cx="21" cy="42" rx="2.8" ry="1.8" fill="#ff8fb5" opacity=".65"/><ellipse cx="39" cy="42" rx="2.8" ry="1.8" fill="#ff8fb5" opacity=".65"/>';
 const E={bunny:`<ellipse cx="23" cy="14" rx="5" ry="13" fill="${c1}" stroke="${st}"/><ellipse cx="23" cy="15" rx="2.3" ry="9" fill="${c2}"/><ellipse cx="37" cy="14" rx="5" ry="13" fill="${c1}" stroke="${st}"/><ellipse cx="37" cy="15" rx="2.3" ry="9" fill="${c2}"/>`,
  bear:`<circle cx="19" cy="25" r="6" fill="${c1}"/><circle cx="19" cy="25" r="3" fill="${c2}"/><circle cx="41" cy="25" r="6" fill="${c1}"/><circle cx="41" cy="25" r="3" fill="${c2}"/>`,
  chick:`<path d="M30 21q-3-7 1-9q-1 5 3 6" fill="${c2}"/>`,pig:`<path d="M17 28l2-10 8 6z" fill="${c2}"/><path d="M43 28l-2-10-8 6z" fill="${c2}"/>`,
  panda:`<circle cx="19" cy="25" r="6" fill="${c2}"/><circle cx="41" cy="25" r="6" fill="${c2}"/>`,fox:`<path d="M16 30l3-15 9 9z" fill="${c1}"/><path d="M44 30l-3-15-9 9z" fill="${c1}"/><path d="M19 27l1.5-7 4 4z" fill="#fff"/><path d="M41 27l-1.5-7-4 4z" fill="#fff"/>`,
  hamster:`<circle cx="19" cy="26" r="4.5" fill="${c1}"/><circle cx="41" cy="26" r="4.5" fill="${c1}"/>`,penguin:'',frog:`<circle cx="23" cy="25" r="6" fill="${c1}"/><circle cx="37" cy="25" r="6" fill="${c1}"/>`,
  lamb:`<g fill="${c1}" stroke="${st}" stroke-width=".8"><circle cx="21" cy="26" r="5"/><circle cx="30" cy="23" r="5.5"/><circle cx="39" cy="26" r="5"/></g><ellipse cx="15" cy="35" rx="4" ry="2.5" fill="${c2}"/><ellipse cx="45" cy="35" rx="4" ry="2.5" fill="${c2}"/>`}[k];
 const face={panda:`<ellipse cx="25" cy="37" rx="3.6" ry="4.4" fill="${c2}" transform="rotate(-15 25 37)"/><ellipse cx="35" cy="37" rx="3.6" ry="4.4" fill="${c2}" transform="rotate(15 35 37)"/><circle cx="25" cy="37" r="1.5" fill="#fff"/><circle cx="35" cy="37" r="1.5" fill="#fff"/>${mouth}`,
  pig:`${eye}<ellipse cx="30" cy="42" rx="5" ry="3.4" fill="${c2}"/><circle cx="28.3" cy="42" r=".9" fill="#b8546f"/><circle cx="31.7" cy="42" r=".9" fill="#b8546f"/>`,chick:`${eye}<path d="M27.5 41l2.5 2.5 2.5-2.5z" fill="${c2}"/>`,penguin:`<ellipse cx="30" cy="40" rx="10" ry="8.5" fill="${c2}"/>${eye}<path d="M27.5 42l2.5 2.5 2.5-2.5z" fill="#fbbf24"/>`,
  fox:`<ellipse cx="30" cy="42" rx="8" ry="5.5" fill="${c2}"/>${eye}<circle cx="30" cy="40.5" r="1.3" fill="#4a3340"/>${mouth}`,hamster:`<ellipse cx="30" cy="42" rx="9" ry="6" fill="${c2}"/>${eye}${mouth}`,frog:`<circle cx="23" cy="25" r="2.2" fill="#4a3340"/><circle cx="37" cy="25" r="2.2" fill="#4a3340"/><path d="M24 41q6 4 12 0" stroke="#4a3340" stroke-width="1.3" fill="none" stroke-linecap="round"/>`}[k]||`${eye}${mouth}`;
 const body=k==='penguin'?`<ellipse cx="30" cy="61" rx="14" ry="13" fill="${c1}"/><ellipse cx="30" cy="63" rx="9" ry="9" fill="${c2}"/>`:`<ellipse cx="30" cy="61" rx="14" ry="13" fill="${c1}" stroke="${st}"/>`;
 const arm=`<path d="M17 57q-9 0-17-4" stroke="${st}" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M17 57q-9 0-17-4" stroke="${c1}" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="M43 57q9 0 17-4" stroke="${st}" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M43 57q9 0 17-4" stroke="${c1}" stroke-width="4.2" fill="none" stroke-linecap="round"/>`;
 return `<svg class="lvpet" style="--d:${(i*.12).toFixed(2)}s" viewBox="0 0 60 80" aria-hidden="true">${arm}${body}${E}<circle cx="30" cy="38" r="14.5" fill="${k==='penguin'?c1:c1}" stroke="${k==='penguin'?c1:st}"/>${k==='penguin'?'':''}${face}${k==='frog'||k==='panda'?'':blush}<path d="M19 50q11 6 22 0" stroke="${sc}" stroke-width="3.6" fill="none" stroke-linecap="round"/><ellipse cx="24" cy="74" rx="4.6" ry="3" fill="${c1}" stroke="${st}"/><ellipse cx="36" cy="74" rx="4.6" ry="3" fill="${c1}" stroke="${st}"/></svg>`}
/* trái tim ruby nhiều mặt cắt (tính từ đường cong trái tim), lấp lánh */
function lvRuby(){const N=28,P=t=>{const x=16*Math.pow(Math.sin(t),3),y=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));return[50+x*2.85,50+y*2.85]};
 const O=[],I=[],C=[50,48];for(let i=0;i<N;i++){const t=i/N*Math.PI*2,[x,y]=P(t);O.push([x,y]);I.push([C[0]+(x-C[0])*.52,C[1]+(y-C[1])*.52])}
 const L=[-.55,-.75],shade=(pts)=>{const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length-C[0],cy=pts.reduce((a,p)=>a+p[1],0)/pts.length-C[1],d=Math.hypot(cx,cy)||1,k=(cx/d*L[0]+cy/d*L[1]);return k};
 const col=(k,j)=>{const l=Math.round(30+k*22+(j%2?6:-4)),s=88;return `hsl(${350+(j%3)},${s}%,${Math.max(14,Math.min(68,l))}%)`},pt=a=>a.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ');let f='';
 for(let i=0;i<N;i++){const j=(i+1)%N,q1=[I[i],O[i],O[j]],q2=[I[i],O[j],I[j]];f+=`<polygon points="${pt(q1)}" fill="${col(shade(q1)*1.1,i)}"/><polygon points="${pt(q2)}" fill="${col(shade(q2),i+1)}"/>`}
 for(let i=0;i<N;i++){const j=(i+1)%N,t=[C,I[i],I[j]];f+=`<polygon points="${pt(t)}" fill="${col(shade(t)*.6+.35,i)}"/>`}
 const sp=[[34,30],[62,26],[44,58],[70,48],[28,46]].map(([x,y],i)=>`<g class="lvspk" style="--d:${(i*.37).toFixed(2)}s" transform="translate(${x} ${y})"><path d="M0-6L1.2-1.2 6 0 1.2 1.2 0 6-1.2 1.2-6 0-1.2-1.2z" fill="#fff"/></g>`).join('');
 return `<svg viewBox="0 0 100 100"><defs><linearGradient id="lvrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g stroke="rgba(255,200,215,.35)" stroke-width=".35" stroke-linejoin="round">${f}</g><polygon points="${pt(O)}" fill="url(#lvrg)" stroke="rgba(255,220,230,.7)" stroke-width=".8"/>${sp}</svg>`}
function loveSplash(){if($('lvS'))return;const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const d=document.createElement('div');d.id='lvS';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Bạn nhận được một thư mời');
 d.innerHTML=`<canvas id="lvC" aria-hidden="true"></canvas>
  <button type="button" class="lvmu lvhint" aria-label="Bật nhạc">🔇</button>
  <div class="lvmid"><div class="lvheart" id="lvH" aria-hidden="true">${lvRuby()}</div>
   <h2 class="lvt">Người ấy muốn gửi tới bạn một lời mời đặc biệt ❤️</h2>
   <button type="button" class="lvgo" id="lvGo"><span>💌 Xem thư mời</span></button><p class="lvtap">Chạm để bật nhạc 🎵</p></div>
  <div class="lvwalk" aria-hidden="true"><div class="lvgrp l"><div class="lvrow">${LV_PETS.slice(0,5).map(lvPet).join('')}</div></div><div class="lvgrp r"><div class="lvrow">${LV_PETS.slice(5).map((p,i)=>lvPet(p,i+5)).join('')}</div></div></div>`;
 document.body.appendChild(d);document.body.classList.add('lvon');
 const cv=$('lvC'),cx=cv.getContext('2d');let W=0,H=0,dpr=Math.min(2,devicePixelRatio||1);
 const size=()=>{W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0)};size();addEventListener('resize',size);
 const HC=['#ff4f9a','#ff85b8','#ffffff','#ffb3d1','#e83e91'],hearts=[],sparks=[],max=rm?25:(W<600?70:120);
 const heart=(x,y,s,c,a)=>{cx.save();cx.globalAlpha=a;cx.translate(x,y);cx.scale(s/30,s/30);cx.fillStyle=c;cx.beginPath();cx.moveTo(0,8);cx.bezierCurveTo(-15,-4,-9,-16,0,-9);cx.bezierCurveTo(9,-16,15,-4,0,8);cx.fill();cx.restore()};
 const rings=[],HE=$('lvH');let beatAt=0;
 const burst=(x,y,r)=>{const n=rm?8:(W<600?16:24);for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.3,v=2.4+Math.random()*2.6;hearts.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,s:7+Math.random()*9,v:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,w:0,c:['#ff2d6f','#ff7eb3','#ffffff','#ffc2da'][i%4],a:1,fade:1})}};
 const pinkBoom=(x,y)=>{const n=rm?16:(W<600?40:60);for(let i=0;i<n;i++){const a=Math.PI*2*i/n,v=3.2;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c:i%3?'#ff5fa2':'#ffc2da',ring:1})}};
 const beat=t=>{if(!HE)return;const ph=((t-beatAt)%1000)/1000,sc=ph<.14?1+.16*Math.sin(ph/.14*Math.PI/2):ph<.28?1.16-.16*((ph-.14)/.14):ph<.42?1+.1*Math.sin((ph-.28)/.14*Math.PI/2):ph<.7?1.1-.1*((ph-.42)/.28):1;HE.style.transform=`scale(${sc.toFixed(3)})`;
  const k=Math.floor((t-beatAt)/1000);if(k!==beat.k){beat.k=k;const r=HE.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height*.5;rings.push({x,y,r:r.width*.42,max:r.width*(W<600?1.05:.95),a:.9,done:false});if(k%2===1)setTimeout(()=>pinkBoom(x,y),260)}};
 const boom=()=>{const x=W*(.15+Math.random()*.7),y=H*(.1+Math.random()*.35),c=['#ff5fa2','#ff8cc0','#ffc2da','#ffffff','#ff3d8f','#ffd6e8'][Math.floor(Math.random()*6)],n=rm?18:(W<600?56:80);cx.save();cx.globalAlpha=.9;cx.fillStyle='#fff';cx.shadowColor=c;cx.shadowBlur=30;cx.beginPath();cx.arc(x,y,9,0,6.28);cx.fill();cx.restore();
  for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.2,v=2.2+Math.random()*2.6;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c})}};
 let last=0,nb=0;const loop=t=>{if(!$('lvS'))return;const dt=Math.min(50,t-(last||t))/16.7;last=t;cx.clearRect(0,0,W,H);
  if(hearts.filter(h=>!h.fade).length<max&&Math.random()<(rm?.05:.3))hearts.push({x:Math.random()*W,y:-20,s:10+Math.random()*22,v:.6+Math.random()*1.4,w:Math.random()*6.28,c:HC[Math.floor(Math.random()*HC.length)],a:.55+Math.random()*.45});
  beat(t);for(let i=rings.length-1;i>=0;i--){const g=rings[i];g.r+=(g.max-g.r)*.06*dt;g.a-=.016*dt;const gr=cx.createRadialGradient(g.x,g.y,g.r*.55,g.x,g.y,g.r);gr.addColorStop(0,'rgba(255,60,120,0)');gr.addColorStop(.75,`rgba(255,120,170,${Math.max(0,g.a*.55).toFixed(3)})`);gr.addColorStop(1,'rgba(255,220,235,0)');cx.fillStyle=gr;cx.beginPath();cx.arc(g.x,g.y,g.r,0,6.28);cx.fill();
   if(!g.done&&g.r>g.max*.82){g.done=true;burst(g.x,g.y,g.r*.8)}if(g.a<=0)rings.splice(i,1)}
  for(let i=hearts.length-1;i>=0;i--){const h=hearts[i];if(h.fade){h.x+=h.vx*dt;h.y+=h.vy*dt;h.vx*=.97;h.vy=h.vy*.97+.03*dt;h.a-=.018*dt;if(h.a<=0){hearts.splice(i,1);continue}}else{h.y+=h.v*dt;h.w+=.03*dt;h.x+=Math.sin(h.w)*.6*dt}heart(h.x,h.y,h.s,h.c,Math.max(0,h.a));if(h.y>H+30)hearts.splice(i,1)}
  if(t>nb){boom();nb=t+(rm?2600:650+Math.random()*700)}
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.035*dt;p.vx*=.985;p.l-=.0105*dt;if(p.l<=0){sparks.splice(i,1);continue}
   cx.globalAlpha=Math.max(0,p.l);cx.fillStyle=p.c;cx.shadowColor=p.c;cx.shadowBlur=8;cx.beginPath();cx.arc(p.x,p.y,3.2,0,6.28);cx.fill();cx.shadowBlur=0}
  cx.globalAlpha=1;LV.raf=requestAnimationFrame(loop)};LV.raf=requestAnimationFrame(loop);
 d.addEventListener('pointerdown',e=>{if(!e.target.closest('.lvmu')&&!LV.muted)lvPlay();d.querySelector('.lvtap')?.remove()},{once:false});
 d.querySelector('.lvmu').addEventListener('click',e=>{e.stopPropagation();lvMuteToggle()});
 $('lvGo').addEventListener('click',()=>{if(!LV.muted)lvPlay();d.classList.add('out');document.body.classList.remove('lvon');
  setTimeout(()=>{cancelAnimationFrame(LV.raf);removeEventListener('resize',size);d.remove();lvFloatMute()},650)});
 setTimeout(()=>$('lvGo')&&$('lvGo').focus(),300)}
/* nút tắt/bật nhạc nhỏ khi đang đọc thư; đóng thư thì tắt nhạc */
function lvFloatMute(){if($('lvMu2'))return;const b=document.createElement('button');b.type='button';b.id='lvMu2';b.className='lvmu lvmu2';b.addEventListener('click',lvMuteToggle);document.body.appendChild(b);lvBtn();
 const chk=setInterval(()=>{const tr=$('trip');if(!tr||!tr.classList.contains('on')||TR.role!=='recv'){lvStop();b.remove();clearInterval(chk)}},800)}
/* tim trắng hồng bay lên từ nút Đồng ý */
setInterval(()=>{const b=document.querySelector('.ivcta.lv:not(.off)');if(!b||!b.offsetParent||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const h=document.createElement('i');h.className='lvfly';h.textContent='♥';h.style.left=(8+Math.random()*84)+'%';h.style.color=Math.random()<.5?'#fff':'#ffd0e4';h.style.fontSize=(10+Math.random()*10)+'px';h.style.setProperty('--dx',(Math.random()*40-20)+'px');
 b.appendChild(h);setTimeout(()=>h.remove(),1700)},380);
