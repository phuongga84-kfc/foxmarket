# Kiến trúc đợt 1–4

```mermaid
flowchart TD
  UI[React, Zustand, TanStack Query] -->|HTTPS hoặc HTTP local| API[Express, cookie, Zod]
  UI --> Phaser[Phaser 3, GSAP, Howler]
  API --> TX[Giao dịch theo hồ sơ MongoDB]
  TX --> Clock[Mốc thời gian, cấu hình và thị trường]
  Clock --> Sim[Mô phỏng hoạt động theo thời gian]
  Sim --> Actions[Luật trò chơi và lệnh quản lý]
  Actions --> DB[(Replica set MongoDB)]
  DB --> View[Trạng thái đã lọc]
  View --> UI
  API -->|Socket.IO changed| UI
```

- apps/web dùng kiểu và hàm hiển thị của packages/shared. Web không import game-config. Phaser tải riêng. GSAP dọn animation khi component đóng, biểu đồ SVG và cây kéo bằng Pointer Events.
- packages/game-config giữ seed 24 món để kiểm tra tương thích. expansion tạo danh mục 100 món, kỹ năng, bảng tuyển và máy. Định nghĩa ứng viên tái lập được từ thời gian máy chủ.
- apps/api/src/server.ts xác thực, ngăn gửi trùng, ghi nhật ký, kiểm tra bất biến và trả view. game.ts xử lý vòng chơi, commands.ts xử lý quản lý, economy.ts quản lý vật tư, world.ts tính lịch và giá, simulation.ts chạy ca. Máy khách chỉ gửi ý định.
- Một phiên được lưu bằng mã băm của cookie. Mật khẩu dùng scrypt với muối riêng. Cần cùng origin, X-Fox và JSON khi POST. Chỉ tài khoản có quyền admin đọc quản trị.

## Lưu trữ

| Collection | Nội dung và chỉ mục |
|---|---|
| users | userId và email duy nhất, thông tin xác thực, quyền |
| sessions | key duy nhất, userId, TTL expires |
| playerProfiles | userId và shopId duy nhất, inventory.itemId, orders.status + expires, jobs.end |
| definitions | key duy nhất, content, version. Giữ bản phase1 và phase2 riêng |
| transactions | userId + key duy nhất, userId + at, at, recipeId + action. Lưu delta, balance và chi tiết |
| phase1Backups | userId duy nhất và ảnh chụp hồ sơ trước chuyển đổi |
| discoveries | recipe duy nhất, userId và thời điểm mở đầu tiên. Biến thể dùng ID gốc kết hợp ID phụ |
| marketVolumes | window + userId duy nhất, tổng đơn vị theo mặt hàng. Mỗi tài khoản có dòng riêng để tránh tranh chấp ghi chung |
| catalogHistory | at có chỉ mục, lưu nội dung ngay trước khi quản trị thay đổi |
| adminChanges | Người thực hiện, thời điểm, dữ liệu trước và sau |

Trong playerProfiles, ops.version = 2. careers lưu XP, điểm, nhánh và nhiệm vụ của 8 nghề. staff chứa thuộc tính, ca, thời gian đã làm, số xu đã thu, phần lương đã ứng, tiến độ và thời gian đào tạo. machines lưu độ bền, variants lưu mẫu riêng. days lưu tối đa 30 ngày có phát sinh. inventory theo lô, jobs giữ chỗ, recipes lưu tiến độ, settings lưu chính sách, report lưu biên nhận chờ. Không tách nhân viên thành tiến trình riêng. Mongoose kiểm tra cấu trúc chính và các giới hạn, phần lồng nhau được kiểm soát thêm bằng Zod, luật lệnh và kiểm tra cuối giao dịch.

## Nhất quán

Lệnh đọc hồ sơ trong transaction, lấy giờ máy chủ không lùi, áp dụng phiên bản nội dung và khối lượng phù hợp, cập nhật thời gian đã xử lý trước khi thực thi lệnh. Lịch sử giá công khai được dựng từ mô hình lịch cùng số liệu các cửa sổ đã chốt. Khối lượng bán khi vắng được công bố ở chu kỳ trở lại, không sửa giá quá khứ. Ghi nhận thu chi, lần khám phá và hồ sơ trong cùng transaction. Nếu xảy ra xung đột ghi, trình điều khiển có thể chạy lại giao dịch trên hồ sơ mới. Không cộng thêm theo số tab. Cùng Idempotency-Key chỉ xử lý lệnh một lần. Receipt mới chỉ hợp lệ khi khớp player.report.id.

API kiểm tra hello và yêu cầu replica set hoặc mongos. Môi trường phát triển dùng WiredTiger một nút trên 127.0.0.1. Kiểm thử dùng cơ sở tạm riêng. Môi trường vận hành cần replica set có dự phòng, sao lưu và xác minh khôi phục. Chưa triển khai. Đồng bộ Socket.IO và giới hạn tần suất hiện theo tiến trình.

## Chuyển đổi và khôi phục

1. Trước khi chuyển dữ liệu thật, dừng ghi, giữ bản sao nhất quán của toàn bộ DB và bản ứng dụng cũ. Thử trên bản sao local. Không chạy đồng thời hai phiên bản ứng dụng vào một DB.
2. connect tạo phase2 bằng cách mở rộng phase1 nếu có, chỉ khi thiếu phase2. Không thay đổi phase1. Đọc từng hồ sơ thiếu ops, lưu ảnh gốc vào phase1Backups và bổ sung ops cùng metadata lô trong một giao dịch. XP cũ được gán cho nghề khởi đầu, vẫn giữ tổng XP, tiền, ID, công thức, kho, đơn, việc, lịch và báo cáo cũ. Kho cũ tính tuổi từ mốc máy chủ ghi nhận cuối. Phần giờ đã tính trong báo cáo đang chờ không được cấp lại.
3. Mở lại kết nối sẽ bỏ qua hồ sơ đã chuyển. API tra lịch sử mở khóa có đủ nhật ký để bổ sung người đầu tiên. Trường hợp thiếu nhật ký không suy đoán danh tính.
4. Trên bản sao local có replica set ở cổng 27419, dừng API ghi trước khi chạy `npx tsx tools/restore.ts UUID_NGUOI_CHOI`. Lệnh chỉ phục hồi ảnh cũ nếu rev chưa thay đổi. Chạy bản cũ sau khi phục hồi. Khởi động bản 2 sẽ chuyển lại. Nếu rev đã thay đổi, lệnh từ chối ghi đè. Giữ cả hai bản để đối chiếu và làm chuyển đổi bù. Khi cần lùi toàn hệ thống phải khôi phục cả bản sao đầy đủ. Không hạ cấp hàng loạt từ hồ sơ riêng lẻ.

Bộ bridge.test.ts thử cả hai chiều, kiểm tra chạy lại và từ chối phục hồi sau khi có tiến độ. Không lưu URI thật hoặc khóa vào kho mã nguồn.

## Mô-đun cộng đồng

```mermaid
flowchart LR
  Client[Phố hội React] -->|GET / POST| API[Express + Zod]
  API --> Context[Phiên giao dịch]
  Context --> Simulation[Đồng bộ các cửa hàng]
  Context --> Domain[Thương mại, xã hội, hội, sự kiện]
  Domain --> DB[(MongoDB replica set)]
  Redis[(Redis)] --> Queue[BullMQ]
  Queue --> Sweep[Đối soát theo hạn]
  Sweep --> Context
  DB -->|Sau commit| Socket[Socket.IO]
  Socket -->|Thông báo thay đổi| Client
```

- `apps/api/src/town/context.ts` dùng lại mô phỏng, phiên bản danh mục và sổ NPC cho cả tác vụ một người lẫn nhiều người. `trade.ts` quản lý ký gửi và hoàn tất. `guild.ts`, `social.ts` và `festival.ts` giữ luật từng miền. `query.ts` tạo góc nhìn được phép, `insights.ts` tổng hợp dữ liệu. `routes.ts` quản lý HTTP, socket và lịch đối soát.
- `packages/shared/community.ts` chỉ chứa kiểu và nhãn hiển thị. Web không nhập cấu hình trò chơi. Khung Phố hội nạp riêng bằng React.lazy, dùng TanStack Query, GSAP, Recharts, Howler và Socket.IO Client.
- Một máy chủ có thể chạy không cần Redis. Khi cấu hình Redis, BullMQ lên lịch chung và thử lại ba lần. MongoDB vẫn lưu trạng thái ký gửi gốc. Pino ghi lỗi xử lý lô, không ghi thông tin phiên.

### Dữ liệu mới

| Collection | Nội dung và chỉ mục chính |
|---|---|
| playerProfiles.town, phase2Backups | Phiên bản 3, quyền riêng tư, quan hệ, giữ chỗ, đơn và mốc hoạt động. Bản sao duy nhất theo user |
| communityDeals, auctionBids | ID phiếu duy nhất, trạng thái và hạn, người mở, người nhận, loại và thời điểm. Giá theo phiên |
| marketTransactions, leaderboardActivity | ID chuyển nhượng, cặp người mua bán, mặt hàng, cờ rủi ro, điểm theo thời điểm và nghề |
| guilds, communityConfig | ID và tên hội duy nhất, vai trò, tài sản, tham số chung một bản ghi |
| notifications, chatMessages | Người nhận và trạng thái, phòng và thời gian. Chỉ tin nhắn có TTL trong các collection cộng đồng |
| eventProgress, communityVotes | Duy nhất theo kỳ và người, theo kỳ và người bỏ phiếu và đích |
| moderationReports, moderationLogs | Hồ sơ vi phạm, trạng thái xử lý, nhật ký thay đổi |
| transactions, discoveries | Dùng lại khóa userId + key, công thức duy nhất và người đầu tiên |

### Chuyển đổi đợt 3

Sao lưu toàn bộ replica set khi dừng ghi. Lần khởi động mới tạo chỉ mục, bổ sung cấu hình và chạy chuyển đổi cũ trước. Với hồ sơ chưa có town, lưu ảnh đợt 2 cùng rev vào phase2Backups và thêm trường mới trong cùng transaction. Hồ sơ mới được khởi tạo khi đồng bộ. Không đổi userId, shopId, ID lô đã tồn tại ở đợt 2, công thức, nhân viên hay số dư.

Trên bản sao local đã dừng ghi, chạy `npx.cmd tsx tools/restore-community.ts UUID_NGUOI_CHOI` để phục hồi hồ sơ vừa chuyển đổi. Lệnh chỉ trỏ tới loopback cổng 27419. Sau đó chạy mã cũ để tránh tự nâng cấp lại. Nếu rev thay đổi hoặc có nghĩa vụ tài sản, lệnh từ chối. Muốn lùi sau giao dịch phải phục hồi đồng bộ cả DB và đối chiếu lịch sử. Không khôi phục rời một bên giao dịch.

## Bổ sung 0.4

- apps/web/src/Spring.tsx nạp khi mở hội. Display.tsx dùng lại ở trang thăm sạp. preferences.tsx và pwa.ts quản lý chuyển động, cài ứng dụng và kết nối. vite-plugin-pwa sinh Workbox khi build.
- packages/shared/season.ts chỉ chứa kiểu truyền dữ liệu và nhãn. packages/game-config/spring.ts chứa lịch ban đầu, phần thưởng và hệ số chỉ được API sử dụng. apps/api/src/springData.ts xác định khung giờ và nhiệm vụ. town/spring.ts xử lý lệnh cùng Context và Tx hiện có.
- playerProfiles.album là trường tùy chọn gồm style, items, coats, stamps, sales, baking, skill và trades. Hồ sơ cũ có giá trị mặc định khi đọc. Chỉ lưu thay đổi trong giao dịch tiếp theo. Danh mục được sao chép riêng sau đối chiếu ID và version trong snapshot MongoDB.
- foxCalendar dùng khóa spring duy nhất. seasonScores có khóa duy nhất theo mùa và người. exhibits dùng mùa, người và nhóm. wishes dùng id duy nhất. seasonReactions dùng người, mục tiêu, loại và mùa. Không có TTL trên các bộ sưu tập này.

### Chuyển đổi và khôi phục

Khởi động tạo chỉ mục và thêm lịch nếu thiếu. Không chạy cập nhật hàng loạt hồ sơ 0.3. Để diễn tập lùi phiên bản, chặn ghi vào bản sao local, chụp toàn bộ replica set và lưu phiên bản mã. Nếu chưa có lệnh 0.4, bản cũ có thể dùng bản sao trước khi nâng. Nếu đã ghi, dừng cả worker và API, giữ bản sao sau nâng, khôi phục đồng bộ snapshot trước nâng vào DB thử khác rồi đối chiếu ví, Tx, tồn và ký quỹ trước khi cho phép ghi. Không cho 0.3 thay thế hồ sơ 0.4 đang hoạt động vì có thể mất trường album. Không khôi phục riêng một phía hoặc xóa điểm mùa để hoàn tác.


## Chọn kết nối MongoDB

apps/api/src/database-env.ts xử lý cấu hình của API và dev. MONGODB_URI có ưu tiên cao hơn MONGO_URI cũ. Tên DB lấy từ MONGODB_DATABASE, mặc định foxmarket khi dùng cấu hình mới. MONGODB_USERNAME và MONGODB_PASSWORD được truyền qua tùy chọn kết nối Mongoose. Nếu URI xác định sẵn tài khoản, để trống cả hai biến. [Tùy chọn kết nối Mongoose](https://mongoosejs.com/docs/connections.html).

Không sao chép dữ liệu tự động giữa hai cụm. Giữ bản sao đầy đủ của database nguồn, gồm cả phiên bản danh mục, hồ sơ, nhật ký, tài sản đang giữ và nội dung cộng đồng. Khi cần chuyển dữ liệu, diễn tập với bản sao cô lập trước. So sánh số hồ sơ, userId và shopId, số dư, tồn kho theo lô, ký quỹ, nhân viên, công thức, thương hội, điểm và mã giao dịch trước khi cho phép ghi. Không chạy hai nơi cùng nhận giao dịch. Bản này chỉ được kiểm thử trên replica set tạm ở loopback.
