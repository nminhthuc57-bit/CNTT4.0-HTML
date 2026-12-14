# Face Attendance - VS Code

Ứng dụng web điểm danh bằng nhận diện khuôn mặt, dùng HTML, CSS, JavaScript và face-api.js.

## 1. Chuẩn bị
- Cài Visual Studio Code.
- Cài tiện ích **Live Server** trong VS Code.
- Máy tính có webcam.
- Có kết nối Internet lần đầu để tải thư viện và mô hình nhận diện.

## 2. Mở dự án
1. Giải nén `Face_Attendance_VSCode.zip`.
2. Mở VS Code.
3. Chọn **File > Open Folder...** rồi chọn thư mục `Face_Attendance_VSCode`.
4. Mở file `index.html`.
5. Nhấn chuột phải trong file và chọn **Open with Live Server**.
6. Trình duyệt mở trang web. Nhấn **Bật camera** và cho phép truy cập camera.

Không mở file bằng cách nhấp đúp `index.html`; hãy dùng Live Server vì trình duyệt cần localhost để cấp quyền camera.

## 3. Cách sử dụng
1. Bật camera.
2. Nhập họ tên vào ô đăng ký.
3. Đưa khuôn mặt vào camera và nhấn **Đăng ký khuôn mặt hiện tại**.
4. Đăng ký thêm các thành viên khác.
5. Khi camera nhận ra một người đã đăng ký, hệ thống tự ghi nhận ngày và giờ.
6. Nhấn **Xuất CSV** để tải bảng điểm danh.

## 4. Các file
- `index.html`: cấu trúc trang web.
- `style.css`: giao diện và màu sắc.
- `app.js`: bật camera, đăng ký, nhận diện và điểm danh.

## 5. Lưu ý quan trọng
- Phiên bản mẫu lưu dữ liệu trong `localStorage` của trình duyệt hiện tại. Không tự đồng bộ giữa các máy tính hoặc trình duyệt.
- Dữ liệu khuôn mặt là dữ liệu sinh trắc học nhạy cảm. Chỉ đăng ký khi người tham gia đã đồng ý; không dùng dữ liệu thật của người khác khi chưa được phép.
- Đây là bản học tập/thử nghiệm, chưa có xác minh người thật (liveness detection), tài khoản, máy chủ hoặc cơ sở dữ liệu tập trung. Ảnh/video giả có thể đánh lừa hệ thống; không dùng làm hệ thống chấm công chính thức.
- Thư viện và mô hình được tải từ CDN, vì vậy cần Internet. Nếu mô hình không tải được, kiểm tra kết nối và tải lại trang.
