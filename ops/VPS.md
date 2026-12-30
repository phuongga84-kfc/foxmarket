# FoxMarket API trên marketapi.foxlabs.id.vn

Dành cho Ubuntu với Nginx cài trực tiếp trên máy, DNS trỏ thẳng về VPS. Nếu máy có sẵn Nginx quản lý bằng panel hoặc container, đừng cài Nginx thứ hai. Cấu hình mẫu yêu cầu Nginx và Node dùng chung mạng loopback. Khi có CDN hoặc proxy phía trước cần cấu hình IP thật riêng theo nhà cung cấp.

## 1. Chuẩn bị

Trỏ bản ghi A của marketapi.foxlabs.id.vn về IPv4 VPS. Chỉ để AAAA nếu đã cấu hình IPv6 tương ứng. Cho phép 80 và 443, giữ 4100 nội bộ. Dùng tài khoản Linux thường có sudo, Node.js 24 LTS và npm. Chạy PM2 bằng cùng một tài khoản suốt quá trình.

```bash
node -v
npm -v
sudo apt update
sudo apt install -y unzip nginx certbot python3-certbot-nginx
# Nếu chưa có PM2
npm install --global --prefix "$HOME/.local" pm2
export PATH="$HOME/.local/bin:$PATH"
```

Nếu dùng cách cài trên, thêm dòng export vào ~/.profile để có lệnh pm2 cho lần đăng nhập sau.

## 2. Cài bản backend

Tải FoxMarket-API.zip lên thư mục home của tài khoản Linux. Lần cài mới dùng thư mục trống.

```bash
mkdir -p ~/foxmarket-api
cd ~/foxmarket-api
unzip ~/FoxMarket-API.zip
npm ci --omit=dev
umask 077
cp -n .env.example .env
chmod 600 .env
nano .env
```

Điền giá trị thật thay cho chỗ mẫu trong tệp, không gõ mật khẩu vào lệnh shell.

```dotenv
MONGODB_URI=mongodb+srv://TEN_CUM.mongodb.net/?retryWrites=true&w=majority
MONGODB_USERNAME=TEN_USER_DATABASE
MONGODB_PASSWORD="MAT_KHAU"
MONGODB_DATABASE=foxmarket
```

Dùng host Atlas cấp, bỏ phần tài khoản và mật khẩu trong URI. Cho phép IP ra Internet của VPS trong Atlas Network Access. Dùng tài khoản Database Access có quyền readWrite trên foxmarket. Cần hỗ trợ transaction (replica set). Sao lưu trước khi trỏ vào DB có dữ liệu vì ứng dụng tự cập nhật schema cũ khi khởi động. Không chạy seed. Redis là tùy chọn.

## 3. Nginx và HTTPS

Áp dụng cho tên miền mới, chưa có server block trùng. Tệp chứa map ở cấp http, không dán toàn bộ vào trong một server block khác. Chỉ reload sau khi nginx -t thành công.

```bash
cd ~/foxmarket-api
sudo install -m 644 marketapi.foxlabs.id.vn.conf /etc/nginx/conf.d/marketapi.foxlabs.id.vn.conf
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx --redirect -d marketapi.foxlabs.id.vn
```

Đợi cấp chứng chỉ thành công rồi mới bật API. Không chép đè lại cấu hình sau khi Certbot đã thêm SSL. Cookie phiên ở chế độ production cần HTTPS.

## 4. PM2

```bash
cd ~/foxmarket-api
pm2 start ecosystem.config.cjs
pm2 status
pm2 logs foxmarket-api --lines 30 --nostream
pm2 startup
```

Chạy đúng dòng sudo mà PM2 in ra, sau đó chạy `pm2 save`. Giữ 1 tiến trình vì có worker và Socket.IO. Khi đổi .env chạy `pm2 restart foxmarket-api`. Dừng bằng `pm2 stop foxmarket-api`.

Địa chỉ trạng thái là https://marketapi.foxlabs.id.vn/api/health với kết quả mong đợi `{"ready":true}`. Trang / trả 404 theo thiết kế. Nếu gặp 502, xem log PM2, địa chỉ cụm, quyền IP Atlas và cổng 4100. Không chia sẻ .env hoặc mật khẩu trong log.

## 5. Nếu web game chạy ở tên miền khác

Frontend hiện gọi /api/ và /socket.io/ cùng nguồn với trang web. Nếu web cũng chạy trên Nginx của VPS này, sao chép nguyên khối location xử lý hai đường dẫn trong marketapi.foxlabs.id.vn.conf vào server HTTPS của web, giữ nguyên location / phục vụ web. Chỉ khai báo map một lần ở cấp http. Kiểm tra nginx -t trước khi reload. Nếu web ở máy khác, cấu hình reverse proxy trên máy web cho cả hai đường dẫn tới https://marketapi.foxlabs.id.vn, giữ nguyên đường dẫn, bật SNI, xác thực TLS, chuyển tiếp WebSocket và cấu hình IP thật cho proxy tin cậy. Nếu hosting chỉ phục vụ file tĩnh, cần hỗ trợ proxy hoặc chỉnh client, CORS và cookie trước khi dùng khác nguồn.

Tài liệu [PM2](https://pm2.keymetrics.io/docs/usage/startup/), [Nginx WebSocket](https://nginx.org/en/docs/http/websocket.html), [Express sau proxy](https://expressjs.com/en/guide/behind-proxies.html).
