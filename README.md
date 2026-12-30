# FoxMarket · Phiên chợ Tết

Game kinh doanh 2D tiếng Việt của FoxLabs. Bản 0.4.0 thêm Du xuân, trang trí, con giáp và lịch hội Tết. Có thể ký gửi, đấu giá, đặt hàng liên ngành, lập thương hội, nhắn tin và cùng tham gia hội xuân. Vòng chơi 100 công thức, 5 cấp cửa hàng, nhân viên và thị trường NPC vẫn dùng chung ví và kho.

![FoxMarket](docs/screens/04-giao-thua-1280.png)

[Báo cáo 0.4](docs/REPORT_PHASE04.md) · [Lịch hội](docs/SEASONS.md) · [Ngoại tuyến](docs/OFFLINE_SYSTEM.md) · [Tài nguyên](docs/ASSETS.md)

## Chơi trên máy cá nhân

Dùng Node.js 22.12+ hoặc 24/26 cùng npm. Đã kiểm tra trên Windows với Node 26. Chạy từ thư mục chứa package.json.

```powershell
npm.cmd ci
npx.cmd playwright install chromium
npm.cmd run dev
```

Mở [FoxMarket](http://127.0.0.1:5173). Đăng ký email và mật khẩu từ 8 ký tự, đặt tên, chọn nghề và nhận sạp. Bấm dải hướng dẫn trên bản đồ để đi tiếp. Sau khi bán đơn đầu, bấm nhận thưởng để có vốn nâng cấp. Có thể dùng nút nốt nhạc và loa độc lập.

Sau khi nhận thưởng hướng dẫn, mở **Phố hội** trên bản đồ. Hai người có thể chơi trên hai hồ sơ trình duyệt khác nhau. Trong **Thương hiệu**, đặt tên, quyền thăm sạp và quyền bán khi vắng mặt. Xem [luật ký gửi và hợp tác](docs/MULTIPLAYER.md).

Lệnh dev chạy Vite trên 5173 và Express trên 4100. Khi không có URI, MongoDB chạy dưới dạng replica set một nút trên máy, lưu vào `.local/db`. Lần đầu có thể phải tải mongod. Tiến độ nằm trên ổ đĩa. Không xóa thư mục này nếu còn cần dữ liệu. Tắt bằng Ctrl+C. 

## MongoDB cloud

API tự đọc `.env` ở thư mục gốc khi chạy `npm run dev`, `npm run api` hoặc `npm start`. Nếu giải nén từ ZIP, tạo `.env` từ [.env.example](.env.example). Bản làm việc hiện có sẵn tệp trống để điền. Đặt biến trong tiến trình sẽ ghi đè giá trị tương ứng trong tệp.

```dotenv
MONGODB_URI=
MONGODB_USERNAME=
MONGODB_PASSWORD=
MONGODB_DATABASE=foxmarket
```

- Với Atlas, nhập URI dạng `mongodb+srv://ten-cum.example.invalid/?retryWrites=true&w=majority` với địa chỉ cụm thật thay cho tên minh họa. Không để tên đăng nhập, mật khẩu hay dấu giữ chỗ trong URI nếu điền hai ô riêng. Dùng tài khoản database được phép truy cập foxmarket. Đặt mật khẩu trong dấu nháy nếu có dấu # hoặc khoảng trắng. Giá trị truyền thẳng cho Mongoose, không cần mã hóa URL khi dùng biến riêng.
- Chọn replica set hoặc cụm phân mảnh hỗ trợ giao dịch. Khởi động lại API sau khi thay đổi. Nếu URI đã cấu hình mà kết nối sai, API dừng để tránh tạo dữ liệu ở nhầm nơi. Dự án vẫn nhận MONGO_URI cũ khi các thông tin kết nối mới để trống.
- Đổi URI sẽ chuyển **nơi đọc và ghi**. Dữ liệu trong .local/db không tự đồng bộ sang cụm khác. Trước khi dùng bản sao cũ, xem [sao lưu và khôi phục](docs/ARCHITECTURE.md). Khởi động API có thể tạo chỉ mục, lịch và chuyển đổi hồ sơ cũ trong DB đã chọn. Không trỏ lệnh thử vào dữ liệu thật. Tệp .env bị loại khỏi Git và ZIP.

Để thử bản build bằng DB tạm, chạy `npm.cmd run build` rồi `npx.cmd tsx tools/local-build.ts --play`. Mở [bản thử](http://127.0.0.1:4319) và đăng ký tài khoản thử. Tiến độ của bản này sẽ bị xóa khi dừng. PWA chỉ đăng ký ở bản build. Công cụ local-build luôn dùng DB tạm kể cả khi .env có cấu hình cloud.

## Quản lý cửa hàng

- Trên bản đồ, bấm thông tin thời tiết để xem giá và sự kiện. Mỗi ngày trong game dài 30 phút.
- Vào Kỹ năng, chọn nghề và chọn nhánh. Bấm Nhân viên để tuyển và phân ca. Trong Xưởng có Thiết bị và Tạo mẫu.
- Đặt giá bán, số cần giữ, lịch làm và trần chi trong Ngoại tuyến. Với nhân viên cần cho phép ngoại tuyến trong cả ca lẫn lịch chung. Khi hết thời gian, nhận báo cáo và vào làm việc bằng một hành động thật như mua hàng hoặc nhận đơn.
- Nếu thiếu vốn sau nâng cấp, bán tiếp một món theo đơn hỗ trợ. Vào Sạp của tôi để xin vốn khi đủ điều kiện.

## Dữ liệu và quyền

Máy chủ giữ danh mục cũ, tạo bản phase2 một lần và sao lưu từng hồ sơ đợt 1 trước khi chuyển đổi. Xem [cách kiểm tra và khôi phục](docs/ARCHITECTURE.md) trước khi dùng dữ liệu cũ. Khi dev đang chạy, dùng `npm run seed` để kiểm tra khởi tạo hoặc `npm run seed -- ten@example.test` để cấp quyền quản trị cho **tài khoản local đã đăng ký của mình**. Tải lại trang và mở Hồ sơ → Quản trị. Không có mật khẩu admin mặc định. Công cụ seed chỉ dành cho MongoDB local.

## Quyết toán định kỳ

API có thể chạy độc lập với MongoDB local. Để dùng hàng đợi BullMQ, khởi động Redis riêng cho bản phát triển và đặt `$env:REDIS_URL = 'redis://127.0.0.1:6379/3'` trước `npm.cmd run dev`. Không dùng chung DB hàng đợi giữa môi trường thử nghiệm và môi trường chơi. Không ghi URL có mật khẩu vào mã nguồn. Khi không đặt biến, API đối soát theo lô bằng MongoDB.

## Kiểm thử và đóng gói

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd run e2e
```

E2E chạy trên bản web đã build. Dùng MongoDB riêng cho từng bộ test. Xem [TESTING](docs/TESTING.md) để biết tài khoản và phạm vi.

Build tạo `dist/web` và `dist/api.mjs`. Khi chạy bản đóng gói, dùng cơ sở dữ liệu MongoDB hỗ trợ transaction. Ứng dụng đọc biến môi trường của tiến trình. Ví dụ chạy local với MongoDB hiện có sau khi dừng API cũ hoặc đổi cổng.

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27419/foxmarket?replicaSet=testset'
$env:API_PORT = '4101'
npm.cmd start
```

Trong môi trường production, đặt NODE_ENV=production, dùng HTTPS và proxy cùng origin cho web, /api và /socket.io. Cookie Secure yêu cầu HTTPS. Dữ liệu local chỉ dành cho phát triển. Chưa triển khai lên tên miền thật.

## Tài liệu

Xem [giao diện đợt 4](docs/PHASE04.html) hoặc [15 màn hình và biểu đồ kiểm thử tải](docs/PHASE03.html) trong trình duyệt. Trên Windows, sau khi build và kiểm thử, chạy `./tools/package-phase4.ps1` từ PowerShell để tạo FoxMarket-Phase04.zip trong thư mục dist và đối chiếu SHA-256 của từng tệp. Tệp có sẵn được giữ nguyên.

- [Báo cáo đợt 3](docs/REPORT_PHASE03.md), [luật phố hội](docs/MULTIPLAYER.md), [bảo mật](docs/SECURITY.md)

- [Báo cáo đợt 2](docs/REPORT.md), [mô phỏng](docs/SIMULATION.md), [báo cáo đợt 1](docs/REPORT_PHASE01.md) và [ảnh kiểm tra](docs/screens)
- [Luật chơi](docs/GAME_DESIGN.md), [kế toán và ngoại tuyến](docs/ECONOMY.md), [danh mục](docs/CATALOG.md)
- [Kiến trúc](docs/ARCHITECTURE.md), [API](docs/API.md), [kiểm thử](docs/TESTING.md), [tài nguyên](docs/ART.md)
- [Lộ trình](docs/ROADMAP.md)
