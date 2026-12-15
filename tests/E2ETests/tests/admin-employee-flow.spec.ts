import { test, expect, type Page } from '@playwright/test';

/** Date relative to today as "YYYY-MM-DD" (the format of <input type="date">). */
function isoDate(daysFromToday: number): string {
    const date = new Date();
    date.setDate(date.getDate() + daysFromToday);
    return date.toLocaleDateString('sv-SE');
}

/** "2026-11-30" -> "30-11-2026", the format the app shows dates in. */
function shown(iso: string): string {
    const [year, month, day] = iso.split('-');
    return `${day}-${month}-${year}`;
}

async function loginAsAdmin(page: Page) {
    await page.goto('/');
    await page.getByLabel('Username').fill('Admin');
    await page.getByLabel('Password').fill(process.env.SeedPassword);
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/\/admin\/employees$/);
}

test('admin creates an employee with a schedule, adds a new schedule period and ends the employment', async ({ page }) => {
    const id = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const name = `E2E Employee ${id}`;
    const email = `e2e-${id}@businessesbjerg.com`;

    const startDate = isoDate(0);
    const newPeriodFrom = isoDate(7);
    const endDate = isoDate(14);

    // 1. Log in as admin
    await loginAsAdmin(page);

    // 2. Create an employee with a part-time schedule
    await page.getByRole('button', { name: 'New employee' }).click();
    await expect(page).toHaveURL(/\/admin\/employees\/new$/);

    await page.getByLabel('Name').fill(name);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Start date').fill(startDate);
    await page.getByLabel('Employment type').selectOption('PartTime');
    await page.getByLabel('Initial password').fill(process.env.SeedPassword);

    // Mon/Tue/Thu 08–16, Wed 08–12, Friday off = 28 hours
    await page.getByLabel('Wednesday to').fill('12:00');
    await page.getByLabel('Friday is a working day').uncheck();
    await expect(page.getByText('28.00')).toBeVisible();

    await page.getByRole('button', { name: 'Create employee' }).click();

    // 3. See the employee in the list
    await expect(page).toHaveURL(/\/admin\/employees$/);
    await expect(page.getByRole('status')).toContainText(`${name} was created.`);

    const row = page.getByRole('row', { name: new RegExp(name) });
    await expect(row).toContainText(email);
    await expect(row).toContainText('Part time');
    await expect(row).toContainText('Active');

    // 4. Open the employee and add a new schedule period (Friday back on = 36 hours)
    await row.getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

    const schedules = page.locator('section').filter({
        has: page.getByRole('heading', { name: 'Work schedules' }),
    });
    await expect(schedules).toContainText('28.00');

    await schedules.getByRole('button', { name: 'Add schedule period' }).click();
    await schedules.getByLabel('Valid from').fill(newPeriodFrom);
    await schedules.getByLabel('Friday is a working day').check();
    await schedules.getByRole('button', { name: 'Save schedule' }).click();

    await expect(schedules.getByRole('status')).toContainText(`New schedule from ${shown(newPeriodFrom)} was added.`);
    await expect(schedules.getByRole('row')).toHaveCount(3);
    await expect(schedules).toContainText('36.00');
    await expect(schedules).toContainText('Upcoming');
    await expect(schedules).toContainText(`${shown(startDate)} – ${shown(isoDate(6))}`);

    // 5. End the employment
    const endCard = page.locator('section').filter({
        has: page.getByRole('heading', { name: 'End employment' }),
    });
    await endCard.getByLabel('End date').fill(endDate);
    await endCard.getByRole('button', { name: 'End employment', exact: true }).click();
    await endCard.getByRole('button', { name: 'Yes, end employment' }).click();

    await expect(page.locator('section').filter({ hasText: 'Employment ends on' })).toContainText(shown(endDate));
    await expect(page.getByRole('button', { name: 'Add schedule period' })).toHaveCount(0);

    // The list now shows the end date
    await page.getByRole('link', { name: '← Back to employees' }).click();
    await expect(page.getByRole('row', { name: new RegExp(name) })).toContainText(shown(endDate));
});