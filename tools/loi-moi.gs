/* =====================================================================
   MÁY CHỦ THIỆP MỜI HẸN HÒ + CHIA SẺ HÀNH TRÌNH – Google Apps Script + Google Sheet (miễn phí)
   ---------------------------------------------------------------------
   Vì sao cần: trang bản đồ là web tĩnh (GitHub Pages) nên không tự lưu được
   trạng thái lời mời giữa 2 máy, cũng không giấu được chi tiết buổi hẹn.
   Máy chủ này:
     • lưu lời mời (Google Sheet "LoiMoi"),
     • chỉ trả chi tiết buổi hẹn (giờ, nơi, điểm đón, đường đi) SAU KHI người ấy bấm Đồng ý,
     • chặn bấm trùng (LockService), hết hạn, huỷ,
     • báo email cho người gửi khi người ấy trả lời (nếu người gửi điền email),
     • gọi AI viết lời mời – khoá AI cất ở Script Properties, KHÔNG nằm trong trang web,
     • (25/12) thư mời jackpot: người ấy bấm "Đồng ý" → tự gửi Gmail báo cho người gửi kèm file lịch (.ics),
       người ấy điền Gmail → gửi lịch + mail nhắc trước giờ hẹn 12 tiếng (sheet "NhacLich", tự chạy 10 phút/lần),
     • chia sẻ hành trình cho người thân (sheet "HanhTrinh"): lưu vị trí MỚI NHẤT + 40 điểm gần nhất,
       chỉ ai có link mới xem được, tự hết hạn sau tối đa 24 giờ.

   TRIỂN KHAI (5 phút):
     1. Vào https://script.google.com → New project → dán toàn bộ file này (thay Code.gs).
     2. (Tuỳ chọn – AI viết lời mời) Project Settings → Script properties → thêm
          GEMINI_KEY  = khoá lấy ở https://aistudio.google.com/apikey
          GEMINI_MODEL = (tuỳ chọn) tên model, mặc định 'gemini-2.5-flash'
        Không có khoá thì trang tự dùng mẫu soạn sẵn.
     3. Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone → Deploy,
        cấp quyền (Sheets, gửi email, gọi URL ngoài). Lần đầu chạy sẽ tự tạo Google Sheet "Thiệp mời hẹn hò".
     4. Copy "Web app URL" (dạng https://script.google.com/macros/s/…/exec) dán vào file
        src/loi-moi-api.txt trong kho, chạy python3 build.py, rồi đẩy lên theo quy tắc chung.
   ===================================================================== */

var SHEET_NAME = 'LoiMoi';
var COLS = ['id', 'secret_hash', 'owner_hash', 'pub', 'priv', 'status', 'created_at', 'expires_at', 'responded_at', 'sender_email', 'appointment_id'];
var MAX_JSON = 12000;          // giới hạn kích thước mỗi phần (ký tự)
var MAX_DAYS = 30;             // lời mời sống tối đa 30 ngày
var TRK_SHEET = 'HanhTrinh';
var TCOLS = ['id', 'secret_hash', 'owner_hash', 'pub', 'pos', 'status', 'created_at', 'expires_at', 'updated_at'];
var TRK_MAX_H = 24, TRK_TRAIL = 40;

/* ---------------- lõi xử lý (thuần, dùng chung cho Apps Script và bản chạy thử) ---------------- */
function handle_(req, store, tstore) {
  var a = String(req && req.action || '');
  if (a === 'ping') return { ok: true, ai: aiReady_() };
  if (a === 'gen') return gen_(req.params || {});
  if (a === 'create') return create_(req, store);
  if (a === 'view') return view_(req, store);
  if (a === 'respond') return respond_(req, store);
  if (a === 'status') return ownerOp_(req, store, false);
  if (a === 'cancel') return ownerOp_(req, store, true);
  if (a === 'hen_ok') return henOk_(req);
  if (a === 'trk_create') return trkCreate_(req, tstore);
  if (a === 'trk_view') return trkView_(req, tstore);
  if (a === 'trk_push') return trkPush_(req, tstore);
  return { err: 'unknown action' };
}
function create_(req, store) {
  var pub = req.pub || {}, priv = req.priv || {};
  var ps = JSON.stringify(pub), vs = JSON.stringify(priv);
  if (ps.length > MAX_JSON || vs.length > MAX_JSON) return { err: 'too large' };
  if (!pub.msg || String(pub.msg).length < 2) return { err: 'missing message' };
  var now = now_();
  var exp = Number(req.expires_at) || 0;
  if (!(exp > now)) exp = now + 7 * 864e5;
  exp = Math.min(exp, now + MAX_DAYS * 864e5);
  var id = rand_(10), secret = rand_(24), owner = rand_(24);
  store.put({ id: id, secret_hash: sha_(secret), owner_hash: sha_(owner), pub: ps, priv: vs, status: 'PENDING',
    created_at: now, expires_at: exp, responded_at: '', sender_email: clean_(req.sender_email, 120), appointment_id: clean_(req.appointment_id, 60) });
  return { ok: true, invitation_id: id, token: id + '.' + secret, owner_token: id + '.' + owner, status: 'PENDING', created_at: now, expires_at: exp };
}
function find_(token, store, field) {
  var m = String(token || '').match(/^([A-Za-z0-9]{10})\.([A-Za-z0-9]{24})$/);
  if (!m) return null;
  var r = store.get(m[1]);
  if (!r || !same_(r[field], sha_(m[2]))) return null;
  return r;
}
function live_(r, store) {
  if (r.status === 'PENDING' && now_() > Number(r.expires_at)) { r.status = 'EXPIRED'; store.update(r); }
  return r;
}
function view_(req, store) {
  var r = find_(req.token, store, 'secret_hash');
  if (!r) return { err: 'not found', status: 'INVALID' };
  live_(r, store);
  var o = { ok: true, status: r.status, pub: JSON.parse(r.pub), expires_at: Number(r.expires_at) };
  if (r.status === 'ACCEPTED') o.priv = JSON.parse(r.priv);       // chi tiết chỉ có sau khi đồng ý
  return o;
}
function respond_(req, store) {
  var r = find_(req.token, store, 'secret_hash');
  if (!r) return { err: 'not found', status: 'INVALID' };
  live_(r, store);
  var act = String(req.answer || '');
  if (act !== 'accept' && act !== 'decline') return { err: 'bad answer' };
  if (r.status === 'ACCEPTED' && act === 'accept') return { ok: true, status: 'ACCEPTED', priv: JSON.parse(r.priv), already: true };
  if (r.status !== 'PENDING') return { ok: false, status: r.status, pub: JSON.parse(r.pub) };
  r.status = act === 'accept' ? 'ACCEPTED' : 'DECLINED';
  r.responded_at = now_();
  store.update(r);
  notify_(r);
  var o = { ok: true, status: r.status };
  if (r.status === 'ACCEPTED') o.priv = JSON.parse(r.priv);
  return o;
}
function ownerOp_(req, store, cancel) {
  var r = find_(req.owner_token, store, 'owner_hash');
  if (!r) return { err: 'not found', status: 'INVALID' };
  live_(r, store);
  if (cancel) {
    if (r.status !== 'PENDING') return { ok: false, status: r.status };
    r.status = 'CANCELLED'; r.responded_at = now_(); store.update(r);
  }
  return { ok: true, status: r.status, responded_at: r.responded_at || null, expires_at: Number(r.expires_at) };
}
/* ---------------- chia sẻ hành trình ---------------- */
function pos_(p) {
  if (!p || !p.c || p.c.length !== 2) return null;
  var la = Number(p.c[0]), ln = Number(p.c[1]);
  if (!(la >= -90 && la <= 90 && ln >= -180 && ln <= 180)) return null;
  return { c: [Math.round(la * 1e5) / 1e5, Math.round(ln * 1e5) / 1e5], acc: Math.max(0, Math.min(99999, Math.round(Number(p.acc) || 0))), t: now_() };
}
function trkCreate_(req, store) {
  var pub = req.pub || {}, ps = JSON.stringify(pub);
  if (ps.length > MAX_JSON) return { err: 'too large' };
  if (!pub.to || !pub.to.n) return { err: 'missing destination' };
  var now = now_(), h = Math.max(1, Math.min(TRK_MAX_H, Number(req.hours) || 12)), exp = now + h * 36e5;
  var id = rand_(10), secret = rand_(24), owner = rand_(24), p = pos_(req.pos);
  store.put({ id: id, secret_hash: sha_(secret), owner_hash: sha_(owner), pub: ps, pos: JSON.stringify({ last: p, trail: p ? [p] : [] }),
    status: 'ACTIVE', created_at: now, expires_at: exp, updated_at: p ? now : '' });
  return { ok: true, id: id, token: id + '.' + secret, owner_token: id + '.' + owner, status: 'ACTIVE', expires_at: exp };
}
function trkLive_(r, store) {
  if (r.status === 'ACTIVE' && now_() > Number(r.expires_at)) { r.status = 'EXPIRED'; store.update(r); }
  return r;
}
function trkView_(req, store) {
  var r = find_(req.token, store, 'secret_hash');
  if (!r) return { err: 'not found', status: 'INVALID' };
  trkLive_(r, store);
  var P = JSON.parse(r.pos || '{}');
  return { ok: true, status: r.status, pub: JSON.parse(r.pub), pos: P.last || null, trail: P.trail || [], updated_at: Number(r.updated_at) || null, expires_at: Number(r.expires_at), now: now_() };
}
function trkPush_(req, store) {
  var r = find_(req.owner_token, store, 'owner_hash');
  if (!r) return { err: 'not found', status: 'INVALID' };
  trkLive_(r, store);
  if (r.status !== 'ACTIVE') return { ok: false, status: r.status };
  var p = pos_(req.pos), P = JSON.parse(r.pos || '{}');
  if (p) { P.last = p; P.trail = (P.trail || []).concat([p]).slice(-TRK_TRAIL); r.updated_at = now_(); }
  var st = String(req.status || '');
  if (st === 'ARRIVED' || st === 'STOPPED') { r.status = st; r.updated_at = now_(); }
  r.pos = JSON.stringify(P);
  store.update(r);
  return { ok: true, status: r.status, updated_at: Number(r.updated_at) || null };
}
function clean_(s, n) { return String(s || '').replace(/[\r\n<>]/g, ' ').trim().slice(0, n); }
function same_(a, b) { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

/* ---------------- AI viết lời mời (chạy trên máy chủ, khoá không lộ ra web) ---------------- */
function aiReady_() { try { return !!prop_('GEMINI_KEY'); } catch (e) { return false; } }
function gen_(p) {
  var key = prop_('GEMINI_KEY');
  if (!key) return { err: 'ai off' };
  var model = prop_('GEMINI_MODEL') || 'gemini-2.5-flash';
  var tones = { romantic: 'lãng mạn, ngọt ngào, giàu cảm xúc nhưng không sến', funny: 'hài hước, tinh nghịch, dí dỏm, hơi thả thính', cute: 'đáng yêu, nhẹ nhàng, tự nhiên', luxury: 'sang trọng, tinh tế, chín chắn, tự tin', poetic: 'thơ mộng, như một cảnh phim, giàu hình ảnh', direct: 'chân thành, thẳng thắn, tự nhiên, không phóng đại' };
  var tone = p.message_tone === 'custom' ? clean_(p.custom_style, 200) : (tones[p.message_tone] || tones.cute);
  var prompt = [
    'Viết MỘT lời mời đi hẹn hò bằng tiếng Việt, 3–5 câu ngắn, như người thật nhắn cho người mình thích.',
    'Giọng văn: ' + tone + '.',
    'Người viết xưng "' + clean_(p.self, 20) + '", gọi người nhận là "' + clean_(p.other, 20) + '". BẮT BUỘC dùng đúng cách xưng hô này.',
    p.sender_name ? 'Tên/biệt danh người viết: ' + clean_(p.sender_name, 40) + '.' : '',
    p.recipient_name ? 'Tên/biệt danh người nhận: ' + clean_(p.recipient_name, 40) + '.' : '',
    p.relationship ? 'Quan hệ hiện tại: ' + clean_(p.relationship, 80) + '.' : '',
    p.custom_instruction ? 'Yêu cầu thêm: ' + clean_(p.custom_instruction, 200) + '.' : '',
    p.appointment_context ? 'Bối cảnh (chỉ gợi ý không khí, KHÔNG nêu ngày giờ, địa chỉ, tên quán): ' + clean_(p.appointment_context, 160) + '.' : '',
    'Không nêu ngày, giờ, địa chỉ hay tên địa điểm. Tránh sáo rỗng, tránh lời lẽ quá thân mật hay gây áp lực. Có thể dùng 1–2 emoji. Chỉ trả về nội dung lời mời, không thêm giải thích.'
  ].filter(String).join('\n');
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key), {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 1.0, maxOutputTokens: 300 } })
  });
  if (res.getResponseCode() !== 200) return { err: 'ai error ' + res.getResponseCode() };
  var j = JSON.parse(res.getContentText());
  var t = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts.map(function (x) { return x.text || ''; }).join('').trim();
  return t ? { ok: true, text: t.slice(0, 1200), ai: true } : { err: 'ai empty' };
}

/* ---------------- báo cho người gửi ---------------- */
function notify_(r) {
  if (!r.sender_email || typeof MailApp === 'undefined') return;
  var pub = JSON.parse(r.pub), who = pub.rn || 'Người ấy';
  var ok = r.status === 'ACCEPTED';
  try {
    MailApp.sendEmail(r.sender_email, ok ? '💗 ' + who + ' đã đồng ý đi hẹn hò!' : who + ' đã trả lời lời mời của bạn',
      ok ? who + ' vừa bấm Đồng ý lời mời hẹn hò của bạn. Chúc hai bạn có buổi hẹn thật vui! 💗'
         : who + ' chưa thể nhận lời lần này. Không sao đâu – cảm ơn bạn đã mời thật dễ thương. 🌷');
  } catch (e) { }
}

/* ---------------- 25/12: đồng ý thư mời jackpot → báo Gmail + lịch + nhắc trước 12 tiếng ---------------- */
var NHAC_SHEET = 'NhacLich';
var NCOLS = ['id', 'email', 'title', 'start', 'due', 'place', 'detail', 'sent'];
var MAIL_DAY_MAX = 80, MAIL_ADDR_DAY_MAX = 6;
function okMail_(s) { return /^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/i.test(String(s || '').trim()); }
function mailQuota_(to) { // chặn bị lợi dụng gửi thư rác: tối đa 80 thư/ngày, 6 thư/ngày cho mỗi địa chỉ
  var pr = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd');
  var all = +(pr.getProperty('m_' + day) || 0), one = +(pr.getProperty('m_' + day + '_' + sha_(to).slice(0, 12)) || 0);
  if (all >= MAIL_DAY_MAX || one >= MAIL_ADDR_DAY_MAX) return false;
  pr.setProperty('m_' + day, String(all + 1)); pr.setProperty('m_' + day + '_' + sha_(to).slice(0, 12), String(one + 1));
  return true;
}
function henK_(k) {
  k = k || {};
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(String(k.t || ''))) return null;
  var start = new Date(k.t + ':00+07:00').getTime(), dur = Math.max(30, Math.min(600, +k.d || 120));
  if (!(start > now_() - 3600e3 && start < now_() + 60 * 864e5)) return null;
  var ll = function (c) { return c && c.length === 2 && isFinite(c[0]) && isFinite(c[1]) ? [+c[0], +c[1]] : null; };
  return { start: start, dur: dur, title: clean_(k.n, 80) || 'Hẹn hò 💗', place: clean_(k.p, 80), c: ll(k.c), pick: clean_(k.b, 80), bc: ll(k.bc) };
}
function henDetail_(K, forSender) {
  var g = function (c) { return 'https://www.google.com/maps/search/?api=1&query=' + c[0] + ',' + c[1]; };
  return [K.pick ? (forSender ? '🚗 Đón người ấy ở: ' : '🚗 Người ấy đón bạn ở: ') + K.pick + (K.bc ? ' ' + g(K.bc) : '') : 'Hai bạn gặp nhau ở quán',
    K.place ? '📍 Nơi hẹn: ' + K.place + (K.c ? ' ' + g(K.c) : '') : ''].filter(String).join('\n');
}
function henWhen_(ms) { return Utilities.formatDate(new Date(ms), 'Asia/Ho_Chi_Minh', "HH:mm 'ngày' dd/MM/yyyy"); }
function henIcs_(K, detail) {
  var f = function (ms) { return Utilities.formatDate(new Date(ms), 'UTC', "yyyyMMdd'T'HHmmss'Z'"); };
  var q = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, function (m) { return '\\' + m; }).replace(/\n/g, '\\n'); };
  var al = function (m, t) { return ['BEGIN:VALARM', 'TRIGGER:-PT' + m + 'M', 'ACTION:DISPLAY', 'DESCRIPTION:' + q(t), 'END:VALARM']; };
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PDP//Hen ho//VI', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + rand_(16) + '@pdp', 'DTSTAMP:' + f(now_()),
    'DTSTART:' + f(K.start), 'DTEND:' + f(K.start + K.dur * 60e3), 'SUMMARY:' + q(K.title), 'LOCATION:' + q(K.place ? K.place + ', Thái Nguyên' : 'Thái Nguyên'), 'DESCRIPTION:' + q(detail)]
    .concat(al(720, 'Còn 12 tiếng nữa là tới buổi hẹn 💗'), al(60, 'Còn 1 tiếng nữa là tới buổi hẹn 💗'), ['END:VEVENT', 'END:VCALENDAR']);
  return Utilities.newBlob(L.join('\r\n'), 'text/calendar', 'lich-hen.ics');
}
function henMail_(to, subject, body, K, detail) {
  if (!okMail_(to) || !mailQuota_(to)) return false;
  try { MailApp.sendEmail({ to: to, subject: subject, body: body, attachments: [henIcs_(K, detail)], name: 'Bản đồ Phan Đình Phùng' }); return true; } catch (e) { return false; }
}
function henOk_(req) {
  var K = henK_(req.k);
  if (!K) return { err: 'bad time' };
  var s = String(req.s_email || '').trim(), r = String(req.r_email || '').trim(), sent = {}, st = sheetStore_(NHAC_SHEET, NCOLS);
  if (s && okMail_(s)) {
    var dS = henDetail_(K, true);
    sent.sender = henMail_(s, '💗 Người ấy đã đồng ý đi hẹn hò!', 'Người ấy vừa đồng ý lời mời của bạn.\n\n🕒 ' + henWhen_(K.start) + '\n' + dS + '\n\nMở file lich-hen.ics đính kèm để thêm vào Lịch. Mình cũng sẽ gửi mail nhắc trước giờ hẹn 12 tiếng.', K, dS);
    if (sent.sender) st.put({ id: rand_(12), email: s, title: K.title, start: K.start, due: K.start - 12 * 3600e3, place: K.place, detail: dS, sent: '' });
  }
  if (r && okMail_(r)) {
    var dR = henDetail_(K, false);
    sent.recv = henMail_(r, '📅 Lịch hẹn của bạn: ' + K.title, 'Bạn đã đồng ý buổi hẹn 💗\n\n🕒 ' + henWhen_(K.start) + '\n' + dR + '\n\nMở file lich-hen.ics đính kèm để thêm vào Lịch. Trước giờ hẹn 12 tiếng mình sẽ gửi mail nhắc bạn.', K, dR);
    if (sent.recv) st.put({ id: rand_(12), email: r, title: K.title, start: K.start, due: K.start - 12 * 3600e3, place: K.place, detail: dR, sent: '' });
  }
  ensureNhac_();
  return { ok: !!(sent.sender || sent.recv), sent: sent };
}
function ensureNhac_() {
  try { if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'nhacLich'; })) ScriptApp.newTrigger('nhacLich').timeBased().everyMinutes(10).create(); } catch (e) { }
}
/* chạy tự động 10 phút/lần: tới giờ (trước giờ hẹn 12 tiếng) thì gửi mail nhắc */
function nhacLich() {
  var sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')).getSheetByName(NHAC_SHEET);
  if (!sh || sh.getLastRow() < 2) return;
  var V = sh.getRange(2, 1, sh.getLastRow() - 1, NCOLS.length).getValues(), t = now_();
  V.forEach(function (v, i) {
    var o = {}; NCOLS.forEach(function (c, j) { o[c] = v[j]; });
    if (o.sent || !(+o.due <= t) || !(+o.start > t)) return;
    try { MailApp.sendEmail({ to: o.email, subject: '⏰ Nhắc lịch: ' + o.title + ' lúc ' + henWhen_(+o.start), body: 'Còn khoảng ' + Math.max(1, Math.round((+o.start - t) / 3600e3)) + ' tiếng nữa là tới buổi hẹn 💗\n\n🕒 ' + henWhen_(+o.start) + '\n' + o.detail, name: 'Bản đồ Phan Đình Phùng' }); } catch (e) { return; }
    sh.getRange(i + 2, NCOLS.indexOf('sent') + 1).setValue(new Date());
  });
}

/* ---------------- phần riêng của Apps Script ---------------- */
function doGet() { return out_({ ok: true, ai: aiReady_() }); }
function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ err: 'bad json' }); }
  var mutating = /^(create|respond|cancel|trk_create|trk_push|hen_ok)$/.test(String(req.action));
  var trk = /^trk_/.test(String(req.action));
  var lock = mutating ? LockService.getScriptLock() : null;
  try {
    if (lock) lock.waitLock(15000);
    return out_(handle_(req, trk ? null : sheetStore_(SHEET_NAME, COLS), trk ? sheetStore_(TRK_SHEET, TCOLS) : null));
  } catch (err) {
    return out_({ err: String(err && err.message || err) });
  } finally { if (lock) try { lock.releaseLock(); } catch (e2) { } }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }
function now_() { return Date.now(); }
function rand_(n) {
  var s = '', abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  while (s.length < n) { var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random() + Date.now()); for (var i = 0; i < b.length && s.length < n; i++) s += abc.charAt(((b[i] % 256) + 256) % abc.length); }
  return s;
}
function sha_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s)).map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, '0'); }).join(''); }
function sheetStore_(NAME, C) {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('SHEET_ID'), ss;
  if (id) ss = SpreadsheetApp.openById(id);
  else { ss = SpreadsheetApp.create('Thiệp mời hẹn hò'); props.setProperty('SHEET_ID', ss.getId()); }
  var sh = ss.getSheetByName(NAME);
  if (!sh) { sh = ss.insertSheet(NAME); sh.appendRow(C); sh.setFrozenRows(1); }
  function rowOf(id) { var f = sh.getRange('A:A').createTextFinder(id).matchEntireCell(true).findNext(); return f ? f.getRow() : 0; }
  function toObj(v) { var o = {}; C.forEach(function (c, i) { o[c] = v[i]; }); return o; }
  return {
    get: function (id) { var r = rowOf(id); return r ? toObj(sh.getRange(r, 1, 1, C.length).getValues()[0]) : null; },
    put: function (o) { sh.appendRow(C.map(function (c) { return o[c]; })); },
    update: function (o) { var r = rowOf(o.id); if (r) sh.getRange(r, 1, 1, C.length).setValues([C.map(function (c) { return o[c]; })]); }
  };
}
