# Kiểm thử đợt 1–4

Từ thư mục gốc, dùng Node.js và npm. Khi mới nhận mã nguồn cần chạy `npm ci` và `npx playwright install chromium`. Bản web trong dist/web phải được build trước khi chạy Playwright.

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd run e2e
npx.cmd tsx tools/sim.ts
npx.cmd tsx tools/profiles4.ts
npx.cmd tsx tools/showcase.ts
npx.cmd tsx tools/load.ts k6
```

Lệnh cuối nhận đường dẫn tới k6 nếu k6 chưa nằm trong PATH. Công cụ tự tạo replica set tạm trên loopback, chỉ dùng cổng 4291. Không hỗ trợ URL tùy ý. Playwright chạy một worker vì các phiên dùng chung đồng hồ test ở .local/test-time. Tất cả công cụ kiểm thử tự tạo MongoDB riêng và không dùng MONGO_URI của người chơi. Không chạy trên production.

## Kiểm thử hồi quy và tính toàn vẹn

| Bộ | Phạm vi |
|---|---|
| content.test.ts | ID ban đầu, 24 công thức cũ, luyện tập, hàng đợi |
| offline.test.ts | Bảy khoảng vắng, giữ lại, hết hàng và nguyên liệu, khóa mẻ, thời gian lùi |
| api.test.ts | Sáu tài khoản cũ, cookie, vai trò, đồng thời khi nhận quà và mẻ, nhiều thiết bị, API khởi động lại |
| phase2.test.ts | 100 chu trình nghiên cứu và sản xuất, kỹ năng, mẫu, cấp 50, nhân viên, máy, lô, FEFO, giới hạn giờ, ca trực tuyến và vắng mặt, tính chất giá và bảo toàn hàng bằng fast-check |
| bridge.test.ts | Cơ sở đợt 1, khôi phục và từ chối ghi đè, 16 người mới, tuyển trùng, sửa trường lương, ghi người đầu tiên, đăng nhập đồng thời, nhận lại sau request sai, đăng nhập lại, hoạt động mới |
| world.spec.ts | Trình duyệt Chromium, thao tác chuột và chạm thật trên canvas, nhận hàng sau tải lại, cấp cửa hàng, đổi giờ thiết bị, báo cáo 24 giờ, tuyển và phân công, kỹ năng, thị trường |
| tools/showcase.ts | Tài khoản cấp 5 riêng, kiểm tra tràn ngang ở 320, 390 và 1.366 px, chụp các màn quản lý |
| tools/sim.ts | So sánh lãi, XP, lượng bán và tồn giữa hai chế độ cho 8 nghề. Xuất SIMULATION.md |
| tools/load.ts và load.js | 16 phiên k6 đồng thời, hai người làm và một người bán mỗi tài khoản, đăng nhập, mô phỏng, nhận báo cáo, gửi lại cùng khóa, truy vấn lịch sử |

Đồng hồ được tiêm ở phía máy chủ cho 30, 60, 180, 239, 240, 241, 480, 1.440 và 10.080 phút. So sánh trực tiếp 4 giờ với 24 giờ bằng dữ liệu giống nhau. Đổi đồng hồ trình duyệt không đổi đồng hồ API. Mô phỏng không yêu cầu chờ một tuần. Kết quả cuối và các giới hạn ở [báo cáo](REPORT.md).

## Tài khoản tạm

| Nghề | Lượt 1 | Lượt 2 | Trình duyệt |
|---|---|---|---|
| Thực phẩm | phase2-01@example.test | phase2-09@example.test | e2e0@example.test |
| Hoa và cây cảnh | phase2-02@example.test | phase2-10@example.test | e2e1@example.test |
| Trang trí | phase2-03@example.test | phase2-11@example.test | e2e2@example.test |
| Bánh kẹo và mứt | phase2-04@example.test | phase2-12@example.test | e2e3@example.test |
| Thời trang | phase2-05@example.test | phase2-13@example.test | e2e4@example.test |
| Trà | phase2-06@example.test | phase2-14@example.test | e2e5@example.test |
| Giỏ quà | phase2-07@example.test | phase2-15@example.test | e2e6@example.test |
| Thủ công mỹ nghệ | phase2-08@example.test | phase2-16@example.test | e2e7@example.test |

Mật khẩu giả cố định nằm trong mã fixture của từng bộ. Các tài khoản hồi quy từ fox1 đến fox6, kiểm thử tải từ load1 đến load16 và showcase đều dùng miền example.test. Các tài khoản này bị dọn cùng replica set tạm. Người chơi tự đăng ký tài khoản cá nhân trên bản phát triển local. Không có tài khoản kiểm thử hoặc mật khẩu quản trị mặc định trên bản chơi.

## Đợt 3

`tests/town.test.ts` dùng Supertest, Socket.IO Client, replica set tạm và đồng hồ API có thể điều chỉnh. Có kiểm tra đồ thị công thức, chuyển đổi và phục hồi, quyền phòng, hồ sơ, tin, giao dịch tranh chấp, hoàn thầu, quà, hợp đồng, đóng băng, hội, sáu hoạt động, lọc giá và các mốc vắng mặt. Kiểm tra độc lập bằng `npx.cmd vitest run tests/town.test.ts`.

`tests/town.spec.ts` mở hai browser context riêng ở 1366×840 và 390×844, đăng nhập qua API, kiểm tra giao diện và đồng bộ thực tế. `tests/world.spec.ts` tiếp tục chơi 8 nghề với Phaser. Ảnh lưu vào [screens](screens). Khi một kịch bản thất bại, Playwright lưu trace và ảnh tại test-results. Không đưa trace vào Git.

### 40 tài khoản mẫu

| Ngành | Tài khoản trong replica set tạm |
|---|---|
| Thực phẩm | hoi01@example.test, hoi09@example.test, hoi17@example.test, hoi25@example.test, hoi33@example.test |
| Hoa và cây cảnh | hoi02@example.test, hoi10@example.test, hoi18@example.test, hoi26@example.test, hoi34@example.test |
| Trang trí | hoi03@example.test, hoi11@example.test, hoi19@example.test, hoi27@example.test, hoi35@example.test |
| Bánh kẹo | hoi04@example.test, hoi12@example.test, hoi20@example.test, hoi28@example.test, hoi36@example.test |
| Thời trang | hoi05@example.test, hoi13@example.test, hoi21@example.test, hoi29@example.test, hoi37@example.test |
| Trà và đồ uống | hoi06@example.test, hoi14@example.test, hoi22@example.test, hoi30@example.test, hoi38@example.test |
| Giỏ quà | hoi07@example.test, hoi15@example.test, hoi23@example.test, hoi31@example.test, hoi39@example.test |
| Thủ công | hoi08@example.test, hoi16@example.test, hoi24@example.test, hoi32@example.test, hoi40@example.test |

Các nhóm 01–05, 06–10, 11–15, 16–20, 21–25 thuộc Đồng Tâm, Gốm Xuân, Mai Vàng, Vạn Phúc, Như Ý. Nhóm 26–40 tự do. Tài khoản 01 là quản trị thử, 36 có cấu trúc đợt 2, 37 đi qua chuyển đổi đợt 1, 38 hết tiền, 39 đầy kho, 40 chưa xong hướng dẫn. Có nhiều cấp sạp và nhân viên. Các tài khoản này chỉ có trong bài thử. Fixture tạo phiên ngẫu nhiên, không sao chép cookie từ bản chơi.

### Đo tải

Chạy `npx.cmd tsx tools/community-load.ts` để thử bằng Socket.IO Client và HTTP trên 127.0.0.1:4293. Nếu có k6 và Redis riêng chỉ dành cho thử nghiệm trên 127.0.0.1:16934 DB số 9, dùng `npx.cmd tsx tools/community-load.ts k6 --queue`. Có thể thay k6 bằng đường dẫn đến tệp thực thi. Không dùng chung cổng Redis này với bản chơi.

Chạy bốn lượt 25, 50, 100, 250 người, tổng cộng 425 hồ sơ độc lập. Từng nhóm 25 kết nối socket, sau khi đủ số người cùng online mới gửi thao tác. Lượt 250 chia đợt HTTP 25 yêu cầu cách 100 ms. Mỗi loại chat, mua, đấu giá, đọc chợ và mô phỏng vắng 5 giờ chiếm 20%. Phần chuẩn bị lô không tính vào phép đo. Đo CPU và RAM của tiến trình Node gồm máy khách thử và máy chủ, bộ nhớ và bộ đếm query của MongoDB, bộ nhớ Redis, số tín hiệu nhận được, độ trễ và số yêu cầu thất bại. k6 thực hiện thêm 50 lần đọc sàn đấu giá với 25 VU. Sau đó chỉnh đồng hồ qua hạn và kiểm tra số phiếu còn chờ xử lý. Xem [kết quả đo](REPORT_PHASE03.md).

## Kiểm tra 0.4

Thực hiện tuần tự trên máy cá nhân sau khi cài gói. Các công cụ dùng replica set và cổng riêng. Không đặt NODE_ENV=production, MONGO_URI hoặc REDIS_URL trỏ dịch vụ thật khi thử.

```powershell
npx.cmd playwright install chromium firefox webkit
npm.cmd run check
npx.cmd prettier --check apps packages tools tests *.ts
npm.cmd test
npm.cmd run build
npm.cmd run e2e
npx.cmd tsx tools/verify4.ts
npx.cmd tsx tools/local-build.ts --lighthouse
npx.cmd tsx tools/sim.ts
npm.cmd audit
npm.cmd audit --omit=dev
```

verify4 dùng cổng 4285 và đồng hồ thử giao thừa. Ảnh lưu trong docs/screens, số đo trong .local. Edge yêu cầu trình duyệt cài sẵn. local-build mở cổng 4319 bằng chính dist/api.mjs và thử lại mã giao dịch sau khi khởi động lại. Thêm --play để chơi trên DB tạm tối đa một giờ.

Khi có k6, chạy npx tsx tools/community-load.ts đường-dẫn-k6.exe --spring để thử thêm nhận quà. Có thể thêm --queue khi Redis **riêng cho bài thử** đang chạy trên loopback 16934 DB 9. Đây là lượt ghi đồng thời theo nhóm, sau đó k6 đọc đấu giá và mùa hội. [Báo cáo](REPORT_PHASE04.md).

Chạy `npx.cmd tsx tools/recovery4.ts đường-dẫn-redis-server.exe` để thử dừng và mở lại tiến trình Redis riêng, worker và đối soát sau lỗi. Công cụ tự chọn cổng loopback, tạo DB Mongo tạm và dùng lỗi giả lập trước commit để kiểm tra rollback. Đóng Redis do chính bài thử tạo. Không dùng tài nguyên từ file .env.


tests/database-env.test.ts thử cách chọn biến, từ chối cấu hình thiếu và xác thực user trên DB thử với tên database riêng. Không cần thông tin cloud. Khi chạy riêng PWA, dùng `npm.cmd run e2e -- tests/season.spec.ts`. Kịch bản tạo một URL service worker phiên bản khác trong browser context tạm, kiểm tra từ chối rồi đồng ý, không sửa tệp worker đã build.
