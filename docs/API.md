# API đợt 1–4

API dùng JSON cùng origin, cookie sid HttpOnly và SameSite=Lax. POST cần Content-Type application/json và X-Fox bằng 1. Mỗi POST trò chơi cần Idempotency-Key là UUID mới của ý định. Khi gửi lại cùng thao tác, dùng lại UUID cũ. API trả trạng thái mới nhất kèm thông báo gốc nếu đã xử lý. Không tái sử dụng UUID cho hai thao tác khác nhau.

| Phương thức | Đường dẫn | Dữ liệu hoặc kết quả |
|---|---|---|
| GET | /api/health | ready |
| POST | /api/auth/register | email, password 8–128 ký tự. Tạo phiên |
| POST | /api/auth/login | email, password. Tạo phiên 7 ngày |
| POST | /api/auth/logout | {}. Thu hồi phiên này |
| GET | /api/state | Nhịp hiện diện, thời gian máy chủ, người chơi, danh mục đã lọc, khách, báo cáo nếu có. Trả null khi chưa có cookie |
| GET | /api/admin | Tối đa 100 tài khoản mới, tiến độ, 100 giao dịch mới, 30 thay đổi cấu hình và danh mục. Có thể lọc bằng userId |
| POST | /api/admin | Cập nhật một cấu hình, ghi cả giá trị trước và sau |

Mọi dòng tiếp theo là POST dưới `/api/game/`. Chuỗi id chỉ tham chiếu đối tượng trong hồ sơ hiện tại hoặc định nghĩa danh mục.

| Hành động | Body | Kết quả |
|---|---|---|
| profile | name, avatar 0–7 | Tạo hoặc sửa nhân vật |
| trade | trade 0–7 | Chọn nghề |
| start | {} | Nhận gói khởi đầu một lần |
| buy | id, qty | Nhập nguyên liệu |
| recycle | id, qty, lot tùy chọn | Thanh lý lô đã chọn hoặc ưu tiên hạn gần |
| aid | {} | Hỗ trợ vốn có điều kiện |
| hint | id, points tùy chọn | Đổi 3 điểm hoặc dùng xu |
| research | needs dạng bản đồ ID → số lượng, tech | Tiêu hao và tìm công thức |
| play | id, practice | Thử lại hoặc luyện tập |
| move | id phiên, token lượt, value nguyên 0–100 | Gửi thao tác, máy chủ chấm điểm. Căn lửa bỏ qua value |
| produce | id, qty 1–50, machine tùy chọn | Đặt mẻ theo ô trống sớm nhất |
| collect | id mẻ | Nhận sau thời hạn |
| order | id, decision nhận accept hoặc reject | Nhận hoặc từ chối |
| deliver | id, price | Bán và nhận kinh nghiệm |
| reward | {} | Nhận thưởng hướng dẫn một lần |
| upgrade | {} | Mua cấp sạp tiếp theo |
| settings | autoSellEnabled, autoProductionEnabled, produce là mảng ID, sell là mảng {id,price,keep}, tùy chọn targets, reserve, budget | Thay lịch ngoại tuyến |
| claim | id báo cáo | Tất toán doanh thu, kinh nghiệm đúng một lần |

## Lệnh bổ sung

Tất cả lệnh sau dùng cùng tiền tố, phiên và mã chống lặp. Các số về giá và thời gian trong lệnh do người chơi chọn chỉ là giới hạn, giá chào hoặc độ dài ca. Máy chủ từ chối trường ngoài cấu trúc cho các lệnh có tham số.

| Hành động | Body | Kết quả |
|---|---|---|
| skill | trade, id | Trừ điểm, nâng kỹ năng sau khi kiểm tra nhánh |
| mission | trade | Nhận thưởng nghề một lần |
| mentor | id công thức | Xác nhận đã học từ nghệ nhân |
| variant | base, addon, pack 0–2, name 2–26 ký tự | Tiêu hao mẫu, tạo biến thể hợp lệ |
| hire, reject | id ứng viên còn hiệu lực | Tuyển hoặc bỏ qua |
| assign | id, recipe, machine, priority, limit, target, minQuality, minutes, offline | Một ca cho một người. machine là chuỗi rỗng khi không dùng máy |
| pause | id nhân viên | Đổi trạng thái tạm nghỉ |
| train, fire | id nhân viên | Học có phí hoặc nghỉ việc |
| equip, repair | id máy | Mua hoặc sửa |
| hold | id mẻ đầu dây chuyền | Tạm dừng hoặc tiếp tục |
| preserve | {} | Tăng thời gian bảo quản cho lô mới |
| discard | id lô | Dọn hàng đã hết hạn |
| haggle | id đơn | Đàm phán ngân sách một lần |

Ví dụ phân công sau khi lấy ID hiện hành từ state và mở khóa sản phẩm.

```json
{"id":"staff123x1","recipe":"gingerjam","machine":"","priority":3,"limit":20,"target":10,"minQuality":0,"minutes":60,"offline":true}
```

GET /api/state bổ sung world, quotes, skills, candidates, maxStaff, machines, additives và trainingFee. player.ops chứa nghề, điểm, nhân viên, nhiệm vụ, máy, mẫu riêng, uy tín, đánh giá và sổ ngày. Chỉ người chơi sở hữu hồ sơ nhìn thấy thông tin cá nhân. Máy chủ chọn ngẫu nhiên seed, phát token từng lượt và chấm từ sự kiện. API người chơi không gửi tổ hợp bí mật trước khi người đó tìm ra. Quản trị có thể đọc danh mục đầy đủ.

settings.targets là bản đồ ID công thức đã chọn → số tồn mong muốn. reserve là số xu tối thiểu giữ lại, budget là trần tổng chi cho lương và vận hành. Bỏ trống tương ứng với 0 và không đặt trần. Giá bán 1–100.000 xu. Bật offline trong phân công chỉ có hiệu lực khi cho phép loại việc và mặt hàng đó trong lịch.

Báo cáo ở player.report gồm id, actual và credited theo ms, revenue, inputs, cost, xp, made, sold, left và reason. Có thêm wages, operating, worked, employees, careerXp, pending. Lợi nhuận bằng revenue trừ cost, wages và operating. Ví đã trừ các khoản vận hành khi mô phỏng. claim chỉ ghi có doanh thu và XP còn chờ. Máy chủ giải quyết hết khoảng vắng khi tải trạng thái hoặc gửi lệnh tiếp theo, không nhận mốc giờ từ trình duyệt. Socket.IO phát sự kiện changed với số phiên bản cho các phiên cùng tài khoản. Dữ liệu được tải lại qua HTTP.

Quản trị dùng một trong ba body. Không cho phép tài khoản người chơi tự cấp quyền.

```json
{"kind":"item","id":"ginger","price":60,"active":true}
{"kind":"recipe","id":"gingerjam","seconds":10,"pass":60,"active":true}
{"kind":"reward","reward":5000}
```

400 dành cho dữ liệu sai, 401 thiếu phiên, 403 thiếu quyền hoặc thiếu header, 409 xung đột luật chơi, 429 quá tần suất. Khi gặp 409 hãy đọc lại trạng thái trước khi quyết định thao tác mới.

## API Phố hội

`GET /api/town?tab=...` đọc dữ liệu đã lọc theo phiên. Màn hình dùng home, badge, listing, auction, contract, gift, people, shop, guilds, events, chat, notes, pedia, rank, history, brand hoặc admin. Badge chỉ trả pending. Các trang còn lại trả now, me, rules, pending và các danh sách tương ứng.

- `after` nhận con trỏ `next` từ trang trước, tối đa 16 phần tử cho danh sách giao dịch, chat, thư và người chơi. Con trỏ chứa giá trị sắp xếp và ID cuối. Máy chủ dựng điều kiện so sánh sau khi kiểm tra kiểu. Khi có ghi mới, nên làm mới trang đầu.
- Lọc bằng q, item, trade từ 0 đến 7, grade từ 0 đến 100, min, max, sort trong new/low/high/end, mode trong all/mine/fav/friends/requests/invites. Target là UUID người chơi hoặc phiên đấu. Room là tên logic. Category là nhóm thư.
- Rank dùng board từ 0 đến 10 và period từ 0 đến 3 theo thứ tự toàn thời gian, ngày, tuần, tháng. Hạng tối đa 50 dòng, chia 16 dòng phía trình duyệt.

`POST /api/town/:action` trả message, yêu cầu UUID trong Idempotency-Key. Bảng dưới dùng dấu hỏi cho trường tùy chọn. Giá, thời hạn, số lượng và điểm là số nguyên. ID tài khoản, lô, phiếu, hội là UUID. Item là mã hàng. Thân JSON chỉ nhận trường được định nghĩa.

| Action | Trường đầu vào |
|---|---|
| listing | lot, qty, price, minutes |
| auction | lot, qty, price, step, minutes |
| contract | item, qty, price, min, hours, partial, friend?, guild? |
| gift | to, coins, lot?, qty, note |
| buy / bid | id và qty / id và price |
| favorite / cancel / accept / receive | id |
| deliver | id, lot, qty |
| found | title, description, rules, logo, private |
| invite / join / role | id của người hoặc hội. Role cần thêm role 0–5 |
| deposit / withdraw / project | qty, lot?. Bỏ lot khi chuyển xu. Project cần thành phẩm |
| leave / upgrade | {} |
| request / approve / decline / unfriend / block / unblock / like | id người |
| wish / review / report | id và text / id và score 1–5 / id, reason, message? |
| chat | room, text, link? là mã hàng hoặc shop |
| brand | title, logo, color, sign, slogan, pack, decor, catalog |
| privacy | private, hidden, invites, visits, dm, offline |
| read / mute / share | id? / key tên loại thư / key mã sản phẩm |
| event | index 0–5, event là ID kỳ, action join/vote/claim, lot?, qty?, target? |
| moderate | action rules/silence/freeze/exclude/remove/resolve/close/guild, reason, id?, value?, rules? |

Khi gửi rules, lấy mẫu mới nhất trong kết quả GET để giữ đủ fee, auction, paused, enabled, eventStart, duration, goals và personal. Các thay đổi phí chỉ áp dụng cho phiếu mở sau đó.

### Socket.IO

| Hướng | Sự kiện | Ý nghĩa |
|---|---|---|
| Client → API | watch(key, ack) | Xác thực lại, thay phòng theo dõi. Callback nhận true hoặc false |
| API → Client | changed(rev) | Hồ sơ đợt 1–2 có thay đổi |
| API → Client | town | Phòng đang theo dõi có thay đổi, tải lại trang |
| API → Client | inbox | Thay đổi cá nhân sau commit, đọc lại hộp tin và trạng thái |
| Vòng đời | connect, connect_error, disconnect | Hiển thị kết nối, đăng ký lại khi kết nối thành công |

Key hợp lệ gồm listing, auction, contract, guilds, guild, events, people, shop:UUID, chat:global, chat:local, chat:guild, chat:friend:UUID và chat:dm:UUID. Phòng đấu giá cập nhật chung toàn bảng. Phòng nghề và hội được suy ra từ hồ sơ, cặp trò chuyện được sắp theo ID. Không cho phép watch theo UUID phiên cá nhân. Mọi lệnh thay đổi tài sản đi qua HTTP.

## FoxSeason

GET /api/season cần phiên và sạp. Kết quả gồm now, season, calendar, events, missions, album, prices, entry, hall, archive, attending, wishes và shows. Trường review chỉ dành cho quản trị. Mọi lệnh qua POST /api/town/spring cùng cơ chế khóa chống lặp. Body là JSON có op.

| op | Trường theo thao tác |
| --- | --- |
| style | style gồm coat, fur, charm, mood, layout với item, slot, flip |
| buy | kind nhận item, coat hoặc sew, kèm chỉ số item |
| stamp | id nhận today, week hoặc chuỗi 0 đến 11 |
| event | id nhận tao, market, seller, practice, wrap, basket, attend, eve, first, visit, fair, light hoặc lantern. lot định danh lô, group là nhóm thi, friend là ID bạn |
| wish | text dài 3–120, ink từ 0 đến 3, secret là boolean |
| react | id thẻ hoặc bài thi, type nhận heart, bless, report, vote |
| control | action nhận toggle, hide, rest, brand. Gửi key năm, target, reason và confirm bằng true |
| create | theme, start, midnight, end theo ngày ISO, goal, reason và confirm bằng true |

Lệnh trả message. Đọc lại trạng thái sau khi nhận phản hồi. Phòng events thông báo thay đổi, shop theo ID sạp và inbox cá nhân không truyền tài sản. Lỗi dữ liệu trả 400, thiếu quyền 403, điều kiện không hợp lệ hoặc trùng 409.
