# FoxMarket · Báo cáo đợt 1

Đã triển khai MVP chạy cục bộ từ thư mục trống. Phạm vi dừng tại đợt 1. Không đưa dữ liệu hay mã nguồn lên dịch vụ công cộng. Chưa triển khai máy chủ thật.

## Kết quả

| Kiểm tra | Kết quả |
|---|---|
| TypeScript và ESLint | Đạt |
| Vitest và Supertest | 47/47, 3 tệp, 6 người chơi trong MongoDB test |
| Playwright | 3/3 hành trình, gồm tương tác chuột và cảm ứng |
| Giới hạn ngoại tuyến | 30, 60, 180, 240, 241, 480 và 1.440 phút. Các mốc sau 240 phút không cộng bù |
| Kiểm tra MongoDB | 6 chỉ mục trên playerProfiles, truy vấn userId kiểm tra một hồ sơ. Ghi đồng thời và nhận lại cùng mã được kiểm thử |
| Đóng gói | Vite xuất dist/web, esbuild xuất dist/api.mjs |
| Phụ thuộc khi chạy | npm audit --omit=dev báo 0 lỗ hổng đã biết sau khi nâng lên Mongoose 9.13.7 và driver MongoDB 7.9.1 |

Xem [cách chạy và tài khoản tạm](TESTING.md), [hướng dẫn local và build](../README.md). Kết quả npm audit chỉ áp dụng danh sách phụ thuộc được quét tại thời điểm chạy. Lần nâng driver đã xử lý các cảnh báo được npm đưa ra về [timeout](https://github.com/advisories/GHSA-77w5-j825-v4qm), [SRV](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) và [OIDC](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).

## Phần đã giao

- Phiên đăng ký, đăng nhập, đăng xuất và lưu nhân vật. Tám ảnh đại diện, chọn một trong ba nghề và mười mốc hướng dẫn. Phần quà được cấp khi nhận sạp.
- Bản đồ 2D cho desktop và phiên bản minh họa dọc. Các khu chợ, kho, sạp, bàn nghiên cứu, sổ công thức, xưởng, thử thách, đơn hàng, báo cáo kinh doanh, cài đặt và quản trị.
- 26 nguyên liệu, 24 thành phẩm, 24 công thức. FoxDiscovery so tổ hợp tại máy chủ, bán gợi ý, kiểm tra tiền nhiệm, chấm điểm, cho chơi lại và luyện tập.
- Sản xuất có hàng đợi, lô vật phẩm, chất lượng, giá vốn, NPC với thời hạn và ngân sách, giao đơn, thăng cấp nghề, ba cấp cửa hàng, thanh lý và hỗ trợ cạn vốn.
- Hai tùy chọn tự động, danh sách bán và làm, giá và số lượng giữ lại. Máy chủ mô phỏng đến 4 giờ mỗi lần vắng. Sổ giao dịch và mã báo cáo bảo vệ thao tác nhận.
- Quản trị phân quyền tại API, xem tiến độ và lịch sử, chỉnh giá, điểm, thời gian, phần thưởng và trạng thái mở. Có lịch sử chỉnh cấu hình.
- Đồ họa gốc gồm hai bản đồ, tranh mở game, NPC, ba sạp, nguyên liệu, sản phẩm và họa tiết. Nhạc nền không lời 48 giây và sáu hiệu ứng, hai công tắc độc lập. Đã kiểm tra độ dài, biên độ WAV và giải mã cả bảy MP3. Chưa đánh giá cảm nhận nghe trên thiết bị thật.

## Kiểm tra giao diện theo hành trình

1. **Đăng nhập và tạo nhân vật — đạt.** Tranh dọc được chỉnh để nhân vật không bị che. Mật khẩu có nút hiện/ẩn. [Desktop](screens/01-login.png) · [Điện thoại](screens/02-mobile.png).
2. **Nhận sạp và di chuyển — đạt.** Năm khu có nhãn và biểu tượng. Bản đồ dọc giữ đủ các khu thay vì cắt hai bên. [Bản ngang](screens/03-map.png) · [Bản dọc](screens/04-map-mobile.png).
3. **Mua và nghiên cứu — đạt.** Màn hình chợ có kho, tiền và giá từng món. Đã sửa danh sách tràn và kiểm tra cuộn đến món cuối. [Chợ](screens/05-market.png).
4. **Thử thách — đạt bằng chuột và cảm ứng.** Có hướng dẫn, từng bước và điểm. Khả năng chơi chỉ bằng bàn phím còn hạn chế. [Bếp](screens/06-game-0.png) · [Vườn](screens/06-game-1.png) · [Thủ công](screens/06-game-2.png).
5. **Sản xuất, tải lại, giao hàng và nâng cấp — đạt.** Đã kiểm tra nhận đúng mẻ sau tải lại, chọn giá và hoàn tất đơn. [Đơn hàng](screens/07-orders.png).
6. **Ngoại tuyến — đạt.** Ví dụ rời 24 giờ chỉ tính 4 giờ, làm và bán một bao lì xì, 460 xu và 7 kinh nghiệm. Sau khi nhận và tải lại, báo cáo đã tất toán không xuất hiện thêm. [Báo cáo](screens/08-offline.png).

## Bản đồ tài liệu

[Luật và hướng dẫn](GAME_DESIGN.md) · [Kiến trúc source và schema MongoDB](ARCHITECTURE.md) · [Danh sách API](API.md) · [Công thức, giá và vật phẩm](CATALOG.md) · [Kinh tế và ngoại tuyến](ECONOMY.md) · [Danh sách prompt hình ảnh](ART.md) · [Chuẩn bị đợt 2](ROADMAP.md).

## Công cụ thực tế

- ImageGen tích hợp tạo tranh và sprite. Sound/AudioGen tạo nhạc và hiệu ứng. Sharp và FFmpeg xuất bản dùng trong game. Tệp triển khai trong assets/images và assets/audio.
- Đã dùng hướng dẫn MongoDB Schema Design, GSAP Core, React, Performance, Playwright, ImageGen, AudioGen và Plugin Management. Đã đọc Product Design Ideate/Audit, chạy preflight, áp dụng tiêu chí đánh giá ảnh. Không chạy quy trình chọn một trong ba prototype vì yêu cầu là triển khai game theo đặc tả kỹ thuật.
- Cài và chạy cục bộ Playwright MCP 0.0.88 để mở trò chơi, đọc giao diện và MongoDB MCP 3.6.0 ở chế độ chỉ đọc để kiểm tra index. Các gói hỗ trợ nằm trong .local/mcp trên máy phát triển, không cần khi chơi. E2E dùng Playwright Test trong dự án.
- Context7 yêu cầu xác thực lại. Đã tham chiếu trực tiếp tài liệu [Mongoose](https://mongoosejs.com/docs/transactions.html), [Playwright](https://playwright.dev/docs/emulation) và [Phaser](https://docs.phaser.io/phaser/concepts/input). Không kết nối Atlas. Dùng MongoDB replica set local và explain. Không thấy skill MongoDB Query Optimizer hoặc nhóm skill game chuyên biệt phù hợp trong danh sách cài sẵn. Đã dùng thử nghiệm có đồng hồ máy chủ, kiểm tra chỉ mục, ảnh và trace Playwright. Không cần Figma, OnePanel hoặc GitHub để chạy local.

## Giới hạn

Chưa kiểm thử thiết bị Android/iOS thật, Safari, tải lớn, khả năng tiếp cận toàn diện hay kiểm toán bảo mật độc lập. Phaser tải riêng khi mở thử thách, Vite cảnh báo gói này khoảng 1,20 MB trước nén, 320 KB gzip. Độ trễ mạng lớn có thể ảnh hưởng căn lửa. Máy chủ xác thực phiên, thao tác và điểm, chưa có hệ thống phát hiện bot nâng cao. Tính giờ ngoại tuyến theo nhịp hiện diện nên thời điểm rời có sai số. Chức năng quản trị theo danh mục hiện có, thêm công thức mới cần cập nhật dữ liệu định nghĩa. Không phát triển tính năng đợt 2.
