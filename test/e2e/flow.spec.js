// End-to-end: the same steps as the live demo, in a real browser.
const { test, expect } = require('@playwright/test');

const unique = (name) => `${name}_${Math.random().toString(36).slice(2, 8)}`;
const PASSWORD = 'calm-pass-1';

async function signUp(page, username) {
  await page.goto('/login.html');
  await page.getByLabel(/^Username/).nth(1).fill(username);
  await page.getByLabel(/^Display name/).fill(`Demo ${username}`);
  await page.getByLabel(/^Password/).nth(1).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login.html'));
}

// Desk → laptop → rate before → game hub
async function startRound(page, before) {
  await page.goto('/');
  await page.getByRole('button', { name: /Open the laptop/ }).click();
  await page.locator(`#before-${before}`).click();
  await expect(page.getByRole('heading', { name: /Three ways/ })).toBeVisible();
}

async function playBubbles(page) {
  await page.locator('[data-play="bubbles"]').click();
  for (let i = 1; i <= 20; i += 1) await page.getByRole('button', { name: `Bubble ${i}`, exact: true }).click();
  await expect(page.getByText('You popped all 20 bubbles')).toBeVisible();
  await page.getByRole('button', { name: /Back to the games/ }).click();
  await expect(page.locator('#overlay')).toBeHidden();
}

async function checkOut(page, after) {
  await page.locator('#done-btn').click();
  await page.locator(`#after-${after}`).click();
  await expect(page.locator('#res-h')).toBeVisible();
}

test('guest: play, check out, see this check-in, then sign up and it gets saved', async ({ page }) => {
  await startRound(page, 4);
  await playBubbles(page);
  await checkOut(page, 2);
  await expect(page.getByText('Your stress went down 2 points.')).toBeVisible();
  await expect(page.getByText('No saved data yet.')).toBeVisible();
  await expect(page.locator('#chart svg')).toBeVisible();

  await page.getByRole('link', { name: 'Sign up to save it' }).click();
  await expect(page.getByText('Your check-in is waiting.')).toBeVisible();
  await signUp(page, unique('guest'));
  await expect(page).toHaveURL(/history\.html\?saved=1/);
  await expect(page.getByText('Saved 1 check-in you played before signing in.')).toBeVisible();
  await expect(page.locator('#rows tr')).toHaveCount(1);
  await expect(page.locator('#rows')).toContainText('Bubble Pop');
});

test('signed in: several games in one check-in, saved, still there after signing out and in', async ({ page }) => {
  const user = unique('demo');
  await signUp(page, user);
  await startRound(page, 5);
  await playBubbles(page);

  // Memory Match: flip one card, then leave early
  await page.locator('[data-play="memory"]').click();
  await page.getByRole('button', { name: 'Card 1, face down' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#hud-count')).toHaveText('2');

  await checkOut(page, 2);
  await expect(page.getByText('Saved to your history.')).toBeVisible();

  await page.getByRole('link', { name: 'Full history' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('You are signed out.')).toBeVisible();
  await page.getByLabel(/^Username/).first().fill(user);
  await page.getByLabel(/^Password/).first().fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login.html'));
  await page.goto('/history.html');

  await expect(page.getByText('your stress dropped by 3 points on average')).toBeVisible();
  await expect(page.locator('#rows tr')).toHaveCount(1);
  await expect(page.locator('#rows')).toContainText('Bubble Pop');
  await expect(page.locator('#rows')).toContainText('Memory Match (left early)');
  await expect(page.locator('#chart svg')).toBeVisible();
});

test('"I\'m done" with no games asks you to play one first', async ({ page }) => {
  await startRound(page, 3);
  await page.locator('#done-btn').click();
  await expect(page.locator('#done-msg')).toHaveText('Play at least one game first, even a short one.');
  await expect(page.locator('#stage-after')).toBeHidden();
});

test('pressing the after rating twice still saves only one check-in', async ({ page }) => {
  await signUp(page, unique('double'));
  await startRound(page, 3);
  await playBubbles(page);
  await page.locator('#done-btn').click();
  await page.locator('#after-1').dblclick();
  await expect(page.getByText('Saved to your history.')).toBeVisible();
  await page.goto('/history.html');
  await expect(page.locator('#rows tr')).toHaveCount(1);
});

test('a second user sees an empty history, not the first user\'s', async ({ browser }) => {
  const a = await browser.newPage();
  await signUp(a, unique('usera'));
  await startRound(a, 5);
  await playBubbles(a);
  await checkOut(a, 2);
  await expect(a.getByText('Saved to your history.')).toBeVisible();

  const ctx = await browser.newContext(); // separate cookies = a different person
  const b = await ctx.newPage();
  await signUp(b, unique('userb'));
  await b.goto('/history.html');
  await expect(b.getByText('No check-ins yet')).toBeVisible();
  await ctx.close();
});

test('wrong password shows a clear message', async ({ page }) => {
  await page.goto('/login.html');
  await page.getByLabel(/^Username/).first().fill(unique('nobody'));
  await page.getByLabel(/^Password/).first().fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('#in-msg')).toHaveText('Username or password is wrong.');
});

test('keyboard only: open laptop, rate, start a game, leave with Esc', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'keyboard check runs on desktop');
  await page.goto('/');
  await page.locator('body').focus();
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement.id === 'laptop')) break;
  }
  await expect(page.locator('#laptop')).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('#before-h')).toBeFocused();
  await page.keyboard.press('Tab'); // → 1
  await page.keyboard.press('Tab'); // → 2
  await page.keyboard.press('Tab'); // → 3
  await expect(page.locator('#before-3')).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('#hub-h')).toBeFocused();
  await page.keyboard.press('Tab');
  const tryBreathing = page.locator('[data-play="breathing"]');
  await expect(tryBreathing).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#ov-title')).toBeFocused();
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement.id === 'b-start')) break;
  }
  await page.keyboard.press('Enter'); // Start
  await expect(page.getByRole('button', { name: 'Stop early' })).toBeFocused();
  await expect(page.locator('#hud-count')).toHaveText('1');

  await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(tryBreathing).toBeFocused();
});

test('account: change display name and it shows in the top bar', async ({ page }) => {
  await signUp(page, unique('acct'));
  await page.goto('/account.html');
  await page.getByRole('textbox', { name: /^Display name/ }).fill('Joyce');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByText('Display name saved.')).toBeVisible();
  await expect(page.locator('#who')).toHaveText('Hi, Joyce');
});

test('phone width: no sideways scrolling on the main pages', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only');
  await page.goto('/login.html');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), 'login scrolls sideways').toBe(false);
  await signUp(page, unique('phone'));
  for (const url of ['/', '/history.html', '/account.html']) {
    await page.goto(url);
    const scrolls = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(scrolls, `${url} scrolls sideways`).toBe(false);
  }
});

test('play-only page (GitHub Pages copy): full round works with no server', async ({ page }) => {
  const fs = require('node:fs');
  const path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'play', 'index.html'), 'utf8');
  // Serve the built file at its real https address, without any network.
  const url = 'https://joycerhee.github.io/is218-unwind/play/';
  await page.route('https://joycerhee.github.io/**', (route) =>
    route.request().url() === url ? route.fulfill({ body: html, contentType: 'text/html' }) : route.fulfill({ status: 404 }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(url);
  await page.getByRole('button', { name: /Open the laptop/ }).click();
  await page.locator('#before-4').click();
  await playBubbles(page);
  await checkOut(page, 3);
  await expect(page.getByText('Your stress went down 1 point.')).toBeVisible();
  await expect(page.getByText(/play-only version/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'How to run it locally' })).toBeVisible();
  expect(errors).toEqual([]);
});
