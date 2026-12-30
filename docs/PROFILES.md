# Chín cách vận hành sạp

Thử bằng máy mô phỏng của API, không kết nối dữ liệu người chơi. Mỗi sạp có sẵn cấp, vốn và công thức. Thời lượng và lượng hàng khác nhau, không xếp hạng các hàng theo lợi nhuận. Số dư đầu cho chi phí là 100.000 xu. Giá chào bằng 95% mức cơ sở. Cột lãi trừ giá vốn món bán, lương và phí tuyển. Vốn trong thành phẩm chưa bán vẫn ở kho. Không trừ chi phí lên cấp, nghiên cứu hoặc khấu hao.

|Kiểu chơi|Phút|Cấp|Nhân sự|Làm|Bán|Tồn thành phẩm|Lương|Lãi|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mới tập bán | 10 | 1 | 1 | 0 | 5 | 0 | 6 | 1064 |
| Chơi ngắn | 15 | 2 | 2 | 43 | 33 | 10 | 57 | 9307 |
| Chuyên nghề | 60 | 3 | 2 | 159 | 149 | 10 | 220 | 46152 |
| Ba nghề | 60 | 5 | 4 | 179 | 149 | 30 | 228 | 45194 |
| Tập trung sản xuất | 60 | 4 | 2 | 100 | 0 | 100 | 60 | -1050 |
| Nhập thành phẩm bán lại | 60 | 3 | 1 | 0 | 120 | 0 | 131 | 7509 |
| Vắng mặt | 240 | 5 | 2 | 66 | 56 | 10 | 209 | 16469 |
| Cửa hàng lớn | 60 | 5 | 2 | 159 | 149 | 10 | 220 | 46152 |
| Đủ sáu vai trò | 60 | 5 | 6 | 192 | 162 | 30 | 465 | 47951 |

Vai trò có lịch tối đa một giờ, kể cả khi chủ sạp vắng bốn giờ. Nghề phụ chăm cây và đóng giỏ. Kịch bản nhập hàng giả định giá mua bằng 80% giá cơ sở và bán cho NPC. Với ký gửi giữa người chơi, bên bán còn chịu phí 2% theo cấu hình mặc định. Dùng kiểm thử tích hợp riêng để kiểm tra chuyển tài sản thực sự giữa hai bên.
