# FoxMarket · Báo cáo Phase 03

Phiên bản 0.3.0 phát triển và thử nghiệm tại máy cục bộ. Không có triển khai production hay nội dung Phase 04.

[Ảnh và số đo](PHASE03.html) · [Bản thiết kế Figma](https://www.figma.com/design/ll6pLuGT3PYlI2ZbOfeXb6) · [Hướng dẫn chạy](../README.md)

![Phố hội trên máy tính](screens/03-pho-hoi.png)

## 1–2. Trải nghiệm đã bổ sung và nâng cấp

| Nhóm | Thay đổi |
|---|---|
| Giao thương | Ký gửi theo lô, tìm và lọc, theo dõi, mua một phần, tham chiếu giá, đấu giá có hoàn thầu, hợp đồng công khai, bạn bè hoặc nội bộ hội |
| Hợp tác | Lập và vào hội, phân quyền, kho, quỹ, nhiệm vụ, nhật ký, thăng cấp, hợp tác giữa 8 nghề |
| Xã hội | Thương hiệu, hồ sơ, trưng bày, ghé thăm và mua hàng, kết bạn, biểu cảm, đánh giá, chặn, báo cáo, tin nhắn và lì xì |
| Thành tích | Bách khoa, người tiên phong, chia sẻ có chọn lọc, 11 bảng xếp hạng, sáu hoạt động theo kỳ và huy chương |
| Vận hành | Hộp thư, xử lý báo cáo, đóng băng giao dịch, theo dõi giá và phí, quyết toán nền, dấu hiệu bất thường, ghi nhật ký quản trị |
| Nâng cấp cũ | Dùng lại ví, kho và cấp nghề. Lô lưu nguồn gốc. Nhân viên ưu tiên sản phẩm có đơn, giữ lượng hàng cần giao. Đồng bộ tài sản hai bên trong giao dịch. Giữ giới hạn 4 giờ chung |

## 3–7. Kiến trúc, API và dữ liệu

React duy trì cửa hàng hiện tại và nạp riêng các màn Phố hội. Express chịu trách nhiệm nhận ý định và xác thực. MongoDB replica set lưu phiếu và biến động. Mỗi lệnh có một UUID. Bản ghi đối ứng được liên kết cùng ý định. BullMQ có thể chạy lịch đối soát qua Redis. Chạy độc lập dùng bộ quét MongoDB chung, không lập worker cho từng tài khoản.

- [Kiến trúc, schema, chỉ mục và khôi phục](ARCHITECTURE.md) mô tả playerProfiles.town phiên bản 3 và các collection mới. Phiếu, lô và tiền ký quỹ chung một collection communityDeals để thay đổi nguyên tử. Tin nhắn tự hết hạn sau 7 ngày. Không có TTL trên ký gửi.
- [Danh mục API và Socket.IO](API.md) gồm GET /api/town, POST /api/town/:action, watch, changed, town, inbox và vòng đời kết nối. Socket chỉ báo thay đổi. Quyền đọc và ghi được thực thi tại API.
- Đã sao lưu thư mục DB local trước khi khởi động bản mới. Migration sao chép hồ sơ đợt 2 trước khi thêm trường. Kiểm tra chuyển đi, phục hồi đúng dữ liệu cũ và từ chối ghi đè sau khi rev thay đổi. Không thử phục hồi trên DB người chơi.

## 8–12. Quy tắc giao dịch

| Tình huống | Kết quả |
|---|---|
| Đăng bán | Tách lô khỏi hàng có thể dùng, giữ chỗ để hoàn, thu 2% từng lần bán. Không tự mua |
| Đấu giá | Giữ cả lô và xu giá cao nhất. Hoàn giá cũ khi có người vượt. Chốt một lần, phí 3%. Có thể gia hạn 15 giây trong giới hạn hợp lệ |
| Hợp đồng | Giữ toàn bộ giá đặt và sức chứa. Giao đúng người, món, chất lượng và điều khoản. Hoàn phần chưa giao khi hết hạn |
| Hội | Cửa hàng cấp 3, phí 50.000 xu, 5 cấp từ 10 đến 50 thành viên. Sáu vai trò, hạn mức rút và nhật ký |
| Vắng mặt | Bán 40%, sản xuất 60%, kinh nghiệm 30%. Khi bật bán ký gửi, khoảng cách tối thiểu 75 giây. Khóa giao dịch sinh thu nhập từ mốc 4 giờ. Hoàn tiền và hàng không tạo lãi |

[Xem chi tiết quyền, quà, hạn và chu kỳ](MULTIPLAYER.md) · [Luật nghề và sự kiện](GAME_DESIGN.md).

## 13. Cân bằng và đối soát

Chợ luân chuyển tiền giữa ví và ký quỹ, không sinh xu mới. Trong thử nghiệm mua ba món giá 100, người mua mất 300 xu, người bán nhận 294 xu, chênh lệch 6 xu là phí. Phiên thắng 540 xu trả chủ lô 523 xu và thu 17 xu. Đơn bảy món giá 80 mới giao hai, khi hết hạn chỉ trừ ròng 160 xu. Hoàn thầu không cộng điểm lợi nhuận.

Quản trị tách doanh số NPC, phí, xu trong quỹ, xu giữ hộ, hàng ký gửi và giao dịch giữa người chơi. Biểu đồ bỏ qua khoản có cờ nghi vấn. Giá thay đổi theo cơ cấu mặt hàng, vì vậy chỉ báo 7 ngày không đủ để khẳng định nền kinh tế ổn định lâu dài. Xem [công thức và giới hạn](ECONOMY.md).

## 14–17. Kiểm thử

[Dữ liệu thử và lệnh chạy](TESTING.md) liệt kê 40 tài khoản hoi01–hoi40 trên miền example.test, 5 người mỗi nghề, 5 hội 5 thành viên và 15 người tự do. Fixture có người mới, hồ sơ cũ, nhiều cấp, nhân viên, ví trống, kho đầy và quản trị thử. Không có tài khoản thử mặc định trên bản chơi.

| Phạm vi | Kết quả |
|---|---|
| Trước sửa | TypeScript, ESLint, build đạt. 186 bài Vitest và 8 hành trình Playwright đạt |
| Luật và nội dung | 159 bài trong content, offline và phase2 |
| API, tương thích và cộng đồng | 8 bài API, 19 bài bridge, 29 bài town. Gồm kiểm tra đồ thị, migration, giao dịch, quyền, đồng hồ và phân trang |
| Tổng Vitest | 215/215 trên 6 tệp |
| Playwright | 9/9 gồm 8 nghề cũ và hành trình hai browser context độc lập. Đã kiểm tra lại màn quản trị và chuyển trang trên điện thoại |
| Kiểm tra mã | npm run check và npm run build đạt. Mini game Phaser là chunk lớn tải riêng |
| Khởi động từ bản build | dist/api.mjs mở được trên replica set tạm, trả trang web, báo ready và từ chối khách chưa đăng nhập với HTTP 401 |

### 18. Đo tải thực tế

Đo trên một máy Windows, Node, một replica set thử, Redis loopback và BullMQ. Có 425 tài khoản riêng cho bốn mức tải. Trước mỗi đợt, người bán đã mở phiếu. Số phiên tăng theo nhóm 25, sau đó các phiên cùng hoạt động. Mỗi nhóm nghiệp vụ chiếm 20% gồm chat, mua, đấu, đọc chợ và mô phỏng vắng 5 giờ với trần 4 giờ. Ở mức 250, cứ 100 ms gửi thêm 25 yêu cầu. p50 và p95 đo theo mili giây, gồm cả khoảng rải yêu cầu.

| Online | Thành công | Kết nối (ms) | p50 | p95 | Cao nhất | CPU Node (ms) | RAM Node / Mongo (MiB) | Redis | Query Mongo |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 25 | 25/25 | 206 | 1.063 | 1.553 | 1.556 | 3.001 | 208 / 150 | 1,85 M | 508 |
| 50 | 50/50 | 257 | 1.675 | 2.710 | 2.713 | 3.202 | 253 / 160 | 1,81 M | 1.005 |
| 100 | 100/100 | 459 | 2.924 | 4.644 | 4.652 | 6.094 | 351 / 181 | 1,81 M | 2.006 |
| 250 | 250/250 | 1.252 | 7.678 | 13.240 | 13.392 | 15.047 | 414 / 223 | 1,81 M | 4.513 |

Số tín hiệu phòng nhận được theo bốn mức là 125, 500, 2.000 và 12.500. Tiến trình Node chạy cả máy khách thử và API. Chỉ số CPU là tổng thời gian xử lý của tiến trình trong lượt đo. MongoDB báo 50 tài liệu được đọc cho 50 kết quả của truy vấn đến hạn. Sau khi tiến đồng hồ, không còn phiếu tới hạn trong lần kiểm tra cuối.

k6 riêng với 25 VU đọc 50 lần sàn đấu giá, 50/50 đạt, trung bình 210,08 ms, p95 243 ms. Đó là phép đo đọc ngắn, không đại diện cho giao dịch nhiều bên.

**Hạn chế quan trọng.** Lần mở đồng loạt 250 socket trước đó gặp ECONNREFUSED. Lượt tăng dần socket nhưng dồn cả 250 yêu cầu HTTP có 241 thành công và 9 lỗi kết nối. Lượt đầu 50 người có hai từ chối nghiệp vụ vì dùng nhầm ví rỗng và tài khoản đầy kho của bộ thử âm. Dữ liệu đo tải đã tách khỏi hai trường hợp này. Lượt cuối tăng hàng chờ kết nối thử, chia nhóm và tránh chạy đồng thời bộ trình duyệt. Không quy kết cải thiện cho riêng một thay đổi. Độ trễ ở mức 250 vẫn cao. Chưa xác nhận năng lực phục vụ 250 người liên tục.

## 19. Bảo mật và kiểm duyệt

Đã kiểm tra phiên sai, phòng trái quyền, giả số dư và chất lượng, dùng lô của người khác, gửi trùng UUID, hai người mua một lô, cùng ví mua hai lô, trả giá đồng thời, hoàn khi khởi động lại, giao sai, spam tin và lệnh, chặn, báo cáo, quyền rút tài sản và lạm dụng hàng khởi đầu. Đã kiểm tra các mốc 1 giờ, 3 giờ, đúng 4 giờ, 4 giờ 1 phút, 8 giờ, 24 giờ. Kiểm tra lặp cùng thời điểm không ghi thêm tiền. Không phát hiện nhân đôi trong các kịch bản này.

Các lỗi đã xử lý gồm bỏ qua điều kiện tiền nhiệm với nguyên liệu cùng nghề, nhãn thông báo thay đổi theo số chưa đọc, mã MongoDB trùng trong fixture phân trang và điều kiện hướng dẫn trước khi mua trực tiếp. Xem [phạm vi kiểm soát và xử lý sự cố](SECURITY.md).

## 20. Hình ảnh

[Phố hội di động](screens/03-di-dong.png) · [Chợ](screens/03-cho-phien.png) · [Đấu giá](screens/03-dau-gia.png) · [Hợp đồng](screens/03-hop-dong.png) · [Thương hội](screens/03-thuong-hoi.png) · [Tin nhắn](screens/03-tin-nhan.png) · [Thương hiệu](screens/03-thuong-hieu.png) · [Hội xuân](screens/03-hoi-xuan.png) · [Bảng vàng](screens/03-bang-vang.png) · [Quản trị](screens/03-quan-tri.png).

## 21. Công cụ đã dùng

- Context7 cho Socket.IO, MongoDB, BullMQ, Redis, React và Phaser. Figma MCP cho nguyên mẫu bốn màn. MongoDB MCP chỉ đọc chỉ mục trên máy và Playwright MCP đọc trang đăng nhập local. Mô phỏng nhiều tài khoản, thao tác, ảnh và phân tích truy vấn dùng trực tiếp Playwright, Socket.IO Client, Supertest và MongoDB driver.
- Image Generation tạo bộ hình mới, Sharp tách thành 16 tệp WebP. Sound tạo nhạc cộng đồng và năm hiệu ứng. Dùng hướng dẫn Product Design, Figma, GSAP, Imagegen, AudioGen, MongoDB schema, Playwright và quản lý plugin. [Danh mục tài nguyên](ART.md).
- Git CLI kiểm tra tệp tại máy. Không có remote dự án để dùng GitHub MCP hoặc tạo PR. Không dùng Atlas từ xa, OnePanel, dịch vụ production hoặc Three.js. Redis 8.12.2 bản Windows chạy riêng trên loopback để thử hàng đợi. Không cài dịch vụ hệ thống.

## 22–24. Giới hạn, chạy và bước sau

- Kiểm tra desktop và mobile giả lập trên Chromium. Chưa thử máy thật, Safari, mất mạng kéo dài hoặc cụm nhiều nút. Các bảng theo kỳ dùng hoạt động từ khi có nhật ký đợt 3. Dữ liệu cũ thiếu nguồn sản xuất không thể tái dựng kỷ lục đầy đủ.
- Chỉ báo tài khoản phụ dựa vào hành vi, không khẳng định danh tính. Lọc nội dung vẫn cần quản trị viên. Tín hiệu thời gian thực và giới hạn tần suất đang trong từng tiến trình. Còn cần tối ưu truy vấn, tải dồn và kiểm tra dài hạn.
- Chạy `npm.cmd ci`, `npx.cmd playwright install chromium`, `npm.cmd run dev`. Mở http://127.0.0.1:5173 và hoàn thành hướng dẫn để vào Phố hội. Dùng `npm.cmd run check`, `npm.cmd test`, `npm.cmd run build`, `npm.cmd run e2e` theo thứ tự khi kiểm tra. [Hướng dẫn chi tiết](../README.md).
- [Lộ trình](ROADMAP.md) ghi nhận hướng chuẩn bị cho Phase 04. Chưa triển khai mùa giải mới, sự kiện giao thừa hay push PWA.
