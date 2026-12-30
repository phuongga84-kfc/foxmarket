# Mỹ thuật và âm thanh 0.4

192 WebP (6.173.764 byte), 3 PNG (90.552 byte) và 33 MP3 (4.967.576 byte). Tổng khoảng 10,7 MiB trước khi đóng gói. [Bảng kê từng tệp và số byte](ASSET_LIST.csv) dùng đường dẫn tương đối từ thư mục gốc. Xem thêm [tài nguyên đợt trước](ART.md).

## Quy chuẩn

Chợ minh họa 2D nhìn chéo từ trên xuống, mái ngói nghiêng, ánh sáng từ trên trái, bóng tiếp đất nâu nhẹ. Nhân vật cách điệu đầu lớn, dáng khoảng hai đầu. Viền nâu ấm, quy đổi khoảng 1–3 px ở kích thước icon 64 px. Dùng đỏ son #A82D28 cho điểm nhấn, xanh ngọc #38664C cho nút thao tác, vàng #E9B949, kem #FFF2DB và hồng đào #F2A3B6. Tiêu đề Baloo 2 đậm, thân bài Nunito Variable. Dùng icon Lucide cho chức năng và sprite cho người, vật phẩm.

Bản đồ map và portrait dùng theo chiều màn hình, welcome cho cổng chợ. Bộ friends, guild, products, wares, goods, raw và town dùng lại từ ba đợt trước. Hai bảng 4 × 4 do Image Generation tạo cho bản này được tách thành WebP 254 × 254. Nhóm z0–11 theo thứ tự Tý, Sửu, Dần, Mão, Thìn, Tỵ, Ngọ, Mùi, Thân, Dậu, Tuất, Hợi. z12–15 là cáo, cây ước, cổng và trống lân. d0–11 là đèn, đào, mai, quất, câu đối, biển, bàn, kệ, thảm, tranh, tượng và bánh. d12–15 là áo ngọc, đầu bếp, áo đào và áo hội. Icon cài đặt 180, 192, 512 px dùng cáo áo dài với vùng an toàn ở giữa.

## Âm thanh

Sound tạo nhạc và hiệu ứng riêng cho game. Howler nạp MP3 khi cần sau tương tác. Bộ nhạc mới tách từ bản 160 giây thành các đoạn 20 giây, mã hóa 112 kb/s. Âm thanh mới còn lại tách từ bản 58 giây, 80 kb/s. Có vuốt âm ở mép và chuẩn mức âm. Dùng lặp cho nền và môi trường, phát một lần cho hiệu ứng. Đây là đoạn có điểm chuyển, chưa xác nhận vòng lặp liền mạch trên mọi thiết bị.

| Nhóm | Tên tệp trong assets/audio, đuôi mp3 |
| --- | --- |
| Sáng, trưa, chiều, tối | market, noon, sunset, night |
| Nghiên cứu, sản xuất, cộng đồng | lab, make, community |
| Hội xuân, giao thừa, đèn lồng | spring, midnight, lanterns |
| Môi trường | birds, crowd, steps, kitchen, festival, rain |
| Thao tác | tap, buy, chest, coin, made, work, unlock, level, success, fail |
| Xã hội và lễ hội | bid, hire, packet, notice, trade, fair, fire |

Các lớp chuyển động gồm đi bộ, nhân viên phục vụ, cây và đèn đung đưa, khói, mây, cánh hoa, chuyển sáng theo buổi, pháo hoa và chuyển cảnh. CSS cho môi trường, GSAP cho bảng và thưởng, Phaser cho thử thách. Chọn chế độ thấp hoặc giảm chuyển động trong Hồ sơ.

## Nguồn và quyền

Nội dung tạo với Image Generation và Sound thuộc luồng sáng tạo của dự án, sử dụng theo điều khoản dịch vụ tương ứng. Không nhập bản nhạc thương mại hoặc trích xuất tài sản game khác. Không cam kết tính độc quyền hay kết luận pháp lý về bản quyền đầu ra. WAV và dữ liệu tạo lại ở .local không thuộc gói phát hành. Giữ thông báo và giấy phép [Baloo 2](licenses/Baloo2.txt), [Nunito](licenses/Nunito.txt) và [Lucide](licenses/Lucide.txt). Các thư viện còn lại theo giấy phép từng gói được khóa trong package-lock.json.
