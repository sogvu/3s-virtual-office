# Thay đổi

## 1.8.0 (25/12/2026)

Không đổi cấu trúc cơ sở dữ liệu, không thêm biến bí mật.

**Giao cả loạt dự án**
- Dán danh sách tên, mỗi dòng một dự án, tối đa 20 dự án mỗi lượt. Dán thẳng từ Excel cũng được: kênh, ngày, giờ và mục tiêu được nhận ra ở bất kỳ cột nào.
- Dự án video tự có kênh theo chủ đề và tự xếp vào ngày kênh đó còn trống. Nhóm khác thì đặt hạn đầu tiên và số ngày cách nhau.
- Xem trước và sửa từng dòng. Dòng trùng tên, ngày đã qua hoặc có giờ mà thiếu kênh thì không giao.

**Chọn nhiều việc**
- Trang Công việc có nút **Chọn nhiều**: đổi người làm, đổi hạn, đổi người duyệt cho tối đa 50 việc, hoặc nhận các việc mới của mình.
- **Chia đều cho người cùng chức danh**: ai ít việc nhất nhận trước.
- Trước khi lưu luôn thấy từng việc đổi từ gì sang gì. Việc nào không lưu được thì ở lại kèm lý do.
- Không có duyệt hàng loạt: mỗi bản nộp vẫn phải xem riêng.

**Gợi ý chia lại việc**
- Trang Khối lượng đề xuất chuyển việc chưa ai bắt đầu từ người quá tải sang đồng nghiệp cùng nhóm, cùng chức danh, đang ít việc hơn.

**Bản mô phỏng**
- Chủ tịch, Giám đốc và người duyệt nay đổi được người làm, hạn và người duyệt. Trước đây chỉ có ở Vận hành thật.

**Sửa lỗi**
- Chữ "Bỏ hết" ở bộ lọc đọc được trên nền tối.

## 1.7.0 (25/12/2026)

Không đổi cấu trúc cơ sở dữ liệu, không thêm biến bí mật.

**Nhân vật 3D làm việc theo 3S Work**
- Ai có việc thì ngồi làm tại bàn. Ai không có việc, hoặc đã nộp bài và đang chờ duyệt, mới đi lại tự do.
- Được giao việc khi đang ở chỗ khác thì quay đầu ngay trên đường và về bàn.
- Làm xong một bước, nếu người duyệt ngồi cùng phòng thì mang bài sang bàn nộp. Khác phòng thì chỉ nộp qua 3S Work.
- AI Agent, nút Chạy sản xuất video và Báo cáo tháng vẫn gọi được người đang bận.
- Thẻ tên có chấm xanh và tên việc, danh sách phòng ban hiện số người đang làm.
- Ở Vận hành thật, chỉ hiện việc mà người đăng nhập được xem.

**Sửa lỗi**
- Người đi giữa hai phòng cùng tầng không còn nhảy một đoạn vài mét khi bước qua cửa.

## 1.6.0 (24/12/2026)

Không đổi cấu trúc cơ sở dữ liệu, không thêm biến bí mật.

**Sân vận động đúng tỷ lệ**
- Dựng lại sân ngoài trời theo kiến trúc sân Old Trafford: mặt cỏ 105 × 68 m, khán đài Bắc ba tầng cao nhất, khán đài Nam thấp, góc bo cong, giàn thép trên mái, đường hầm ở góc Đông Nam.
- Số đo lấy từ OpenStreetMap. Cả sân được thu nhỏ cùng một tỷ lệ, còn 22 %, để vừa khuôn viên.
- Sân mang chữ 3S, không dùng huy hiệu, tên hay nhà tài trợ của câu lạc bộ. Xem [CREDITS.md](CREDITS.md#sân-vận-động).
- Có trận đấu 11 người mỗi bên, bảng tỷ số, khán giả và đèn đêm. Nút **Sân vận động** đưa máy quay tới nơi, chế độ Dạo phố đi bộ được vào sân.

**AI Agent tự kiểm tra kết quả**
- Đọc được số lượng, đề tài, hạn, ngân sách và chỉ tiêu trong câu giao việc. Điều gì phải đoán thì ghi ở mục "Tôi đã tự giả định".
- Chọn người theo việc họ đang giữ trong 3S Work, tính lịch làm, chi phí và giờ đăng còn trống.
- Đối chiếu kết quả với từng yêu cầu. Chưa đạt thì tự làm lại, vẫn không đạt thì báo rõ phần thiếu và đưa ra lựa chọn để bấm.
- Hiểu câu nói tiếp như "rẻ hơn", "rút còn 3 video", "vì sao?". Nhớ 8 mục tiêu gần nhất trên máy đang dùng, có nút Quên hết.
- Nút **Đưa vào 3S Work** mở sẵn biểu mẫu giao dự án đã điền. Người dùng bấm Giao dự án thì dự án mới được tạo.
- Agent chỉ đọc dữ liệu, không tự sửa công việc. Đơn giá và dự báo lượt xem là số mẫu.

## 1.5.0 (24/12/2026)

Không đổi cấu trúc cơ sở dữ liệu, không thêm biến bí mật.

**Lịch đăng kênh**
- Trang mới trong 3S Work: mỗi hàng là một kênh YouTube, mỗi cột là một ngày trong tuần. Trên điện thoại, lịch xếp theo từng ngày.
- Xếp lịch bằng cách kéo thẻ vào ô, hoặc bấm thẻ để chọn kênh, ngày, giờ. Hộp chọn gợi ý giờ còn trống và báo khi hai video cùng kênh cách nhau dưới 3 giờ.
- Mỗi video có trạng thái: đã đăng, sẵn sàng, đang làm, nguy cơ trễ, quá giờ đăng, chưa xếp lịch.
- Người đổi được lịch: Chủ tịch, Giám đốc phụ trách nhóm, người giao dự án, trưởng nhóm, người làm bước SEO hoặc bước đăng video. Người khác chỉ xem.
- Hộp giao dự án có thêm ô kênh và giờ đăng, không bắt buộc. Ở Vận hành thật, kế hoạch gợi ý tính ngược từ giờ đăng.
- Lịch có trong tệp Excel, trợ lý 3S và công cụ MCP `lich_dang` (chỉ đọc).
- 3S Work chỉ ghi lịch, không tự đăng video lên YouTube.

**Không còn kẹt bản cũ sau khi cập nhật**
- Ngay sau khi đăng bản mới, máy chủ ở xa có thể còn trả vài tệp của bản trước. Trình duyệt giờ xem từng tệp trước khi cất, chưa đủ thì giữ nguyên bản đang dùng rồi thử lại.
- Người mở trang đúng lúc đó thấy "Đang tải nốt bản mới", trang tự mở lại khi đủ tệp.
- Lệnh mới `npm run pack -- <thư mục>` ghi số phiên bản vào từng tệp và bật phần kiểm tra này. `npm run deploy` và trang chạy thử đã dùng sẵn. Nếu bạn tự chép `public/` lên máy chủ web tĩnh, hãy chép thư mục đã đóng gói.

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
