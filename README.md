# CV Workspace

A React + TypeScript resume workspace for editing, previewing, and exporting a single-page A4 CV as PDF.

## Overview

This project provides a browser-based resume editor with a live A4 preview. Resume content is stored as structured TypeScript data, edited in the UI, rendered through React components, and exported through a local Playwright-backed PDF service.

Key parts:

- `src/App.tsx`: application shell, draft state, editor UI, preview scaling, and export trigger.
- `src/ResumePage.tsx`: resume page DOM rendered from `ResumeData`.
- `src/exportStyles.ts`: collects CSS rules relevant to the export root.
- `src/pdfExport.ts`: client-side PDF export request and download handling.
- `server/previewSession.ts`: Playwright browser session and PDF generation.
- `src/resumeData.ts`: resume data model and default resume content.

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run preview
```
