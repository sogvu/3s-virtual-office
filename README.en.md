<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark-en.webp">
    <img src="docs/images/hero-light-en.webp" alt="3S Virtual Office: a 3D office where 300 characters show up for work" width="100%">
  </picture>
</h1>

<p align="center">
  A miniature company that runs in your browser.<br>
  Watch every employee at work in a 20-floor tower, then hand out tasks and approve the results with <b>3S Work</b>, the task manager that comes with it.<br>
  Plain JavaScript and Three.js, with no build step.
</p>

<p align="center">
  <a href="https://sogvu.github.io/3s-virtual-office/"><img src="docs/images/try-office-en.webp" alt="Try the 3D office" height="48"></a>
  &nbsp;
  <a href="https://sogvu.github.io/3s-virtual-office/du-an.html"><img src="docs/images/try-work-en.webp" alt="Try 3S Work" height="48"></a>
</p>

<p align="center"><sub>Opens in your browser, with nothing to install and no sign-in. It uses sample data that stays on your computer.</sub></p>

<p align="center">
  <a href="#preview">Preview</a> ·
  <a href="#3s-work">3S Work</a> ·
  <a href="#run-it-locally">Run locally</a> ·
  <a href="#deploy">Deploy</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="README.md">Tiếng Việt</a>
</p>

<p align="center">
  <a href="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml"><img alt="Automated checks" src="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2f7f86"></a>
  <img alt="Three.js r128" src="https://img.shields.io/badge/three.js-r128-22344e">
  <img alt="Cloudflare Workers and D1" src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f08a3c">
</p>

## Preview

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/demo-still.webp">
    <img src="docs/images/demo.webp" alt="Animation: the city, the stadium, staff at work, the music corner, the café and the plaza at Lunar New Year" width="100%">
  </picture>
  <br>
  <sub>Recorded in the app itself, with the buttons hidden.</sub>
</p>

### 3D office

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/office-room.webp" alt="The Gaming department at their computers"><br><b>26 departments, 300 characters</b><br>Every floor has its own space, with meeting rooms, cafés and lifts.</td>
    <td width="50%" valign="top"><img src="docs/images/office-people.webp" alt="A smiling employee raising a hand at a desk"><br><b>Characters with life</b><br>Anyone with a task in 3S Work sits down and does it; only people without one walk about. They breathe, blink, type and step around each other.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/office-screen.webp" alt="A monitor showing channel analytics"><br><b>Look at anyone's screen</b><br>Each department uses apps that fit its job: editing, design, analytics, chat.</td>
    <td valign="top"><img src="docs/images/office-corner.webp" alt="Three employees playing drums, guitar and keyboard"><br><b>38 themed corners</b><br>Instruments, film sets, robots, an arcade. Click a corner's name to send staff there.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/office-street.webp" alt="A character by the fountain, with a minimap"><br><b>Street mode</b><br>Walk or drive around the city, talk to people and run errands.</td>
    <td valign="top"><img src="docs/images/office-tet.webp" alt="The plaza decorated with lanterns at night"><br><b>Seasonal decorations</b><br>Christmas and Tết switch on by date. Day, dusk, night and rain included.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/office-stadium.webp" alt="The stadium from above, with 3S GROUP spelled out in the red stands"><br><b>A stadium to scale</b><br>Built from the real measurements of Old Trafford: a 105 × 68 m pitch and four stands. You can walk onto the grass.</td>
    <td valign="top"><img src="docs/images/office-agent.webp" alt="The AI agent's report with four requirements met and a list of assignments"><br><b>AI agents that check their work</b><br>Give a goal in plain Vietnamese. The agents pick people, work out dates and costs, then check every requirement.</td>
  </tr>
</table>

### 3S Work

The task manager that comes with the 3D office: hand out projects, follow each step, then review and approve the results on a computer or a phone.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/work-dark.webp"><img src="docs/images/work-light.webp" alt="The 3S Work project gallery on a computer, next to a phone showing a video deliverable" width="100%"></picture>

<table>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tile-steps-dark.webp"><img src="docs/images/tile-steps-light.webp" alt="Project page with finished steps and the current one" width="100%"></picture><br><b>Complete workflows</b><br>Assign, start, submit, approve or send back, then sign off. Seven templates included.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tile-kanban-dark.webp"><img src="docs/images/tile-kanban-light.webp" alt="Kanban board with status columns" width="100%"></picture><br><b>Several ways to look</b><br>Kanban, list, deadlines and workload, all from the same data.</td>
  </tr>
  <tr>
    <td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tile-outputs-dark.webp"><img src="docs/images/tile-outputs-light.webp" alt="Gallery of deliverables with cover pictures" width="100%"></picture><br><b>Deliverables in one place</b><br>Scripts, videos, thumbnails and reports from every project.</td>
    <td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/tile-reports-dark.webp"><img src="docs/images/tile-reports-light.webp" alt="Performance report by team" width="100%"></picture><br><b>Performance reports</b><br>On-time rate, review time, team comparison and Excel export.</td>
  </tr>
</table>

#### Watch videos in place

Paste a YouTube, Google Drive, TikTok or Vimeo link into a deliverable and watch it inside 3S Work, without opening another page. The player only loads when you press it.

### Real operation

Put it on your own server and the whole company can use it for real work.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/phones-dark.webp"><img src="docs/images/phones-light.webp" alt="Three phone screens: notices on the lock screen, the Today page, and a video waiting for approval" width="100%"></picture>

<p align="center"><sub>The pictures show sample data. The lock screen is an illustration using the app's real notice texts.</sub></p>

- **One account per person**, signed in with a fingerprint, face or device PIN. There are no passwords.
- **The server checks every command.** People see only their own part, and nobody approves their own work.
- **Notices on phones and computers** for new tasks, work waiting for approval and work sent back. Free, with no outside service.
- **Invite a whole department at once** with private links or printed cards with QR codes.

See the [guide to real operation](docs/van-hanh-that.md) (in Vietnamese).

<details>
<summary><b>What else is included?</b></summary>

- **Publishing calendar:** see a week of videos for every YouTube channel, drag a card to change its day, and spot videos at risk of being late.
- **Many things in one go:** paste a list from Excel to create a batch of projects, tick several tasks to change who does them or when they are due, and see how to share out work when somebody is overloaded.
- **Staff directory:** edit people one by one or paste a whole list from Excel. New names show up in the 3D office.
- **Internal chat** for the company, teams and projects.
- **MCP server** with 9 tools, so AI assistants can read tasks and post messages. For real work they can only read.
- **Zalo bot** that sends a daily work summary and tells you when a video has been approved.
- **Your company's YouTube channels**, one press away in 3S Work and in the 3D office.
- **Practice space** to try assigning, submitting and approving without affecting anyone.

</details>

## Run it locally

You need [Node.js](https://nodejs.org) 22.19 or newer.

```bash
git clone https://github.com/sogvu/3s-virtual-office.git
cd 3s-virtual-office
npm install
cp .dev.vars.example .dev.vars
npm run db:local
npm run dev
```

Open the address printed by the last command, usually `http://localhost:8787`. The 3D office is at `/` and 3S Work is at `/du-an.html`.

When 3S Work asks for a company code, choose **Dùng dữ liệu riêng máy này** ("use this computer's own data") to try it right away. To try shared data, enter the `WORK_KEY` value from `.dev.vars`. To try real operation, switch modes at the bottom left (**Vận hành thật**) and create the administrator with the `OPS_SETUP_KEY` value.

**Good things to try first**

| To | Do this |
|---|---|
| Visit a floor | Click its number in the left column |
| See what someone is doing | Click the person, then choose **Xem màn hình** ("view screen") |
| Send people to have fun | Click the name of a themed corner |
| Go for a walk | Click **Dạo phố**, move with `W` `A` `S` `D`, press `E` to get in a car and `Esc` to leave |

> [!TIP]
> Only want to look around? Open the [live demo](https://sogvu.github.io/3s-virtual-office/). You can also run `npm run pack -- dist` and put the `dist/` folder on any static web host. Real operation, shared data, MCP and the Zalo bot need the Worker, so they are off in both cases.

## Deploy

The project runs on the Cloudflare Workers free plan.

1. Sign in and create a database:
   ```bash
   npx wrangler login
   npx wrangler d1 create 3s-db
   ```
2. Copy the `database_id` it prints into [`wrangler.toml`](wrangler.toml).
3. Create the tables, then publish:
   ```bash
   npm run db:remote
   npm run deploy
   ```
4. Set the setup key, a random string of at least 16 characters:
   ```bash
   npx wrangler secret put OPS_SETUP_KEY
   ```
5. Open 3S Work, switch to **Vận hành thật** ("real operation"), create the first administrator with that key, then [invite everyone](docs/van-hanh-that.md#mời-một-phòng).

Upgrading from 1.0? Follow [the upgrade steps](docs/co-so-du-lieu.md#nâng-cấp-từ-bản-10); there is no need to start over.

<details>
<summary><b>Secrets</b></summary>

| Secret | Required | Used for |
|---|---|---|
| `OPS_SETUP_KEY` | For real operation | Creates the first administrator. Delete it afterwards |
| `WORK_KEY` | For the shared simulation | One code for the whole company to watch the simulation |
| `ZALO_BOT_TOKEN` | No | Token of your Zalo bot |
| `ZALO_ADMIN_KEY` | No | Admin password for the Zalo panel, at least 8 characters |

</details>

## Architecture

```mermaid
flowchart LR
  subgraph B[Browser]
    O[3D office<br>index.html]
    K[3S Work<br>du-an.html]
    C[work-core.js<br>work engine]
    O --- C
    K --- C
  end
  subgraph W[Cloudflare Worker]
    R["/api/ops<br>real operation"]
    A["/api/work<br>shared simulation"]
    M["/api/mcp<br>tools for AI"]
    Z["/api/zalo<br>Zalo bot"]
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
<summary><b>Folder structure</b></summary>

```text
public/            The website, no build step
  index.html         3D office and staff simulation
  office-iso.js      Characters, plants, city props
  office-arena.js    The stadium
  office-brain.js    How the AI agents reason
  office-decor.js    38 themed corners, Christmas and Tết decorations
  office-screens.js  Apps shown on the monitors
  du-an.html         3S Work interface
  work-core.js       Company structure, workflow templates, simulation
  work-rules.js      Rules for assigning and approving, shared with the server
  work-ops.js        Sends commands and receives changes in real operation
  work-ui.js         3S Work pages
  sw.js              Works offline, shows notices
worker/            API, MCP server, Zalo bot, database schema
test/  scripts/    Automated checks
docs/              Documentation and pictures
```

</details>

## Before you use it

- **The data is sample data.** Staff names, projects, revenue and reports are there for illustration.
- **AI agents reason with code inside the page.** They read the 3S Work data to pick people and work out dates and costs. Prices and view forecasts are sample figures. The code only calls the real Claude when the page is opened inside claude.ai.
- **Keep real data in real operation only.** In the shared simulation, anyone with the company code can pick any role, including the chairman. Read [SECURITY.md](SECURITY.md) first.
- **Not yet tried on real phones.** Sign-in and notices have been tested in Chrome on a Mac.
- **The interface is in Vietnamese only.**

## Documentation

Most guides are in Vietnamese.

| Guide | What it covers |
|---|---|
| [Real operation](docs/van-hanh-that.md) | First setup, roles, inviting people, notices, limits |
| [Database](docs/co-so-du-lieu.md) | Upgrading, backups, going back |
| [Changelog](CHANGELOG.md) | What is new in each version |
| [Architecture and customizing](docs/architecture.md) | Data sync, API, connecting over MCP, adapting it to your company |
| [Zalo bot](docs/zalo-bot.md) | Creating the bot, connecting it, commands |
| [Security](SECURITY.md) | Current limits, how to report a vulnerability |
| [Contributing](CONTRIBUTING.md) | Reporting bugs, sending changes, conventions |
| [Credits](CREDITS.md) | Photographers, libraries, fonts |

## Contributing and license

Bug reports, ideas and pull requests are welcome. Please run `npm run check` and `npm test` before sending changes.

The source code is released under the [MIT License](LICENSE). Project cover photos and the 3S name and logo have their own terms, see [CREDITS.md](CREDITS.md).
