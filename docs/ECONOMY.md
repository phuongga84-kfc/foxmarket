# Kinh tế và thời gian

## Tính tiền

Đơn vị tiền là xu nguyên. Giá vốn một món bằng tổng giá vốn đầu vào đã dùng chia số sản phẩm trong mẻ. Nội bộ giữ phần lẻ cho đến khi hiển thị. Không tính tiền mua nguyên liệu hai lần. Hàng được tặng có giá vốn 0. Thanh lý hoàn phần nguyên của 50% vốn lô, ghi phần mất vào chi phí. Nghiên cứu và mẫu thử tiêu hao vật tư ngay. Khi hết hạn, cả lô ngừng bán, chi phí được ghi khi dọn. Các báo cáo phân biệt tiền đã chi mua nguyên liệu, giá vốn đã bán và chi phí khác.

- Lãi ngày = doanh thu − giá vốn đã bán − lương − vận hành − thiết bị và nâng cấp − bảo trì − chi phí khác.
- Lãi vắng mặt = tiền bán − giá vốn hàng bán − lương − vận hành. Giá vốn đầu vào của sản phẩm còn trong kho không bị trừ lại.
- Tỷ lệ bán = lượng đã bán / (lượng đã bán + thành phẩm còn hợp lệ). Xếp hạng sản phẩm dùng số bán và biên gộp từng ngày.
- Dưới 1.000 xu sau hướng dẫn có đơn hỗ trợ trả tối đa 125% giá tham khảo hiện tại, vẫn phải có hàng để giao. Dưới 500 xu có thể xin 1.000 xu từ hội chợ, giới hạn mỗi 24 giờ thực. Có thể tạm nghỉ nhân viên, thanh lý lô hợp lệ và quay lại món đầu nghề.

## Mẻ và thiết bị

Tốc độ nghề = (1 + 0,06 × bậc sản xuất + 0,005 × (cấp nghề − 1)) × hệ số cây theo thời tiết, chỉ áp dụng hệ số cây cho vườn. Thời gian thủ công = giây cơ sở × số lượng / tốc độ nghề / tốc độ máy, làm tròn lên đến ms. Giá trị hiển thị trước đặt mẻ là ước lượng. Thời điểm hoàn tất do API trả về. Đếm tiền máy và hao mòn tại lúc đặt mẻ thủ công hoặc lúc tự làm xong từng món. Máy ba bậc có 1–3 chỗ, 50–150 độ bền, tăng tốc 12–36%, tăng chất lượng 3–9 điểm.

Chất lượng gốc gồm 30% chất lượng vật tư, 25% tay nghề, 30% chuẩn xưởng 68 và 15% điều kiện tiệm. Tay nghề = min(100, 40 + 3 × cấp nghề + min(20, số đã làm)). Điều kiện tiệm = min(100, 25 + 25 × cấp tiệm). Bổ sung kỹ năng, máy và tay nghề nhân viên. Trần thường 89, máy có thể đạt 100. Tiết kiệm một phần đầu vào đầu tiên theo chu kỳ max(3, ceil(10 / (bậc tiết kiệm + 0,02 × (cấp nghề − 1)))). Nếu hệ số bằng 0 thì không giảm. Không tiết kiệm phần cuối cùng của toàn công thức.

## Ca và lương

Năng suất cá nhân = min(1,6, tốc độ / 100 × (1 + 0,014 × (cấp − 1)) × (0,85 + sức bền / 500)). Nhân viên sản xuất nhân thêm tốc độ nghề, tốc độ máy, điều phối 1,08 và tiếp liệu 1,06 khi có hỗ trợ. Nhân viên bán có nhịp cơ sở 30 giây, nhân năng suất với lượng khách theo thời tiết và năng lực phục vụ. Khách tự động là luồng riêng theo giá chào và kiểm tra kho dùng chung. Thứ tự chạy theo ưu tiên giảm dần. Một việc làm xong cho 10 XP nhân viên, sản xuất tự động cho chủ 10 XP và bán cho chủ 25 XP trước hệ số vắng mặt.

Lương đã trả lũy kế = ceil(tổng ms thực làm × lương giờ / 3.600.000). Giữ phần lẻ đã ứng giữa các đợt xử lý. Dừng khi thiếu lương, không đủ chi vận hành, vi phạm dự trữ, thiếu hàng, thiếu đầu vào, máy hỏng, hết ô, đầy kho, hết ca hoặc đã đạt mục tiêu. Không dùng tiền bán đang chờ nhận để tài trợ chi phí. Trần chi dùng chung cho ca trực tuyến hoặc đợt vắng mặt, đặt lại khi chuyển trạng thái.

## Phiên ngoại tuyến

Client đang mở gọi state mỗi 15 giây. Khoảng cách từ 45 giây hoặc hết hiệu lực hoạt động chuyển sang vắng mặt. Nhịp đọc đơn thuần duy trì trạng thái hoạt động tối đa 5 phút kể từ hành động có ý nghĩa. Dùng lần cuối máy chủ thấy người chơi làm mốc bắt đầu. Mọi người và dây chuyền chia sẻ một offlineCutoffAt. Không cấp lại giới hạn bằng mở tab, tải lại, chỉnh giờ thiết bị, đăng nhập hoặc chỉ nhận báo cáo.

- Khoảng xử lý = max(0, min(giờ máy chủ, mốc bắt đầu + 14.400.000 ms) − mốc đã xử lý). Không cộng dồn phần sau 4 giờ.
- Trực tuyến dùng 100% năng lực thực. Khi vắng, bán nhân 0,40 vào nhịp phục vụ, sản xuất nhân 0,60 vào tiến độ, XP hoàn thành nhân 0,30 và lấy phần nguyên. Không hạ giá bán. Lịch cơ bản khi chưa phân người bán có nhịp 75 giây. Từng loại việc có lịch cơ bản riêng khi chưa phân người đảm nhận.
- Mô phỏng theo giờ máy chủ, bước tối đa 1 giây, ngắt ở chu kỳ chợ và phiên bản cấu hình. Tối đa 14.400 bước giây cộng các mốc cắt nhỏ. Việc tự động lấy nguyên liệu khi hoàn thành. Mẻ thủ công đã trả trước giữ lịch gốc trong 4 giờ đầu, phần sau được dịch lịch. Đào tạo và tiến độ làm việc không vượt giới hạn. Lô sản xuất tự động đồng nhất trong cùng cửa sổ 5 phút được gộp, lấy hạn sớm nhất.
- Kho, lương, máy, công việc và XP nhân viên cập nhật ngay trong giao dịch mô phỏng. Biên nhận giữ doanh thu cùng XP người chơi. Nhận một lần bằng mã hiện hành. Cần hoạt động hợp lệ sau khi xử lý phiên trước, chẳng hạn nhận đơn, sản xuất hoặc mua hàng, để mở lại phiên làm việc.
- Thực phẩm, bánh mứt, đồ uống có hạn 16 ngày game. Trứng, thịt, quýt và dừa có hạn 24 ngày. Ba bậc bảo quản tăng 25% mỗi bậc cho lô mới. Đồng hồ hạn dùng cũng nghỉ sau 4 giờ vắng. Xuất lô gần hết hạn trước. Hàng hết hạn vẫn chiếm chỗ cho tới khi dọn.

## Thị trường

Tính lại sau mỗi 5 phút. Cung cầu cơ bản biến thiên tuần hoàn theo ID, thời tiết, ngày Tết và sự kiện. Chênh lệch cung cầu tác động 0,3% cho mỗi điểm. Ba cửa sổ đã đóng gần nhất đóng góp tối đa 300 đơn vị mỗi cửa sổ. Tổng chia 18.000, tối đa 5%. Mua nguyên liệu tạo sức ép tăng giá, bán sản phẩm tạo sức ép giảm. Giá nằm trong 80–120% giá gốc, làm tròn xu. Hệ số biến thiên được giới hạn bởi biên độ của từng thành phần và trần ảnh hưởng của khối lượng. Chất lượng quyết định khả năng tiếp cận nhóm khách có ngân sách cao. Biểu đồ 9 điểm cho 40 phút vừa qua. Dự báo không cam kết giá tương lai.

[Mô phỏng tái lập](SIMULATION.md) chạy bằng `npx tsx tools/sim.ts`.

## Đợt 3 · Bảo toàn tài sản

Gọi A là tổng xu khả dụng trong ví, B là xu ở quỹ hội, C là tổng `held` trên phiếu đang mở. Với chuyển nhượng thành công giá trị V, biến động A+B+C bằng âm phí. Ký gửi, hoàn tiền, tặng quà và chuyển quỹ thuần túy có biến động bằng 0. Thu phí làm tròn lên từng lần giao dịch. Giá khởi điểm đấu là giá cả lô. Tiền giữ cho các lượt thua được trả trước khi chốt giá mới cùng transaction.

| Ví dụ | Người mua | Người bán | Phí | Lãi nếu giá vốn 70 xu/món |
|---|---:|---:|---:|---:|
| 3 món × 100 xu trên chợ | −300 | +294 | 6 | 84 |
| 2 món thắng thầu 540 xu | −540 | +523 | 17 | 383 |
| Đợt giao 2 món × 80 xu | −160 | +160 | 0 | 20 |

Người mua giữ sẵn tiền ngay khi lập hợp đồng hoặc dẫn giá. Các số âm trên là tổng chi trong toàn vòng đời. Gửi quà, nhận hoàn tiền và chuyển nội bộ không tạo lợi nhuận. Lợi nhuận tích lũy kết hợp doanh thu NPC đã ghi sổ trừ giá vốn, chi phí và lãi ròng bán cho người chơi từ các giao dịch hợp lệ. Không trừ tiền mua kho lần hai khi bán.

Quản trị phố tổng hợp xu, kho, ký gửi, chi phí, doanh số NPC, giao dịch giữa người chơi, nguồn cung đang niêm yết và tỷ lệ ví lớn nhất. Chỉ báo thay đổi giá so sánh giá trị bình quân theo đơn vị ở ngày có giao dịch gần nhất với ngày có giao dịch đầu tiên trong 7 ngày. Cơ cấu hàng thay đổi cũng làm thay đổi chỉ báo này. Không coi đây là CPI cố định. Giá NPC tiếp tục theo cửa sổ riêng, không lấy trực tiếp giá người chơi làm đầu vào.

Xem [luật giao dịch](MULTIPLAYER.md), [phát hiện bất thường](SECURITY.md) và [kết quả đo](REPORT_PHASE03.md).

## Định mức lễ hội

Chợ cuối năm có thêm một khách và ngân sách đơn mới bằng giá trị thông thường nhân 1,08, làm tròn đến xu. Không có hệ số lễ hội cho giả lập ngoại tuyến. Giao thủ công một đơn một ngày nhận 40 xu và 7 đơn một tuần nhận 140 xu. Tuần tính từ thứ Hai theo giờ Việt Nam. Quà đầu năm là 88 xu mỗi tài khoản mỗi mùa. Không đổi điểm mùa lấy xu.

Đồ trang trí mua được có giá 240 xu và áo 480 xu. Sản phẩm dâng lễ bị tiêu hao một đơn vị. Chi phí may, in tranh và làm đèn là giá vốn lô nguyên liệu. Thay đổi trong packages/game-config/spring.ts. [Kết quả mô phỏng](SIMULATION.md) tách rõ giả định và giới hạn.
