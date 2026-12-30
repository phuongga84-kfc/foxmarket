# Kế hoạch đợt 3

1. Kiểm tra bản trước bằng check, Vitest, build và Playwright trên replica set tạm. Kiểm kê schema, chỉ mục, luồng mô phỏng, số dư, ID, kho và giao diện. Giữ nguyên seed và định danh.
2. Mở rộng hồ sơ bằng dữ liệu cộng đồng tùy chọn. Dùng bản sao trước chuyển đổi, chỉ mục duy nhất theo ý định, nhật ký luân chuyển và các lô tách riêng. Dùng lại mô phỏng máy chủ cho cả người giao dịch từ xa. Giữ mốc hoạt động cuối độc lập với yêu cầu từ đối tác.
3. Hoàn thiện đăng mua bán, đấu giá, hoàn giá cũ, hợp đồng nhiều đợt, quà và quyết toán khi đến hạn. Kiểm tra quyền, ký quỹ, sức chứa và thời gian ngay trong transaction. Kiểm chứng bằng đồng hồ giả, cạnh tranh và khởi động lại.
4. Tích hợp thương hội, phân quyền, quỹ, kho, thương hiệu, kết bạn, thăm sạp, chat, thông báo và báo cáo vi phạm. Phân quyền trước khi tham gia phòng. Sự kiện Socket.IO báo thay đổi, client tải lại từ API.
5. Lập bách khoa, thành tựu, bảng theo kỳ, sự kiện có lịch và bảng kiểm soát kinh tế. Tách doanh số NPC, giao dịch người chơi, chi phí và quà. Ghi dấu giao dịch cần xem xét.
6. Thiết kế trên Figma, bổ sung hình và âm thanh gốc, dựng các màn React cho chuột và chạm. Chụp và kiểm tra màn hình hẹp.
7. Dùng 40 tài khoản tạm chia đều tám nghề, năm hội, nhiều trình duyệt, tải từng bậc và kiểm tra toàn bộ mã. Báo cáo số đo, giới hạn và cách chạy. Dừng tại bản phát triển cục bộ.
