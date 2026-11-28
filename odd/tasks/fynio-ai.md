# fynio-ai — cross-platform agent configuration installer

Objective: publish a public, secret-free installer that writes Fynio's speaking style, generated-file policy and model policy into `AGENTS.md` and `CLAUDE.md` on Windows, macOS and Linux. Branch: `main` (new repository). Delivery: `ask-on-risk`. Runner: `node --test` and `node bin/fynio-ai.js install --dry-run`.

## Specs

S1. Name and platforms — "vamos a crear nuestro gentle-ai le vas a llamar fynio-ai que se pueda instalar en windows mac y linux". Acceptance: package named `fynio-ai`, one codebase using Node.js standard library only, works with `node >= 18` on Windows, macOS and Linux; no OS-specific binary.

S2. Speaking style — "va  a configurr como hablas". Acceptance: generated config instructs the agent to reply in colloquial Mexican "ñero" register, direct/informal/warm, no voseo, no Argentine slang, no slurs; artifacts stay neutral by default.

S3. Scripts folder — "que guarde los scripts en el escritorio y la carpeta se llama fynio-scripts". Acceptance: generated config points to `~/Desktop/fynio-scripts` (`%USERPROFILE%\Desktop\fynio-scripts` on Windows), requires search of `indice.md` before creating anything, line-by-line Spanish comments, README/indice entries, no deletion, no secrets in code.

S4. Publication — "subelo a github sin subir nada de apikey o cualquier mamada, ya que sera publico". Acceptance: public GitHub repository `fynio/fynio-ai` with no `.env`, tokens, passwords, keys or credential files; a secret scan runs before commit and push. The user's request explicitly authorizes publishing; `gh auth status` reports the `fynio` account as active, so no separate credential question is needed.

S5. README — "crea el readme que explique bien chingon todo". Acceptance: Spanish README with outcome-first structure, quick path, platform table, what changes, model policy, security section, verification and uninstall.

S6. Model — "el modelo que debe de ejecutar es el que el usuario tenga configurado o Big Pickle". Acceptance: generated config instructs the agent to keep the user's configured runtime model; when none is configured, fallback is `big-pickle`; installer reports detected model and supports `--model`.

S7. Config targets — "tiene que configurar CLAUDE.md y el agent.md o no se como se llame". Acceptance: installer writes idempotent `<!-- fynio-ai:... -->` blocks into global `~/.config/opencode/AGENTS.md`, global `~/.claude/CLAUDE.md`, and optional project `AGENTS.md`/`CLAUDE.md`; existing content outside markers is preserved; OpenCode docs confirm these paths.

S8. Local adoption — the existing permanent rule in `~/Desktop/Scripts` must be migrated without deleting anything: copy to `~/Desktop/fynio-scripts`, update global `AGENTS.md`, bot `workspace/CLAUDE.md`, README/indice and `PROMP_SCRIPTS` to the new folder name.

## Tasks

- T1 — S1,S7: scaffold package, cross-platform path resolution, marker-based installer and dry-run. Route: inline (small, understood, one behavior). Status: done. Evidence: `install --dry-run --scope both --cwd ...` reported four targets and no file writes.
- T2 — S2,S3,S6: generated instruction blocks and model detection. Route: inline. Status: done. Evidence: `inspect` reported `Scripts: /home/fynio/Desktop/fynio-scripts`, `Modelo detectado: big-pickle`; three marker blocks verified in both global files.
- T3 — S4,S5: README, LICENSE, .gitignore, secret scan and tests. Route: inline. Status: done. Evidence: `npm test` 8/8 pass; `check-secrets .` found nothing.
- T4 — S8: copy existing Scripts to fynio-scripts, update local configs, install fynio-ai locally, verify markers. Route: inline. Status: done. Evidence: 50M copied without deletion; six path references updated; global install 2 files, second install 0 files (idempotent); `06_fynio_ai_v1/` archived with README and indice entries.
- T5 — S4: publish to GitHub as `fynio/fynio-ai` (public) using the already authenticated `fynio` account. Route: inline. Status: done. Commit: c156973, pushed to `origin/main`. Evidence: `gh repo view` reports `visibility: PUBLIC`; `npm test` 8/8; `check-secrets .` clean. Native review: high tier triggered, user chose `declined` for this candidate only.

## Log

L1: sabes que vamos a crear nuestro gentle-ai le vas a llamar fynio-ai que se pueda instalar en windows mac y linux, va  a configurr como hablas, que guarde los scripts en el escritorio y la carpeta se llama fynio-scripts, subelo a github sin subir nada de apikey o cualquier mamada, ya que sera publico, y crea el readme que explique bien chingon todo por cierto el modelo que debe de ejecutar es el que el usuario tenga configurado o Big Pickle, tiene que configurar CLAUDE.md y el agent.md o no se como se llame

L2 (2026-11-28): OpenCode docs confirm `AGENTS.md` is the project/global instruction file and `CLAUDE.md` is the Claude Code counterpart. The installer writes marker-delimited blocks into `~/.config/opencode/AGENTS.md` and `~/.claude/CLAUDE.md`, with optional project scope. It never edits the user's runtime model config: it only documents the detected model and the `big-pickle` fallback, because writing an invalid provider/model id into `opencode.json` would break the runtime.

L3 (2026-11-28): Local adoption done without deleting anything. `~/Desktop/Scripts` (50M) copied to `~/Desktop/fynio-scripts`; path references updated in the global OpenCode instructions, global Claude instructions, the WhatsApp bot's `workspace/CLAUDE.md`, and the copied README/indice/PROMP_SCRIPTS. The installer ran with global scope: 2 files updated on first run, 0 on the second. Three blocks verified in both global files. A versioned copy of the installer was archived as `06_fynio_ai_v1/` and registered in `indice.md`.

L4 (2026-11-28): Risk line for the implementation — `Risk: none`. This is a new repository: no existing public API, CLI flag, config format or shared helper is changed; the marker blocks are additive and idempotent, verified by tests and by the second install run. No data, auth or delivery code is touched.

L5 (2026-11-28): Published as `https://github.com/fynio/fynio-ai` (public) on commit `c156973`. The native risk assessment marked the candidate high because the CLI is executable; the user chose "Omitir esta vez" (`declined`) for this candidate only, so no review record was created. The reviewer switch was left unchanged. Post-push verification: 8/8 tests pass and the secret scan reports no findings.
