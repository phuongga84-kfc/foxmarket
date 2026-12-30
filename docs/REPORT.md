# FoxMarket · Báo cáo đợt 2 · 0.2.0

Đợt 2 kế thừa kho mã nguồn đợt 1 và chạy trên máy cá nhân. Không triển khai hoặc chạy thử trên production. Không thực hiện giao dịch người chơi, đấu giá, bang hội hoặc cạnh tranh.

## Bản chơi

Từ thư mục dự án chạy `npm ci` khi chưa có thư viện rồi `npm run dev`. Truy cập [127.0.0.1:5173](http://127.0.0.1:5173/). Máy chủ Express dùng cổng 4100, MongoDB phát triển dùng 27419, dữ liệu riêng ở .local/db. Xem [README](../README.md). Gói bàn giao gồm mã nguồn, lockfile, tài nguyên, kiểm thử, tài liệu, bản web và API đã build. Cần Node.js cùng các gói npm khi chạy. Gói không chứa DB, node_modules hay công cụ cài riêng trên máy.

## Thay đổi chính

| Phần | Nội dung đợt 2 | Tài liệu |
|---|---|---|
| Nghề và công thức | Từ 3 lên 8 nghề, từ 26 lên 36 nguyên liệu, từ 24 lên 100 công thức. Giữ ID gốc. Nghiên cứu nhiều bước, sản phẩm liên nghề, nghệ nhân, bí mật, sự kiện và biến thể | [Danh mục](CATALOG.md) |
| Tiến độ | 50 cấp mỗi nghề, 48 nút kỹ năng, điểm nghiên cứu, nhiệm vụ, sổ thành tựu mở đầu tiên phía máy chủ | [Luật chơi và nhánh kỹ năng](GAME_DESIGN.md) |
| Thử thách | 8 quy trình Phaser, bốn thao tác, độ khó, giờ, điểm, luyện tập và xác thực từng token | [API](API.md) |
| Cửa hàng | 5 cấp, 6 vai trò, 5 độ hiếm, tuyển theo đợt, đào tạo, giao việc, trả lương, 24 máy và quản lý hàng đợi | [Chỉ số nhân viên và máy](CATALOG.md) |
| Vận hành | Bán, làm, chăm cây, đóng gói, tiếp liệu, điều phối, giữ tồn, trần chi, số dư tối thiểu, tạm nghỉ và sửa máy | [Hiệu suất và chi phí](ECONOMY.md) |
| Thị trường | Giá theo chu kỳ, cung cầu NPC, biểu đồ, 7 loại thời tiết, 7 sự kiện, 8 nhóm khách, mua sỉ, nhiều món, mặc cả, uy tín và đánh giá | [Mô phỏng](SIMULATION.md) |
| Kho và báo cáo | Lô, hạn dùng, nguồn gốc, giá vốn, cảnh báo, bảo quản, lãi ngày, thu khi mở và vắng, nhân viên, hỗ trợ vốn | [Sổ kinh tế](ECONOMY.md) |
| Dữ liệu | Bản sao trước chuyển đổi, khôi phục có kiểm tra phiên bản, giao dịch nhiều tài liệu, nhật ký và chỉ mục | [Sơ đồ, schema và migration](ARCHITECTURE.md) |

## Kết quả kiểm tra

| Nội dung | Kết quả đo trên máy phát triển |
|---|---|
| Hồi quy trước sửa | Check, build, 47 bài Vitest và 3 hành trình Playwright đạt |
| Sau mở rộng | TypeScript và ESLint đạt. 186/186 bài Vitest, 5 tệp. Bao gồm 47 bài cũ, 100 chu trình công thức và 16 tài khoản mới chia đều |
| Playwright | 8/8 hành trình trên Chromium, khoảng 10 phút khi chạy tuần tự. Kiểm tra cả giao diện cảm ứng và desktop |
| Kiểm tra bổ sung | 24/24 kiểm tra mở và đo tràn ngang trên 8 màn quản lý ở 320, 390 và 1.366 px. Cửa hàng cấp 5 có 6 nhân viên, hàng tồn, máy và mẻ đang chạy |
| Ngoại tuyến | 30 phút, 1 giờ, 3 giờ, 3 giờ 59, 4 giờ, 4 giờ 1, 8 giờ, 24 giờ, 7 ngày. So sánh 4 và 24 giờ cùng điều kiện cho kết quả giống nhau về tiền, lương, hàng, tiến độ và XP |
| Tính chất | fast-check chạy 500 mẫu giới hạn giá và 45 mẫu bảo toàn vật tư, tiền, chống nhận lại |
| k6 2.4.0 | 16 người quay lại, mỗi người 2 dây chuyền và 1 nhân viên bán. 64 yêu cầu, 64 kiểm tra đạt, 0 lỗi HTTP, 16 lần ghi có kể cả khi gửi lại. Trung vị 1,17 giây, p95 1,74 giây, tối đa 2,42 giây, 13,93 yêu cầu/giây |
| MongoDB | Replica set WiredTiger cục bộ. Truy vấn hồ sơ đọc 1 tài liệu. Truy vấn lịch sử sau kiểm thử tải đọc và trả 2 tài liệu cho người mẫu |
| Build | TypeScript, Vite và esbuild tạo dist/web, dist/api.mjs. Gói chính khoảng 149 kB gzip. Cảnh báo kích thước gói Phaser tải riêng khoảng 1,20 MB trước nén, 321 kB gzip |

[Danh sách tài khoản và lệnh tái lập](TESTING.md) · [Báo cáo đợt trước](REPORT_PHASE01.md)

Mốc chung cho cả cửa hàng là 4 giờ. Nhịp bán 40%, sản xuất 60%, XP 30% tính một lần. Tiền bán giữ chờ nhận, còn lương và vận hành trừ trong lúc mô phỏng. Dừng cả tuổi hàng sau mốc này. Không có timer riêng cho từng tài khoản. Máy chủ dùng dữ liệu đã ghi và thời gian máy chủ để tái lập sự kiện, bước tối đa 1 giây. Giá tại thời điểm lịch sử lấy từ định nghĩa đã lưu cùng khối lượng trễ.

Trong 8 so sánh một giờ, ca trực tuyến bán 149 món, ca vắng bán 55 món. Lãi hoạt động lần lượt 45.665–52.924 và 16.680–19.374 xu. Chênh lệch lãi cao nhất so với thấp nhất khoảng 1,16 lần khi mở. Giá qua 39.168 mẫu từ 87,7% đến 115,7% giá gốc. Không có biên gộp âm ở giá cơ sở. Các con số phụ thuộc đầu vào và giả định trong [bảng chi tiết](SIMULATION.md).

Kiểm tra riêng màn hình 320 × 640 phát hiện thanh dưới che nút Kỹ năng. Sau điều chỉnh, kiểm tra lại trên cả ba kích thước đều mở và đóng được tám màn hình. Bộ 8 hành trình đầy đủ chạy trước lần tinh chỉnh giao diện màn hình hẹp. Các kiểm tra bổ sung dùng bản build sau tinh chỉnh.

## Hình ảnh

- [Bản đồ desktop](screens/03-map.png) · [Bản đồ điện thoại](screens/04-map-mobile.png) · [Chợ](screens/05-market.png)
- [Bếp](screens/06-game-0.png) · [Vườn](screens/06-game-1.png) · [Trang trí](screens/06-game-2.png) · [Mứt](screens/06-game-3.png) · [May](screens/06-game-4.png) · [Trà](screens/06-game-5.png) · [Giỏ quà](screens/06-game-6.png) · [Thủ công](screens/06-game-7.png)
- [Đơn hàng](screens/07-orders.png) · [Tổng kết ngoại tuyến](screens/08-offline.png) · [Kỹ năng](screens/09-skills-1.png) · [Tuyển dụng](screens/10-board-1.png) · [Phân ca](screens/11-employee-1.png) · [Thiết bị](screens/12-equipment-1.png) · [Bản tin](screens/13-market-1.png)
- [Giao diện điện thoại cấp 5](screens/late-shop-390.png) · [Quản lý nhân viên](screens/late-staff-390.png) · [Giá và thời tiết](screens/late-chart-390.png)
- [Cửa hàng cấp 5](screens/late-shop-1366.png) · [Hàng đợi](screens/late-queue-1366.png) · [Kho](screens/late-lots-1366.png) · [Thu chi](screens/late-stats-1366.png) · [Tự động hóa](screens/late-auto-1366.png)

## Công cụ

- Context7 đã dùng cho fast-check. MongoDB MCP cục bộ ở chế độ chỉ đọc kiểm tra chỉ mục. Dùng mongoose, explain và replica set tạm thay cho Atlas vì không có kết nối Atlas dành riêng cho kiểm thử. Playwright MCP cục bộ mở và đọc giao diện. Playwright Test chạy các hành trình, lưu ảnh và trace khi lỗi.
- Image Generation tạo ba bảng hình mới, Sharp tách 75 WebP. Sound tạo ba hiệu ứng hire, work, rain. [Tài nguyên](ART.md).
- Đã áp dụng hướng dẫn Product Design ideate và audit, GSAP core, React, timeline, performance, utils, thiết kế schema MongoDB, Playwright, ImageGen và AudioGen. Cài fast-check vào devDependencies. k6 được tải và đối chiếu mã kiểm tra với bản phát hành trong thư mục local.
- Thiết kế trực tiếp trong React và kiểm tra qua ảnh trình duyệt. Cây kéo thu phóng dùng Pointer Events, biểu đồ dùng SVG. Không tạo tệp Figma. Không có GitHub MCP hoặc remote dự án để lập PR. Dùng Git CLI local. Không dùng OnePanel. Không chuyển Phaser sang Three.js. Không cài Redis hay BullMQ.

## Hạn chế và việc chuẩn bị

- Thiết bị di động được mô phỏng trên Chromium. Chưa đo trên điện thoại vật lý hoặc Safari. Mini game thời gian nhạy với độ trễ. Xác thực từng thao tác ngăn tự gửi điểm và phát lại token, chưa có phân tích bot chuyên sâu.
- Thị trường NPC và ứng viên là mô hình xác định theo lịch. Khách tự động được xử lý qua nhịp mua riêng. Một số món cùng nhóm dùng chung hình. Hạn của các sản phẩm tự động gộp trong 5 phút tính theo lô sớm nhất.
- Ca có cùng điều kiện dùng hệ số thấp hơn khi ngoại tuyến. Khi bị chặn bởi kho, đơn, nguyên liệu hoặc chỉ tiêu quá thấp, hai ca có thể hoàn thành cùng số lượng. Mô phỏng ngắn chưa chứng minh cân bằng dài hạn hoặc tải lớn. Cần đo thêm trước khi mở rộng.
- Giới hạn request và thông báo Socket.IO hiện tại theo từng tiến trình. Khôi phục hồ sơ trực tiếp chỉ phù hợp trước khi có thao tác mới, sau đó cần đối chiếu bản sao. Dữ liệu đăng ký đầu tiên từ lịch sử cũ phụ thuộc nhật ký sẵn có. Không thử nghiệm trên dịch vụ thật.
- [Định hướng đợt 3](ROADMAP.md) chỉ là chuẩn bị dữ liệu và tài liệu.
