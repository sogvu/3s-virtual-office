# Cơ sở dữ liệu: nâng cấp, sao lưu, quay lại

Các lệnh có `--remote` chạm vào dữ liệu thật của bạn.

## Có những bảng nào

| Tệp | Bảng |
|---|---|
| `worker/schema.sql` | `work_state`, `work_actions` cho Mô phỏng dùng chung (bảng `work_chat` tự tạo khi có tin nhắn đầu tiên); `kv` cho bot Zalo và danh sách thiết bị nhận thông báo |
| `worker/migrations/0001_ops.sql` | 19 bảng tên bắt đầu bằng `ops_` và ba khung nhìn, cho [Vận hành thật](van-hanh-that.md) |

## Nâng cấp từ bản 1.0

Tệp `0001_ops.sql` chỉ **thêm** bảng mới, không sửa dòng nào của bảng cũ.

1. Xuất bản sao. Lúc xuất, cơ sở dữ liệu tạm không trả lời, nên hãy làm ngoài giờ:
   ```bash
   npx wrangler d1 export 3s-db --remote --output sao-luu.sql
   ```
2. Diễn tập trên bản sao. Chỉ đi tiếp khi dòng cuối là `OK: safe to install`:
   ```bash
   npm run db -- rehearse sao-luu.sql
   ```
3. Cài bảng mới, rồi đưa bản mới lên:
   ```bash
   npm run db:ops:remote
   npm run deploy
   ```

Chạy bước 3 lần nữa sẽ báo "already exists" và không thay đổi gì.

> [!CAUTION]
> Bản sao chứa tên người, nội dung công việc, tin nhắn và khóa ký thông báo. Tệp `.sql` ở thư mục gốc đã nằm trong `.gitignore`. Đừng đưa lên GitHub hay gửi qua chat.

## Chuyển dự án từ Mô phỏng sang Vận hành thật

Không dự án nào tự chuyển. Xem danh sách, rồi chọn từng mã:

```bash
npm run db -- v1 sao-luu.sql
npm run db -- v1 sao-luu.sql --projects p12,p15 --out chuyen-du-an.sql
```

Đọc kỹ tệp tạo ra, rồi nạp vào D1 sau khi đã có người quản trị đầu tiên:

```bash
npx wrangler d1 execute 3s-db --remote --file chuyen-du-an.sql
```

Số liệu sinh ngẫu nhiên của Mô phỏng không được mang sang. Các bước đã xong từ trước không tính vào tỷ lệ đúng hạn.

## Quay lại

| Tình huống | Cách làm |
|---|---|
| Lỗi giao diện hoặc máy chủ, dữ liệu vẫn đúng | `npx wrangler rollback`. Cứ để yên các bảng mới |
| Dữ liệu bị sửa nhầm trong 7 ngày gần đây | Time Travel: `npx wrangler d1 time-travel info 3s-db`. Lệnh khôi phục đưa **cả** cơ sở dữ liệu về lúc đó, nên hãy xuất một bản hiện tại trước |
| Khôi phục từ tệp sao lưu | Xem bên dưới |

Cloudflare từ chối câu lệnh dài hơn 100 KB, nên tệp xuất phải được chuẩn bị lại:

```bash
npm run db -- restore sao-luu.sql --out san-sang.sql
```

1. Tạo cơ sở dữ liệu trống bằng `npx wrangler d1 create 3s-db-khoi-phuc`.
2. Nạp `san-sang.sql` vào đó bằng `d1 execute … --remote --file`.
3. Xuất ra lại, rồi so hai tệp bằng `npm run db -- compare <tệp gốc> <tệp vừa xuất>`. Chỉ đi tiếp khi báo `OK`.
4. Đổi `database_id` trong `wrangler.toml` sang cơ sở dữ liệu mới, rồi `npm run deploy`.

`worker/migrations/0001_ops.down.sql` xóa **mọi** dữ liệu Vận hành thật. Chỉ chạy khi đã có bản sao và không còn cần dữ liệu đó.
