# Bảo mật

## Báo lỗ hổng

Vui lòng **không** mở issue công khai. Hãy dùng mục **Security → Report a vulnerability** của kho này trên GitHub.

*Please do not open a public issue. Use **Security → Report a vulnerability** on GitHub.*

## Giới hạn hiện tại

Hãy đọc phần này trước khi dùng với dữ liệu thật.

- **Một mã chung cho cả công ty.** `WORK_KEY` là lớp bảo vệ duy nhất của dữ liệu chung, chat và MCP. Dự án chưa có tài khoản cho từng người.
- **Vai trò do người dùng tự chọn.** Máy chủ có kiểm tra vai trò nào được làm việc gì, nhưng không xác minh người đang bấm là ai. Ai có mã công ty đều làm được việc của Chủ tịch.
- **Người giữ đồng hồ ghi được toàn bộ dữ liệu.** Một trình duyệt được chọn để chạy bộ máy công việc và tải bản lưu lên. Máy chủ chỉ kiểm tra dạng và kích thước của bản lưu này.
- **Chưa giới hạn số lần nhập sai `WORK_KEY`.** Vì vậy hãy dùng một chuỗi ngẫu nhiên dài.

Nếu cần kiểm soát chặt hơn, hãy đặt một lớp đăng nhập phía trước, ví dụ Cloudflare Access.

## Khi triển khai

1. Tạo mã ngẫu nhiên, ví dụ:
   ```bash
   openssl rand -base64 32
   ```
2. Đặt mã bằng `npx wrangler secret put WORK_KEY`. Không ghi mã vào `wrangler.toml` hay mã nguồn.
3. Không đưa `.dev.vars` lên git. Tệp này đã có trong `.gitignore`.
4. Nếu lỡ để lộ token hay mã, hãy đổi ngay. Xóa tệp khỏi git là chưa đủ, vì lịch sử vẫn còn.

`npm run check` có quét một số dạng khóa thường gặp, nhưng không thay được việc tự xem lại trước khi commit.
