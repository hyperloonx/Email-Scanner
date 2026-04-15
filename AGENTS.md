# AGENTS.md

## Cursor Cloud specific instructions

### Repository State

This is the **Email-Scanner** repository. As of 2026-04-15, the repo is in a pre-development/greenfield state — it contains only a `README.md` placeholder. There is no application code, no dependencies, no build system, and no tests.

### Environment

- The Cloud Agent VM runs Ubuntu (linux 6.1.x).
- Node.js, Python, and common dev tools are available via the system or version managers (nvm is pre-installed).
- No language runtime or package manager has been chosen for this project yet.

### Development Setup

Since there is no application code yet, there is nothing to install, build, lint, test, or run. Future agents should check for newly added `package.json`, `requirements.txt`, `pyproject.toml`, or similar dependency files and install accordingly.

### Key Notes

- The branch `copilot/build-ai-email-scanner-app` exists but contains no code changes over `main`.
- When application code is added, update this section with specific build/run/test/lint commands.
