import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

// The API started by playwright.config.ts
const API = 'http://localhost:5209';
const PASSWORD = process.env.SeedPassword;

/** Date as "YYYY-MM-DD" in local time. */
function iso(date: Date): string {
    return date.toLocaleDateString('sv-SE');
}

/** "2027-02-01" -> "01-02-2027", the format the app shows dates in. */
function shown(isoDate: string): string {
    const [year, month, day] = isoDate.split('-');
    return `${day}-${month}-${year}`;
}

/** Monday about two months ahead (passes the 1-month notice rule) and the Wednesday after it. */
function holidayDates(): { start: string; end: string } {
    const date = new Date();
    date.setMonth(date.getMonth() + 2);
    while (date.getDay() !== 1) date.setDate(date.getDate() + 1);
    const end = new Date(date);
    end.setDate(end.getDate() + 2);
    return { start: iso(date), end: iso(end) };
}

async function apiLogin(request: APIRequestContext, username: string, password: string): Promise<string> {
    const response = await request.post(`${API}/login`, { data: { username, password } });
    expect(response.ok()).toBeTruthy();
    return (await response.json()).token;
}

/** Creates a full-time employee through the API and returns their email (= username). */
async function createEmployee(request: APIRequestContext): Promise<string> {
    const id = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const email = `e2e-${id}@businessesbjerg.com`;
    const adminToken = await apiLogin(request, 'Admin', process.env.SeedPassword);

    const day = { from: '08:00:00', to: '15:24:00' }; // 7.4 hours
    const response = await request.post(`${API}/api/employee`, {
        headers: { Authorization: `Bearer ${adminToken}` },
        data: {
            name: `E2E Employee ${id}`,
            email,
            startDate: '2025-01-01',
            employmentType: 'FullTime',
            initialPassword: PASSWORD,
            workSchedule: {
                mondayFrom: day.from, mondayTo: day.to,
                tuesdayFrom: day.from, tuesdayTo: day.to,
                wednesdayFrom: day.from, wednesdayTo: day.to,
                thursdayFrom: day.from, thursdayTo: day.to,
                fridayFrom: day.from, fridayTo: day.to,
            },
        },
    });
    expect(response.status()).toBe(201);
    return email;
}

async function loginInUi(page: Page, email: string) {
    await page.goto('/');
    await page.getByLabel('Username').fill(email);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/\/employee\/holiday$/);
}

function myRequests(page: Page) {
    return page.locator('section').filter({ has: page.getByRole('heading', { name: 'My holiday requests' }) });
}

test('employee requests holiday, sees it as pending and cancels it', async ({ page, request }) => {
    const email = await createEmployee(request);
    const { start, end } = holidayDates();

    // 1. Log in and open "Request holiday"
    await loginInUi(page, email);
    await page.getByRole('link', { name: 'Request holiday' }).click();
    await expect(page).toHaveURL(/\/employee\/request$/);

    // 2. Fill in the dates and check what it costs (Weeks 1–5 is selected by default)
    await page.getByLabel('First day').fill(start);
    await page.getByLabel('Last day').fill(end);
    await page.getByRole('button', { name: 'Check holiday' }).click();
    await expect(page.getByRole('heading', { name: 'Cost: 22.20 h' })).toBeVisible(); // 3 days × 7.4 hours

    // 3. Send it
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(page).toHaveURL(/\/employee\/holiday$/);
    await expect(page.getByRole('status')).toContainText('was sent to the accountant');

    const row = myRequests(page).getByRole('row', { name: new RegExp(shown(start)) });
    await expect(row).toContainText('Pending');

    // 4. A pending request is cancelled straight away
    await row.getByRole('button', { name: 'Cancel', exact: true }).click();
    await row.getByRole('button', { name: 'Yes, cancel' }).click();
    await expect(page.getByRole('status')).toContainText('was cancelled');
    await expect(row).toContainText('Cancelled');
});

test('employee asks to cancel approved holiday and it waits for the accountant', async ({ page, request }) => {
    // Setup through the API: a request that the accountant has approved
    const email = await createEmployee(request);
    const { start, end } = holidayDates();

    const employeeToken = await apiLogin(request, email, PASSWORD);
    const created = await request.post(`${API}/api/holidayrequest`, {
        headers: { Authorization: `Bearer ${employeeToken}` },
        data: { startDate: start, endDate: end, account: 0 }, // 0 = Weeks 1–5
    });
    expect(created.status()).toBe(201);
    const { id } = await created.json();

    const accountantToken = await apiLogin(request, 'Accountant', process.env.SeedPassword);
    const approved = await request.post(`${API}/api/holidayrequest/${id}/approve`, {
        headers: { Authorization: `Bearer ${accountantToken}` },
        data: {},
    });
    expect(approved.ok()).toBeTruthy();

    // 1. The employee sees the approved holiday
    await loginInUi(page, email);
    const row = myRequests(page).getByRole('row', { name: new RegExp(shown(start)) });
    await expect(row).toContainText('Approved');

    // 2. Approved holiday can't just be cancelled: the employee requests a cancellation
    await row.getByRole('button', { name: 'Request cancellation' }).click();
    await row.getByRole('button', { name: 'Yes, cancel' }).click();

    await expect(page.getByRole('status')).toContainText('Cancellation requested');
    await expect(row).toContainText('Cancellation requested');
});