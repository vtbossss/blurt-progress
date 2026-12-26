# Blurt progress bar

A small bar above the message box in Claude Code. It shows how far
[Blurt](https://github.com/vtbossss/blurt) is, and updates by itself when a step is ticked in
the plan.

- It counts the steps in phases 0 to 5, which are the hackathon demo.
- It shows the phase we are in and the next step. **Show phases** opens a bar for each phase.
- It reads `docs/plans/backend.md` or `docs/plans/frontend.md` in the folder you have open, every
  3 seconds. In a project without that file, it shows nothing.
- It only reads the plan. It changes nothing and sends nothing anywhere.

## Install

In a terminal, for the frontend plan:

```bash
claude plugin install blurt-progress --marketplace vtbossss/blurt-progress --config side=frontend
```

For the backend plan:

```bash
claude plugin install blurt-progress --marketplace vtbossss/blurt-progress --config side=backend
```

Then start a new Claude Code session in your Blurt folder.

## Remove

```bash
claude plugin uninstall blurt-progress@my-mods
```
