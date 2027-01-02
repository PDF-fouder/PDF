// 31/12/2026: lấy giá bán lẻ xăng dầu Petrolimex vùng 1 (đồng/lít) từ webgia.com (trang Petrolimex mã hoá dữ liệu, máy đọc không được),
// ghi ra gia-xang.json. Chạy cùng GitHub Action .github/workflows/gia-vang.yml, 8 tiếng/lần.
// Lấy lỗi hoặc số bất thường thì giữ file cũ (ok:false, err). Giá đổi so với lần trước thì ghi lại giờ đổi (eff).
import fs from 'node:fs';
const OUT = process.argv[2] || 'gia-xang.json';
const SRC = 'https://webgia.com/gia-xang-dau/petrolimex/';
const UA = { 'user-agent': 'Mozilla/5.0 (bando-doxe-phandinhphung; cap nhat gia 8 tieng/lan)' };
const num = s => +String(s).replace(/[.,\s]/g, '');
// "Xăng E10 RON 95 mức 5" → "Xăng E10 RON 95-V" (cách ghi Petrolimex)
const LV = { 5: 'V', 4: 'IV', 3: 'III', 2: 'II' };
export const label = n => n.trim().replace(/\s+mức\s+(\d)$/i, (_, d) => '-' + (LV[d] || d));
export function parseWebgiaXang(html) {
  const i = html.indexOf('<th class="text-right">Vùng 1</th>');
  if (i < 0) throw new Error('webgia xăng: không thấy bảng Vùng 1');
  const tb = html.slice(i, html.indexOf('</table>', i));
  const rows = [...tb.matchAll(/<th>\s*(?:<a[^>]*>)?([^<]+?)(?:<\/a>)?\s*<\/th>\s*<td[^>]*>([\d.]+)<\/td>/g)].map(m => [label(m[1]), num(m[2])]);
  if (rows.length < 4) throw new Error('webgia xăng: đọc được ' + rows.length + ' dòng');
  for (const [n, v] of rows) if (!(v > 8000 && v < 80000)) throw new Error('giá bất thường ' + n + ' ' + v);
  if (!rows.some(r => /RON 95-III/.test(r[0]))) throw new Error('webgia xăng: không thấy RON 95-III');
  return rows;
}
const nowVN = () => new Date(Date.now() + 7 * 3600e3);
const fmtVN = d => d.toISOString().replace(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+).*/, '$3/$2/$1 $4:$5');
if (import.meta.url === `file://${process.argv[1]}`) {
  // bảng giá đã biết lúc viết công cụ (Petrolimex vùng 1 từ 15h00 24/12/2026) – dùng làm "lần trước" khi chưa có file cũ, để không ghi sai ngày áp dụng
  const SEED = { eff: '15h00 ngày 24/12/2026', rows: [['Xăng E10 RON 95-V', 20930], ['Xăng E10 RON 95-III', 18630], ['Xăng E5 RON 92-II', 17900], ['Dầu DO 0,001S-V', 24450], ['Dầu DO 0,05S-II', 22350], ['Dầu hỏa 2-K', 22020]] };
  let old = {};
  try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) { console.log('Chưa có file cũ:', e.message); }
  if (!old.rows) old = { ...SEED, seed: true };
  let out;
  try {
    const r = await fetch(SRC, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const rows = parseWebgiaXang(await r.text()), d = nowVN();
    const same = JSON.stringify(rows) === JSON.stringify(old.rows || null);
    // Petrolimex thường đổi giá lúc 15h00 ngày điều chỉnh; phát hiện sau 15h thì ghi "15h00 ngày …", trước 15h ghi "ngày …"
    const day = fmtVN(d).slice(0, 10), eff = same && old.eff ? old.eff : (d.getUTCHours() >= 15 ? '15h00 ngày ' : 'ngày ') + day;
    out = { unit: 'đồng/lít', region: 'Petrolimex vùng 1', src: SRC, eff, checked: fmtVN(d), ok: true, rows };
  } catch (e) {
    console.error('xăng', e.message);
    if (old.seed) throw e;
    out = { ...old, ok: false, err: String(e.message).slice(0, 160), checked: fmtVN(nowVN()) };
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(JSON.stringify(out));
}
