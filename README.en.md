<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark-en.webp">
    <img src="docs/images/hero-light-en.webp" alt="3S Virtual Office: a 3D office where 300 characters show up for work" width="100%">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml"><img alt="Automated checks" src="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2f7f86"></a>
  <img alt="Three.js r128" src="https://img.shields.io/badge/three.js-r128-22344e">
  <img alt="Cloudflare Workers and D1" src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f08a3c">
</p>

<p align="center">
  <a href="#preview">Preview</a> ·
  <a href="#run-it-locally">Run locally</a> ·
  <a href="#deploy">Deploy</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="README.md">Tiếng Việt</a>
</p>

**3S Virtual Office** is a miniature company that runs in your browser. Watch every employee at work in a 20-floor tower, and manage what they do with **3S Work**, the task manager that comes with it. It is written in plain JavaScript and Three.js, with no build step.

<p align="center">
  <a href="https://sogvu.github.io/3s-virtual-office/"><img src="docs/images/try-office-en.webp" alt="Try the 3D office" height="48"></a>
  &nbsp;
  <a href="https://sogvu.github.io/3s-virtual-office/du-an.html"><img src="docs/images/try-work-en.webp" alt="Try 3S Work" height="48"></a>
</p>

<p align="center"><sub>Opens in your browser, with nothing to install and no sign-in. It uses sample data that stays on your computer.</sub></p>

## Preview

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/demo-still.webp">
    <img src="docs/images/demo.webp" alt="Animation: the city, staff at work, the music corner, the café and the plaza at Lunar New Year" width="100%">
  </picture>
  <br>
  <sub>Recorded in the app itself, with the buttons hidden.</sub>
</p>

### 3D office

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/office-room.webp" alt="The Gaming department at their computers"><br><b>26 departments, 300 characters</b><br>Every floor has its own space, with meeting rooms, cafés and lifts.</td>
    <td width="50%" valign="top"><img src="docs/images/office-people.webp" alt="A smiling employee raising a hand at a desk"><br><b>Characters with life</b><br>They breathe, blink, type, talk with their hands and step around each other.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/office-screen.webp" alt="A monitor showing channel analytics"><br><b>Look at anyone's screen</b><br>Each department uses apps that fit its job: editing, design, analytics, chat.</td>
    <td valign="top"><img src="docs/images/office-corner.webp" alt="Three employees playing drums, guitar and keyboard"><br><b>38 themed corners</b><br>Instruments, film sets, robots, an arcade. Click a corner's name to send staff there.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/office-street.webp" alt="A character by the fountain, with a minimap"><br><b>Street mode</b><br>Walk or drive around the city, talk to people and run errands.</td>
    <td valign="top"><img src="docs/images/office-tet.webp" alt="The plaza decorated with lanterns at night"><br><b>Seasonal decorations</b><br>Christmas and Tết switch on by date. Day, dusk, night and rain included.</td>
  </tr>
</table>

### 3S Work

<img src="docs/images/work-overview.webp" alt="3S Work overview page" width="100%">

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/work-kanban.webp" alt="Kanban board with five status columns"><br><b>Kanban, list, deadlines, workload</b><br>One set of data, several ways to see it.</td>
    <td width="50%" valign="top"><img src="docs/images/work-project.webp" alt="Project page showing workflow steps"><br><b>Complete workflows</b><br>Assign, start, submit, approve or send back, then sign off. Seven templates included.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/work-projects.webp" alt="Project gallery with cover photos"><br><b>Project gallery</b><br>Progress, owner and health score for every project.</td>
    <td valign="top"><img src="docs/images/work-reports.webp" alt="Performance report by team"><br><b>Performance reports</b><br>Compare teams and export to Excel.</td>
  </tr>
</table>

Also included:

- **Staff directory:** edit people one by one or paste a whole list from Excel. New names show up in the 3D office.
- **Internal chat** for the company, teams and projects.
- **MCP server** with 8 tools, so AI assistants can read tasks and post messages.
- **Zalo bot** that sends a daily work summary.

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

When 3S Work asks for a company code, choose **Dùng dữ liệu riêng máy này** ("use this computer's own data") to try it right away. To try shared data, enter the `WORK_KEY` value from `.dev.vars`.

**Good things to try first**

| To | Do this |
|---|---|
| Visit a floor | Click its number in the left column |
| See what someone is doing | Click the person, then choose **Xem màn hình** ("view screen") |
| Send people to have fun | Click the name of a themed corner |
| Go for a walk | Click **Dạo phố**, move with `W` `A` `S` `D`, press `E` to get in a car and `Esc` to leave |

> [!TIP]
> Only want to look around? Open the [live demo](https://sogvu.github.io/3s-virtual-office/). The `public/` folder also works on any static web host. Shared data, MCP and the Zalo bot need the Worker, so they are off in both cases.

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
4. Set the company code. Use a long random string:
   ```bash
   npx wrangler secret put WORK_KEY
   ```

| Secret | Required | Used for |
|---|---|---|
| `WORK_KEY` | For shared data | Company code for 3S Work, chat and MCP |
| `ZALO_BOT_TOKEN` | No | Token of your Zalo bot |
| `ZALO_ADMIN_KEY` | No | Admin password for the Zalo panel, at least 8 characters |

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
    A["/api/work<br>shared data, chat"]
    M["/api/mcp<br>tools for AI"]
    Z["/api/zalo<br>Zalo bot"]
  end
  D[(D1)]
  B <--> A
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
  office-decor.js    38 themed corners, Christmas and Tết decorations
  office-screens.js  Apps shown on the monitors
  du-an.html         3S Work interface
  work-core.js       Company structure, workflows, permissions
  work-ui.js         3S Work pages
worker/            API, MCP server, Zalo bot, database schema
test/  scripts/    Automated checks
docs/              Documentation and pictures
```

</details>

## Before you use it

- **The data is sample data.** Staff names, projects, revenue and reports are there for illustration.
- **AI agents run in simulation.** Their plans and results are sample text. The code only calls the real Claude when the page is opened inside claude.ai.
- **There are no personal accounts yet.** Anyone with the company code can pick any role, including the chairman. Read [SECURITY.md](SECURITY.md) before using it with real data.
- **The interface is in Vietnamese only.**

## Documentation

Most guides are in Vietnamese.

| Guide | What it covers |
|---|---|
| [Architecture and customizing](docs/architecture.md) | Data sync, API, connecting over MCP, adapting it to your company |
| [Zalo bot](docs/zalo-bot.md) | Creating the bot, connecting it, commands |
| [Security](SECURITY.md) | Current limits, how to report a vulnerability |
| [Contributing](CONTRIBUTING.md) | Reporting bugs, sending changes, conventions |
| [Credits](CREDITS.md) | Photographers, libraries, fonts |

## Contributing and license

Bug reports, ideas and pull requests are welcome. Please run `npm run check` and `npm test` before sending changes.

The source code is released under the [MIT License](LICENSE). Project cover photos and the 3S name and logo have their own terms, see [CREDITS.md](CREDITS.md).
