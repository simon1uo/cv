# Project Notes

## Project Summary

This is a React + TypeScript CV workspace for editing structured resume data, previewing a fixed A4 resume page, and exporting that page to PDF through a local Playwright service.

The main app owns draft state and editor interactions. The resume page is rendered from `ResumeData`, export CSS is collected from rules relevant to the resume root, and the server wraps the submitted HTML/CSS into a PDF-rendered document.

## Development Commands

Run these before handing off code changes when relevant:

```bash
npm run lint
npm run build
```

Use `npm run dev` for the full client + PDF server development flow.

## Commit Convention

Use Conventional Commits in English.

Format:

```text
<type>(optional-scope): <short imperative summary>
```

Allowed common types:

- `feat`: user-facing feature.
- `fix`: bug fix.
- `refactor`: code restructure without intended behavior change.
- `style`: CSS, visual styling, or formatting-only changes.
- `docs`: documentation-only changes.
- `test`: test-only changes.
- `chore`: tooling, dependency, build, or maintenance work.

Examples:

```text
feat: add resume section editor
fix(export): include nested media rules
refactor: extract resume page component
docs: add project initialization notes
```
