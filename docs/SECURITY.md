# Bảo vệ người chơi và tài sản

Áp dụng cho môi trường phát triển. Không dùng dữ liệu thật trong fixture, trace, ảnh hoặc bản đóng gói.

## Quyền truy cập

- Phiên HTTP dùng cookie HttpOnly, SameSite=Lax, Secure trong môi trường HTTPS production. Mật khẩu được xử lý bằng scrypt, mã phiên chỉ lưu giá trị băm ở DB. Không ghi cookie, bí mật Redis hoặc dữ liệu đăng nhập vào log.
- Cần JSON và `X-Fox: 1` khi ghi. Giới hạn thân yêu cầu 12 KB. Giới hạn 3.000 yêu cầu/IP/phút, 300/phiên/phút, 35 lần xác thực/IP/phút và 75 lệnh phố hội/tài khoản/phút. Socket giới hạn 90 gói/phút, gói tối đa 4 KB. Giới hạn trong bộ nhớ từng tiến trình.
- Socket xác thực khi kết nối, khi đổi phòng và kiểm tra lại phiên mỗi phút. Đăng xuất ngắt socket tương ứng. Phòng cá nhân chỉ do máy chủ gán. Khi mất quyền, một tín hiệu cũ có thể đến trước khi đổi phòng. Tín hiệu không chứa giao dịch, tin nhắn, tồn kho hoặc dữ liệu phiên. HTTP luôn kiểm tra lại quyền.
- Hồ sơ có thể chỉ mở cho bạn, tắt hiện diện, tin nhắn, thăm sạp hay lời mời. Người ngoài chỉ nhận thông tin thẻ được phép. Chặn cắt quan hệ và lời mời bạn bè. Đánh giá cần giao dịch thật không bị đánh dấu. Mỗi người chỉ thích và đánh giá một lần cho một sạp.
- Tin chat được chuẩn hóa, giới hạn 240 ký tự, cách nhau 2 giây và không lặp nội dung trong 30 giây. Không hiển thị HTML, chỉ nhận liên kết nội bộ theo ID. MongoDB dọn tin sau 7 ngày. Người chơi có thể báo cáo, quản trị có thể gỡ tin hoặc hạn chế chat 24 giờ. Bộ lọc từ khóa không thể hiểu mọi ngữ cảnh.

## Điều tra bất thường

Kiểm tra `marketTransactions`, `transactions`, `communityDeals`, `auctionBids`, `moderationReports` và `moderationLogs`. Giao dịch lệch quá 5 lần giá cơ sở, mua bán ngược cùng món trong một giờ hoặc lặp cặp quá thường xuyên được gắn cờ. Chúng bị loại khỏi biểu đồ giá tham chiếu và điểm bán hàng. Không tự động khóa tài khoản. Quyết định loại tài khoản khỏi bảng, khóa giao dịch, đóng phiếu và điều chỉnh phí yêu cầu quyền quản trị cùng lý do. Không có lệnh cộng xu hay cấp hàng tùy ý.

Nếu phát hiện sai lệch, dừng giao dịch ở Quản trị phố, ghi lại ID, đối chiếu số dư với lô, khoản đang giữ và phí. Khi hủy bằng quyền quản trị, máy chủ đi qua luồng hoàn ký gửi. Không sửa riêng một ví đã tham gia giao dịch. Nhật ký quản trị lưu actor, thời điểm, đối tượng, lý do và trước/sau. Cần sao lưu đồng bộ trước khi chuyển phiên bản.

## Phạm vi kiểm thử

Xem [bộ thử](TESTING.md) và [báo cáo](REPORT_PHASE03.md). Kiểm tra quyền và tính nhất quán bằng tài khoản tổng hợp trên loopback. Chưa kiểm định môi trường nhiều máy chủ, phục hồi khi mất cả cụm hoặc nhận diện tài khoản phụ theo danh tính. Không triển khai production.

## Phạm vi bổ sung 0.4

Lệnh mùa dùng schema chặt, thời gian API, ID người dùng trong phiên, kiểm tra điều kiện và nhật ký giao dịch. Hội thi lưu nội dung tạo từ dữ liệu game. Thẻ điều ước lọc liên kết và thông tin liên hệ phổ biến, hiển thị bằng text React. Bộ lọc tự động có thể bỏ sót, cần xử lý báo cáo. Không có tải tệp từ người chơi. Lệnh quản trị ghi lý do, đối tượng và giá trị trước sau, chỉ quản trị mới thấy hàng chờ kiểm duyệt thẻ công khai.

Cache Workbox chỉ dùng tài nguyên tĩnh cùng origin. Loại API, Socket.IO và giao dịch POST. Trình duyệt không giữ bản sao ví. Chỉ dùng biến môi trường của tiến trình cho kết nối dịch vụ. Không đưa dữ liệu .local, file âm thanh nguồn, .env, trace hay nhật ký vào gói.

Kiểm tra bằng npm audit và npm audit --omit=dev. Xem [kết quả và giới hạn](REPORT_PHASE04.md).


Thông tin kết nối mới nằm trong .env ở gốc hoặc biến môi trường của API. Không dùng tiền tố VITE_ cho thông tin này. Không đưa .env vào ảnh, kho mã hoặc ZIP. Mật khẩu giữ nguyên dưới dạng tùy chọn kết nối. Thông báo lỗi khởi động không ghi chuỗi kết nối. tools/local.ts --test và tools/local-build.ts không sử dụng cụm cloud đã chọn để chạy thử.
