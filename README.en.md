<p align="center">
  <img src="docs/images/tower.jpg" alt="3S Tower and the 3D city" width="100%">
</p>

<h1 align="center">3S Virtual Office</h1>

<p align="center">
  A living 3D office with 300 animated staff, paired with a Vietnamese work-management app.<br>
  Runs in the browser with no build step.
</p>

<p align="center">
  <a href="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml"><img alt="Check" src="https://github.com/sogvu/3s-virtual-office/actions/workflows/check.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2f7f86"></a>
  <img alt="Three.js r128" src="https://img.shields.io/badge/three.js-r128-22344e">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f08a3c">
  <img alt="Vanilla JavaScript" src="https://img.shields.io/badge/JavaScript-no%20build%20step-e2b04a">
</p>

<p align="center"><a href="README.md">Tiếng Việt</a> · <b>English</b></p>

---

## Two apps, one company

| | 3D office | 3S Work |
|---|---|---|
| **What it is** | A 20-floor tower in a small city, where 300 staff work, meet and take breaks | A project and task manager |
| **Open at** | `/` | `/du-an.html` |
| **How they connect** | Boards in each room show numbers from 3S Work | Renaming someone here renames them in the 3D office |

## Features

### 3D office

<table>
  <tr>
    <td width="50%"><img src="docs/images/characters.jpg" alt="Staff at their desks"></td>
    <td width="50%"><img src="docs/images/floor.jpg" alt="An office floor"></td>
  </tr>
  <tr>
    <td><b>Soft, lively characters.</b> They breathe, blink, type, talk with their hands and step around each other.</td>
    <td><b>19 office floors.</b> 26 departments, meeting rooms, cafés and lifts.</td>
  </tr>
  <tr>
    <td><img src="docs/images/corner.jpg" alt="News desk corner"></td>
    <td><img src="docs/images/screen.jpg" alt="Looking at a staff member's screen"></td>
  </tr>
  <tr>
    <td><b>38 themed corners.</b> Film sets, a recording booth, robots, an arcade. Click a corner's name to send staff there.</td>
    <td><b>Look at anyone's screen.</b> Each department uses apps that fit its job.</td>
  </tr>
  <tr>
    <td><img src="docs/images/walk.jpg" alt="Street mode"></td>
    <td><img src="docs/images/tet.jpg" alt="Lunar New Year decorations at night"></td>
  </tr>
  <tr>
    <td><b>Street mode.</b> Walk, drive, talk to people and run errands.</td>
    <td><b>Seasonal decorations.</b> Christmas and Tết switch on by date. Day, night, dusk and rain included.</td>
  </tr>
</table>

In **Auto** mode the graphics step down by themselves on slower machines to keep motion smooth.

### 3S Work

<table>
  <tr>
    <td width="50%"><img src="docs/images/work-overview.jpg" alt="Overview page"></td>
    <td width="50%"><img src="docs/images/work-kanban.jpg" alt="Kanban board"></td>
  </tr>
  <tr>
    <td><img src="docs/images/work-project.jpg" alt="Project page"></td>
    <td><img src="docs/images/work-people.jpg" alt="Staff directory"></td>
  </tr>
</table>

- **Complete workflows:** assign, start, submit, approve or send back, then sign off. Seven templates are included.
- **Several views:** Kanban, list, deadlines, workload, org chart and reports.
- **Staff directory:** edit names and titles one by one, or paste a whole list from Excel.
- **Internal chat** for the company, teams and projects.
- **MCP server** with 8 tools, so AI assistants can read tasks and post messages.
- **Zalo bot** that sends a daily summary ([guide, in Vietnamese](docs/zalo-bot.md)).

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

Open the address printed by the last command, usually `http://localhost:8787`.

When 3S Work asks for a company code, either:

- choose **Dùng dữ liệu riêng máy này** ("use this computer's own data") to try it right away with data kept in your browser; or
- enter the `WORK_KEY` value from `.dev.vars` to try shared data.

> [!TIP]
> Only want to look around? The `public/` folder works on any static web host. Shared chat, MCP and the Zalo bot need the Worker.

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

More on data sync and on adapting it to your own company: [docs/architecture.md](docs/architecture.md) (in Vietnamese).

## Before you use it

- **The data is sample data.** Staff names, projects, revenue and reports are there for illustration.
- **AI agents run in simulation.** Their plans and results are sample text. The code only calls the real Claude when the page is opened inside claude.ai.
- **There are no personal accounts yet.** Anyone with the company code can pick any role, including the chairman. Read [SECURITY.md](SECURITY.md) before using it with real data.
- **The interface is in Vietnamese only.**

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
npm run check
npm test
```

## License

The source code is released under the [MIT License](LICENSE). Cover photos and the 3S name and logo have their own terms, see [CREDITS.md](CREDITS.md).
