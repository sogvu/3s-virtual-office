# Bot Zalo gửi tóm tắt công việc hằng ngày

Văn phòng 3D ghi lại nhật ký trong ngày: video đã làm, mục tiêu giao cho AI Agent, báo cáo tháng. Mỗi ngày lúc **18:00 giờ Việt Nam**, bot gửi bản tóm tắt cho những người đã đăng ký.

## Cài đặt

1. **Tạo bot.** Trong Zalo, tìm Official Account **Zalo Bot Manager** và chọn **Tạo bot**. Zalo sẽ nhắn token cho bạn.
2. **Đặt biến bí mật:**
   ```bash
   npx wrangler secret put ZALO_BOT_TOKEN
   npx wrangler secret put ZALO_ADMIN_KEY
   ```
   `ZALO_ADMIN_KEY` là mật khẩu bạn tự đặt, ít nhất 8 ký tự.
3. **Kết nối.** Mở văn phòng 3D, bấm **Zalo**, nhập mã quản trị, bấm **Lưu & kiểm tra** rồi **Kết nối bot với trang này**. Trang phải chạy trên `https`.
4. **Đăng ký nhận tin.** Nhắn cho bot `/dangky <mã quản trị>`.

| Biến tùy chọn | Ý nghĩa |
|---|---|
| `ZALO_SEND_HOUR` | Giờ gửi, từ 0 đến 23. Mặc định 18 |
| `ZALO_CHAT_IDS` | Người nhận thêm, cách nhau bằng dấu phẩy |

## Lệnh

| Lệnh | Tác dụng |
|---|---|
| `/dangky <mã>` | Nhận tóm tắt hằng ngày. Nhập sai 5 lần thì bị khóa 1 giờ |
| `/baocao` | Nhận ngay bản tóm tắt hôm nay |
| `/sanpham` | Nhận link trang và cách cài như ứng dụng |
| `/huy` | Ngừng nhận |
| `/id` | Xem chat_id của bạn |

## Lưu ý

- **Phải mở trang thì mới có số liệu.** Nhật ký được ghi khi văn phòng 3D đang mở trong trình duyệt.
- **Token chỉ nằm trên máy chủ.** Webhook được kiểm tra bằng mã bí mật riêng, tự tạo khi kết nối.
- **Zalo giới hạn số tin mỗi tháng** cho mỗi bot.

Tài liệu của Zalo: https://bot.zaloplatforms.com/docs/
