# Khi chủ sạp vắng mặt

API đồng bộ khi đọc trạng thái hoặc trước thay đổi tài sản. Mọi nhân viên, máy móc và hoạt động trong cửa tiệm dùng chung một khoảng 4 giờ. Hiệu suất cơ sở khi vắng là 40% bán hàng, 60% sản xuất và 30% kinh nghiệm.

- Sau thời gian xác định vắng mặt, giữ mốc bắt đầu theo hoạt động đã xác nhận và mốc chặn tuyệt đối. Mỗi lần chỉ mô phỏng phần chưa xử lý, không vượt mốc chặn, kể cả khi một người khác tương tác với sạp.
- Hết hạn thì giữ hàng và công việc đang dở, dừng thu nhập, kinh nghiệm và lương theo thời gian làm việc. Không cộng dồn các phiên của từng người làm. Phiếu quá hạn được xử lý theo quy tắc ký quỹ thay vì tiếp tục trả lãi.
- Báo cáo có mã riêng. Nhận báo cáo chuyển phần doanh thu treo đúng một lần. Việc tải lại, đăng nhập nhanh hay mở cửa sổ khác không mở phiên kiếm tiền mới. Cần hoạt động mới được API xác nhận.
- Mất Internet là trạng thái của thiết bị. Chỉ lưu tài nguyên tĩnh và tùy chọn giao diện. API đặt no-store. Khi kết nối lại, ứng dụng đọc lại dữ liệu mạng. Nếu phản hồi chậm, kiểm tra kho và ví trước khi thực hiện ý định mới. Không có hàng đợi thanh toán ở client.

Tham khảo [kế toán](ECONOMY.md), [ký quỹ](MULTIPLAYER.md) và các ca thời gian trong tests/phase2.test.ts, tests/town.test.ts.
