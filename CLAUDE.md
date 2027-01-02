# Hướng dẫn cho Claude khi sửa kho này

Kho này là trang **Bản đồ đỗ xe phường Phan Đình Phùng, Thái Nguyên**
(web: https://pdf-fouder.github.io/PDF/). Có **2 người cùng sửa**,
mỗi người dùng Claude của mình. Trả lời người dùng bằng tiếng Việt.

## 0. Mở đầu mỗi phiên – tự làm, không cần người dùng yêu cầu

1. `git pull origin main`.
2. Xác định người dùng hiện tại là ai trong `.github/thanh-vien.json` (dựa vào lời người dùng
   hoặc tên trong phiên trước). Chưa rõ thì hỏi 1 câu ngắn: "Bạn là Hoàng hay Kniusocute?".
   Nếu thành viên của người dùng còn để trống `github`: hỏi tên đăng nhập GitHub (không phải email; xem ở
   github.com → ảnh đại diện góc phải) rồi điền vào và commit – để người kia gắn tên báo được cho họ.
3. Đọc `NHAT-KY.md` (trên cả `main` và nhánh `ban-nhap`: `git fetch origin ban-nhap` rồi
   `git show origin/ban-nhap:NHAT-KY.md`). Các mục của **người kia** nằm phía trên mục gần nhất của người dùng hiện tại
   là những thay đổi người dùng chưa biết → **mở đầu câu trả lời** bằng 1 đoạn tóm tắt ngắn, dễ hiểu
   ("Từ lần trước, <tên> đã sửa: …"), rồi mới làm yêu cầu. Không có gì mới thì không nhắc.
4. Đọc `DUYET.md` trên `ban-nhap`. Nếu có thay đổi đang chờ mà người dùng hiện tại **chưa duyệt**:
   nhắc 1 câu kèm link xem bản nháp, hỏi họ có đồng ý xuất bản không (xem mục 1b).

## 1. Quy tắc báo "đang sửa" – BẮT BUỘC làm theo thứ tự

> Việc giữ chỗ (`DANG-SUA.md`) vẫn làm trên `main` như dưới đây. Còn **nội dung sửa** thì đi vào
> bản nháp chung `ban-nhap` theo mục 1b – không đẩy thẳng lên `main`/`gh-pages` nữa.

1. **Trước khi sửa bất cứ thứ gì:** `git pull origin main`, rồi đọc `DANG-SUA.md`.
2. Nếu `Trạng thái: ĐANG SỬA` và người sửa **không phải** người dùng hiện tại:
   - **Không sửa gì.** Báo ngay cho người dùng: ai đang sửa, từ lúc nào, phần nào; yêu cầu của
     người dùng được **giữ lại**, sẽ tự làm khi người kia xong.
   - Ghi dòng `Người chờ: <tên> · từ <giờ> · muốn sửa: <mô tả ngắn>` vào `DANG-SUA.md`, commit
     `Đang chờ sửa: <phần>` và push → GitHub tự gắn tên người đang sửa để họ biết có người chờ.
   - Chờ: cứ ~1 phút `git pull` và đọc lại `DANG-SUA.md` (tối đa ~30 phút, nói cho người dùng biết
     đang chờ). Khi thành `TRỐNG` → làm tiếp từ bước 3 với yêu cầu đã giữ (nhớ xoá dòng `Người chờ`).
     Quá 30 phút vẫn chưa xong → hỏi người dùng: chờ tiếp, bỏ, hay (nếu ghi chú đã quá 3 giờ) giành quyền sửa.
   - Nếu chính mình đang giữ `ĐANG SỬA` mà thấy có `Người chờ`: báo người dùng hiện tại biết người kia đang
     chờ, cố làm xong gọn rồi trả `TRỐNG`.
3. Nếu `TRỐNG`: ghi trạng thái `ĐANG SỬA` (tên người dùng, giờ bắt đầu, phần định sửa),
   commit riêng với thông điệp `Bắt đầu sửa: <phần>` và **push ngay** – để người kia thấy.
   Nếu push bị từ chối (người kia vừa giữ chỗ trước), `git pull` rồi quay lại bước 2.
4. Chuyển sang bản nháp (mục 1b, bước 1), sửa trong `src/` (hoặc `tools/`), chạy `python3 build.py`, kiểm tra (mục 3).
5. Sửa xong: làm theo **mục 1b, bước 2–4** (nhật ký + `DUYET.md` trên `ban-nhap`). Phần dưới đây chỉ còn dùng
   khi **xuất bản** (mục 1b, bước 6). **Thêm 1 mục vào đầu `NHAT-KY.md`** (ngay dưới dòng `<!-- MỤC MỚI ... -->`), dạng
   `## YYYY-MM-DD HH:MM · <tên người dùng>` + 1–4 gạch đầu dòng bằng lời thường, nói người dùng sẽ
   thấy gì khác trên bản đồ (không nói tên file, tên hàm). Tên phải đúng `ten` trong `.github/thanh-vien.json`.
   Khi đẩy lên, GitHub tự đăng tóm tắt vào issue "Nhật ký sửa bản đồ" và gắn tên **cả Hoàng và Kniusocute**
   → cả hai nhận thông báo (email / app GitHub), dù ai sửa.
   Đổi `DANG-SUA.md` (trên `main`) về `Trạng thái: TRỐNG` và đẩy lên.
6. Nếu có xung đột khi rebase/merge: **không** ghi đè phần của người kia; gộp cả hai thay đổi,
   nếu không chắc thì hỏi người dùng.
7. Commit nhỏ, mô tả bằng tiếng Việt, nói rõ đã sửa gì.

## 1b. Bản nháp chung của Hoàng và Kniusocute – cả 2 đồng ý mới xuất bản

**Nguyên tắc:** Hoàng và Kniusocute dùng chung **một bản nháp** là nhánh `ban-nhap`. Claude của Hoàng và
Claude của Kniusocute **chỉ sửa trên bản nháp**. Bản nháp luôn được dựng từ **bản đã xuất bản mới nhất**
(nhánh `main`, cũng là bản đang chạy trên web). Chỉ khi **cả Hoàng và Kniusocute cùng đồng ý** thì bản nháp
mới được xuất bản (gộp vào `main` + `gh-pages`).

- Bản đã xuất bản (web): `main` + `gh-pages` → https://pdf-fouder.github.io/PDF/
- Bản nháp chung: `ban-nhap` → xem thử: https://raw.githack.com/PDF-fouder/PDF/ban-nhap/index.html
  (đổi xong có thể mất vài phút mới thấy bản mới; giữ phím Shift khi tải lại trang)
- Trạng thái duyệt: file `DUYET.md` trên nhánh `ban-nhap`.

**Các bước (Claude của ai cũng làm giống nhau):**

1. **Lấy bản xuất bản mới nhất vào nháp** – sau khi giữ chỗ ở mục 1:
   `git fetch origin main ban-nhap && git checkout ban-nhap && git reset --hard origin/ban-nhap && git merge origin/main`.
   Nếu `DUYET.md` ghi `Bản nháp: TRỐNG` (không có gì đang chờ) thì dựng lại sạch: `git reset --hard origin/main`
   (nhớ giữ nguyên file `DUYET.md` mẫu). Có xung đột: **không ghi đè phần của người kia**, gộp cả hai, không chắc thì hỏi.
2. Sửa, `python3 build.py`, kiểm tra (mục 3). Thêm 1 mục vào đầu `NHAT-KY.md` **trên `ban-nhap`**,
   gạch đầu dòng đầu tiên bắt đầu bằng `[Bản nháp]`.
3. Cập nhật `DUYET.md`: `Bản nháp: CÓ THAY ĐỔI CHỜ DUYỆT`; thêm thay đổi vào "Thay đổi đang chờ";
   **đưa cả 2 dòng duyệt về `⏳ chưa duyệt`** – mỗi lần nháp đổi là phải duyệt lại từ đầu, để không ai duyệt nhầm bản cũ.
4. Commit, `git push origin ban-nhap`, rồi trả `DANG-SUA.md` trên `main` về `TRỐNG` và đẩy `main`.
   GitHub tự báo cho cả Hoàng và Kniusocute kèm link xem bản nháp. Gửi người dùng link xem bản nháp.
5. **Duyệt:** chỉ khi chính người dùng nói rõ là đồng ý (VD "oke xuất bản", "duyệt"), Claude của người đó sửa dòng
   của họ trong `DUYET.md` thành `✅ đồng ý · <giờ>` (không đồng ý: `❌ <lý do>`), commit `Duyệt bản nháp: <tên>`,
   push `ban-nhap` → cả hai được báo. **Không bao giờ duyệt thay người kia**, không tự suy ra là người dùng đồng ý.
6. **Xuất bản:** chỉ khi `DUYET.md` có **cả `Hoàng: ✅` và `Kniusocute: ✅`** cho đúng các thay đổi đang chờ.
   Claude của người duyệt sau cùng làm (giữ chỗ ở mục 1 trước):
   - Số phiên bản mới = số trong file `PHIEN-BAN` trên `main` + 1 (chưa có file thì bản đang chạy là 1, bản mới là 2).
   - Trên `ban-nhap`: thêm mục nhật ký `## <giờ> · <tên>` với `- Xuất bản phiên bản <số mới> lên web (Hoàng và Kniusocute đã đồng ý): <tóm tắt>`;
     đưa `DUYET.md` về `Bản nháp: TRỐNG` (xoá danh sách thay đổi, 2 dòng về `⏳ chưa duyệt`); commit, push `ban-nhap`.
   - `git checkout main && git pull origin main`, rồi **lưu bản đang chạy vào "kỳ lân tái sinh" và tăng phiên bản**:
     `python3 tools/luu-ban.py "<tóm tắt>"` → commit `Lưu phiên bản <số cũ> vào kỳ lân tái sinh` (xem mục 1c).
   - `git merge --no-ff origin/ban-nhap -m "Xuất bản phiên bản <số mới>: <tóm tắt>"`,
     `python3 build.py` (nếu `index.html` khác thì commit), kiểm tra, trả `DANG-SUA.md` về `TRỐNG`,
     `git push origin main main:gh-pages`.
7. Một người muốn bỏ thay đổi của chính mình khỏi nháp: hoàn tác commit đó trên `ban-nhap` (`git revert`) và
   đưa duyệt về ⏳. Muốn bỏ thay đổi của người kia: hỏi người kia trước.

## 1c. Phiên bản và thư mục "kỳ lân tái sinh"

- Mỗi lần xuất bản (cả Hoàng và Kniusocute đã ✅) là **một phiên bản mới**, số tăng dần 1, 2, 3… File `PHIEN-BAN`
  (trên `main`) ghi số của bản đang chạy trên web; số này hiện trong trang (`<meta name="pdp-version">`).
- Trước khi gộp bản nháp, bản web đang chạy được **lưu nguyên vẹn** vào thư mục `kỳ lân tái sinh/v<số>/`
  (index.html, invite.html, track.html, ảnh, json) bằng `tools/luu-ban.py`. Mỗi bản cũ vẫn mở được trên web:
  https://pdf-fouder.github.io/PDF/kỳ%20lân%20tái%20sinh/ (trang mục lục liệt kê mọi bản).
- **Không sửa, không xoá** bản nào trong `kỳ lân tái sinh/`; không tự tạo hay đổi `PHIEN-BAN` ngoài lúc xuất bản;
  không đụng tới hai thứ này trên `ban-nhap`.
- Muốn quay về bản cũ: không chép đè. Mở bản cũ để xem, rồi làm thay đổi như bình thường (bản nháp → 2 người duyệt → xuất bản phiên bản mới).

**Áp dụng cho mọi thay đổi** – bản đồ, dữ liệu, và cả quy tắc này (`CLAUDE.md`, `.github/`).
Chỉ riêng việc giữ chỗ (`DANG-SUA.md`) và ghi `Người chờ` là làm thẳng trên `main`.

## 1d. Ghi chú kho mã (29/12/2026)

- Kho mã đã chuyển sang **github.com/PDF-fouder/PDF** (tên cũ `MrHoangchuyensuachua/bando-doxe-phandinhphung`, địa chỉ web cũ trả 404).
  Web: https://pdf-fouder.github.io/PDF/ · bản nháp: https://raw.githack.com/PDF-fouder/PDF/ban-nhap/index.html
- Nhánh `du-lieu` chỉ chứa `gia-vang.json` và `gia-xang.json` do GitHub Action `gia-vang.yml` ghi lại 8 tiếng/lần (0h10, 8h10, 16h10); không sửa tay trừ khi Action hỏng nhiều ngày. Nguồn: vàng – btmc.vn (dự phòng webgia.com), PNJ, kimtin.com.vn; xăng – webgia.com (bảng Petrolimex vùng 1). btmc.vn và kimtin.com.vn hay chặn máy chủ GitHub ở nước ngoài: giá hãng đó sẽ hiện "có thể đã cũ".
- Theo báo cáo kiểm thử 28/12: khi sửa lỗi không thêm `!important`, khối `<style>` mới hay `catch` rỗng (bắt lỗi thì ghi ra console);
  không đưa chữ kỹ thuật (khoá API, "gửi Claude"…) lên giao diện; số chỗ trống luôn ghi rõ là ước tính.

## 2. Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/tpl5.html` | Khung trang: HTML, CSS, toàn bộ logic bản đồ (Leaflet), bảng thông tin, chỗ đỗ |
| `src/trip.js` | Tính năng "Hôm nay đi đâu?": bảng tiêu chí, vòng quay 777, hành trình, kế hoạch gần nhất, địa điểm đã lưu |
| `src/refdata.js` | Cây xăng (`FUEL`), trạm sạc (`EV`), giá xăng (`FUEL_PRICE`), bãi đỗ… |
| `src/data2.json` | Đường, đoạn phố, ô đỗ, ranh giới phường (dữ liệu lớn, sinh từ OSM) |
| `src/pois.json` | Địa điểm đông người (trường, bệnh viện, chợ, quán nổi tiếng…) |
| `src/venues.json` | Quán ăn, cà phê, vui chơi, khách sạn dùng cho vòng quay (sinh bởi `tools/venues.py`) |
| `src/survey.json` | Kết quả khảo sát đoạn đường |
| `build.py` | Ghép `src/` → `index.html` (trang chính) |
| `PHIEN-BAN` (trên `main`) | Số phiên bản đang chạy trên web (mục 1c) |
| `kỳ lân tái sinh/` | Các bản web đã xuất bản trước đây, mỗi bản 1 thư mục `v<số>`; `tools/luu-ban.py` lưu tự động |
| `NHAT-KY.md` | Nhật ký sửa, mục mới ở trên; dùng để báo cho cả 2 người |
| `DUYET.md` (nhánh `ban-nhap`) | Bản nháp có gì chờ duyệt, Hoàng / Kniusocute đã đồng ý chưa |
| `.github/thanh-vien.json` | Tên + tài khoản GitHub của 2 người |
| `.github/workflows/thong-bao.yml` | Tự đăng tóm tắt lên issue "Nhật ký sửa bản đồ" và gắn tên **cả 2 người** khi `NHAT-KY.md` đổi (trên `main` hoặc `ban-nhap`); báo trạng thái duyệt khi `DUYET.md` đổi; báo người đang sửa khi có `Người chờ`; mục nhật ký `- Xuất bản phiên bản N …` thì mở 1 issue riêng "🎉 Đã xuất bản phiên bản N lên web" (tiêu đề mail là xuất bản, không báo là sửa bản nháp) |
| `tools/` | Script & dữ liệu gốc để sinh `venues.json`, mã Apps Script giải link rút gọn |
| `index.html`, `venues.json`, `survey.json` ở gốc | **File sinh ra – không sửa tay**, luôn chạy `build.py` |

Trong `tpl5.html` có các chỗ giữ chỗ `/*REF*/`, `/*DATA*/`, `/*SURVEY*/`, `/*TRIP*/` – `build.py` thay chúng.

Sửa dữ liệu quán: sửa `tools/det_manual.py` (chi tiết từ trang Google Maps) hoặc
`tools/det_img.py` (món nổi bật từ ảnh), rồi `cd tools && python3 venues.py && cd .. && python3 build.py`.

## 3. Kiểm tra trước khi đẩy lên

- Kiểm tra cú pháp JS: `node -e "const s=require('fs').readFileSync('index.html','utf8');for(const x of s.matchAll(/<script>([\s\S]*?)<\/script>/g)){new Function(x[1])}"`
- Nếu có Playwright + Chrome: `npm pack leaflet@1.9.4 && mkdir -p .leaflet && tar xzf leaflet-1.9.4.tgz -C .leaflet`,
  `python3 build.py --test`, mở `test.html` ở cỡ 1440×900 và 390×844, xem không có lỗi `pageerror`.
- **Mọi thay đổi trên web đều phải thử cả bản điện thoại** (yêu cầu của Hoàng, 30/12/2026), không chỉ máy tính:
  mở ở cỡ 390×844 và 360×740 (bật `is_mobile`, `has_touch`), bấm thử đúng các thao tác vừa sửa;
  xem trang có tràn ngang không, chữ/nút có đè nhau, bị che (thanh trên, bảng dưới, thanh điều hướng) hay bị cắt không,
  nút bấm có đủ lớn (khoảng 40px) không; chụp ảnh màn hình từng bước và tự xem. Có lỗi thì sửa xong mới báo xong,
  và ghi vào nhật ký là đã thử trên điện thoại.
  (Ảnh nền vệ tinh, chỉ đường OSRM, tìm địa chỉ có thể không chạy được trong máy thử – bình thường.)
- `test.html`, `.leaflet/` không được commit (đã có trong `.gitignore`).

## 4. Ghi nhớ về sản phẩm

- Người dùng muốn giao diện tối giản kiểu Apple, mượt, không lag; tránh hiệu ứng lặp vô hạn,
  tránh `filter: drop-shadow` trên nhiều ghim.
- Vòng quay: 3 lượt (9 lựa chọn), tìm từ 5 km, thiếu thì nới +1 km tới 10 km; **luôn giữ "Món muốn ăn"
  và "Không ăn được"** kể cả khi bù quán gợi ý; quán chuyên đúng món xếp trước.
- Dữ liệu lưu riêng từng máy (localStorage): `pdp_saved_places`, `pdp_last_plan`.
- Địa điểm muốn có sẵn cho mọi người: thêm vào `PLACES_EXTRA` trong `src/trip.js`.
