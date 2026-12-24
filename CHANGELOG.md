# Thay đổi

## 1.4.0 (24/12/2026)

Không đổi cấu trúc cơ sở dữ liệu, không thêm biến bí mật.

- **Ảnh đúng với tên chủ đề:** mỗi chủ đề mẫu có bộ ba ảnh riêng, dùng cho phương án thumbnail, key visual, ảnh bìa dự án, thư viện thành phẩm và màn hình trong văn phòng 3D.
- **Chủ đề tự gõ** được ghép ảnh theo từ trong tên, ví dụ "mèo", "bóng đá", "cà phê". Không có từ nào khớp thì dùng ảnh hợp với nhóm.
- Thư viện thành phẩm hiện ảnh thật của từng thumbnail thay cho nền một màu.
- Dưới bộ thumbnail có dòng ghi tên tác giả và giấy phép. Danh sách đầy đủ ở [CREDITS.md](CREDITS.md#ảnh-chủ-đề).
- Bộ ảnh cũ được thay hết. Thêm chủ đề mẫu thì chọn bộ ảnh trong bảng `TOPIC_SET` ở `public/work-gen.js`, thiếu ảnh thì `npm test` báo lỗi.

## 1.3.0 (24/12/2026)

Không đổi cấu trúc cơ sở dữ liệu, không thêm biến bí mật.

- **Xem video ngay trong thành phẩm:** YouTube, tệp trên Google Drive, Vimeo, TikTok và tệp `.mp4` `.webm` `.mov` `.m4v` phát tại chỗ. Liên kết khác mở ở trang gốc.
- **Mô phỏng:** mỗi chủ đề mẫu có một video đúng nội dung. Dán liên kết vào ô bên dưới để đổi video. Video của kênh khác luôn ghi tên kênh.
- **Vận hành thật:** người duyệt xem video đã nộp ngay cạnh nút Duyệt. Trang chỉ gọi tới nơi chứa video khi có người bấm ▶.
- Sửa lỗi khung thành phẩm tràn sang phải trên điện thoại.
- Làm lại trang giới thiệu dự án, có ảnh riêng cho chế độ sáng và tối.

## 1.2.0 (24/12/2026)

Không đổi cấu trúc cơ sở dữ liệu, không thêm biến bí mật.

- **Báo video đã xong qua Zalo:** ở chế độ Vận hành thật, duyệt xong một video thì bot gửi tên video và liên kết xem. Mặc định tắt, quản trị bật cho từng người. Thêm lệnh `/video`. Xem [hướng dẫn](docs/zalo-bot.md#báo-video-đã-xong).
- **Kênh YouTube của công ty:** hiện ở trang Tổng quan, thanh bên của 3S Work và nút **YouTube** trong văn phòng 3D. Sửa danh sách `CHANNELS` trong `public/work-core.js` để đổi kênh.

## 1.1.0 (24/12/2026)

Đang dùng bản 1.0 với dữ liệu trên máy chủ thì đọc [cách nâng cấp](docs/co-so-du-lieu.md#nâng-cấp-từ-bản-10) trước.

**Vận hành thật**
- Mỗi người một tài khoản, đăng nhập bằng khóa truy cập (vân tay, khuôn mặt hoặc mã PIN của máy). Không có mật khẩu.
- Máy chủ kiểm tra quyền, trạng thái và phiên bản của từng lệnh. Mất mạng thì lệnh nằm trong hàng chờ, gửi lại không bị trùng.
- Giao, nộp, duyệt hoặc trả sửa, nghiệm thu, có đủ lịch sử bản nộp và quyết định.
- Mời cả phòng một lần bằng liên kết riêng hoặc phiếu in có mã QR.
- Trợ lý AI đọc được công việc thật qua MCP bằng mã riêng, chỉ đọc, có hạn dùng.

**Thông báo trên điện thoại và máy tính**
- Báo khi có việc mới, bản chờ duyệt, việc bị trả lại, bình luận, tin nhắn riêng. Tóm tắt lúc 8 giờ sáng.
- Miễn phí, không cần dịch vụ ngoài. Nội dung công việc không đi qua Google, Apple, Microsoft hay Mozilla.

**3S Work**
- Trang **Hôm nay**: việc cần xử lý, việc trễ ở trên cùng.
- Chế độ **Thử quy trình** để tập mà không ảnh hưởng ai.
- Bố cục mới cho máy tính, máy tính bảng và điện thoại.

**Khác**
- Tin nhắn của bot Zalo trình bày lại bằng chữ đậm, cỡ chữ và màu.
- Bản cập nhật cài trọn bộ, không trộn tệp của hai phiên bản. Mở được khi mất mạng.
- Thêm kiểm thử giao diện (`npm run test:ui`) và kiểm thử trên máy chủ Cloudflare chạy cục bộ (`npm run test:worker`).

## 1.0.0 (23/12/2026)

Bản mở mã đầu tiên: văn phòng 3D 20 tầng, 300 nhân vật, 3S Work, máy chủ MCP và bot Zalo.
