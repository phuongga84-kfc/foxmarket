# FoxSeason · Sổ mùa

Đồng hồ API là nguồn thời gian. Tất cả mốc tính theo Asia/Ho_Chi_Minh, UTC+07. Khoảng hoạt động gồm đầu và không gồm cuối. Đồng hồ ngày trong game không đổi mốc dịp lễ.

Lịch ban đầu lấy mùng 1 Tết Đinh Mùi là 06/02/2027. Giao thừa sau ngày 29 tháng Chạp. Đối chiếu [Tuổi Trẻ](https://tuoitre.vn/nam-dinh-mui-2027-khong-co-ngay-30-tet-mung-1-tet-co-nhat-thuc-10026122713505986.htm) và [lịch tháng Giêng](https://thuvienphapluat.vn/lao-dong-tien-luong/tet-am-lich-nam-2027-la-ngay-nao-duong-lich-mung-1-tet-am-lich-2027-vao-ngay-bao-nhieu-71620.html). Các khung chơi là lựa chọn thiết kế.

| Hoạt động | Khoảng năm 2027 | Điều kiện và kỷ vật |
| --- | --- | --- |
| Ông Táo | 30/01 – 01/02 | Bày sạp, dâng một thành phẩm tự làm, nhận câu đối |
| Chợ cuối năm | 31/01 – 06/02 | Thắng thử thách, in tranh từ giấy đỏ và mực. Giao 3 đơn cùng ngày nhận áo ngọc |
| Gói bánh | 01/02 – 06/02 | Thắng thử thách bánh chưng, góp một lần. Mâm bánh cá nhân và tượng dê khi đạt mục tiêu chung |
| Giao thừa | 05/02 22 giờ – 06/02 06 giờ | Đếm số người điểm danh trong 90 giây. Từ nửa đêm nhận áo hội một lần |
| Khai xuân | 06/02 – 07/02 | 88 xu và danh hiệu riêng cho lượt ghé sạp bạn |
| Hội chợ | 07/02 – 19/02 | Mỗi người một bài mỗi nhóm, không tự bầu. Lưu mẫu trưng bày tại thời điểm gửi |
| Đèn lồng | 18/02 – 21/02 | Có điều ước trong mùa, tiêu giấy màu và tre. Nhận danh hiệu và quà chung |

Máy chủ lưu lịch trong foxCalendar, mặc định mục tiêu chung 8 người. Quà cộng đồng cần dấu cá nhân của cùng hoạt động và phải nhận trong giờ mở hội. Mỗi dấu mới được 10 điểm. Một người có thể nhận bốn dấu trưng bày. Luyện tập, điểm danh, tim, bình chọn, thẻ và chuyển tiền không tự sinh điểm. Kỷ vật dùng chung chỉ mở một lần. Khi hai mùa có cùng mẫu, dấu và danh hiệu vẫn khác theo năm.

Trong **Du xuân → Điều hành**, quản trị viên điền lý do, đối chiếu ngày âm trong nguồn tin cậy và xác nhận trước khi tạo mùa mới. Nhập ngày mở, ngày mùng 1, ngày đóng và chỉ tiêu. Không sao chép ngày dương của năm trước. Một lịch cần tối thiểu 7 ngày trước và 15 ngày từ mùng 1, tối đa 60 ngày. Mã năm không trùng, hai mùa không chồng nhau. Các hoạt động bên trong một mùa được phép giao nhau. Có thể tạm dừng cả mùa hoặc từng hoạt động. Phần thưởng và quy tắc hiện dùng chung mẫu trong packages/game-config/spring.ts.

Khi hết giờ, API khóa lệnh sự kiện và đưa dòng điểm đã lưu vào lịch sử của từng người. Không cần tác vụ reset. Xem bảng vàng trong Du xuân. Ngoài mùa vẫn có chợ, việc ngày, việc tuần, trang trí, sưu tập và cây chung. Thẻ công khai hiện tối đa 40 thẻ mới gồm cả thẻ cá nhân. Thẻ riêng chỉ trả cho tác giả. Điểm hội độc lập với bảng vàng 0.3.
