# Lab 06 · Giám sát Notes API

## Chạy trên máy cá nhân

1. Cấu hình các biến của API như ở Lab 05 trong môi trường hoặc tệp `.env` cục bộ. Dùng cùng giá trị `JWT_SECRET` khi đăng nhập và kiểm thử. Kiểm tra tên cơ sở dữ liệu trong URI của Atlas.
2. Chạy `docker compose up -d --build`. Mở [health](http://localhost:3000/health) rồi kiểm tra [Prometheus Targets](http://localhost:9090/targets). Target `notes-api` phải chuyển sang `UP`.
3. Mở [Grafana](http://localhost:3001), đăng nhập bằng tài khoản lab trong Compose và tìm dashboard Notes API. Datasource Prometheus và bốn panel được nạp tự động.
4. Lấy JWT qua `POST /auth/login` từ chính môi trường sẽ đo. Trong PowerShell, đặt `$env:TOKEN` bằng trường `token` trong đối tượng phản hồi. Chạy `docker compose --profile load run --rm --no-deps k6`. Mặc định k6 trong Compose gọi API qua mạng Docker.
5. Để đo Vercel, đặt `$env:BASE_URL = 'https://notes-api-2324802010181.vercel.app'`, lấy JWT mới trên Vercel và chạy lại lệnh k6. Giữ tải tối đa 10 VU. Lưu kết quả ở cuối mỗi lần chạy và chụp dashboard trong khoảng thời gian có tải cục bộ.

## Theo dõi và diễn tập sự cố

- Trong UptimeRobot, tạo HTTP(s) monitor cho [health trên Vercel](https://notes-api-2324802010181.vercel.app/health), chọn 5 phút và bật liên hệ nhận email. Thêm monitor vào một status page công khai. Mở link trong cửa sổ riêng tư để kiểm tra người chấm có thể xem.
- Khi Prometheus đã thấy target UP, dừng riêng API bằng `docker compose stop api`. Giữ Prometheus và Grafana hoạt động. Ghi lúc target DOWN, chạy `docker compose start api` rồi ghi lúc target UP. Grafana có thể còn hiển thị dữ liệu cũ trong cửa sổ tính tốc độ.
- Chỉ diễn tập trên Atlas sau khi xác nhận cụm dành cho lab, monitor đã UP và có quyền khôi phục mục mạng ban đầu. Ghi cấu hình hiện tại. Khi tạm gỡ mục mạng dùng cho Vercel, ghi T0 kèm múi giờ. Kiểm tra định kỳ HTTP status và JSON của `/health`, ghi lần đầu thấy 503. Nếu kết nối cũ vẫn sống, ghi hiện tượng theo thực tế.
- Ghi T1 theo thời điểm nhận email cảnh báo. Khôi phục mục mạng về cấu hình ban đầu, ghi T2 khi chính URL trên trở về HTTP 200 và JSON báo DB up. Nếu sự cố ảnh hưởng ngoài phạm vi lab, khôi phục ngay dù chưa nhận email.
- Tính MTTD = T1 − T0 và MTTR = T2 − T0 theo quy ước của đề. Phân biệt thời điểm nhận email với thời điểm thấy HTTP 503. Nếu thiếu email, để MTTD ở trạng thái chưa đo.
