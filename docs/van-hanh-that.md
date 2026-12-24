# Vận hành thật

3S Work có ba chế độ. Đổi chế độ bằng nút ở góc dưới thanh bên trái.

| Chế độ | Dùng để | Dữ liệu nằm ở |
|---|---|---|
| **Mô phỏng** | Xem công ty mẫu tự hoạt động | Trình duyệt, hoặc máy chủ nếu có `WORK_KEY` |
| **Thử quy trình** | Tập giao, nộp, duyệt mà không ảnh hưởng ai | Trình duyệt |
| **Vận hành thật** | Làm việc thật, mỗi người một tài khoản | Máy chủ của bạn |

Trang này nói về chế độ thứ ba. Chế độ này cần máy chủ, nên không có trên [trang chạy thử](https://sogvu.github.io/3s-virtual-office/).

## Bật lần đầu

1. Làm theo mục **Đưa lên mạng** trong [README](../README.md#đưa-lên-mạng). Lệnh `npm run db:remote` đã tạo sẵn các bảng cần dùng.
2. Đặt mã thiết lập, là một chuỗi ngẫu nhiên từ 16 ký tự:
   ```bash
   npx wrangler secret put OPS_SETUP_KEY
   ```
3. Mở 3S Work, đổi sang **Vận hành thật**, tạo người quản trị đầu tiên bằng mã đó.
4. Khi đã có ít nhất hai người quản trị, xóa mã thiết lập:
   ```bash
   npx wrangler secret delete OPS_SETUP_KEY
   ```

Đang dùng bản cũ và đã có dữ liệu? Đọc [Cơ sở dữ liệu](co-so-du-lieu.md) trước.

## Ai làm được gì

| Vai trò | Thấy gì | Làm được gì |
|---|---|---|
| **Nhân viên** | Việc của phòng mình và dự án mình tham gia | Nhận việc, đánh dấu từng bước, nộp bản, nộp lại khi bị trả |
| **Trưởng nhóm** | Như trên | Lập kế hoạch, giao việc trong phòng, duyệt, đổi người và hạn (phải ghi lý do) |
| **Giám đốc** | Các phòng mình phụ trách | Giao dự án, duyệt kế hoạch, tạm dừng, nghiệm thu |
| **Chủ tịch** | Mọi dự án | Như Giám đốc, cho toàn công ty |
| **Quản trị tài khoản** | Theo vai trò của chính người đó | Thêm: cấp mã kích hoạt, khóa tài khoản, tạo mã cho trợ lý AI |

Không ai duyệt được bản do chính mình nộp. Quản trị tài khoản không vì thế mà duyệt thay được người khác.

## Mời một phòng

1. Kiểm tra tên trong **Nhân sự**, vì tên này hiện trên lời mời.
2. Mở **Tài khoản**, bấm **Mời nhiều người**, chọn phòng, bấm **Cấp mã**.
3. **Chép lời mời** gửi riêng từng người, hoặc **In phiếu** có mã QR rồi đưa tận tay.
4. Người nhận mở bằng Chrome hoặc Safari, bấm **Tạo khóa và đăng nhập**. Từ đó đăng nhập bằng vân tay, khuôn mặt hoặc mã PIN của máy.

> [!WARNING]
> Đừng gửi lời mời vào nhóm chung. Ai mở liên kết trước thì tài khoản thuộc về người đó.

Mã dùng một lần và hết hạn sau 3 ngày.

## Thông báo trên điện thoại và máy tính

Mỗi người tự bật trên máy của mình: vào trang **Hôm nay**, bấm **Bật thông báo**, chọn Cho phép, rồi **Gửi thử**.

- **Android, máy tính:** bật thẳng trong trình duyệt.
- **iPhone, iPad** (iOS 16.4 trở lên): thêm 3S Work vào màn hình chính bằng Safari, mở từ biểu tượng mới rồi mới bật được. Trang có hướng dẫn từng bước.
- Mỗi người chọn loại tin muốn nhận. Mặc định im từ 21 giờ đến 7 giờ.
- Tóm tắt lúc 8 giờ sáng, thứ Hai đến thứ Sáu, chỉ gửi cho người còn việc cần làm.

Không cần dịch vụ trả phí hay biến bí mật nào. Máy chủ tự tạo khóa ký ở lần bật đầu tiên. Cách hoạt động nằm trong [Kiến trúc](architecture.md#thông-báo).

## Báo video đã xong qua Zalo

Nếu đã cài [bot Zalo](zalo-bot.md), quản trị có thể bật cho từng người: duyệt xong một video là bot gửi liên kết xem. Xem [cách bật](zalo-bot.md#báo-video-đã-xong).

## Biến môi trường

| Tên | Loại | Ý nghĩa |
|---|---|---|
| `OPS_SETUP_KEY` | Bí mật | Tạo người quản trị đầu tiên, từ 16 ký tự |
| `OPS_POLL` | Trong `wrangler.toml` | Số giây giữa hai lần hỏi thay đổi. Mặc định của kho này là 60 |
| `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` | Tùy chọn | Đăng nhập bằng Cloudflare Access thay cho khóa truy cập |

Gói miễn phí của Cloudflare cho 100.000 yêu cầu mỗi ngày. Ước tính 300 người làm 8 giờ dùng khoảng 76.000 yêu cầu khi `OPS_POLL` là 60. Đây là con số tính trên giấy, chưa đo với 300 người thật.

## Giới hạn

- Bản nộp là liên kết `https://` hoặc chữ. Chưa tải tệp lên thẳng được.
- Đăng nhập và thông báo đã thử bằng Chrome trên máy Mac. Chưa thử trên iPhone, Android, Safari, Edge và Firefox thật.
- Tin trong nhóm chat không báo về máy. Người chỉ được nhắc tên (@) mà không làm hay duyệt việc đó cũng không được báo.
- Mỗi thao tác báo tối đa 36 thiết bị, vì gói miễn phí giới hạn 50 yêu cầu ra ngoài mỗi lượt.
- Đổi tên miền thì mọi người phải kích hoạt lại, vì khóa truy cập gắn với tên miền.
