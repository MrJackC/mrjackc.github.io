# Frontend Development Guidelines

> Best practices for frontend development in this project.

---

## Overview

This project is a Fuwari-derived Astro personal showcase and blog. Start with the implemented contracts below; the older layer templates remain pending until their specific topics need expansion.

## Pre-Development Checklist

Read [Personal Site Contracts](./personal-site.md) before changing UI, content, configuration or deployment. Inspect the owning source files before extending behavior.

## Quality Check

Run `npx --yes pnpm@9.14.4 check`, `lint`, `test`, and `build`. Review the browser workflows and repository-base acceptance cases in [Personal Site Contracts](./personal-site.md).

---

## Guidelines Index

| Guide | Description | Status |
|-------|-------------|--------|
| [Personal Site Contracts](./personal-site.md) | Actual app ownership, content/config/hosting contracts and validation | Implemented |
| [Directory Structure](./directory-structure.md) | Module organization and file layout | To fill |
| [Component Guidelines](./component-guidelines.md) | Component patterns, props, composition | To fill |
| [Hook Guidelines](./hook-guidelines.md) | Custom hooks, data fetching patterns | To fill |
| [State Management](./state-management.md) | Local state, global state, server state | To fill |
| [Quality Guidelines](./quality-guidelines.md) | Code standards, forbidden patterns | To fill |
| [Type Safety](./type-safety.md) | Type patterns, validation | To fill |

---

## How to Fill These Guidelines

For each guideline file:

1. Document your project's **actual conventions** (not ideals)
2. Include **code examples** from your codebase
3. List **forbidden patterns** and why
4. Add **common mistakes** your team has made

The goal is to help AI assistants and new team members understand how YOUR project works.

---

**Language**: All documentation should be written in **English**.
