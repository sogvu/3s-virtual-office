# Kiến trúc và cách tùy biến

## Hai trang, một bộ máy công việc

`work-core.js` chứa sơ đồ công ty, quy trình và luật phân quyền. Tệp này chạy ở cả ba nơi: văn phòng 3D, 3S Work và Worker. Nhờ vậy cả ba luôn hiểu dữ liệu giống nhau.

| Tệp | Vai trò |
|---|---|
| `work-core.js` | Nhân sự, mẫu quy trình, bộ máy của chế độ Mô phỏng |
| `work-rules.js` | **Một bộ luật** cho Thử quy trình và Vận hành thật: ai được làm gì, ở trạng thái nào. Trình duyệt và Worker chạy cùng tệp này |
| `work-selectors.js` | Hàng việc Hôm nay, bộ lọc, số liệu. Danh sách, báo cáo và Excel cùng lấy từ đây. Hàm `onDuty` cho văn phòng 3D biết ai đang có việc |
| `work-gen.js` | Tạo nội dung thành phẩm mẫu, chọn ảnh bìa |
| `work-store.js` | Chọn chế độ, lưu vùng Thử quy trình |
| `work-sync.js` | Mô phỏng dùng chung, qua `/api/work` |
| `work-ops.js` | Vận hành thật, qua `/api/ops` |
| `work-ui.js`, `work-flow.js`, `work-account.js` | Màn hình chung, biểu mẫu giao và duyệt, đăng nhập và tài khoản |
| `work-push.js`, `work-qr.js` | Bật thông báo trên thiết bị, vẽ mã QR |
| `office-art.js`, `office-iso.js` | Hình khối 3D: nhân vật, cây, xe, đồ vật |
| `office-arena.js` | Sân vận động: khán đài, mái, khán giả, trận đấu |
| `office-brain.js` | Phần suy luận của AI Agent: hiểu câu giao việc, chọn người, tính lịch và chi phí, đối chiếu yêu cầu. Không đụng tới giao diện nên thử được bằng `npm test` |
| `office-decor.js` | Góc trải nghiệm và trang trí lễ hội |
| `office-screens.js` | Nội dung trên màn hình máy tính |

## Mô phỏng dùng chung: đồng bộ dữ liệu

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

## Nhân vật 3D đi lại theo công việc

Mỗi giây, hàm `duty()` trong `index.html` hỏi `W3SSel.onDuty()` xem ai đang có việc: việc đang làm, việc cần sửa, bản chờ mình duyệt, việc mới chưa nhận.

- Người có việc ngồi tại bàn. Đang ở nơi khác thì `goTo()` cho quay đầu ngay trên đường.
- Người không có việc, hoặc chỉ đang chờ người khác duyệt, mới được các cảnh sinh hoạt (`EVENTS`, góc trải nghiệm) mời đi.
- AI Agent, dây chuyền sản xuất video và báo cáo tháng đặt `p.res`, nên vẫn gọi được người đang bận.

Thêm cảnh sinh hoạt mới thì chọn người bằng `free()` hoặc `freeIn()`, luật trên tự có hiệu lực.

## Vận hành thật: một lệnh đi như thế nào

1. Trình duyệt tạo mã yêu cầu, cất lệnh vào hàng chờ trên máy rồi gửi. Lệnh nói người dùng **muốn làm gì** và đang xem phiên bản nào.
2. Máy chủ xác minh phiên đăng nhập, kiểm tra quyền bằng `work-rules.js`, so phiên bản.
3. Quyết định, công việc, bước tiếp theo, nhật ký và biên nhận được ghi trong **một giao dịch**.
4. Màn hình chỉ báo đã lưu sau khi máy chủ trả lời.

Mất mạng thì lệnh gửi lại với đúng mã cũ, nên không thực hiện hai lần. Hai người cùng quyết định một bản nộp thì khóa chính của bảng `ops_decisions` chỉ cho một quyết định đứng.

Mỗi lần lưu tăng số `seq`. Trình duyệt hỏi "có gì mới sau N?" và chỉ nhận phần được xem. Khoảng hỏi đặt bằng `OPS_POLL`, tự giãn ra khi không ai thao tác hoặc trang bị che.

### Thông báo

```mermaid
sequenceDiagram
  participant W as Worker
  participant P as Google, Apple, Microsoft, Mozilla
  participant T as Thiết bị (sw.js)
  W->>P: Tín hiệu trống, có chữ ký
  P->>T: Đánh thức
  T->>W: Có gì mới? (kèm phiên đăng nhập)
  W-->>T: Đúng phần người này được xem
  T->>T: Hiện thông báo
```

Tín hiệu không có nội dung, nên dịch vụ ở giữa chỉ biết có một tín hiệu đến lúc nào. Hết phiên đăng nhập thì thiết bị chỉ báo "có thông báo mới".

### API

| Đường dẫn | Việc |
|---|---|
| `GET /api/work/ping` | Máy chủ đã đặt mã công ty chưa |
| `GET /api/work/state` | Dữ liệu chung và hành động đang chờ |
| `POST /api/work/act` | Gửi một hành động |
| `POST /api/work/snapshot` | Tải bản lưu, chỉ dành cho máy giữ đồng hồ |
| `/api/work/chat` | Chat nội bộ |
| `/api/ops/*` | Vận hành thật: đăng nhập, lệnh, thay đổi, chat, thông báo |
| `POST /api/mcp` | Máy chủ MCP |
| `POST /api/zalo/*` | Bot Zalo |

Trừ `ping`, mọi đường dẫn `/api/work` cần header `x-work-key`. `/api/ops` dùng cookie phiên đăng nhập.

## Kết nối trợ lý AI qua MCP

Thêm máy chủ MCP kiểu HTTP với địa chỉ `https://<trang của bạn>/api/mcp` và header `Authorization: Bearer <mã>`.

- `WORK_KEY` đọc Mô phỏng dùng chung, đủ 9 công cụ.
- Mã `3so_…` do quản trị tạo trong **Tài khoản** đọc Vận hành thật. Mã này chỉ đọc, có hạn dùng, giới hạn được một phòng và thu hồi được.

| Công cụ | Việc |
|---|---|
| `tong_quan` | Số việc theo trạng thái, việc trễ, dự án đang chạy |
| `tim_viec`, `chi_tiet_viec` | Tìm và xem một công việc |
| `du_an` | Danh sách hoặc chi tiết dự án |
| `khoi_luong` | Ai quá tải, ai đang rảnh |
| `lich_dang` | Lịch đăng video lên các kênh |
| `nhan_su` | Nhóm và nhân sự |
| `doc_chat`, `gui_tin_nhan` | Đọc và gửi tin trong kênh chung |

## Sửa cho công ty của bạn

| Muốn đổi | Sửa ở |
|---|---|
| Tên và chức vụ nhân viên | Trang **Danh bạ nhân sự** trong 3S Work, không cần sửa mã |
| Phòng ban | `TEAMS`, `XTEAMS` trong `work-core.js`; `DEPTS`, `XFL` trong `index.html` |
| Các bước của quy trình | `TPL` trong `work-core.js` |
| Kênh YouTube của công ty | `CHANNELS` trong `work-core.js`, cả hai trang tự đổi theo |
| Góc trải nghiệm | Danh sách `Z` trong `office-decor.js` |
| Ngày Tết những năm sau 2031 | `TET` trong `office-decor.js` |
| Tên, logo | `index.html`, `du-an.html`, `manifest.webmanifest`, `icon*` |

Sau khi sửa tệp trong `public/`, hãy tăng số phiên bản ở cả bốn nơi: `V` trong `sw.js`, `?v=` trong `index.html` và `du-an.html`, `BUILD` trong `work-core.js`. `npm run check` báo lỗi nếu các số lệch nhau.

Khi đăng, hãy dùng `npm run deploy` thay cho `wrangler deploy`. Lệnh này gom tệp vào `dist/` và ghi số phiên bản vào cuối mỗi tệp mã. Nhờ vậy trình duyệt nhận ra tệp cũ mà máy chủ còn trả trong phút đầu, và chỉ dùng bản mới khi đã đủ tệp. Tệp trong `public/` không có dòng này, nên khi sửa mã trên máy bạn không bị chặn.

## Trang chạy thử

Mỗi khi thư mục `public/` trên nhánh `main` thay đổi, [`pages.yml`](../.github/workflows/pages.yml) tự đóng gói và đăng lại [trang chạy thử](https://sogvu.github.io/3s-virtual-office/) trên GitHub Pages. Trang này không có máy chủ: 3S Work lưu trong trình duyệt của người xem, còn Vận hành thật, chat chung, MCP và bot Zalo đều tắt.

Nếu bạn fork kho này, hãy vào **Settings → Pages** và chọn nguồn **GitHub Actions** để có trang chạy thử của riêng mình.
