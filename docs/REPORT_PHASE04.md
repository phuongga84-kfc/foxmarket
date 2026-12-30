# FoxMarket 0.4.0 · Phiên chợ Tết

**Bản ứng viên chạy local.** Chưa phát hành. Chưa di chuyển dữ liệu hoặc kiểm thử trên cloud. Không deploy, SSH, OnePanel, push hay merge. Không xác nhận khả năng phục vụ 250 người chơi thực.

[Ảnh giao diện và bảng độ trễ](PHASE04.html) · [Chạy thử](../README.md) · [Cấu trúc và schema](ARCHITECTURE.md) · [API](API.md) · [Quy tắc Tết](SEASONS.md) · [Tệp tài nguyên](ASSETS.md)

![Lịch hội trên máy tính](screens/04-giao-thua-1280.png)

## Trải nghiệm đã kiểm tra

| Đợt | Nội dung |
| --- | --- |
| 01 | Đăng ký, tạo nhân vật, nhận sạp, nhập hàng, FoxDiscovery, mini game, sản xuất, bán hàng, nâng cấp, ngoại tuyến. [Báo cáo](REPORT_PHASE01.md) |
| 02 | 8 nghề, 100 công thức, cây kỹ năng, tạo mẫu, chất lượng, thiết bị, 5 cấp cửa hàng, quản lý ca và thị trường NPC. [Báo cáo](REPORT.md) |
| 03 | Bạn bè, thăm sạp, chat, thương hiệu, quà, chợ giữa người chơi, đấu giá, hợp đồng, thương hội, xếp hạng, bách khoa, thông báo và quản trị. [Báo cáo](REPORT_PHASE03.md) |
| 04 | Lịch Đinh Mùi với 7 hoạt động, điểm mùa, quà cá nhân và tập thể, thẻ cây ước, bình chọn, hướng dẫn 12 bước, việc ngày và tuần, 12 dấu giáp, bố cục sạp, trang phục, PWA, âm thanh theo khu và mức đồ họa. [Ghi chú](RELEASE_NOTES.md) |

Khu Du xuân ưu tiên thẻ đang diễn ra. Bấm Dẫn đường để vào từng nhóm hàng và các khu chức năng. Bố cục sạp hỗ trợ thao tác chạm và kéo thả bằng Pointer Events. Đã sửa lỗi hụt ô do phải cuộn, thiếu xác nhận quản trị, nâng cấp HTTPS ngoài ý muốn trên WebKit local và tải hiệu ứng toàn bản đồ. Giờ thực của lễ hội tách khỏi ngày 30 phút của mô phỏng.

## Cấu trúc bàn giao

| Đường dẫn | Vai trò |
| --- | --- |
| apps/web/src | React, TypeScript, Tailwind, Zustand, Query, Phaser 3, GSAP, Howler, Recharts. Nạp riêng thử thách, Phố hội và Du xuân |
| apps/api/src | Node.js, Express, Zod, Mongoose, MongoDB replica set, Socket.IO, Pino. Redis và BullMQ tùy chọn |
| packages/shared, packages/game-config | Kiểu dùng chung và quy tắc chỉ API đọc |
| assets, docs/screens | Nội dung gốc và ảnh chạy từ dữ liệu tổng hợp |
| tests, tools | Vitest, fast-check, API, Playwright, k6, kiểm thử phục hồi, mô phỏng, kiểm kê |
| dist/web, dist/api.mjs | Web đã build cùng manifest, worker, Workbox và mã API đã đóng gói. Cài dependency Node riêng |
| package.json, package-lock.json | [Danh sách dependency](../package.json) và [phiên bản khóa](../package-lock.json) |

Hồ sơ dùng trường album tùy chọn và giữ nguyên ID. foxCalendar, seasonScores, wishes, exhibits, seasonReactions tách dữ liệu hội. GET /api/season đọc lịch và quyền, POST /api/town/spring ghi theo giao dịch và mã chống lặp. Socket watch chọn phòng, changed, town và inbox chỉ báo thay đổi. [Quản lý giao dịch](MULTIPLAYER.md) · [Bảo mật](SECURITY.md) · [Chuyển đổi và khôi phục](ARCHITECTURE.md).

## Tiền, hàng và thời gian

Cửa hàng có một hạn chung 14.400.000 ms. Bán, sản xuất, XP lần lượt nhân 0,40, 0,60 và 0,30 khi vắng. Không tự tạo doanh thu hoặc xử lý thanh toán ở trình duyệt. [Ngoại tuyến](OFFLINE_SYSTEM.md) · [Kế toán và công thức](ECONOMY.md).

Mô phỏng 8 nghề cho tỷ lệ lãi lớn nhất trên nhỏ nhất 1,16 trong ca mở. Cả tám ca trực tuyến đều tốt hơn ca vắng tương ứng. 39.168 báo giá qua 288 chu kỳ, hệ số 0,877–1,157. Không có biên gộp âm theo giá cơ sở của mô hình. Chín tình huống bổ sung cho thấy sạp chỉ làm hàng giữ 100 món, chưa thu tiền và lỗ hoạt động 1.050 xu. Chưa đủ để kết luận về lạm phát dài hạn hoặc mọi chiến lược. [Mô phỏng gốc](SIMULATION.md) · [Chín kiểu chơi](PROFILES.md).

## Kiểm thử local

Windows, Intel Core i5-2520M, 4 luồng logic, 5,9 GiB RAM khả dụng theo thông số hệ thống, Node 26.15.1 và npm 11.21.3. Mỗi lượt tích hợp dùng DB tạm, bộ mẫu 40 tài khoản thuộc 8 nghề. Không sử dụng DB đang chơi. Xem [lệnh tái kiểm tra](TESTING.md).

| Hạng mục | Kết quả |
| --- | --- |
| Trước thay đổi | 0.3.0 qua check, build, 215 Vitest và 9 E2E |
| Kiểm tra tĩnh | `npm run check` (TypeScript và ESLint) cùng `prettier --check` đều qua. |
| Unit và tích hợp | 230/230 trong 8 tệp, 226,50 giây. Ba bài kiểm tra cấu hình MongoDB gồm kết nối xác thực vào DB tạm với mật khẩu có ký tự đặc biệt, chọn tên DB và kiểm tra lỗi cấu hình. |
| E2E | 11/11 trong 9,2 phút. Tám nghề, hai cửa hàng, trang trí, kết nối lại và cập nhật PWA. Sau thay đổi cấu hình MongoDB đã chạy lại 2/2 kịch bản Du xuân và PWA thành công. |
| Thời gian | 1, 30, 60, 120, 180, 239, 240, 241, 480 và 1.440 phút, 7 và 30 ngày. Kiểm tra trần nhân viên, lương, lợi nhuận và báo cáo. Các ca giao dịch quá hạn và phiên lặp có kiểm thử riêng |
| Hội xuân | Mốc bắt đầu, giao nhau, đóng, lưu điểm, từ chối quà sớm và trùng, hai thiết bị, góp bánh 8 người, dâng lễ, bình chọn, thẻ riêng và kiểm duyệt. Test góp bánh dùng trạng thái thắng được chuẩn bị trước, ngoài các bài thử mini game |
| Khôi phục | Ép lỗi trước commit bằng test, ví và Tx cùng rollback. Dừng Redis thật trên cổng loopback tạm, MongoDB hoàn ký quỹ. Mở lại Redis và worker, 2 phiếu hết hạn không nhân hàng. Lần đầu công cụ còn chờ kết nối sau khi hoàn tất, đã sửa thứ tự dừng và chạy lại thành công. Chưa thử sự cố toàn cụm MongoDB |
| PWA | Chromium kiểm tra manifest standalone, icon, worker, điều kiện cài, cache không chứa API hay socket, offline không trừ tiền, cập nhật sau xác nhận. Chưa cài trên điện thoại thật |
| Giao diện | Chromium 161 ở 360, 375, 390, 430, 768, 1024, 1280, 1920 px. Edge 159, Firefox 162 và WebKit 27.2 ở 390 và 1280. Kiểm tra thêm 844 × 390. Không phát hiện tràn ngang hay lỗi console trong các luồng đã đo cuối. Firefox dùng chuột, các trình duyệt khác dùng mô phỏng chạm trên khung nhỏ |
| Truy cập | axe-core không ghi nhận vi phạm các quy tắc WCAG 2 A/AA và 2.1 AA đã chọn trên 6 cảnh Chromium 390 px kể cả một cảnh xoay ngang. Không tương đương kiểm định toàn game |
| Lighthouse | Trang đăng nhập trước khi ưu tiên tải ảnh chào đạt 68 hiệu năng, 100 khả năng tiếp cận, 100 thực hành tốt. FCP 1,1 s, LCP 5,6 s, TBT 440 ms, CLS 0,004. Sau thay đổi, các lần đo lại kể cả khi chạy riêng gặp lỗi ghi trace `NO_NAVSTART`. Chưa có điểm hiệu năng bản cuối. |
| Dependency | npm audit --omit=dev báo 0. Bản đầy đủ có 4 cảnh báo mức trung bình qua vite-plugin-pwa, workbox-build, glob và minimatch. Không hạ phiên bản tự động bằng thay đổi lớn |

CDP và requestAnimationFrame trên bản đồ headless, cửa sổ đo 2,4 giây mỗi mức. 390 px đạt 60,7 FPS ở mức thấp và 26 FPS ở mức cao. 1280 px đạt 58,9 và 60 FPS. Heap JS sau thu gom thay đổi từ 7.243.892 lên 7.251.396 byte và từ 3.418.200 lên 3.429.188 byte. Số đo ngắn khi máy còn chạy kiểm thử, không chứng minh hết rò rỉ hoặc hiệu năng trên điện thoại thực.

## Tải đồng thời và đối soát

425 tài khoản chia bốn lượt. Mỗi tài khoản mở một socket. 80% luồng có thêm yêu cầu nhận quà đầu năm hoặc giao thừa. Sau đó chat, mua ký gửi, đấu giá, đọc chợ hoặc tính 5 giờ vắng mặt. Dùng nhóm 25 kết nối, ở 250 giãn mỗi nhóm thêm 100 ms. Kết quả bên dưới là mili giây **cho toàn luồng**, gồm cả thời gian giãn, khác thời gian từng API.

| Số người | Thành công | P50 | P95 | CPU ms | Node MiB | Mongo MiB | Redis | Tín hiệu |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 25 | 25 | 1572 | 2045 | 3579 | 220 | 158 | 1,65 M | 125 |
| 50 | 50 | 2267 | 3210 | 4110 | 263 | 171 | 1,63 M | 500 |
| 100 | 100 | 6975 | 9548 | 10629 | 359 | 197 | 1,63 M | 2.000 |
| 250 | 250 | 21200 | 26108 | 23203 | 383 | 262 | 1,66 M | 12.500 |

Lượt đầu 250 có một ECONNRESET, P95 18.002 ms. Lượt hai dùng phiên bản có giữ kết nối HTTP 30 giây, đối chiếu version danh mục và dùng chung lịch trong giao dịch. Không còn lỗi trong lượt này nhưng độ trễ tăng khi máy đồng thời build. Chưa chứng minh tăng thông lượng. Truy vấn đến hạn đọc 50 tài liệu cho 50 dòng. Sau đối soát không còn phiếu đến hạn. k6 đo riêng 25 VU đọc đấu giá và lịch hội, 100/100 kiểm tra thành công, P95 278,23 ms. Chưa đo tải hỗn hợp đăng nhập, nghiên cứu, sản xuất, lì xì giữa hai người và xếp hạng ở mọi mức.

## Tài nguyên và công cụ

- [Kiểm kê](ASSETS.md) gồm 192 WebP, 3 PNG và 33 MP3. Image Generation và Sound tạo hình và âm thanh. Sharp tách lưới sprite, FFmpeg mã hóa âm thanh.
- [Thiết kế Figma](https://www.figma.com/design/ll6pLuGT3PYlI2ZbOfeXb6?node-id=3-2) có ba khung mới liên kết. Dùng Figma MCP và các hướng dẫn figma-use, generate-design, add-prototyping, use-motion. Context7 đã kết nối lại và trả tài liệu React, Phaser, Howler, GSAP, Socket.IO, Redis, BullMQ, MongoDB, Vite và Vite PWA.
- Dùng các skill Product Design ideate, audit, GSAP core, React, timeline, performance, utils, Imagegen, AudioGen, MongoDB schema design và Playwright. Không có bộ Three.js và hướng dẫn MongoDB Query Optimizer riêng. Giữ Phaser 2D. Dùng Playwright CLI, Chrome DevTools Protocol, Mongoose và MongoDB explain trên replica set tạm, Git local. Không truy vấn tài khoản Atlas thật, không thao tác GitHub.
- Trình duyệt Chromium của Playwright không phải Google Chrome cài riêng. Chưa xác nhận bàn phím ảo, cài đặt iOS, Android hoặc Safari thật, tải nhiều máy chủ hay đủ độ bền qua nhiều ngày.

## Chạy bản build và các điểm còn mở

Chạy `npm.cmd ci`, `npm.cmd run build`, `npx.cmd tsx tools/local-build.ts --play` rồi mở [bản thử tạm](http://127.0.0.1:4319). Đóng bằng Ctrl+C. `npm run build` thành công cho cả web (13.673.130 byte, precache 16 tệp 749,63 KiB) và API (199,8 kB). Bản build đã qua thử nghiệm khởi động lại và gửi lại giao dịch mua với cùng mã, ví chỉ bị trừ một lần. Cảnh Phaser được nạp riêng và còn cảnh báo chunk trên 500 kB. Không có quyền thông báo đẩy hoặc ứng dụng native.

Xem [bốn biến MongoDB](../README.md) trong .env.example. Không cần khóa hoặc thông tin cụm thật để chạy thử. Đặt URI cloud sẽ chọn nơi lưu mới khi khởi động lại API, không tự chép tài khoản từ DB cũ. Chưa nghiệm thu vận hành chính thức do độ trễ đỉnh, các cảnh báo phụ thuộc phát triển, thiếu thử nghiệm thiết bị thật, tải kết hợp và phục hồi dài hạn.
