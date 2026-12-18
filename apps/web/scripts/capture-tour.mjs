/* global process, console */
// Captures the product tour screenshots from a running app with the demo data loaded.
//   pnpm --filter @pipeline/db demo:tour /tmp/demo.json
//   node scripts/capture-tour.mjs http://localhost:3100 /tmp/demo.json [--mobile]
// Writes public/tour/<key>.jpg; with --mobile, phone-sized shots (390px wide, the first 1.6 screens) to
// public/tour/m/<key>.jpg, which the tour serves below lg. Admin pages live on their own host: set ADMIN_BASE
// (e.g. http://admin.localhost:3100) when the app runs with ADMIN_HOST. Then refresh the landing preview (page-weight budget):
//   cwebp -q 72 -resize 1200 0 public/tour/owner-dashboard.jpg -o public/tour/preview.webp
// Keys must match SHOTS in src/app/tour/shots.ts.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [base, fixture, flag] = process.argv.slice(2);
const mobile = flag === '--mobile';
const size = mobile ? { width: 390, height: 640 } : { width: 1440, height: 900 };
if (!base || !fixture) throw new Error('usage: capture-tour.mjs <base-url> <demo.json>');
const fx = JSON.parse(readFileSync(fixture, 'utf8'));
const p = `/workspace/projects/${fx.projectId}`;
const shots = [
  ['owner-dashboard', 'owner', p],
  ['owner-roadmap', 'owner', `${p}/roadmap`],
  ['owner-application', 'owner', `${p}/application`],
  ['public-project', null, `/projects/${fx.slug}`],
  ['public-explore', null, '/explore'],
  ['contributor-tasks', 'contributor', '/tasks'],
  ['contributor-profile', 'contributor', '/workspace/profile'],
  ['funder-proposal', 'funder', `/workspace/funding/${fx.proposalId}`],
  ['admin-admissions', 'admin', '/admin/admissions'],
];

const browser = await chromium.launch();
for (const [key, role, path] of shots) {
  const ctx = await browser.newContext({
    viewport: size,
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: 'reduce',
  });
  const at = role === 'admin' && process.env.ADMIN_BASE ? process.env.ADMIN_BASE : base;
  if (role) await ctx.addCookies([{ name: 'authjs.session-token', value: fx.sessions[role], url: at }]);
  const page = await ctx.newPage();
  const res = await page.goto(at + path, { waitUntil: 'networkidle' });
  if (!res?.ok()) throw new Error(`${path}: HTTP ${res?.status()}`);
  // Against `next dev`, keep its indicator out of the picture.
  await page.addStyleTag({ content: 'nextjs-portal{display:none}' });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: mobile ? `public/tour/m/${key}.jpg` : `public/tour/${key}.jpg`,
    type: 'jpeg',
    quality: mobile ? 70 : 80,
  });
  console.log(`✓ ${key}`);
  await ctx.close();
}
await browser.close();
