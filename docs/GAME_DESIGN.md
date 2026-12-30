# FoxMarket · Luật chơi đợt 1–4

## Bắt đầu

Mỗi hồ sơ chọn một nghề khởi đầu. Nhận sạp cấp 1, 10.000 xu, nguyên liệu cho ba lần làm món đầu tiên và một gợi ý. Mua một nguyên liệu, làm thí nghiệm, thắng thử thách, đặt mẻ, nhập kho và giao hàng cho khách. Nhận 5.000 xu hướng dẫn một lần. Có thể học các nghề khác trong cùng cửa hàng.

| ID nghề | Ngành | Món đầu | Số công thức gốc | Thử thách |
|---|---|---|---:|---|
| 0 | Thực phẩm | Mứt gừng | 14 | Chọn nguyên liệu, căn lửa |
| 1 | Hoa và cây cảnh | Hoa cúc | 13 | Điều chỉnh nước và phân, tỉa cành |
| 2 | Trang trí Tết | Bao lì xì | 13 | Chọn vật liệu, ghép, phối màu |
| 3 | Bánh kẹo và mứt Tết | Kẹo lạc | 12 | Khuấy theo vòng, ép khuôn, căn giờ |
| 4 | Thời trang | Khăn đóng | 12 | Cắt, đặt mũi thêu, phối màu |
| 5 | Trà và đồ uống | Trà xanh | 12 | Rót theo vạch, cân tỷ lệ và căn thời gian |
| 6 | Giỏ quà Tết | Giỏ truyền thống | 12 | Chọn ô xếp, căn nơ, chọn màu |
| 7 | Thủ công mỹ nghệ | Chén gốm | 12 | Ép, cắt, ghép và canh giờ nung |

Mứt gừng, mứt dừa dùng chung ID giữa Bếp và Bánh mứt. Hộp quà gỗ xuất hiện ở Trang trí và Mỹ nghệ. XP thuộc nghề gốc. 36 nguyên liệu cùng toàn bộ công thức và thiết bị có trong [danh mục dành cho đội phát triển](CATALOG.md).

## Học nghề

Cấp chung bằng 1 cộng phần nguyên của tổng XP chia 100. Cấp nghề L từ 1 đến 50 cần tổng 40 × (L−1) × L XP. Mỗi nghề có một điểm kỹ năng ban đầu và thêm một điểm khi tăng cấp. Kỹ năng có ba bậc, mỗi bậc một điểm.

| Nhánh | Cấp cần | Điều kiện | Hiệu ứng |
|---|---:|---|---|
| Nghiên cứu | 1 | — | Thêm 2 điểm nghiên cứu mỗi bậc |
| Sản xuất | 1 | — | Tốc độ +6% mỗi bậc |
| Chất lượng | 2 | Nghiên cứu | +3 điểm mỗi bậc |
| Tiết kiệm | 2 | Sản xuất | Giảm định kỳ một phần đầu vào đầu tiên |
| Sáng tạo | 3 | Chất lượng | Thêm 3 chỗ lưu mẫu mỗi bậc |
| Quản lý | 3 | Tiết kiệm | Phí đào tạo giảm 10% mỗi bậc |

Cây có hai nhánh dọc. Chạm một nút để xem điều kiện, kéo nền và dùng nút ± để đổi tỷ lệ. Nhiệm vụ riêng mỗi nghề thưởng 60 XP và 5 điểm nghiên cứu sau khi làm đủ ba sản phẩm cùng loại, tối đa một lần. Học nghề cao giúp giảm ngưỡng vượt thử thách tối đa 8 điểm, dùng máy mới và đào tạo nhân viên cao hơn.

## Khám phá

Mỗi lần thử tiêu hao đúng số nguyên liệu chọn, kể cả khi sai. Có thể dùng thành phẩm làm đầu vào. Một lần thử hợp lệ cho ít nhất một điểm nghiên cứu. Gợi ý tốn 120 xu hoặc 3 điểm. Công thức bí mật chỉ cho biết kỹ thuật và số loại khi mua gợi ý. Một số công thức cần gặp nghệ nhân sau nhiệm vụ, có công thức yêu cầu đúng sự kiện khi nghiên cứu. Món hai bước phải thử đúng hai lần. Sáu độ hiếm từ thông thường đến giới hạn.

Mỗi bước nghiên cứu đúng được 20 XP, lần đầu thắng thử thách được 35 XP. Mỗi trò có bốn thao tác, tối đa 25 điểm mỗi lượt, thời hạn 180 giây, ba mức khó phụ thuộc công thức. Luyện tập miễn phí không thưởng. Thua có thể thử lại từ sổ tay. Mỗi thành phẩm thủ công nhập kho được 15 XP, mỗi đơn thủ công được 25 XP. Mẫu sáng tạo tiêu hao một món gốc và một phần nguyên liệu phụ được máy chủ cho phép, kế thừa kỹ thuật, chọn một trong ba bao bì. Một cặp gốc và phụ chỉ nghiên cứu một lần, được 40 XP. Tên và bao bì không thay đổi giá.

## Cửa hàng

| Cấp | Tên | Kho | Ô làm việc | Người | Chi phí |
|---|---|---:|---:|---:|---:|
| 1 | Sạp hàng | 50 | 1 | 1 | Gói đầu |
| 2 | Gian hàng Tết | 150 | 2 | 3 | 15.000 |
| 3 | Cửa tiệm | 500 | 3 | 5 | 50.000 |
| 4 | Thương quán | 2.000 | 6 | 10 | 150.000 |
| 5 | Thương hội | 10.000 | 10 | 20 | 500.000 |

Mỗi mẻ thủ công 1–50 sản phẩm, tối đa 12 mẻ trong hàng đợi. Khi đặt mẻ, kho trừ nguyên liệu và giữ chỗ thành phẩm. Tạm dừng mẻ đầu sẽ dừng cả dây chuyền. Máy có công suất, chi phí và độ bền riêng. Máy hao một điểm mỗi món. Sửa máy phục hồi toàn bộ độ bền.

## Nhân viên

Mỗi 15 phút có sáu ứng viên mới. So sánh phí, lương, tốc độ, tay nghề, độ chính xác, sức bền và năng lực. Độ hiếm không nhân hiệu suất. Nhân viên bán hàng dùng giá đã đặt, người sản xuất làm công thức đã mở, người chăm cây nhận việc ở vườn, người đóng gói nhận việc giỏ quà. Thủ kho tăng 6% tốc độ tiếp liệu và báo thiếu. Quản lý tăng 8% tốc độ. Mỗi loại hỗ trợ chỉ tính một người tại một thời điểm.

Đặt ưu tiên 1–5, thời gian 1–1.440 phút, giới hạn việc, sản phẩm, máy, chất lượng và mức tồn. Để đổi việc cần dừng ca cũ trước. Khi tạm dừng còn tiến độ, đổi ca sẽ bỏ phần việc lẻ. Đào tạo 60 giây, phí gốc 150 xu, cộng 100 XP cho nhân viên, giới hạn cấp bằng cấp nghề cộng 4 và tối đa 30. Người đang học tạm dừng làm. Không có nhân viên tự nghiên cứu hay tự mua hàng.

## Thời gian, khách và kho

Một ngày game gồm sáng, trưa, chiều và tối, mỗi buổi 7 phút 30 giây. Lịch lặp từ 23 tháng Chạp đến mùng 7 Tết, độc lập lịch thật. Nắng, nắng nhẹ, nhiều mây, mưa, mưa lớn, rét và sương mù thay đổi theo buổi. Mỗi ngày luân phiên hội hoa, khách đoàn, đơn doanh nghiệp, khan hàng, giảm giá, cầu tăng hoặc hội thi.

Khách phổ thông, tiết kiệm, mặc cả, cao cấp, mua sỉ, du lịch, quen và bí ẩn khác nhau về giá, thời gian chờ và chất lượng. Đơn sỉ giao sau 30 giây, có thể kèm món thứ hai tính giá chợ. Mặc cả một lần làm giảm thời gian còn lại. Đánh giá 1–5 sao thay đổi uy tín trong khoảng 0–100. Điểm thân thiết có giới hạn thưởng. Hàng được xuất theo hạn gần nhất trước, cho phép chọn lô thanh lý. Hàng hết hạn phải dọn, không bán được. Xem [kinh tế](ECONOMY.md) để biết hạn dùng, công thức và điều kiện tự động hóa.

## Phố hội

Sau hướng dẫn, mở bảng phố hội trên bản đồ. Người chơi chọn hoạt động trong 12 mục. Chủ sạp xem thu chi cá nhân và sổ giao dịch riêng. Ví trên đầu trang phản ánh số xu khả dụng. Kho bao gồm cả chỗ đã giữ cho hàng hoàn, hàng đặt mua và giá đấu đang dẫn đầu.

- **Chợ phiên và đấu giá** cho phép xem lô, theo dõi, lọc, mua từng phần và trả giá trọn lô. Bấm Chi tiết để xem xu trên mỗi đơn vị, nguồn gốc và các mức trả giá.
- **Hợp đồng** cho phép mua nguyên liệu hoặc thành phẩm theo chất lượng. Ví dụ người làm giỏ có thể mua bánh chưng của ngành thực phẩm để nghiên cứu giỏ ẩm thực. Vẫn cần đạt cấp nghề và hoàn thành nghiên cứu của chính giỏ. Nguyên liệu cùng nghề không bỏ qua tiền nhiệm.
- **Bạn chợ và Thương hiệu** cho phép tìm hàng xóm, thăm sạp, chọn biển, màu, biểu tượng, trang trí, tủ hàng và bao bì. Tên biến thể được đặt trong Góc sáng tạo. Khách NPC đánh giá chất lượng và giá. Khi có thương hiệu, uy tín từ 70 và đánh giá ít nhất 4 sao, độ thân thiết tăng thêm một điểm.
- **Trò chuyện và Quà Tết** có kênh chung, khu nghề, hội, bạn và riêng tư. Có thể chia sẻ món hoặc sạp của mình, gửi thiệp, lì xì hay tặng sản phẩm.
- **Thương hội** có sổ kho, quỹ, giao nhiệm vụ, đơn nội bộ và các quyền khác nhau. Xem [quy tắc chi tiết](MULTIPLAYER.md).
- **Bách khoa** tra cứu theo nghề, hiện nguồn thông tin đã mở, thiết bị, nhân viên và kỷ lục. **Bảng vàng** có 11 bảng lọc theo ngành và kỳ. **Thông báo** có bộ lọc, bật tắt từng nhóm và trạng thái đã đọc.
- **Hội xuân** gồm góp bánh chưng, trưng bày cây và bình chọn, lấy điểm thử thách nghề tốt nhất trong kỳ, đơn thành phẩm toàn chợ, góp hàng theo hội và trưng bày biến thể. Điểm lấy từ máy chủ. Hàng đóng góp được tiêu hao. Sáu mục tiêu chung mặc định lần lượt là 20, 5, 150, 30, 10, 4 điểm. Cá nhân cần 2, 1, 60, 3, 2, 1 điểm tương ứng. Phần thưởng là huy chương.

## Du xuân

Bản đồ giữ các điểm vào xưởng, sạp, kho, nghiên cứu và nguyên liệu. Du xuân mở lịch, thẻ điều ước, bày sạp, tủ áo, bảng vàng và sổ mười hai con giáp. Dẫn đường có thể bỏ qua, mở lại ở Hồ sơ và dẫn đến chợ hàng của từng nghề. Phần hướng dẫn thưởng vốn vẫn yêu cầu hoàn thành từng thao tác thật.

Sạp cấp 1 đến 5 lần lượt mở 4, 6, 8, 10 và 12 vị trí. Mỗi mẫu chiếm một ô, lật ngang được. Mua đồ ghi nhận ngay, đổi bố cục cần bấm Lưu. Tháo hoặc dọn sạp không làm mất vật phẩm. Trang phục và kỷ vật không thêm sức chứa hoặc doanh thu. Sưu tập dùng thành tích đã đạt và không bán lượt quay.

Xem [lịch, cách góp bánh và thắp đèn](SEASONS.md).
