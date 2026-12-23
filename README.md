<p align="center">
  <img src="docs/images/tower.jpg" alt="Toàn cảnh 3S Tower và thành phố 3D" width="100%">
</p>

<h1 align="center">3S Virtual Office</h1>

<p align="center">
  Văn phòng ảo 3D với 300 nhân vật sống động, đi kèm ứng dụng quản lý công việc bằng tiếng Việt.<br>
  Chạy ngay trong trình duyệt, không cần bước build.
</p>

<p align="center">
  <a href="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml"><img alt="Check" src="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Giấy phép MIT" src="https://img.shields.io/badge/license-MIT-2f7f86"></a>
  <img alt="Three.js r128" src="https://img.shields.io/badge/three.js-r128-22344e">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f08a3c">
  <img alt="Vanilla JavaScript" src="https://img.shields.io/badge/JavaScript-không%20cần%20build-e2b04a">
</p>

<p align="center"><b>Tiếng Việt</b> · <a href="README.en.md">English</a></p>

---

## Dự án gồm hai phần

| | Văn phòng 3D | 3S Work |
|---|---|---|
| **Là gì** | Tòa nhà 20 tầng giữa một thành phố nhỏ, có 300 nhân viên làm việc, họp và nghỉ giải lao | Ứng dụng quản lý dự án và công việc |
| **Mở ở** | `/` | `/du-an.html` |
| **Liên kết** | Bảng công việc trong phòng hiện số liệu của 3S Work | Đổi tên nhân viên ở đây thì tên trong văn phòng 3D đổi theo |

## Tính năng

### Văn phòng 3D

<table>
  <tr>
    <td width="50%"><img src="docs/images/characters.jpg" alt="Nhân viên ngồi làm việc"></td>
    <td width="50%"><img src="docs/images/floor.jpg" alt="Một tầng văn phòng"></td>
  </tr>
  <tr>
    <td><b>Nhân vật mềm mại.</b> Thở, chớp mắt, gõ phím, nói chuyện bằng tay và biết né nhau khi đi.</td>
    <td><b>19 tầng văn phòng.</b> 26 phòng ban, phòng họp, quán cà phê, thang máy.</td>
  </tr>
  <tr>
    <td><img src="docs/images/corner.jpg" alt="Góc bản tin"></td>
    <td><img src="docs/images/screen.jpg" alt="Xem màn hình máy tính của nhân viên"></td>
  </tr>
  <tr>
    <td><b>38 góc trải nghiệm.</b> Phim trường, phòng thu âm, robot, khu game. Bấm vào tên góc để gọi nhân viên ra dùng.</td>
    <td><b>Xem màn hình từng người.</b> Mỗi phòng ban dùng ứng dụng hợp với nghề của mình.</td>
  </tr>
  <tr>
    <td><img src="docs/images/walk.jpg" alt="Chế độ dạo phố"></td>
    <td><img src="docs/images/tet.jpg" alt="Trang trí Tết ban đêm"></td>
  </tr>
  <tr>
    <td><b>Dạo phố.</b> Đi bộ, lái xe, trò chuyện và nhận nhiệm vụ.</td>
    <td><b>Lễ hội theo ngày.</b> Noel và Tết tự bật. Có ngày, đêm, hoàng hôn, mưa.</td>
  </tr>
</table>

Đồ họa ở chế độ **Tự động** sẽ tự giảm khi máy yếu, để hình vẫn mượt.

### 3S Work

<table>
  <tr>
    <td width="50%"><img src="docs/images/work-overview.jpg" alt="Trang tổng quan"></td>
    <td width="50%"><img src="docs/images/work-kanban.jpg" alt="Kanban công việc"></td>
  </tr>
  <tr>
    <td><img src="docs/images/work-project.jpg" alt="Chi tiết dự án"></td>
    <td><img src="docs/images/work-people.jpg" alt="Danh bạ nhân sự"></td>
  </tr>
</table>

- **Quy trình đủ bước:** giao việc, làm, nộp, duyệt hoặc trả về sửa, rồi nghiệm thu. Có sẵn 7 mẫu quy trình.
- **Nhiều cách xem:** Kanban, danh sách, hạn chót, khối lượng việc, sơ đồ tổ chức, báo cáo.
- **Danh bạ nhân sự:** sửa tên và chức vụ từng người, hoặc dán cả danh sách từ Excel.
- **Chat nội bộ** theo công ty, nhóm và dự án.
- **Máy chủ MCP** với 8 công cụ để trợ lý AI đọc công việc và gửi tin nhắn.
- **Bot Zalo** gửi tóm tắt mỗi ngày ([hướng dẫn](docs/zalo-bot.md)).

## Chạy thử trên máy

Cần [Node.js](https://nodejs.org) 22.19 trở lên.

```bash
git clone https://github.com/sogvu/3s-virtual-office.git
cd 3s-virtual-office
npm install
cp .dev.vars.example .dev.vars
npm run db:local
npm run dev
```

Mở địa chỉ mà lệnh cuối in ra, thường là `http://localhost:8787`.

Khi 3S Work hỏi mã công ty, bạn có thể:

- chọn **Dùng dữ liệu riêng máy này** để dùng thử ngay, dữ liệu chỉ nằm trong trình duyệt;
- hoặc nhập giá trị `WORK_KEY` trong `.dev.vars` để thử dữ liệu dùng chung.

> [!TIP]
> Chỉ muốn xem giao diện? Bạn có thể đưa thư mục `public/` lên bất kỳ máy chủ web tĩnh nào. Khi đó chat chung, MCP và bot Zalo sẽ không hoạt động.

## Đưa lên mạng

Dự án chạy được trên gói miễn phí của Cloudflare Workers.

1. Đăng nhập và tạo cơ sở dữ liệu:
   ```bash
   npx wrangler login
   npx wrangler d1 create 3s-db
   ```
2. Chép `database_id` vừa nhận vào [`wrangler.toml`](wrangler.toml).
3. Tạo bảng dữ liệu, rồi đưa trang lên:
   ```bash
   npm run db:remote
   npm run deploy
   ```
4. Đặt mã công ty. Hãy dùng một chuỗi ngẫu nhiên dài:
   ```bash
   npx wrangler secret put WORK_KEY
   ```

| Biến bí mật | Bắt buộc | Dùng để |
|---|---|---|
| `WORK_KEY` | Khi dùng dữ liệu chung | Mã công ty cho 3S Work, chat và MCP |
| `ZALO_BOT_TOKEN` | Không | Token của bot Zalo |
| `ZALO_ADMIN_KEY` | Không | Mật khẩu quản trị bảng Zalo, ít nhất 8 ký tự |

## Kiến trúc

```mermaid
flowchart LR
  subgraph B[Trình duyệt]
    O[Văn phòng 3D<br>index.html]
    K[3S Work<br>du-an.html]
    C[work-core.js<br>bộ máy công việc]
    O --- C
    K --- C
  end
  subgraph W[Cloudflare Worker]
    A["/api/work<br>dữ liệu chung, chat"]
    M["/api/mcp<br>công cụ cho AI"]
    Z["/api/zalo<br>bot Zalo"]
  end
  D[(D1)]
  B <--> A
  A --- D
  M --- D
  Z --- D
```

```text
public/            Trang web, không cần build
  index.html         Văn phòng 3D và bộ mô phỏng nhân viên
  office-iso.js      Nhân vật, cây cối, đồ vật thành phố
  office-decor.js    38 góc trải nghiệm, trang trí Noel và Tết
  office-screens.js  Ứng dụng trên màn hình máy tính
  du-an.html         Giao diện 3S Work
  work-core.js       Sơ đồ công ty, quy trình, phân quyền
  work-ui.js         Các trang của 3S Work
worker/            API, máy chủ MCP, bot Zalo, cấu trúc cơ sở dữ liệu
test/  scripts/    Kiểm tra tự động
docs/              Tài liệu và ảnh
```

Chi tiết về cách đồng bộ dữ liệu và cách sửa cho công ty của bạn: [docs/architecture.md](docs/architecture.md).

## Cần biết trước khi dùng

- **Dữ liệu là mẫu.** Tên nhân viên, dự án, doanh thu và báo cáo có sẵn đều dùng để minh họa.
- **AI Agent chạy ở chế độ mô phỏng.** Kế hoạch và kết quả là nội dung mẫu. Mã chỉ gọi Claude thật khi trang được mở bên trong claude.ai.
- **Chưa có đăng nhập riêng cho từng người.** Ai có mã công ty đều chọn được mọi vai trò, kể cả Chủ tịch. Hãy đọc [SECURITY.md](SECURITY.md) trước khi dùng với dữ liệu thật.
- **Giao diện chỉ có tiếng Việt.**

## Đóng góp

Báo lỗi, góp ý và pull request đều được chào đón. Xem [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
npm run check
npm test
```

## Giấy phép

Mã nguồn phát hành theo [giấy phép MIT](LICENSE). Ảnh bìa, tên và logo 3S có điều khoản riêng, xem [CREDITS.md](CREDITS.md).
