# Phố hội · phiên bản 0.4

Sau khi nhận thưởng hướng dẫn, chọn **Phố hội** trên bản đồ. Đăng nhập hai tài khoản ở hai hồ sơ trình duyệt độc lập để thử trao đổi. Mỗi bên đều cần nhận báo cáo cũ trước khi lập phiếu mới.

## Quyền sở hữu và luồng xử lý

1. Express xác thực cookie, kiểm tra `X-Fox`, khóa ý định UUID và cấu trúc Zod. Không nhận số dư, người bán, chất lượng, trạng thái hội hay thời gian từ trình duyệt.
2. Trong transaction MongoDB, API tra sổ lệnh cũ. Khóa đã dùng đúng hành động trả thông báo cũ. Khóa đã dùng khác hành động bị từ chối. Mỗi bên được nạp và đồng bộ một lần, kể cả người vừa bị vượt giá.
3. Mô phỏng dùng cùng mã với đợt 2, gồm phiên bản cấu hình, khối lượng NPC, phí vận hành, năng suất, hàng hết hạn và kết quả chưa nhận. Việc đối tác truy cập không gia hạn phiên của chủ sạp.
4. API chuyển lô hoặc xu sang ký gửi, kiểm tra số dư nguyên không âm, số lượng dương và sức chứa. Chỗ trống cho hàng hoàn được cộng vào `reserved`. Lệnh, đối ứng, lô, số dư, lịch sử và thư được ghi cùng phiên MongoDB. Xung đột ghi được driver thử lại.
5. Sau commit, Socket.IO báo thay đổi. Client đọc lại trạng thái quyền hạn hiện tại bằng HTTP. Khi kết nối lại, client đăng ký phòng đang xem và làm mới dữ liệu.

## Luật theo loại phiếu

| Loại | Khóa khi mở | Hoàn thành | Khi không thể thực hiện |
|---|---|---|---|
| Chợ | Toàn bộ số lượng của một lô, giữ chỗ hoàn | Người khác mua từng phần, phí 2% làm tròn lên | Chủ hủy hoặc hết 1, 4, 24, 72 giờ thì hoàn số còn lại |
| Đấu giá | Một lô cao cấp trở lên, 15, 30, 60, 120 phút | Giữ giá trọn lô và chỗ của người dẫn đầu, phí 3% | Không có giá, quá cửa sổ hoạt động, ngừng giao dịch hoặc lô hỏng thì hoàn |
| Hợp đồng | Người mua giữ đủ xu và chỗ cho toàn đơn | Một người nhận đơn, giao đúng một lô mỗi đợt. Không thu phí | 1, 4, 24, 72 giờ. Hoàn tiền và giải phóng chỗ cho phần thiếu |
| Quà | Xu và/hoặc hàng của người gửi. Có thể gửi thiệp | Bạn hoặc người cùng hội phải bấm nhận | Hết 24 giờ hoặc trước hạn lô thì hoàn. Hàng đã hỏng vẫn giữ trạng thái hỏng |

- Giá đấu phải đạt giá khởi điểm rồi vượt giá hiện tại ít nhất một bước. Người cũ được hoàn ngay trong transaction nhận giá mới. Không rút phiên đã có người trả giá. Nếu còn dưới 15 giây, gia hạn 15 giây khi vẫn nằm trong cửa sổ hợp lệ và hạn của lô. Mất kết nối không làm kết thúc sớm.
- Hợp đồng có thể công khai, gửi bạn hoặc dành cho hội. Sau khi nhận, nhu cầu được cộng vào mức giữ hàng và ưu tiên khi có lịch sản xuất phù hợp. Vẫn phải mở khóa sản phẩm, bố trí nhân viên, nguyên liệu và ngân sách. Giao hợp đồng là thao tác của người chơi. Phiếu đang ràng buộc hội phải kết thúc trước khi rời.
- Người chơi có tối đa 30 phiếu mở. Hàng đầu nghề miễn phí không được đưa đi. Tặng tối đa 5 lần và tổng giá trị 5.000 xu mỗi ngày UTC. Cần bán 10 món hoặc tài khoản đủ 24 giờ và hoàn thành hướng dẫn. Giá trị hàng dùng số lớn hơn giữa giá cơ sở và giá vốn.
- Ký gửi không vào hàng khả dụng. Chất lượng, thời hạn tuyệt đối, nhà sản xuất và tên thương hiệu khi hoàn thành được giữ lại nếu có. Giá vốn mới của người mua bằng số xu thực trả. Nếu chia không hết, tách hai lô để bảo toàn từng xu. Công thức và bí quyết không chuyển theo hàng.

## Giới hạn vắng mặt

Mỗi sạp có một mốc hoạt động riêng. Một phiên ngoại tuyến có tối đa 14.400.000 ms cho tất cả công việc. Hiệu suất bán, sản xuất và kinh nghiệm lần lượt là 40%, 60%, 30%. Bán ký gửi khi vắng mặt mặc định tắt. Khi được cho phép, các lần bán cách nhau ít nhất 75 giây, giá không đổi. Tại đúng giới hạn, chợ và giao nhận hợp đồng tạm dừng. Đến hạn vẫn được hoàn những gì đang giữ. Việc đồng bộ từ máy chủ hoặc người khác không tính là chủ sạp quay lại.

Công việc quyết toán do một lịch BullMQ mỗi 3 giây nếu có `REDIS_URL`. Có đối soát MongoDB mỗi 30 giây khi bật Redis hoặc 3 giây khi chạy độc lập, và khi đọc các màn liên quan. Mỗi lượt quét lấy tối đa 50 phiếu đến hạn. Lỗi để nguyên phiếu cho lần kế tiếp. Một lượt quét muộn không được hồi tố tiền bán sau mốc 4 giờ. Nếu cần nâng số tiến trình, phải bổ sung bộ chuyển tiếp Socket.IO dùng chung và bộ giới hạn tần suất phân tán.

## Thương hội và cộng đồng

- Cửa hàng cấp 3 có thể trả 50.000 xu lập hội. Sức chứa tăng từ 10 đến 50, mỗi cấp thêm 10. Hội trưởng phân vai và có thể chuyển chức. Hội trưởng và phó mời người, điều hành quỹ, kho, nâng cấp và giao nhiệm vụ.
- Tài chính chỉ được rút xu, thủ kho chỉ được rút hàng, quản lý sản xuất dùng thành phẩm cho nhiệm vụ. Thành viên thường góp hàng và xu. Mỗi người có quyền được rút tối đa 5.000 xu và 20 món mỗi ngày UTC. Không có máy tự động lấy tài sản hội. Nhật ký hội hiển thị 100 mục gần nhất.
- Nhiệm vụ tiêu hao mỗi thành phẩm đổi 5 điểm và 1 uy tín. Hoàn thành hợp đồng nội bộ thêm 25 điểm và 1 uy tín. Tại cấp n, cần 50n điểm, 5n uy tín, n hợp đồng và trả 10.000n xu để lên cấp. Chỉ điểm hoạt động được ghi nhận cho thành tích, không thưởng việc gửi rồi rút lại tiền.
- Bách khoa hiển thị lịch sử thành tựu. Kỷ lục chất lượng được theo dõi từ khi có nguồn sản xuất. Chủ sạp chỉ chia sẻ tên khám phá. Khách không truy cập tổ hợp ẩn. Người khám phá đầu tiên được xác định bởi chỉ mục duy nhất trên công thức.
- Sáu hoạt động có chu kỳ chung. Mặc định một ngày UTC. Cần đạt điểm cá nhân lẫn mục tiêu chung và tự nhận huy chương trước khi sang kỳ. Có thể điều chỉnh mục tiêu, kỳ mới và tạm dừng trong Quản trị phố.

## Hoạt động Tết

Du xuân dùng phòng events của Socket.IO để làm mới sổ. Không có thao tác cộng điểm trực tiếp từ socket. Mỗi nội dung điều ước có chế độ công khai hoặc riêng tư, giới hạn 3 thẻ trong 24 giờ và cách ít nhất 60 giây. Không thể phản hồi thẻ riêng. Khách có thể gửi lời chúc cố định, thả tim hoặc báo cáo thẻ công khai. Chỉ hiển thị bố cục cho người được phép vào sạp. Dự thi công khai là thao tác chủ động lưu bản trưng bày.

[Quy định mùa](SEASONS.md) và [kiểm soát quyền](SECURITY.md).
