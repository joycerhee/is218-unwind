// End-to-end: the same steps as the live demo, in a real browser.
const { test, expect } = require('@playwright/test');

const unique = (name) => `${name}_${Math.random().toString(36).slice(2, 8)}`;
const PASSWORD = 'calm-pass-1';

async function signUp(page, username) {
  await page.goto('/index.html');
  await page.getByLabel(/^Username/).nth(1).fill(username);
  await page.getByLabel(/^Display name/).fill(`Demo ${username}`);
  await page.getByLabel(/^Password/).nth(1).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/play\.html/);
}

async function playBubblesCheckIn(page, before, after) {
  await page.locator(`label[for="before-${before}"]`).click();
  await page.getByRole('button', { name: /Bubble Pop/ }).click();
  for (let i = 1; i <= 20; i += 1) await page.getByRole('button', { name: `Bubble ${i}`, exact: true }).click();
  await expect(page.getByText('You popped all 20 bubbles')).toBeVisible();
  await page.locator(`label[for="after-${after}"]`).click();
}

test('sign up, check in, sign out, sign back in, and the result is still in history', async ({ page }) => {
  const user = unique('demo');
  await signUp(page, user);
  await playBubblesCheckIn(page, 4, 2);
  await page.getByRole('button', { name: 'Save check-in' }).click();
  await expect(page.getByText('Saved. Your stress went from 4 to 2 (down 2).')).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('You are signed out.')).toBeVisible();

  await page.getByLabel(/^Username/).first().fill(user);
  await page.getByLabel(/^Password/).first().fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'History' }).click();

  await expect(page.getByText('your stress dropped by 2 points on average')).toBeVisible();
  await expect(page.locator('#rows tr')).toHaveCount(1);
  await expect(page.locator('#rows')).toContainText('Bubble Pop');
  await expect(page.locator('#chart svg')).toBeVisible();
});

test('pressing Save twice still saves only one check-in', async ({ page }) => {
  await signUp(page, unique('double'));
  await playBubblesCheckIn(page, 3, 1);
  const save = page.getByRole('button', { name: 'Save check-in' });
  await save.dblclick({ force: true });
  await page.goto('/history.html');
  await expect(page.locator('#rows tr')).toHaveCount(1);
});

test('a second user sees an empty history, not the first user\'s', async ({ browser }) => {
  const a = await browser.newPage();
  await signUp(a, unique('usera'));
  await playBubblesCheckIn(a, 5, 2);
  await a.getByRole('button', { name: 'Save check-in' }).click();
  await expect(a.getByText(/^Saved\./)).toBeVisible();

  const ctx = await browser.newContext(); // separate cookies = a different person
  const b = await ctx.newPage();
  await signUp(b, unique('userb'));
  await b.goto('/history.html');
  await expect(b.getByText('No check-ins yet')).toBeVisible();
  await ctx.close();
});

test('wrong password shows a clear message', async ({ page }) => {
  const user = unique('wrong');
  await signUp(page, user);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByLabel(/^Username/).first().fill(user);
  await page.getByLabel(/^Password/).first().fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Username or password is wrong.');
});

test('keyboard only: rate, pick Memory Match, flip a card', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'keyboard check runs on desktop');
  await signUp(page, unique('keys'));
  // Tab from the top of the page until a rating is focused, then pick 3 with the arrow keys
  await page.locator('body').focus();
  for (let i = 0; i < 15; i += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement && document.activeElement.name === 'before')) break;
  }
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#before-3')).toBeChecked();

  await page.keyboard.press('Tab'); // → Memory Match
  await expect(page.getByRole('button', { name: /Memory Match/ })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('button', { name: 'Card 1, face down' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /^Card 1, (?!face down)/ })).toBeVisible();
});

test('account: change display name and it shows in the top bar', async ({ page }) => {
  await signUp(page, unique('acct'));
  await page.getByRole('link', { name: 'Account' }).click();
  await page.getByRole('textbox', { name: /^Display name/ }).fill('Joyce');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByText('Display name saved.')).toBeVisible();
  await expect(page.locator('#who')).toHaveText('Hi, Joyce');
});

test('phone width: no sideways scrolling on the main pages', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only');
  await signUp(page, unique('phone'));
  for (const url of ['/play.html', '/history.html', '/account.html']) {
    await page.goto(url);
    const scrolls = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(scrolls, `${url} scrolls sideways`).toBe(false);
  }
});
