# Bảo mật

## Báo lỗ hổng

Vui lòng **không** mở issue công khai. Hãy dùng mục **Security → Report a vulnerability** của kho này trên GitHub.

*Please do not open a public issue. Use **Security → Report a vulnerability** on GitHub.*

## Dùng chế độ nào cho dữ liệu thật

Chỉ dùng **Vận hành thật**. Chế độ Mô phỏng dùng chung không kiểm soát được ai đang bấm.

### Vận hành thật

- **Mỗi người một tài khoản**, đăng nhập bằng khóa truy cập. Không có mật khẩu.
- **Máy chủ quyết định.** Người thao tác lấy từ phiên đăng nhập. Mỗi lệnh được kiểm tra quyền, trạng thái và phiên bản trước khi ghi.
- **Chỉ gửi những gì được xem.** Tin nhắn riêng chỉ hai người trong cuộc đọc được, kể cả quản trị cũng không.
- **Chỉ lưu dấu băm** của phiên, mã kích hoạt và mã cho trợ lý AI. Khóa truy cập chỉ lưu phần công khai.
- **Phiên hết hạn** sau 2 ngày không dùng, tối đa 7 ngày. Khóa tài khoản là đăng xuất mọi máy.
- **Thông báo trên thiết bị** là tín hiệu trống, chỉ gửi tới dịch vụ của Google, Apple, Microsoft và Mozilla. Đăng xuất hay khóa tài khoản thì gỡ thiết bị.
- **Báo video qua Zalo** là phần duy nhất có nội dung đi qua Zalo: tên video, phòng, người làm, người duyệt, giờ và liên kết. Mặc định tắt, chỉ quản trị bật được cho từng người. Người được bật thấy video của mọi phòng.

Còn thiếu: chưa có đơn vị độc lập đánh giá bảo mật. Bản nộp là liên kết, nên quyền xem tệp do nơi chứa tệp quản lý.

### Mô phỏng dùng chung

- **Một mã chung cho cả công ty.** `WORK_KEY` là lớp bảo vệ duy nhất của dữ liệu mô phỏng, chat và MCP ở chế độ này. Mã này không mở được dữ liệu Vận hành thật.
- **Vai trò do người dùng tự chọn.** Máy chủ có kiểm tra vai trò nào được làm việc gì, nhưng không xác minh người đang bấm là ai. Ai có mã công ty đều làm được việc của Chủ tịch.
- **Người giữ đồng hồ ghi được toàn bộ dữ liệu.** Một trình duyệt được chọn để chạy bộ máy công việc và tải bản lưu lên. Máy chủ chỉ kiểm tra dạng và kích thước của bản lưu này.
- **Chưa giới hạn số lần nhập sai `WORK_KEY`.** Vì vậy hãy dùng một chuỗi ngẫu nhiên dài.

## Khi triển khai

1. Tạo mã ngẫu nhiên, ví dụ:
   ```bash
   openssl rand -base64 32
   ```
2. Đặt mã bằng `npx wrangler secret put WORK_KEY` hoặc `OPS_SETUP_KEY`. Không ghi mã vào `wrangler.toml` hay mã nguồn.
3. Không đưa `.dev.vars` lên git. Tệp này đã có trong `.gitignore`.
4. Xóa `OPS_SETUP_KEY` khi đã có ít nhất hai người quản trị.
5. Cất bản xuất cơ sở dữ liệu ở nơi chỉ người có trách nhiệm mở được. Tệp này có tên người, tin nhắn và khóa ký thông báo.
6. Nếu lỡ để lộ token hay mã, hãy đổi ngay. Xóa tệp khỏi git là chưa đủ, vì lịch sử vẫn còn.

`npm run check` có quét một số dạng khóa thường gặp, nhưng không thay được việc tự xem lại trước khi commit.
