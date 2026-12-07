# FarmCalc – FCR và giá hòa vốn

Đăng ký bằng tên bất kỳ, số điện thoại và Gmail kèm mật khẩu; admin duyệt xong mới vào được web. Mỗi tài khoản dùng trên 1 thiết bị. Mỗi email có bản nháp và tối đa 30 lần tính đã lưu trực tuyến. Người nhập cùng email trên thiết bị khác xem và sửa chung dữ liệu.

**Email là mã nhận diện, không xác thực người sở hữu.** Dữ liệu trên dịch vụ lưu là công khai cho người có thể dùng API của dự án; không nhập thông tin riêng tư hoặc bí mật.

## Kết nối dữ liệu trực tuyến

GitHub Pages chỉ phân phát trang web, không có chỗ ghi dữ liệu chung. Làm một lần trước khi đăng trang:

1. Tạo một dự án [Supabase](https://supabase.com/). Trong **SQL Editor**, chạy nội dung `schema.sql`. Bảng này cố ý cho phép khách không xác thực đọc, tạo và sửa dữ liệu.
2. Mở **Project Settings → API Keys**, lấy **Project URL** (`https://...supabase.co`) và **publishable key**. Điền vào `config.js`. Publishable key là khóa dành cho trình duyệt; tuyệt đối không dùng secret key hoặc service_role key.
3. Đăng nhập GitHub, tạo repository **Public**. Tải cả `index.html`, `auth.js`, `config.js`, `price-gate.js`, `schema.sql`, `schema-bang-gia.sql`, `README.md` vào thư mục gốc và nhấn **Commit changes**.
4. Trong **Settings → Pages**, chọn **Deploy from a branch**, nhánh **main**, thư mục **/(root)** rồi **Save**.
5. Thử gõ một email theo mẫu, lưu một lần tính, mở cùng địa chỉ trên trình duyệt thứ hai và nhập lại email đó để kiểm tra dữ liệu xuất hiện.

Nếu chưa điền `config.js`, mở trực tiếp `index.html` vẫn vào được chế độ **chạy thử trên máy này**. Số liệu khi đó chỉ lưu trong trình duyệt của máy, không đồng bộ. Sau khi điền cấu hình, trang chuyển sang lưu trực tuyến theo email. Không cần dịch vụ gửi email hay hệ thống đăng ký.

## Cách tính

- Chi phí gồm giống, điện nước, vaccine và cám. Cám Jfeed nhập thương hiệu, mã, giá bán/bao và số bao; cám đối thủ nhập tổng tiền và kg cám.
- Gà thịt: FCR theo kg xuất bán = tổng kg cám / tổng kg gà bán.
- Heo thịt: FCR đàn = tổng kg cám / (kg bán − kg toàn đàn lúc nhập).
- Giá hòa vốn = tổng bốn khoản chi phí / kg xuất bán hoặc số heo con cai sữa.

Bảng giá **không còn nằm trong web hay GitHub**. Nó lưu trong Supabase và chỉ tài khoản đã được admin duyệt mới đọc được (xem mục *Khóa bảng giá*). Khi có giá mới, vào `admin.html` → *Cập nhật bảng giá* và chọn file `.json`.

## Tải bảng giá PDF

Ở tab **Bảng giá cám** có nút **Tải bảng giá PDF**. Nút tạo file PDF khổ A4 ngay trên điện thoại hoặc máy tính, theo đúng danh sách đang hiển thị (có tính bộ lọc thương hiệu và ô tìm kiếm). Giá lấy từ danh mục nhúng trong `index.html`, nên khi cập nhật giá thì PDF tự theo, không cần làm thêm bước nào.

Các tệp liên quan: `pdf-export.js` (tạo PDF), `pdf-fonts.js` (font tiếng Việt Liberation Sans, giấy phép SIL OFL, xem `LICENSE-fonts.txt`). Khi tải lên GitHub, nhớ tải đủ ba tệp này cùng `index.html`.

## Nhật ký sử dụng và trang quản trị

- `track.js` ghi lại ai (email) dùng tính năng nào: mở web, chuyển mục, tab tính toán, lưu lần tính, tải PDF, công cụ nâng cao, thị trường, ô chính sách (chỉ ghi bật/tắt). Không gửi số liệu nhập, số chính sách hay giá.
- `schema-theo-doi.sql`: chạy một lần trong Supabase SQL Editor (nhớ đổi mật khẩu quản trị trong file trước khi chạy). Người dùng chỉ ghi được nhật ký, không đọc được.
- `admin.html`: mở `.../admin.html`, nhập mật khẩu quản trị để xem số tài khoản, thao tác theo ngày, tính năng hay dùng và từng email.

## Trang Thị trường tự động

- Ba nguồn: GREENFEED (`scripts/update_greenfeed.py`, giá miền Bắc), Green Vet và Công Thương (`scripts/update_market.py`, heo hơi 3 miền, heo giống, gà, vịt, trứng, con giống).
- GitHub Actions chạy mỗi ngày hai lần (08:40 và 15:10 giờ Việt Nam) và lưu vào `data/market.json`. Chạy tay: tab Actions > "Cap nhat gia thi truong chan nuoi" > Run workflow.
- Chỉ lưu số liệu và đường dẫn nguồn, không lưu nội dung bài viết. Nếu một nguồn đổi cách trình bày, nguồn đó hiện "(lỗi)" trên web và dữ liệu cũ được giữ nguyên.

## File Excel lưu giá

`scripts/build_excel.py` tạo `data/gia-thi-truong.xlsx` sau mỗi lần cập nhật giá: bảng "Theo ngày" (mỗi cột một mặt hàng, giá giữa theo ngày), bảng "Chi tiết" (giá thấp, giá cao, từng tỉnh, có bộ lọc) và "Ghi chú". Nút tải nằm ở mục Thị trường. Lịch sử giữ tối đa 10 năm.

<!-- build 2026-11-04T17:33Z -->

## Khóa bảng giá

- Tab **Bảng giá** chỉ mở cho tài khoản đã đăng ký và được admin duyệt. Đăng ký bằng email và mật khẩu (từ 8 ký tự); lần sau máy đó tự đăng nhập.
- Mỗi tài khoản chỉ dùng trên **1 thiết bị**: đăng nhập ở máy mới thì máy cũ bị khóa.
- `schema-bang-gia.sql` tạo bảng thành viên, bảng giá và các hàm kiểm tra quyền. Không có giá trong file này.
- Dữ liệu giá nạp bằng file `du-lieu-bang-gia.sql` (giữ riêng, không đưa lên GitHub) hoặc bằng `admin.html` → *Cập nhật bảng giá*.
- `admin.html`: đăng nhập admin, duyệt hoặc từ chối thành viên, đặt lại thiết bị, cập nhật bảng giá. Phần *Thống kê sử dụng* vẫn dùng mật khẩu riêng.
- Trong Supabase: Authentication → Providers → Email → tắt **Confirm email** để người đăng ký không bị kẹt.
- Thanh dưới có 4 mục: Thị trường, Bảng giá, Công cụ (Tính toán + Tiện ích), Mini game.

## Mini game "Gom đàn về trại"

- Nằm ở mục **Mini game** trên thanh dưới. Toàn bộ game ở trong `game.js` (không cần thư viện, không gửi dữ liệu đi đâu ngoài nhật ký `game` của `track.js`).
- Game đi cảnh 3 màn: Đồng cỏ (cứu heo), Kho cám (cứu gà), Bờ ao (đánh Cáo Già, cứu bò). Có nút cảm ứng ◀ ▶ NHẢY, nút ⛶ để chơi toàn màn hình, và lưu kỷ lục cùng màn đang chơi trên từng máy.
- **Bảng xếp hạng Top 10 và lưu điểm theo tài khoản:** chạy `schema-game.sql` một lần trong Supabase → SQL Editor (sau `schema-bang-gia.sql`). Cả tài khoản đăng ký và email công ty vào nhanh đều được lưu điểm. Người chơi tự đặt biệt danh (không trùng nhau), bảng chỉ hiện biệt danh và điểm, không hiện email. Điểm do trình duyệt gửi lên nên vẫn có thể bị gian lận; máy chủ chỉ chặn số điểm vô lý.
- Muốn sửa màn chơi: mở `game.js`, tìm các mảng `L1`, `L2`, `L3`. Mỗi ký tự là một ô, chú thích ký hiệu nằm ở đầu file.


## Báo cáo ngày (mục Tiện ích)

- Nằm ở **Công cụ → Tiện ích → 📋 Báo cáo ngày**. Mã trong `bao-cao-ngay.js` (không cần thư viện, giao diện tách riêng bằng Shadow DOM nên không ảnh hưởng CSS của trang). Khi tải lên GitHub nhớ tải cả `bao-cao-ngay.js` cùng `index.html`.
- Gõ tên khách ở phần C (kết quả) hoặc D (kế hoạch) thì địa chỉ, SĐT, vật nuôi, quy mô, sản lượng tự điền từ danh sách khách. Phần D tự lấy khách của ngày mai từ **Kế hoạch tuần** (dán từ Excel). Có ô ghi chú cho ngày nghỉ phép, họp.
- Bấm **Tạo báo cáo** rồi **Sao chép** để dán vào nhóm. Chỉnh sửa thông tin khách được lưu lại cho đúng khách đó.
- **Dữ liệu chỉ lưu trên máy này** (localStorage, tách theo email đăng nhập), không gửi lên Supabase hay GitHub. Danh sách khách và số điện thoại cố ý **không** nằm trong mã vì kho này công khai. Dùng nút **Sao lưu danh sách khách** / **Nhập danh sách khách** (trong khung Kế hoạch tuần) để sao lưu hoặc chuyển sang máy khác.


### Đồng bộ Báo cáo ngày theo tài khoản
Chạy `schema-bao-cao-ngay.sql` một lần trong Supabase SQL Editor. Tài khoản đã được duyệt sẽ tự lưu/tải danh sách khách, kế hoạch tuần và bản nháp qua bảng riêng `farmcalc_baocao`; không có dữ liệu khách nào nằm trong repo.
