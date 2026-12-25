<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
    <img src="docs/images/hero-light.webp" alt="3S Virtual Office: văn phòng ảo 3D, nơi 300 nhân vật đi làm mỗi ngày" width="100%">
  </picture>
</h1>

<p align="center">
  Một công ty thu nhỏ chạy ngay trong trình duyệt.<br>
  Xem từng nhân viên làm việc trong tòa nhà 20 tầng, rồi giao việc và duyệt thành phẩm bằng <b>3S Work</b> đi kèm.<br>
  Viết bằng JavaScript thuần và Three.js, không cần bước build.
</p>

<p align="center">
  <a href="https://sogvu.github.io/3s-virtual-office/"><img src="docs/images/try-office.webp" alt="Dùng thử văn phòng 3D" height="48"></a>
  &nbsp;
  <a href="https://sogvu.github.io/3s-virtual-office/du-an.html"><img src="docs/images/try-work.webp" alt="Dùng thử 3S Work" height="48"></a>
</p>

<p align="center"><sub>Mở ngay trong trình duyệt, không cần cài đặt hay đăng nhập. Dữ liệu là mẫu và chỉ lưu trên máy bạn.</sub></p>

<p align="center">
  <a href="#xem-trước">Xem trước</a> ·
  <a href="#3s-work">3S Work</a> ·
  <a href="#chạy-thử-trên-máy">Chạy thử</a> ·
  <a href="#đưa-lên-mạng">Đưa lên mạng</a> ·
  <a href="#tài-liệu">Tài liệu</a> ·
  <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml"><img alt="Kiểm tra tự động" src="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Giấy phép MIT" src="https://img.shields.io/badge/license-MIT-2f7f86"></a>
  <img alt="Three.js r128" src="https://img.shields.io/badge/three.js-r128-22344e">
  <img alt="Cloudflare Workers và D1" src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f08a3c">
</p>

## Xem trước

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/demo-still.webp">
    <img src="docs/images/demo.webp" alt="Ảnh động: thành phố, sân vận động, nhân viên làm việc, góc nhạc cụ, quán cà phê và sân trước ngày Tết" width="100%">
  </picture>
  <br>
  <sub>Quay từ chính ứng dụng, đã ẩn các nút bấm.</sub>
</p>

### Văn phòng 3D

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/office-room.webp" alt="Phòng Gaming với nhân viên ngồi trước máy tính"><br><b>26 phòng ban, 300 nhân vật</b><br>Mỗi tầng một không gian riêng, có phòng họp, quán cà phê và thang máy.</td>
    <td width="50%" valign="top"><img src="docs/images/office-people.webp" alt="Nhân viên mỉm cười, giơ tay ở bàn làm việc"><br><b>Nhân vật có hồn</b><br>Ai có việc trong 3S Work thì ngồi làm đúng việc đó, ai rảnh mới đi lại. Biết thở, chớp mắt, gõ phím và né nhau khi đi.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/office-screen.webp" alt="Màn hình máy tính hiện số liệu kênh"><br><b>Xem màn hình từng người</b><br>Mỗi phòng ban dùng ứng dụng hợp với nghề: dựng phim, thiết kế, số liệu, chat.</td>
    <td valign="top"><img src="docs/images/office-corner.webp" alt="Ba nhân viên chơi trống và đàn"><br><b>38 góc trải nghiệm</b><br>Nhạc cụ, phim trường, robot, khu game. Bấm tên góc để gọi nhân viên ra dùng.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/office-street.webp" alt="Nhân vật đứng cạnh đài phun nước, có bản đồ nhỏ"><br><b>Dạo phố</b><br>Đi bộ hoặc lái xe quanh thành phố, trò chuyện và nhận nhiệm vụ.</td>
    <td valign="top"><img src="docs/images/office-tet.webp" alt="Sân trước trang trí Tết với đèn lồng ban đêm"><br><b>Lễ hội theo ngày</b><br>Noel và Tết tự bật đúng dịp. Có ngày, hoàng hôn, đêm và mưa.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/office-stadium.webp" alt="Sân vận động nhìn từ trên cao, khán đài đỏ có chữ 3S GROUP"><br><b>Sân vận động đúng tỷ lệ</b><br>Dựng theo kích thước thật của sân Old Trafford: mặt cỏ 105 × 68 m, bốn khán đài. Ra sân dạo được.</td>
    <td valign="top"><img src="docs/images/office-agent.webp" alt="Báo cáo của AI Agent, bốn yêu cầu đều đạt và bảng phân công"><br><b>AI Agent tự kiểm tra kết quả</b><br>Giao mục tiêu bằng câu thường. Agent chọn người, tính lịch và chi phí, rồi đối chiếu từng yêu cầu.</td>
  </tr>
</table>

### 3S Work

Ứng dụng quản lý công việc đi cùng văn phòng 3D: giao dự án, theo dõi từng bước, xem và duyệt thành phẩm trên máy tính hoặc điện thoại.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/work-dark.webp"><img src="docs/images/work-light.webp" alt="Danh mục dự án của 3S Work trên máy tính, cạnh điện thoại đang mở một bản dựng video" width="100%"></picture>

<table>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tile-steps-dark.webp"><img src="docs/images/tile-steps-light.webp" alt="Trang dự án với các bước đã xong và bước đang làm" width="100%"></picture><br><b>Quy trình đủ bước</b><br>Giao, làm, nộp, duyệt hoặc trả về sửa, rồi nghiệm thu. Có sẵn 7 mẫu.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tile-kanban-dark.webp"><img src="docs/images/tile-kanban-light.webp" alt="Bảng Kanban với các cột trạng thái" width="100%"></picture><br><b>Nhiều cách xem</b><br>Kanban, danh sách, hạn chót và khối lượng, cùng một dữ liệu.</td>
  </tr>
  <tr>
    <td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tile-outputs-dark.webp"><img src="docs/images/tile-outputs-light.webp" alt="Thư viện thành phẩm có ảnh bìa" width="100%"></picture><br><b>Thư viện thành phẩm</b><br>Kịch bản, video, thumbnail và báo cáo của mọi dự án ở một chỗ.</td>
    <td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tile-reports-dark.webp"><img src="docs/images/tile-reports-light.webp" alt="Báo cáo hiệu suất theo nhóm" width="100%"></picture><br><b>Báo cáo hiệu suất</b><br>Tỷ lệ đúng hạn, thời gian duyệt, so sánh các nhóm và xuất ra Excel.</td>
  </tr>
</table>

#### Xem video ngay tại chỗ

Dán liên kết YouTube, Google Drive, TikTok hoặc Vimeo vào thành phẩm là xem được ngay trong 3S Work, không phải mở trang khác. Trình phát chỉ tải khi bạn bấm.

### Vận hành thật

Đưa lên máy chủ của bạn là cả công ty dùng được cho công việc thật.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/phones-dark.webp"><img src="docs/images/phones-light.webp" alt="Ba màn hình điện thoại: thông báo trên màn hình khóa, trang Hôm nay, và bản dựng video đang chờ duyệt" width="100%"></picture>

<p align="center"><sub>Dữ liệu trong ảnh là mẫu. Màn hình khóa là hình minh họa với nội dung thông báo thật của ứng dụng.</sub></p>

- **Mỗi người một tài khoản**, đăng nhập bằng vân tay, khuôn mặt hoặc mã PIN của máy. Không có mật khẩu.
- **Máy chủ kiểm tra từng lệnh.** Ai chỉ thấy phần của người đó. Không ai tự duyệt bài của mình.
- **Báo về điện thoại và máy tính** khi có việc mới, bản chờ duyệt hoặc việc bị trả lại. Miễn phí, không cần dịch vụ ngoài.
- **Mời cả phòng một lần** bằng liên kết riêng hoặc phiếu in có mã QR.

Xem [hướng dẫn Vận hành thật](docs/van-hanh-that.md).

<details>
<summary><b>Còn có gì nữa?</b></summary>

- **Lịch đăng kênh:** xem cả tuần video của từng kênh YouTube, kéo thẻ để đổi ngày, biết sớm video nào có nguy cơ trễ.
- **Làm nhiều việc một lượt:** dán danh sách từ Excel để giao cả loạt dự án, chọn nhiều việc để đổi người làm hoặc hạn, xem gợi ý chia lại việc khi có người quá tải.
- **Danh bạ nhân sự:** sửa từng người hoặc dán cả danh sách từ Excel. Tên mới hiện luôn trong văn phòng 3D.
- **Chat nội bộ** theo công ty, nhóm và dự án.
- **Máy chủ MCP** với 9 công cụ, để trợ lý AI đọc công việc và gửi tin nhắn. Với công việc thật, trợ lý chỉ được đọc.
- **Bot Zalo** gửi tóm tắt công việc mỗi ngày và báo khi có video được duyệt xong.
- **Kênh YouTube của công ty** mở được ngay từ 3S Work và văn phòng 3D.
- **Thử quy trình:** chế độ tập giao, nộp, duyệt mà không ảnh hưởng ai.

</details>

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

Mở địa chỉ mà lệnh cuối in ra, thường là `http://localhost:8787`. Văn phòng 3D nằm ở `/`, còn 3S Work ở `/du-an.html`.

Khi 3S Work hỏi mã công ty, chọn **Dùng dữ liệu riêng máy này** để dùng thử ngay. Muốn thử dữ liệu dùng chung thì nhập giá trị `WORK_KEY` trong `.dev.vars`. Muốn thử Vận hành thật thì đổi chế độ ở góc dưới bên trái, rồi tạo người quản trị bằng giá trị `OPS_SETUP_KEY`.

**Vài thứ nên thử đầu tiên**

| Bạn muốn | Hãy làm |
|---|---|
| Vào một tầng | Bấm số tầng ở cột bên trái |
| Xem ai đó đang làm gì | Bấm vào nhân viên, rồi chọn **Xem màn hình** |
| Gọi mọi người ra chơi | Bấm vào tên một góc trải nghiệm |
| Đi dạo | Bấm **Dạo phố**, dùng `W` `A` `S` `D` để đi, `E` để lên xe, `Esc` để thoát |

> [!TIP]
> Chỉ muốn xem giao diện? Hãy mở [trang chạy thử](https://sogvu.github.io/3s-virtual-office/). Bạn cũng có thể chạy `npm run pack -- dist` rồi đưa thư mục `dist/` lên bất kỳ máy chủ web tĩnh nào. Ở cả hai cách này, Vận hành thật, dữ liệu chung, MCP và bot Zalo không hoạt động.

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
4. Đặt mã thiết lập, một chuỗi ngẫu nhiên từ 16 ký tự:
   ```bash
   npx wrangler secret put OPS_SETUP_KEY
   ```
5. Mở 3S Work, đổi sang **Vận hành thật**, tạo người quản trị đầu tiên bằng mã đó rồi [mời mọi người](docs/van-hanh-that.md#mời-một-phòng).

Đang dùng bản 1.0? Hãy làm theo [cách nâng cấp](docs/co-so-du-lieu.md#nâng-cấp-từ-bản-10), không cần tạo lại từ đầu.

<details>
<summary><b>Các biến bí mật</b></summary>

| Biến bí mật | Bắt buộc | Dùng để |
|---|---|---|
| `OPS_SETUP_KEY` | Khi dùng Vận hành thật | Tạo người quản trị đầu tiên. Xóa sau khi dùng xong |
| `WORK_KEY` | Khi dùng Mô phỏng dùng chung | Một mã chung cho cả công ty xem bản mô phỏng |
| `ZALO_BOT_TOKEN` | Không | Token của bot Zalo |
| `ZALO_ADMIN_KEY` | Không | Mật khẩu quản trị bảng Zalo, ít nhất 8 ký tự |

</details>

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
    R["/api/ops<br>Vận hành thật"]
    A["/api/work<br>mô phỏng dùng chung"]
    M["/api/mcp<br>công cụ cho AI"]
    Z["/api/zalo<br>bot Zalo"]
  end
  D[(D1)]
  B <--> R
  B <--> A
  R --- D
  A --- D
  M --- D
  Z --- D
```

<details>
<summary><b>Cấu trúc thư mục</b></summary>

```text
public/            Trang web, không cần build
  index.html         Văn phòng 3D và bộ mô phỏng nhân viên
  office-iso.js      Nhân vật, cây cối, đồ vật thành phố
  office-arena.js    Sân vận động
  office-brain.js    Phần suy luận của AI Agent
  office-decor.js    38 góc trải nghiệm, trang trí Noel và Tết
  office-screens.js  Ứng dụng trên màn hình máy tính
  du-an.html         Giao diện 3S Work
  work-core.js       Sơ đồ công ty, quy trình mẫu, mô phỏng
  work-rules.js      Luật giao, nộp, duyệt. Máy chủ dùng chung tệp này
  work-ops.js        Gửi lệnh và nhận thay đổi của Vận hành thật
  work-ui.js         Các trang của 3S Work
  sw.js              Mở khi mất mạng, hiện thông báo
worker/            API, máy chủ MCP, bot Zalo, cấu trúc cơ sở dữ liệu
test/  scripts/    Kiểm tra tự động
docs/              Tài liệu và ảnh
```

</details>

## Cần biết trước khi dùng

- **Dữ liệu là mẫu.** Tên nhân viên, dự án, doanh thu và báo cáo có sẵn đều dùng để minh họa.
- **AI Agent suy luận bằng mã trong trang.** Agent đọc số liệu của 3S Work để chọn người, tính lịch và chi phí. Đơn giá và dự báo lượt xem là số mẫu. Mã chỉ gọi Claude thật khi trang được mở bên trong claude.ai.
- **Dữ liệu thật chỉ để ở Vận hành thật.** Ở Mô phỏng dùng chung, ai có mã công ty đều chọn được mọi vai trò, kể cả Chủ tịch. Hãy đọc [SECURITY.md](SECURITY.md) trước.
- **Chưa thử trên điện thoại thật.** Đăng nhập và thông báo mới thử bằng Chrome trên máy Mac.
- **Giao diện chỉ có tiếng Việt.**

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [Vận hành thật](docs/van-hanh-that.md) | Bật lần đầu, vai trò, mời người, thông báo, giới hạn |
| [Cơ sở dữ liệu](docs/co-so-du-lieu.md) | Nâng cấp từ bản cũ, sao lưu, quay lại |
| [Thay đổi](CHANGELOG.md) | Có gì mới trong từng bản |
| [Kiến trúc và tùy biến](docs/architecture.md) | Cách đồng bộ dữ liệu, API, kết nối MCP, sửa cho công ty của bạn |
| [Bot Zalo](docs/zalo-bot.md) | Tạo bot, kết nối, các lệnh |
| [Bảo mật](SECURITY.md) | Giới hạn hiện tại, cách báo lỗ hổng |
| [Đóng góp](CONTRIBUTING.md) | Báo lỗi, gửi thay đổi, quy ước |
| [Ghi công](CREDITS.md) | Tác giả ảnh, thư viện, phông chữ |

## Đóng góp và giấy phép

Báo lỗi, góp ý và pull request đều được chào đón. Trước khi gửi, hãy chạy `npm run check` và `npm test`.

Mã nguồn phát hành theo [giấy phép MIT](LICENSE). Ảnh bìa dự án, tên và logo 3S có điều khoản riêng, xem [CREDITS.md](CREDITS.md).
