# Gearshift

A car-dashboard control panel for the [Claude Code CLI](https://docs.claude.com/claude-code).
A gear shifter switches Claude Code's active model by sending `/model` keystrokes into a
real PowerShell pseudo-terminal, and a tachometer visualizes live token/context usage read
straight from Claude Code's own session transcripts.

## Prerequisites

- **Node.js 20+** (a recent LTS is fine).
- **Claude Code CLI** installed and available on your `PATH` (the app runs `claude` inside
  its embedded terminal — see [Troubleshooting](#troubleshooting) if that fails to launch).
- Windows. Gearshift spawns `powershell.exe` directly and packages an NSIS installer; it is
  not currently built or tested for macOS/Linux.

## Getting started

```bash
npm install
npm run dev
```

`npm run dev` starts electron-vite in watch mode with hot reload for the renderer and
auto-restart for the main process.

## Building an installer

```bash
npm run dist
```

This runs `electron-vite build` followed by `electron-builder --win`, producing an NSIS
installer under `release/`.

## Other scripts

- `npm run build` — production build only (no installer).
- `npm run typecheck` — type-checks the main/preload and renderer projects separately
  (`tsconfig.node.json` and `tsconfig.web.json`).

## The gear shifter

Each gear sends a `/model <arg>` command (followed by Enter, after a short settle delay)
into the Claude Code CLI running in the embedded terminal:

| Gear | Model arg      | Label          |
| ---- | -------------- | -------------- |
| 1    | `haiku`        | Haiku 4.5      |
| 2    | `haiku`        | Haiku 4.5      |
| 3    | `sonnet[1m]`   | Sonnet 5 · 1M  |
| 4    | `opus`         | Opus 4.8       |
| 5    | `fable`        | Fable 5        |
| R    | `default`      | Default        |

The gear/model mapping lives in `src/shared/types.ts` (`GEARS`) — edit that array to
change what each gear does.

## The tachometer (usage data)

Gearshift polls `~/.claude/projects/**/*.jsonl` every 2.5 seconds, picks the most recently
modified transcript file, and reads:

- **Context usage** — from the *latest* assistant message with a `usage` block: input +
  cache-read + cache-creation tokens, as a percentage of the model's context window
  (1,000,000 tokens if the model name contains `[1m]`, otherwise 200,000).
- **Session totals** — summed `input_tokens`/`output_tokens` across every parsable line in
  that file.

If `~/.claude/projects` doesn't exist yet (e.g. Claude Code has never been run), the app
simply reports no usage data rather than erroring.

## Troubleshooting

**Native pty module / `npm install` fails on `node-gyp rebuild`.** Gearshift uses
`@homebridge/node-pty-prebuilt-multiarch` specifically so a prebuilt native binary is
downloaded instead of requiring Visual Studio Build Tools + Python. That only works if the
package publishes a prebuilt binary for your **exact Electron version's ABI**. At the time
this project was scaffolded, this package's newest published prebuilt binaries only covered
Electron ABIs up to Electron 29.x, so `electron` is pinned to `^29.4.6` in `package.json`
rather than the newest Electron release — bumping Electron further will likely reintroduce
the native-build requirement until the pty package publishes newer prebuilts. If you need a
newer Electron, check https://github.com/homebridge/node-pty-prebuilt-multiarch/releases for
`electron-vNNN-win32-x64` assets matching your target Electron's Node ABI before bumping.

**`claude` doesn't start automatically.** The app waits 800ms after the terminal spawns and
then types `claude` + Enter. If your shell profile is slow to load, the CLI may not exist on
`PATH` yet, or a startup banner/prompt may swallow the keystrokes — just type `claude`
manually in the embedded terminal.
