---
description: Commit staged changes, push to the current branch, and open a pull request
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git commit:*), Bash(git push:*), Bash(git branch:*), Bash(gh pr create:*)
---

Commit all staged changes, push to the current branch, and open a pull request.

Follow these steps in order:

1. Run `git status` to show what will be committed.
2. Run `git diff --staged` to review the staged changes.
3. Write a commit message in Conventional Commits format (e.g. `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `test: ...`, `chore: ...`) based on what was staged.
4. Run `git commit -m "<message>"` with that message.
5. Run `git push origin <current-branch>` using the current branch name (from `git branch --show-current`).
6. Run `gh pr create --fill` to open a pull request using the commit message as the PR title and body.

Only commit what is already staged — do not stage additional files. If nothing is staged, stop and say so instead of committing.
