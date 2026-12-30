// 29/12/2026: lấy giá vàng 9999 (nhẫn tròn trơn) của 3 hãng có cửa hàng ở TP Thái Nguyên,
// ghi ra gia-vang.json (đơn vị: nghìn đồng / chỉ). Chạy bằng GitHub Action .github/workflows/gia-vang.yml
// Hãng nào lấy lỗi thì giữ số cũ (kèm giờ cũ) và ghi lỗi ra console.
import fs from 'node:fs';

const OUT = process.argv[2] || 'gia-vang.json';
const UA = { 'user-agent': 'Mozilla/5.0 (bando-doxe-phandinhphung; cap nhat gia vang 30 phut/lan)' };

const decode = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const text = html => decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const num = s => +String(s).replace(/[.,\s]/g, '');

export function parseBTMC(html) {
  const t = text(html);
  const m = t.match(/NHẪN TRÒN TRƠN BẢO TÍN MINH CHÂU 999\.9 \(24k\) (\d{4,6}) (\d{4,6})/i);
  if (!m) throw new Error('BTMC: không thấy dòng nhẫn tròn trơn');
  const at = (t.match(/Cập nhật lúc (\d\d\/\d\d\/\d{4} \d\d:\d\d)/) || [])[1] || '';
  return { buy: num(m[1]), sell: num(m[2]), at };          // trang ghi sẵn 1 = 1.000 đ / chỉ
}
export function parsePNJ(json) {
  const j = typeof json === 'string' ? JSON.parse(json) : json;
  for (const loc of j.locations || []) for (const g of loc.gold_type || [])
    if (/^Nhẫn Trơn PNJ 999\.9$/i.test(String(g.name).trim()))
      return { buy: num(g.gia_mua) / 10, sell: num(g.gia_ban) / 10, at: String(g.updated_at || '').slice(0, 16) }; // nghìn đ/lượng → /chỉ
  throw new Error('PNJ: không thấy "Nhẫn Trơn PNJ 999.9"');
}
export function parseKimTin(html) {
  const m0 = /id=["']?(?:mobile-)?gold-area-panel-TN\b/i.exec(html);   // bảng riêng "Khu vực Thái Nguyên" (bản máy tính hoặc điện thoại)
  if (!m0) throw new Error('Kim Tín: không thấy bảng khu vực Thái Nguyên');
  const seg = decode(html.slice(m0.index, m0.index + 8000));
  const m = seg.match(/NHẪN TRÒN TRƠN[\s\S]*?<td>\s*(\d{4,6})\s*<td>\s*(\d{4,6})/i);
  if (!m) throw new Error('Kim Tín: không đọc được giá');
  return { buy: num(m[1]), sell: num(m[2]), at: '' };            // 1 = 1.000 đ / chỉ
}

const SHOPS = [
  { k: 'btmc', n: 'Bảo Tín Minh Châu', sp: 'Nhẫn tròn trơn 999.9', addr: '223 Lương Ngọc Quyến', src: 'https://btmc.vn/',
    get: async () => parseBTMC(await (await fetch('https://btmc.vn/', { headers: UA })).text()) },
  { k: 'pnj', n: 'PNJ', sp: 'Nhẫn trơn PNJ 999.9', addr: 'Chi nhánh PNJ Thái Nguyên', src: 'https://giavang.pnj.com.vn/',
    get: async () => parsePNJ(await (await fetch('https://edge-cf-api.pnj.io/ecom-frontend/v3/get-gold-price', { headers: UA })).text()) },
  { k: 'kimtin', n: 'Kim Tín', sp: 'Nhẫn tròn trơn 999.9 (khu vực Thái Nguyên)', addr: '25 Hoàng Văn Thụ, P. Phan Đình Phùng', src: 'https://kimtin.com.vn/',
    get: async () => parseKimTin(await (await fetch('https://kimtin.com.vn/', { headers: UA })).text()) },
];

const nowVN = () => new Date(Date.now() + 7 * 3600e3).toISOString().replace(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+).*/, '$3/$2/$1 $4:$5');

if (import.meta.url === `file://${process.argv[1]}`) {
  let old = {};
  try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) { console.log('Chưa có file cũ:', e.message); }
  const prev = Object.fromEntries((old.shops || []).map(s => [s.k, s]));
  const shops = [];
  for (const s of SHOPS) {
    const { get, ...meta } = s;
    try {
      const r = await get();
      if (!(r.buy > 1000 && r.sell >= r.buy && r.sell < 100000)) throw new Error('giá bất thường ' + JSON.stringify(r));
      shops.push({ ...meta, buy: r.buy, sell: r.sell, at: r.at || nowVN(), ok: true });
    } catch (e) {
      console.error(s.k, e.message);
      if (prev[s.k]) shops.push({ ...prev[s.k], ok: false });
    }
  }
  const out = { unit: 'nghìn đồng/chỉ', checked: nowVN(), shops };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(JSON.stringify(out));
}
