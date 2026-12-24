# Đóng góp

Cảm ơn bạn đã quan tâm! Issue và pull request bằng tiếng Việt hoặc tiếng Anh đều được.

*Issues and pull requests are welcome in Vietnamese or English.*

## Báo lỗi

Hãy ghi rõ:

- trình duyệt, máy tính hoặc điện thoại bạn dùng;
- các bước để gặp lại lỗi;
- ảnh chụp màn hình và dòng lỗi trong Console, nếu có.

Đừng dán mã công ty, token hay dữ liệu thật vào issue. Lỗ hổng bảo mật thì báo theo [SECURITY.md](SECURITY.md).

## Gửi thay đổi

1. Fork kho này và tạo nhánh mới.
2. Chạy thử trên máy theo [README](README.md#chạy-thử-trên-máy).
3. Kiểm tra trước khi gửi:
   ```bash
   npm run check
   npm test
   ```
   Sửa giao diện thì chạy thêm `npm run test:ui`, cần có Chrome. Đặt biến `CHROME` nếu Chrome không nằm ở chỗ mặc định của máy Mac. Sửa máy chủ thì chạy thêm `npm run test:worker`.
4. Nếu đổi giao diện hay hình 3D, hãy kèm ảnh trước và sau.

## Quy ước

- **Không có bước build.** Các tệp trong `public/` chạy thẳng trên trình duyệt. Xin đừng thêm framework hay bundler nếu chưa bàn trước.
- **Three.js giữ ở r128**, vì các hiệu ứng hậu kỳ đang dùng phụ thuộc bản này.
- **Chỉ dùng tài nguyên tự tạo hoặc có giấy phép rõ ràng.** Ghi nguồn vào [CREDITS.md](CREDITS.md).
- **Giữ hình mượt.** Văn phòng vẽ 300 nhân vật cùng lúc. Hãy gộp các hình giống nhau và tránh thêm đèn.
- **Quyền của Vận hành thật** nằm ở `public/work-rules.js`, trình duyệt và máy chủ dùng chung. Quyền của Mô phỏng nằm ở `policy` trong `public/work-core.js`.
- **Tăng số phiên bản** khi sửa tệp trong `public/`, theo [hướng dẫn](docs/architecture.md#sửa-cho-công-ty-của-bạn).
