# FoxMarket
Hoàn thiện Phase 04 theo yêu cầu mới, giữ tương thích Phase 01–03. Chỉ build và kiểm thử local trên DB tạm, không deployment, SSH, OnePanel, push hoặc merge. Giữ nội dung tiếng Việt UTF-8. Không triển khai hay chạy test trên production.
Đọc docs/GAME_DESIGN.md và docs/ARCHITECTURE.md trước khi thay đổi gameplay. Mọi thay đổi tiền, kho, công thức, phiên và thời gian thuộc về API. Không import game-config vào web. Luôn chạy npm run check, npm test, npm run build và npm run e2e khi thay đổi vòng chơi. Bảo toàn ID và tiến độ cũ. Dùng migration có thể khôi phục. Giới hạn hoạt động ngoại tuyến là 4 giờ cho toàn cửa hàng. Không lưu khóa hoặc dữ liệu thật vào Git.

Đọc docs/MULTIPLAYER.md và docs/SECURITY.md khi sửa chức năng cộng đồng. Tài sản ký quỹ không có TTL. Đồng bộ các bên và kiểm tra giới hạn ngoại tuyến trong giao dịch. Socket.IO chỉ thông báo thay đổi. Chạy kiểm thử đa tài khoản trên DB tạm.

FoxSeason dùng giờ máy chủ Asia/Ho_Chi_Minh. Xác minh lịch âm trước khi mở mùa. Không cache API, phiên, tiền hoặc giao dịch bằng service worker. Đọc docs/SEASONS.md và docs/OFFLINE_SYSTEM.md khi thay đổi các giới hạn.
