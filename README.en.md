# KeepToMyShelf

[Español](README.md) | **English**

A desktop app to organize your collection of **video games, movies, TV series and anime**: covers, ratings, progress, filters, collections and separate profiles. It works offline: everything stays on your computer, with no account and no internet connection.

It is the project of my Master's Thesis (TFM, _Trabajo de Fin de Máster_): a complete, published and maintained application, with its documentation, automated tests and continuous integration.

## Master's Thesis submission

| Resource              | Access                                                                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source code (public)  | [github.com/Avelinares5803/KeepToMyShelf](https://github.com/Avelinares5803/KeepToMyShelf)                                                                                                                                 |
| Published app         | [Latest version on GitHub Releases](https://github.com/Avelinares5803/KeepToMyShelf/releases/latest) (see [Deployment](#deployment))                                                                                       |
| Demo data             | [docs/tfm/KeepToMyShelf-demo.zip](docs/tfm/KeepToMyShelf-demo.zip), a backup to restore in the app (see [Access and test data](#access-and-test-data))                                                                     |
| Presentation (slides) | [Google Slides](https://docs.google.com/presentation/d/1RBJO_1QtIojgCvnDsLN5p3ROIWIYPCWCo3In9Lsqli4/edit?usp=sharing), and as a PDF in [docs/tfm/KeepToMyShelf-slides.pdf](docs/tfm/KeepToMyShelf-slides.pdf) (in Spanish) |
| Explanation video     | [youtu.be/QCBE0GSKGCE](https://youtu.be/QCBE0GSKGCE) (in Spanish)                                                                                                                                                          |
| Username and password | Not needed: the app has no login (see [Access and test data](#access-and-test-data))                                                                                                                                       |

## Features

- **Profiles:** each person gets their own library, catalogs, collections and preferences.
- **Four libraries** (video games, movies, TV series and anime) shown as a shelf of covers, at the size you choose.
- **Detailed records:** alternate titles, cover, image gallery, PDF documents (manuals, guides…), description, release dates by region, platforms, genres, series, companies, people and their roles (director, cast…), rating with half stars, status, start and end dates, hours played, seasons and episodes, format (physical or digital), favorite, tags and notes. Anime also has its release format (TV series, movie, OVA…), the seasons each entry covers, demographics, source work, animation studios, and openings and endings with their performers.
- **Editable catalogs** of platforms, genres, companies, people, tags… They start with lists in your language and never leave broken references. Duplicate values can be merged, and catalogs copied from another profile.
- **Search and filters:** search by title (ignoring case and accents), simple filters, advanced AND/OR filters, and sorting.
- **Collections** that mix games, movies, series and anime.
- **Statistics** of the whole library or of one kind: statuses, ratings, hours played, completed by year, genres and platforms. Clicking a row opens the library with those items.
- **Images handled for you:** optimized copies (WebP), optionally keeping the original, thumbnails and no duplicates.
- **Spanish and English**, light and dark theme, and backgrounds with adjustable blur and dimming.
- **Backups:** save a profile to a `.zip` and restore it as a new profile or over the open one. Scheduled backups are saved on their own.
- **Export and import:** take the data of the library out to JSON, or each kind to CSV for spreadsheets, and bring into a profile a library exported to JSON or the items of a CSV file.
- **Trash:** deleted items can be restored.

## Tech stack

| Area            | Technology (version)                                                                               | What it is used for                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Application     | [Electron](https://www.electronjs.org/) 45                                                         | Windows desktop app built with web technologies: Chromium for the interface and Node.js for the disk           |
| Language        | [TypeScript](https://www.typescriptlang.org/) 6                                                    | All the code, in strict mode                                                                                   |
| Interface       | [React](https://react.dev/) 19                                                                     | Screens and components                                                                                         |
| Database        | [SQLite](https://sqlite.org/) with [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) 13 | One local database per profile, in a single file, with no server                                               |
| Queries         | [Kysely](https://kysely.dev/) 0.29                                                                 | Typed SQL queries, mainly for search and combinable filters                                                    |
| Validation      | [zod](https://zod.dev/) 4                                                                          | Checking the data that reaches the main process and the files being imported                                   |
| Images          | [sharp](https://sharp.pixelplumbing.com/) 0.35                                                     | Converting to WebP, resizing and making thumbnails                                                             |
| Zip files       | [yazl](https://github.com/thejoshwolfe/yazl) and [yauzl](https://github.com/thejoshwolfe/yauzl) 3  | Writing and reading backups                                                                                    |
| Languages       | [i18next](https://www.i18next.com/) 27 and react-i18next 18                                        | Interface in Spanish and English, switching language instantly                                                 |
| Long lists      | [TanStack Virtual](https://tanstack.com/virtual) 3                                                 | Drawing only the visible rows of the grid, for libraries of thousands of items                                 |
| Build           | [electron-vite](https://electron-vite.org/) 6 and [Vite](https://vite.dev/) 8                      | Building the three parts of the app and reloading it when the code changes                                     |
| Tests           | [Vitest](https://vitest.dev/) 5 and [Playwright](https://playwright.dev/) 1.65                     | Unit and integration tests; end-to-end tests on the real app and a test of the installer                       |
| Code quality    | [ESLint](https://eslint.org/) 10, typescript-eslint and [Prettier](https://prettier.io/) 3         | Static analysis and consistent formatting                                                                      |
| Packaging       | [electron-builder](https://www.electron.build/) 26                                                 | Windows installer (NSIS) and portable version                                                                  |
| CI and releases | [GitHub Actions](https://github.com/features/actions) and Dependabot                               | Code checks on Windows and Linux in every PR, publishing versions (for Windows only) and updating dependencies |

The exact versions are in [package.json](package.json).

## Installation and running

### To use the app

KeepToMyShelf runs on **Windows 10 and 11** (64-bit); there is no version for macOS or Linux. Download it from the [Releases](https://github.com/Avelinares5803/KeepToMyShelf/releases/latest) page. There are two options:

| File                                   | When to choose it                                                                                                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `KeepToMyShelf-Setup-<version>.exe`    | **Recommended.** Installs the app for your user, with no administrator rights, and adds shortcuts.                                                                       |
| `KeepToMyShelf-Portable-<version>.zip` | No installation. Unzip it anywhere (a USB drive too) and open `KeepToMyShelf\KeepToMyShelf.exe`. Your data stays in the `KeepToMyShelf Data` folder, next to the `.exe`. |

**"Windows protected your PC":** the app is not digitally signed, so Windows SmartScreen may warn you. Click **More info → Run anyway**.

**Check the download (optional):** in PowerShell, `Get-FileHash .\<file>` must give the value listed in the release's `SHA256SUMS.txt`.

### To run it from the source code

Requirements: Windows 10 or 11, [Node.js](https://nodejs.org/) 24 or later and Git. Nothing needs to be compiled in C++: the native dependencies come prebuilt.

```powershell
git clone https://github.com/Avelinares5803/KeepToMyShelf.git
cd KeepToMyShelf
npm ci            # installs the exact dependencies and downloads Electron
npm run dev       # opens the app in development mode, reloading when the code changes
```

- **From the VS Code terminal**, remove the `ELECTRON_RUN_AS_NODE` variable first (`Remove-Item Env:ELECTRON_RUN_AS_NODE`); otherwise Electron starts as Node.js and opens no window.
- `npm run dev` uses the real data folder. To try things without touching it: `$env:KTMS_USER_DATA_DIR = "$env:TEMP\ktms-dev"`.
- Other commands: `npm test` (unit and integration tests), `npm run test:e2e` (end-to-end tests), `npm run lint`, `npm run typecheck` and `npm run package` (builds the installer and the portable zip in `release/`).

The full guide is in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Deployment

KeepToMyShelf is a **local desktop app, with no server and no accounts**, by design: each person's data never leaves their computer. That is why it is not deployed as a website, but **published as a download** on [GitHub Releases](https://github.com/Avelinares5803/KeepToMyShelf/releases/latest).

Each version is published by an automated process ([RELEASING.md](docs/RELEASING.md)): when a `vX.Y.Z` tag is created, a GitHub Actions workflow runs all the tests, builds the installer and the portable zip, **installs and tests the built app** (smoke test), computes the `SHA256SUMS.txt` and leaves a draft release that is reviewed and published by hand. The current version is **2.0.0**, and the changes in each version are in the [CHANGELOG.md](CHANGELOG.md).

## Access and test data

**The app has no login, users or passwords.** The first time it opens, you create a profile with any name you like; each profile is a separate library on the same computer.

**Demo data:** to try it with a library already filled in, download [docs/tfm/KeepToMyShelf-demo.zip](docs/tfm/KeepToMyShelf-demo.zip) ("Download raw file" button on GitHub). It is a backup of a "Demo" profile, in Spanish, with 27 items of the four kinds, three collections, one item in the trash and varied data to try the filters and statistics. The covers are generated images, not official artwork.

1. Open KeepToMyShelf. On the profile screen (also on the first one, before creating any), click **"Restore backup…"**.
2. Choose `KeepToMyShelf-demo.zip`. The message _Profile “Demo” restored._ appears.
3. Click the **Demo** profile to open it.

It is not an import: it is restored as a new profile and does not change any other profile. To remove it, delete the "Demo" profile.

## Project structure

```text
KeepToMyShelf/
├── src/
│   ├── core/              Pure business rules (dates, text, filters, import…), with no Electron or Node.js
│   ├── shared/            IPC contract between the interface and the main process, its zod schemas and shared types
│   ├── main/              Electron main process (Node.js): the only part that touches the disk
│   │   ├── application/   Services: profiles, items, catalogs, collections, media, backups, statistics…
│   │   ├── infrastructure/ SQLite and its migrations, files, images, zip backups, data paths
│   │   └── ipc/           Thin handlers: they validate the input and call a service
│   ├── preload/           Minimal bridge between the interface and the main process (window.api)
│   └── renderer/          React interface
│       ├── features/      One folder per area: library, item records, catalogs, collections, statistics…
│       ├── components/    Shared components (dialogs, pickers…)
│       └── i18n/          Translations (es.json and en.json)
├── tests/
│   ├── unit/              Unit tests (Vitest)
│   ├── integration/       Services and real databases in temporary folders (Vitest)
│   ├── e2e/               The real app, driven like a user would (Playwright)
│   └── smoke/             Test of the installer and of the portable version
├── docs/                  Architecture, development, testing, Git workflow, releasing, roadmap, ADRs and specification
├── scripts/               Portable packaging, icon and smoke test
├── build/                 App icon
└── .github/               CI and release workflows, Dependabot and release template
```

The layers, the startup and the communication between processes are explained in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quality and tests

- **Automated tests:** more than 1,300 unit and integration tests and more than 150 end-to-end tests on the real app. Each database migration has its test with data from the previous version.
- **Continuous integration:** every pull request runs formatting, static analysis, type checks, tests and the build on Windows and Linux, plus the end-to-end tests and packaging on Windows. `main` is protected and only accepts changes with everything green. The Linux checks make sure the code does not come to depend on Windows by accident, but **the app is only published and tested on Windows**.
- The testing strategy is in [docs/TESTING.md](docs/TESTING.md).

## Your data

| Version   | Where the data is                                     |
| --------- | ----------------------------------------------------- |
| Installed | `%APPDATA%\KeepToMyShelf` (paste it in File Explorer) |
| Portable  | `KeepToMyShelf Data`, next to `KeepToMyShelf.exe`     |

- **The files you add are copied** into that folder. Your originals are never modified, moved or deleted.
- **Backups:** in **Settings → Backups**, "Create backup…" saves the open profile to a `.zip`. Keep it somewhere else (another disk, the cloud…). To restore it, use "Restore backup…" on the profile screen (as a new profile) or "Restore backup over this profile…" in Settings.
- **Scheduled backups:** in **Settings → Backups**, each profile chooses never, every day, every week (by default) or every month. The app saves one in the background when you open the profile, if one is due and something has changed, and keeps the last 10 of each profile. They include the images and documents, so they can take up a lot of space, and they are deleted with the profile.
- **Export:** **Settings → Export** saves the data of the library to a JSON file (with the trash) or the items of one kind to a CSV file (without it). It does not include images, documents or settings, so it does not replace a backup.
- **Import:** in **Settings → Import**, "Import from JSON…" adds to the open profile a library exported from it or from another profile. It first shows what it will add and asks for confirmation. It only adds what is missing: items and collections that already exist are not changed. "Import from CSV…" adds the items of the chosen kind from a CSV file with the columns of the export (only "Title" is required). Errors are listed by row and column; rows whose title already exists are shown, and left out by default. A CSV file of movies or series can be imported as anime (without the "Seasons" column of series), to move to anime what was saved as a series. Files exported from version 2.0 cannot be imported into version 1.x.
- **Automatic backups:** the app saves one before deleting a profile, restoring over one or importing into one (it keeps the last 10). It also backs up each database before updating its format.
- **Uninstalling never deletes your data.** To remove it too, delete the folder above after uninstalling.

## Updating

- **Installed:** download and run the installer of the new version. Your data is kept.
- **Portable:** unzip the new version and move the `KeepToMyShelf Data` folder from the old one into it, next to the new `.exe`.

A new version may update the format of your data the first time it opens it, after saving a backup copy of each database. **An older version cannot open data that a newer one has updated**, so do not go back to an older version without a backup made with it.

## Problems

- **The portable version says it cannot write to its folder:** move it to a folder you can write to, such as Documents or a USB drive (not `Program Files`).
- **Something else:** open an [issue](https://github.com/Avelinares5803/KeepToMyShelf/issues) describing what you did and what happened.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the app is organized and why.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): setup, scripts, conventions and how to build the installer.
- [docs/TESTING.md](docs/TESTING.md): testing strategy.
- [docs/GIT-WORKFLOW.md](docs/GIT-WORKFLOW.md) and [docs/RELEASING.md](docs/RELEASING.md): branches, pull requests and releases.
- [CHANGELOG.md](CHANGELOG.md): changes in each version.
- The project plan ([docs/ROADMAP.md](docs/ROADMAP.md)), the architecture decision records ([docs/adr/](docs/adr/)), the original specification ([docs/SPECIFICATION.md](docs/SPECIFICATION.md)) and [CLAUDE.md](CLAUDE.md) are written in Spanish.

## AI-assisted development

The project has been developed with the help of [Claude Code](https://claude.com/claude-code), an AI coding assistant by Anthropic. The project owner wrote the specification, decides the scope and design of each delivery, approves the plan before it is implemented, and reviews and merges every pull request. The assistant proposes the plans, implements the code, tests and documentation, and runs the checks.

The way of working is written in [CLAUDE.md](CLAUDE.md) (in Spanish): an approved plan before each task, one branch and one PR per delivery, mandatory checks before every push, and decisions recorded in the [ROADMAP](docs/ROADMAP.md) and the [ADRs](docs/adr/). Commits made with the assistant say so with a `Co-Authored-By` line.

## License

[MIT](LICENSE)
