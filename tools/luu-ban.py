#!/usr/bin/env python3
"""Lưu bản web ĐANG xuất bản vào thư mục "kỳ lân tái sinh" rồi tăng số phiên bản.

Chạy trên nhánh main, NGAY TRƯỚC khi gộp bản nháp (CLAUDE.md mục 1b, bước 6):
    python3 tools/luu-ban.py "tóm tắt ngắn của lần xuất bản MỚI"

Việc script làm:
  1. Đọc PHIEN-BAN (số phiên bản đang chạy trên web; chưa có file thì coi là 1).
  2. Chép các file web đang chạy (index.html, invite.html, track.html, ảnh, json…) vào
     "kỳ lân tái sinh/v<số>/" – bản đó vẫn mở được bằng link riêng.
  3. Ghi thông tin vào "kỳ lân tái sinh/danh-sach.json" và dựng lại trang mục lục
     "kỳ lân tái sinh/index.html".
  4. Tăng PHIEN-BAN lên 1 – đây là số của bản sắp xuất bản.
Không xoá, không sửa bản cũ nào đã lưu.
"""
import json, os, shutil, subprocess, sys, html, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCH = os.path.join(ROOT, 'kỳ lân tái sinh')
VF = os.path.join(ROOT, 'PHIEN-BAN')
WEB = ['index.html', 'invite.html', 'track.html', 'invite-og.jpg', 'invite-og-ruby.jpg', 'venues.json', 'survey.json']
SITE = 'https://pdf-fouder.github.io/PDF/'


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def main():
    note = ' '.join(sys.argv[1:]).strip()
    if git('rev-parse', '--abbrev-ref', 'HEAD') != 'main':
        sys.exit('Phải chạy trên nhánh main (bản đang xuất bản).')
    cur = int(open(VF, encoding='utf-8').read().strip() or 1) if os.path.exists(VF) else 1
    dst = os.path.join(ARCH, f'v{cur}')
    if os.path.exists(dst):
        sys.exit(f'Đã có "kỳ lân tái sinh/v{cur}" – không ghi đè. Kiểm tra lại PHIEN-BAN.')
    os.makedirs(dst)
    saved = []
    for f in WEB:
        if os.path.exists(os.path.join(ROOT, f)):
            shutil.copy2(os.path.join(ROOT, f), os.path.join(dst, f))
            saved.append(f)
    lf = os.path.join(ARCH, 'danh-sach.json')
    lst = json.load(open(lf, encoding='utf-8')) if os.path.exists(lf) else []
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).strftime('%Y-%m-%d %H:%M')
    lst.insert(0, {'phien_ban': cur, 'luu_luc': now, 'commit': git('rev-parse', '--short', 'HEAD'),
                   'ngay_commit': git('log', '-1', '--format=%cd', '--date=format:%Y-%m-%d %H:%M'), 'file': saved})
    if lst and note:
        lst[0]['bi_thay_boi'] = f'v{cur + 1}: {note}'
    json.dump(lst, open(lf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    rows = ''.join(
        f'<li><a href="v{x["phien_ban"]}/index.html"><b>Phiên bản {x["phien_ban"]}</b></a>'
        f'<span>dùng tới {html.escape(x["luu_luc"])} · commit {html.escape(x["commit"])}</span>'
        + (f'<small>Sau đó: {html.escape(x["bi_thay_boi"])}</small>' if x.get('bi_thay_boi') else '') + '</li>'
        for x in lst)
    open(os.path.join(ARCH, 'index.html'), 'w', encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Kỳ lân tái sinh – các bản web cũ</title>
<style>body{{margin:0;background:#111318;color:#eef0f4;font:15px/1.5 -apple-system,"Segoe UI",Roboto,Arial,sans-serif}}
main{{max-width:640px;margin:0 auto;padding:32px 20px}}h1{{font-size:22px;margin:0 0 4px}}p{{color:#9aa2ad;margin:0 0 20px}}
ul{{list-style:none;margin:0;padding:0}}li{{padding:14px 0;border-bottom:1px solid rgba(255,255,255,.08)}}
a{{color:#8cc8ff;text-decoration:none}}span,small{{display:block;color:#9aa2ad;font-size:13px}}</style></head>
<body><main><h1>🦄 Kỳ lân tái sinh</h1><p>Các bản web đã từng xuất bản. Bản đang chạy: <a href="{SITE}">phiên bản {cur + 1}</a>.</p>
<ul>{rows}</ul></main></body></html>
''')
    open(VF, 'w', encoding='utf-8').write(f'{cur + 1}\n')
    print(f'Đã lưu bản v{cur} vào "kỳ lân tái sinh/v{cur}" ({len(saved)} file). Bản sắp xuất bản: v{cur + 1}.')


if __name__ == '__main__':
    main()
