# Aldrin John Dapetilla: portfolio

Source of [aldrin-hire-now.vercel.app](https://aldrin-hire-now.vercel.app). A small Node script builds plain HTML pages from one file of facts.

## Change something

1. Edit `data/profile.public.json`: jobs, projects, skills, questions and contact details.
2. Run `npm run build`. The finished site appears in `site/dist`.
3. Run `npm run serve` and open http://localhost:8080 to look at it.

The build needs Node 20 or later and no other packages. Vercel runs the same build, using `vercel.json`.

## Folders

- `site/build.js` and `site/src`: page templates, styles, script, fonts and images
- `resumes`: the public resume offered for download
- `scripts/test_site.js`: checks for layout, links, accessibility and the form. Run `npm install` and `npx playwright install chromium` once, start `npm run serve`, then run `npm test` in a second terminal.
- `previous-site`: the earlier version of this site, kept for reference and not published

## Keep out of this repository

This repository is public. Targeted resumes, phone-number versions and private notes stay out of it.
