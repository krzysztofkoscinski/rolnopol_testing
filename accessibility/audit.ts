import { exec } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { type BrowserContext, chromium } from '@playwright/test';
import { env } from '../src/config/env.ts';
import { buildUser } from '../src/test-data/factories/user.factory.ts';

/**
 * Accessibility audit of the main pages with Lighthouse. Prints a text report and saves it, together
 * with the full HTML reports, to `accessibility-report/`. It reports problems but sets no minimum score.
 *
 * Node.js runs this file directly, without a build, so imports need file extensions and cannot use path aliases.
 */

// Not a project dependency: npx downloads it only for this audit
const LIGHTHOUSE = 'lighthouse@13.8.0';
const REPORT_DIR = 'accessibility-report';
const DEBUGGING_PORT = 9333;
const MAX_LISTED_SELECTORS = 5;

const PUBLIC_PAGES = ['/', '/login.html', '/register.html', '/docs.html'];
const USER_PAGES = [
  '/profile.html',
  '/staff-fields-main.html',
  '/staff-fields-assign.html',
  '/financial.html',
  '/marketplace.html',
];

interface LighthouseReport {
  finalDisplayedUrl: string;
  runtimeError?: { message: string };
  categories: { accessibility: { score: number | null } };
  audits: Record<
    string,
    { id: string; title: string; score: number | null; details?: { items?: { node?: { selector: string } }[] } }
  >;
}

const run = promisify(exec);

/** Creates a user with one field, staff member and animal group, and logs the browser in. */
async function logInAsNewUser(context: BrowserContext): Promise<void> {
  const user = buildUser();
  const post = async (path: string, data: object, token?: string) => {
    const response = await context.request.post(new URL(path, env.API_URL).toString(), {
      data,
      headers: token ? { token } : {},
    });
    if (!response.ok()) {
      throw new Error(`POST /${path} returned HTTP ${response.status()}: ${await response.text()}`);
    }
    return (await response.json()) as { data: { token: string } };
  };

  const { token } = (await post('register', user)).data;
  await post('fields', { name: 'North Meadow', area: 10 }, token);
  await post('staff', { name: 'Anna', surname: 'Nowak', age: 30 }, token);
  await post('animals', { type: 'cow', amount: 5 }, token);

  await context.clearCookies();
  const page = await context.newPage();
  await page.goto(`${env.BASE_URL}/login.html`);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForURL('**/profile.html');
  await page.close();
}

async function audit(path: string): Promise<LighthouseReport> {
  const name = path.replace(/^\/|\.html$/g, '') || 'home';
  const output = `${REPORT_DIR}/${name}`;
  await run(
    [
      `npx --yes ${LIGHTHOUSE} ${env.BASE_URL}${path}`,
      `--port=${DEBUGGING_PORT} --preset=desktop --only-categories=accessibility`,
      // Keeps the user logged in
      '--disable-storage-reset',
      `--output=json --output=html --output-path=${output} --quiet`,
    ].join(' '),
  );

  const report = JSON.parse(await readFile(`${output}.report.json`, 'utf8')) as LighthouseReport;
  if (report.runtimeError) {
    throw new Error(`Lighthouse could not audit ${path}: ${report.runtimeError.message}`);
  }
  const auditedPath = new URL(report.finalDisplayedUrl).pathname;
  if (auditedPath !== path) {
    throw new Error(`Expected to audit ${path}, but the app redirected to ${auditedPath}`);
  }
  return report;
}

/** Lists each selector once, with the number of elements it matches. */
function listElements(selectors: string[]): string[] {
  const counts = new Map<string, number>();
  for (const selector of selectors) {
    counts.set(selector, (counts.get(selector) ?? 0) + 1);
  }
  const lines = [...counts].map(([selector, count]) => `      ${selector}${count > 1 ? ` (x${count})` : ''}`);
  const hidden = lines.length - MAX_LISTED_SELECTORS;
  return hidden > 0 ? [...lines.slice(0, MAX_LISTED_SELECTORS), `      … and ${hidden} more`] : lines;
}

function describe(path: string, { categories, audits }: LighthouseReport): string {
  const pageScore = Math.round((categories.accessibility.score ?? 0) * 100);
  const problems = Object.values(audits).flatMap(({ id, title, score, details }) => {
    const items = details?.items ?? [];
    if (score !== 0 || items.length === 0) {
      return [];
    }
    const selectors = items.map(({ node }) => node?.selector ?? '(whole page)');
    return [`  - ${title} [${id}], elements: ${items.length}`, ...listElements(selectors)];
  });
  return [
    `${String(pageScore).padStart(3)}/100  ${path}`,
    ...(problems.length > 0 ? problems : ['  No problems found']),
  ].join('\n');
}

await mkdir(REPORT_DIR, { recursive: true });
// A persistent context is the browser's default one, so Lighthouse shares its cookies
const context = await chromium.launchPersistentContext('', {
  args: [`--remote-debugging-port=${DEBUGGING_PORT}`],
  extraHTTPHeaders: {
    'X-Synthetic-Test': 'true',
    ...(env.SYNTHETIC_TOKEN ? { 'X-Synthetic-Token': env.SYNTHETIC_TOKEN } : {}),
  },
});

try {
  const sections: string[] = [];
  const auditAll = async (paths: string[]) => {
    // One by one, because Lighthouse needs the browser for itself
    for (const path of paths) {
      process.stderr.write(`Auditing ${path}\n`);
      sections.push(describe(path, await audit(path)));
    }
  };

  await auditAll(PUBLIC_PAGES);
  await logInAsNewUser(context);
  await auditAll(USER_PAGES);

  const report = `Lighthouse accessibility audit\n\n${sections.join('\n\n')}\n`;
  await writeFile(`${REPORT_DIR}/report.txt`, report);
  process.stdout.write(report);
} finally {
  await context.close();
}
