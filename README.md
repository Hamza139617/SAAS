# Relayboard

A responsive onboarding demo for freelancers and small agencies. The hero preview and dashboard share two fictional projects. State lives in the current tab and resets on reload. Fonts, icons, and JavaScript are bundled locally.

## Run locally

Use Node.js 22.12 or later and npm. This build was tested with Node.js 24.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. On Windows, use `npm.cmd` if PowerShell blocks the npm script.

## Try the workflow

1. Open **Try the interactive demo**. Northline Studio starts with two of three required requests complete.
2. Select **Client view**, open **Review sitemap**, then choose **Approve**. Both dashboards show **Ready for kickoff**.
3. Check **Activity history**. Switch to **Agency view**, open a completed request under **Requests**, then choose **Reopen request**.
4. Reset and try **Request changes**. Add a note, switch to **Agency view**, edit the sitemap, and send the revision back to the client.
5. Select the project name to open Forma Goods. Complete the brief, review the photo submission, and approve the scope. Each project keeps its own history.

The demo uses simulated files. Use fictional details for the brief and notes. No backend, accounts, invitations, remote storage, reminders, or live billing are configured. Solo and Studio pricing is illustrative.

## Build and verify

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite uses the current production build in `dist/` and starts a temporary server on port 4174. Install Chromium once per Playwright version. To inspect the production build manually, run `npm run preview`. For hosting, serve the contents of `dist/` at the site root over HTTP or HTTPS.

## Implementation

- `src/projects.js` defines the sample data, request transitions, owners, and kickoff readiness.
- `src/main.js` renders both boards, handles dialogs, and updates navigation and pricing.
- `src/art.js` samples the five silhouettes, coordinates the GSAP ScrollTrigger sequence, and draws static artwork for reduced motion or unavailable WebGL.
- `src/cloud.js` loads Three.js on demand and renders a single reusable point cloud. Rendering pauses offscreen.
- `index.html` and `src/style.css` contain the page structure, Tailwind utilities, and the responsive visual system.
