# Kiến trúc và cách tùy biến

## Hai trang, một bộ máy công việc

`work-core.js` chứa sơ đồ công ty, quy trình và luật phân quyền. Tệp này chạy ở cả ba nơi: văn phòng 3D, 3S Work và Worker. Nhờ vậy cả ba luôn hiểu dữ liệu giống nhau.

| Tệp | Vai trò |
|---|---|
| `work-core.js` | Nhân sự, mẫu quy trình, việc, phân quyền |
| `work-gen.js` | Tạo nội dung thành phẩm mẫu, chọn ảnh bìa |
| `work-sync.js` | Đồng bộ với `/api/work` |
| `work-ui.js` | Giao diện 3S Work |
| `office-art.js`, `office-iso.js` | Hình khối 3D: nhân vật, cây, xe, đồ vật |
| `office-decor.js` | Góc trải nghiệm và trang trí lễ hội |
| `office-screens.js` | Nội dung trên màn hình máy tính |

## Đồng bộ dữ liệu

Gói miễn phí của Cloudflare chỉ cho khoảng 10 ms CPU mỗi yêu cầu, nên Worker không xử lý toàn bộ dữ liệu công ty. Phần đó do một trình duyệt đảm nhận.

```mermaid
sequenceDiagram
  participant A as Trình duyệt A (giữ đồng hồ)
  participant W as Worker + D1
  participant B as Trình duyệt B
  A->>W: Xin giữ đồng hồ (45 giây, tự gia hạn)
  B->>W: Gửi hành động, ví dụ "nộp việc"
  W->>W: Kiểm tra quyền, xếp hàng
  A->>W: Lấy hành động đang chờ
  A->>A: Ghép vào dữ liệu chung
  A->>W: Tải bản lưu mới lên
  B->>W: Lấy bản mới nhất
```

- Nếu trình duyệt A đóng, trình duyệt khác tự nhận việc sau tối đa 45 giây.
- Khi không có máy chủ hoặc mã công ty, 3S Work chuyển sang lưu trong trình duyệt.

### API

| Đường dẫn | Việc |
|---|---|
| `GET /api/work/ping` | Máy chủ đã đặt mã công ty chưa |
| `GET /api/work/state` | Dữ liệu chung và hành động đang chờ |
| `POST /api/work/act` | Gửi một hành động |
| `POST /api/work/snapshot` | Tải bản lưu, chỉ dành cho máy giữ đồng hồ |
| `/api/work/chat` | Chat nội bộ |
| `POST /api/mcp` | Máy chủ MCP |
| `POST /api/zalo/*` | Bot Zalo |

Trừ `ping`, mọi đường dẫn `/api/work` cần header `x-work-key`.

## Kết nối trợ lý AI qua MCP

Thêm máy chủ MCP kiểu HTTP với địa chỉ `https://<trang của bạn>/api/mcp` và header `Authorization: Bearer <WORK_KEY>`.

| Công cụ | Việc |
|---|---|
| `tong_quan` | Số việc theo trạng thái, việc trễ, dự án đang chạy |
| `tim_viec`, `chi_tiet_viec` | Tìm và xem một công việc |
| `du_an` | Danh sách hoặc chi tiết dự án |
| `khoi_luong` | Ai quá tải, ai đang rảnh |
| `nhan_su` | Nhóm và nhân sự |
| `doc_chat`, `gui_tin_nhan` | Đọc và gửi tin trong kênh chung |

## Sửa cho công ty của bạn

| Muốn đổi | Sửa ở |
|---|---|
| Tên và chức vụ nhân viên | Trang **Danh bạ nhân sự** trong 3S Work, không cần sửa mã |
| Phòng ban | `TEAMS`, `XTEAMS` trong `work-core.js`; `DEPTS`, `XFL` trong `index.html` |
| Các bước của quy trình | `TPL` trong `work-core.js` |
| Góc trải nghiệm | Danh sách `Z` trong `office-decor.js` |
| Ngày Tết những năm sau 2031 | `TET` trong `office-decor.js` |
| Tên, logo | `index.html`, `du-an.html`, `manifest.webmanifest`, `icon*` |

Sau khi sửa tệp trong `public/`, hãy tăng số phiên bản `V` trong `sw.js` để trình duyệt của người dùng tải bản mới.

## Trang chạy thử

Mỗi khi thư mục `public/` trên nhánh `main` thay đổi, [`pages.yml`](../.github/workflows/pages.yml) tự đăng lại [trang chạy thử](https://sogvu.github.io/3s-virtual-office/) trên GitHub Pages. Trang này không có máy chủ: 3S Work lưu trong trình duyệt của người xem, còn chat chung, MCP và bot Zalo đều tắt.

Nếu bạn fork kho này, hãy vào **Settings → Pages** và chọn nguồn **GitHub Actions** để có trang chạy thử của riêng mình.
