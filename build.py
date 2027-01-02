"""Đóng gói bản đồ: ghép src/ thành index.html (trang web chính, GitHub Pages).

Chạy từ thư mục gốc của kho:  python3 build.py
Tuỳ chọn: python3 build.py --test  -> tạo thêm test.html có nhúng sẵn Leaflet
(dùng để chạy thử offline bằng Playwright; cần cài: npm pack leaflet@1.9.4 rồi giải nén vào .leaflet/).
"""
import json, os, shutil, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
S = lambda *p: os.path.join(ROOT, 'src', *p)
R = lambda *p: os.path.join(ROOT, *p)
rd = lambda p: open(p, encoding='utf-8').read()

tpl = rd(S('tpl5.html'))
ref = rd(S('refdata.js'))
ref = ref[:ref.rfind('const RINGS')]
i = ref.find('const DEST=['); j = ref.find('];', i) + 2
ref = ref[:i] + ref[j:]
d = json.load(open(S('data2.json'), encoding='utf-8'))
d['pois'] = json.load(open(S('pois.json'), encoding='utf-8'))
d['venues'] = json.load(open(S('venues.json'), encoding='utf-8'))
sv = rd(S('survey.json')).strip()

out = (tpl.replace('/*REF*/', ref)
          .replace('/*DATA*/', json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
          .replace('/*SURVEY*/', sv)
          .replace('/*TRIP*/', rd(S('trip.js'))))
# Thiệp mời hẹn hò: địa chỉ máy chủ Apps Script (tools/loi-moi.gs) lấy từ src/loi-moi-api.txt;
# để trống = "thiệp đơn giản" (không lưu trạng thái). Có thể ghi đè bằng biến môi trường INVITE_API khi chạy thử.
api = os.environ.get('INVITE_API', rd(S('loi-moi-api.txt')).strip() if os.path.exists(S('loi-moi-api.txt')) else '')
assert api == '' or api.startswith('https://script.google.com/') or os.environ.get('INVITE_API'), 'loi-moi-api.txt phải là link Web app của Apps Script'
out = out.replace("'/*INVITE_API*/'", json.dumps(api))
inv = rd(S('invite.html')).replace("'/*INVITE_API*/'", json.dumps(api))
# Mẫu lời mời + cách mã hoá link ngắn: chép đúng khối /*IVTPL-START*/…/*IVTPL-END*/ từ tpl5 sang thiệp mời
_a = tpl.index('/*IVTPL-START*/'); _b = tpl.index('/*IVTPL-END*/') + len('/*IVTPL-END*/')
inv = inv.replace('/*IVTPL*/', tpl[_a:_b])
open(R('invite.html'), 'w', encoding='utf-8').write(inv)
trk = rd(S('track.html')).replace("'/*INVITE_API*/'", json.dumps(api))  # trang người thân xem hành trình
open(R('track.html'), 'w', encoding='utf-8').write(trk)
shutil.copy(S('invite-og.jpg'), R('invite-og.jpg'))
shutil.copy(S('invite-og-ruby.jpg'), R('invite-og-ruby.jpg'))  # ảnh xem trước link thư mời: tim ruby căn giữa (02/01/2027)
for _p in ('moi.html', 'dong-y.html'):  # trang trung gian cho link thư mời ngắn (xem trước Messenger có tiêu đề)
    shutil.copy(S(_p), R(_p))
# số phiên bản đang xuất bản (CLAUDE.md mục 1c) – ghi vào trang để biết đang xem bản nào
ver = rd(R('PHIEN-BAN')).strip() if os.path.exists(R('PHIEN-BAN')) else '1'
out = out.replace('<head>', f'<head>\n<meta name="pdp-version" content="{ver}">', 1)
open(R('index.html'), 'w', encoding='utf-8').write(out)
open(R('survey.json'), 'w', encoding='utf-8').write(sv + '\n')
shutil.copy(S('venues.json'), R('venues.json'))
print('Đã tạo index.html', round(len(out) / 1024), 'KB')

if '--test' in sys.argv:
    L = R('.leaflet', 'package', 'dist')
    js, css = rd(os.path.join(L, 'leaflet.js')), rd(os.path.join(L, 'leaflet.css'))
    t = (out.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>', '<script>' + js + '</script>')
            .replace('<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">', '<style>' + css + '</style>'))
    open(R('test.html'), 'w', encoding='utf-8').write(t)
    print('Đã tạo test.html')
