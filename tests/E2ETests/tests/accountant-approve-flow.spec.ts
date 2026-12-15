import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

// The API started by playwright.config.ts
const API = 'http://localhost:5209';

/** Date as "YYYY-MM-DD" in local time. */
function iso(date: Date): string {
    return date.toLocaleDateString('sv-SE');
}

/** "2027-02-01" -> "01-02-2027", the format the app shows dates in. */
function shown(isoDate: string): string {
    const [year, month, day] = isoDate.split('-');
    return `${day}-${month}-${year}`;
}

/** The first Monday about two months from today, so the request passes the 1-month notice rule. */
function mondayInTwoMonths(): Date {
    const date = new Date();
    date.setMonth(date.getMonth() + 2);
    while (date.getDay() !== 1) date.setDate(date.getDate() + 1);
    return date;
}

async function apiLogin(request: APIRequestContext, username: string, password: string): Promise<string> {
    const response = await request.post(`${API}/login`, { data: { username, password } });
    expect(response.ok()).toBeTruthy();
    return (await response.json()).token;
}

/** Setup through the API: an employee with a full-time schedule who has requested 3 days of holiday. */
async function createEmployeeWithRequest(request: APIRequestContext, name: string, email: string, start: Date) {
    const adminToken = await apiLogin(request, 'Admin', process.env.SeedPassword);

    const day = { from: '08:00:00', to: '15:24:00' };
    const created = await request.post(`${API}/api/employee`, {
        headers: { Authorization: `Bearer ${adminToken}` },
        data: {
            name,
            email,
            startDate: '2025-01-01',
            employmentType: 'FullTime',
            initialPassword: process.env.SeedPassword,
            workSchedule: {
                mondayFrom: day.from, mondayTo: day.to,
                tuesdayFrom: day.from, tuesdayTo: day.to,
                wednesdayFrom: day.from, wednesdayTo: day.to,
                thursdayFrom: day.from, thursdayTo: day.to,
                fridayFrom: day.from, fridayTo: day.to,
            },
        },
    });
    expect(created.status()).toBe(201);

    const employeeToken = await apiLogin(request, email, process.env.SeedPassword);

    const end = new Date(start);
    end.setDate(end.getDate() + 2);

    const holiday = await request.post(`${API}/api/holidayrequest`, {
        headers: { Authorization: `Bearer ${employeeToken}` },
        data: { startDate: iso(start), endDate: iso(end), account: 0, comment: 'E2E holiday' }, // 0 = Weeks 1–5
    });
    expect(holiday.status()).toBe(201);
}

async function loginAsAccountant(page: Page) {
    await page.goto('/');
    await page.getByLabel('Username').fill('Accountant');
    await page.getByLabel('Password').fill(process.env.SeedPassword);
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/\/accountant\/requests$/);
}

test('accountant approves a holiday request and sees it on the calendar', async ({ page, request }) => {
    const id = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const name = `E2E Holiday ${id}`;
    const email = `e2e-${id}@businessesbjerg.com`;
    const start = mondayInTwoMonths();

    // 1. Setup: employee + pending holiday request (through the API)
    await createEmployeeWithRequest(request, name, email, start);

    // 2. Log in as accountant and find the request
    await loginAsAccountant(page);

    const newRequests = page.locator('section').filter({
        has: page.getByRole('heading', { name: /New holiday requests/ }),
    });
    const row = newRequests.getByRole('row', { name: new RegExp(name) });
    await expect(row).toContainText(shown(iso(start)));
    await expect(row).toContainText('22.20 h');

    // 3. Approve it
    await row.getByRole('button', { name: 'Approve', exact: true }).click();
    await expect(page.getByRole('status')).toContainText(`${name}'s holiday request was approved.`);
    await expect(row).toHaveCount(0);

    // 4. Open the calendar and go to the month of the holiday
    await page.getByRole('link', { name: 'Calendar' }).click();
    await expect(page).toHaveURL(/\/accountant\/calendar$/);

    const now = new Date();
    const monthsAhead = (start.getFullYear() - now.getFullYear()) * 12 + (start.getMonth() - now.getMonth());
    for (let i = 0; i < monthsAhead; i++) {
        await page.getByRole('button', { name: 'Next month' }).click();
    }

    // 5. The employee has a row, and the holiday days are shown as approved
    await expect(page.getByRole('link', { name })).toBeVisible();
    await expect(page.locator(`td[title^="${name}: Approved"]`)).toHaveCount(3);
});