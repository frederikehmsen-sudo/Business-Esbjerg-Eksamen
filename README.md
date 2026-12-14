# Business Esbjerg – Absence Resource Planning

Exam project (SEA, 3rd semester). A system where employees can request holiday and the accounting department can approve requests and see holiday balances.

**Group:** Tobias Bargisen Rieck, Mads Thaarsti Sottrup-Jensen and Frederik Asp Ehmsen 

## Links
- Client app: https://business-esbjerg-client.fly.dev/
- API (Swagger): https://business-esbjerg-eksamen.fly.dev/

## Getting started

```bash
cd Server/API
dotnet user-secrets init
dotnet user-secrets set "JwtSecret" "<long-random-string-min-32-chars>"
dotnet run
```

Client:
```bash
cd Client
bun install
bun dev
```

## Authorization
Login uses JWT, and passwords are hashed with Argon2. No secrets are stored in the repo.



| Role | Can do |
|---|---|
| Admin | - Crud for users <br /> - Create, Update and end employment, and reset passwords <br /> - Create holiday rule sets, and get presets <br /> - Add or delete calendar days off, and generate the danish public holiday for a given year <br /> - Add work schedules for employee <br /> - See employees, pending requests and transfers, balance, request and history|
| Accountant | - See all employees, including former <br /> - See pending holiday requests and transfer <br /> - Approve or decline holiday requests, cancellation request and transfer requests <br /> - See all requests, transfers, balance, schedule and history <br /> - Add new schedules for employees |
| Employee | - Employees can preview, make, and cancel requests for holiday <br /> - Create and cancel transfer requests <br /> - See own requests, transfers, balance, work schedule and status history |

### Demo accounts
These demo accounts makes it so it is traversable through each role, so it is possible to access the whole system.

| Role | Username | Password |
|---|---|---|
| Admin | Admin | password123 |
| Accountant | Accountant | password123 |
| Employee | employee@businessesbjerg.com | password123 |

The passwords in these demos are only for this exam. If it would have been a real deployment, the passwords would have been actual passwords.

## Current state
**Works:**
- Login with JWT and role-based routing (Admin / Accountant / Employee)
- Admin: create, edit and end employees, reset passwords, manage work schedules, holiday rule sets and company days off 
- Employee: see balance (also on a future date), request and cancel holiday, request holiday transfer, see the shared calendar
- Accountant: approve or deny holiday and transfer requests, see employees and the calendar 
- Balance rules: separate week 1–5 and week 6 balances, up to 1 week of holiday debt, balance must be ≥ 0 on 31 August 
- Schedule changes recalculate the hours but keep the same number of days 
- Changing a rule set does not affect past holiday years 
- Unit, integration and E2E tests run in GitHub Actions

**Known bugs:**
- **Old Logins Work:** The tokens we generate for a user last for 60 minutes, and the server only checks signature and expiry date. This means that if you end an employment or reset a password, the old login can still work for up to an hour. 
- **Duplicate Request:** Two holiday requests sent at almost the same moment can both be created, because the check and the insert aren't in one transaction. Approval checks again, so only one of them can be approved.
- **No "present" count:** The employee calendar shows who is absent, but not how many are present. Employees aren't allowed to call `/api/Employee`, so the page doesn't know the total number of employees.


## Testing
Strategy: We used Test Last (TL), so we wrote the tests after each feature worked. We didn't choose TDD because we were still learning how the holiday rules worked, and it was easier to understand a rule by building it first and then testing it. We only tested the code we found most important, such as the holiday calculations.

- **Unit tests (xUnit + NSubstitute):** Test the services and the HolidayBalanceCalculator without a database. They cover how holiday is earned, notice rules, the balance check, and approving, declining and cancelling requests.
- **Integration tests:** Call the real API endpoints with a test database. They check status codes, login and that each role only has access to what it should, and important rules such as notice and no changes in the past.
- **E2E tests (Playwright):** Test the main flow for each role in the browser: the admin creates an employee, the employee requests and cancels holiday, and the accountant approves a request.

Tests run with GitHub Actions on push and pull requests to `main`.

## Project board
We used a github projects kanban board to plan what we need to work on, and what is in progress. The issues moved through from Backlog -> Ready -> In Progress -> In Review -> Done.

Halfway:

We took this screenshot almost halfway through the project, where we had 2 issues that we currently were working on, and 2 in our backlog for things we had planned, and 9 issues/subissues that we had already completed. What we focused on was the backend foundation here. So classes like user service, Argon2password, password hashing and token authentication were in focus. 

<img width="1648" height="916" alt="image" src="https://github.com/user-attachments/assets/fba3ec20-cff3-4d71-bd63-0138e84aaf3d" />


End:

The only issue we have in the board in the end is the Readme issue, because it is still in progress while we write this document. In most of the subissues we had, we assigned eachother to the tasks, so we would know which one of us were working on the tasks. 

<img width="2558" height="1225" alt="image" src="https://github.com/user-attachments/assets/e15c3341-1064-4bd3-8d35-bb6cb3510848" />



## Sustainability

We chose two different lighthouse checks, on both our Login page and the more data-heavy page on Employee My Holiday page.

| Page       | Performance | Accessibility | Best Practices | SEO           |
|------------|-------------|---------------|----------------|---------------|
| Login      | 100 → 100   | 98 → 98       | 100 → 100      | 83 → **100**  |
| My holiday | 80 → **90** | 100 → 100     | 100 → 100      | 83 → **100**  |

What we did:
- SEO 83 -> 100: We added a meta description and a robots.txt that is valid.
- Performance 80-> 90: We didn't really make any performance changes, so it may have appeared from normal variation between the Lighthouse checks.

Why it matters:
The faster the page runs, means that there is less code to download and less work for the CPU. The user then saves energy on their device and also their data.

The next thing we would fix, if we had the time for it is the login accessibility, because it's still at 98. 

Lighthouse before / after:

**Before:**

Login Page:

<img width="2558" height="1390" alt="image" src="https://github.com/user-attachments/assets/eec9a3e6-f734-4857-bd9a-1fef4ed2006b" />



Employee My Holiday Page:

<img width="1919" height="1033" alt="image" src="https://github.com/user-attachments/assets/bd6caa77-8903-4b2a-bd93-805a1ee83a6a" />

**After:**

Login Page: 

<img width="2559" height="1388" alt="image" src="https://github.com/user-attachments/assets/fb9fdc2d-2449-4328-bbfb-de24fc70db32" />

Employee My Holiday Page:

<img width="2559" height="1395" alt="image" src="https://github.com/user-attachments/assets/3a212765-8103-4cc8-824b-14bbd08e64e1" />



## Further work
**Fixing known bugs:** 
- Return the number of active employees from the calendar endpoint and show a "present" count per day. 
- Make logins stop working right away after a password reset or end of employment, with short-lived tokens plus refresh tokens, or by checking the user is still active on each request. 
- Run request creation and approval in one transaction that locks the employee row. 


**Missing special cases from the case:** 
- **Illness:** let the accountant record illness before or during a holiday and give the days back, following the rules in the case. 
- **Employer cancellation:** let the accountant cancel or move an approved week 6 holiday that hasn’t started yet, with a required reason saved in the status history.

**Improvements:** 
- Search on employee and request lists. 
- Keep users logged in across browser tabs. The token is currently in `sessionStorage`, so each new tab needs a new login.


## AI disclosure

**Files generated by AI:** 

We wrote most of the code ourselves, except for harder classes, such as HolidayBalanceCalculator and some of the service classes.These are the most important files where AI wrote most of the first version:

- DanishHolidayCalendar.cs: calculating Danish public holidays (Easter-based dates)
- HolidayBalanceCalculator.cs: the first draft of the holiday balance calculation, which we then fixed to follow the case rules
- HolidayCalendar.tsx: the calendar grid layout in the client
- index.css / ui.tsx: styling and shared UI components
- CustomWebApplicationFactory.cs: setup for the integration tests

Every file where we have used AI, we read, reviewed, tested and changed if necessary.

**AI for feedback:** 

We used AI to review code before making pull requests, to explain error messages and failing tests, and to check if our authorization rules matched the case. We did not always follow its suggestions.

**AI for brainstorming:** 

Yes. We used it to discuss how to model holiday rules, transfers and request statuses in the database, and to find edge cases in the case description that we should test. We also used AI to get a starting point in our issues on github, and to get an overview on the project clarification for our acceptance criteria and what sub issues that were smart to have.  

**AI for generating text:** 

Yes, a little. We used AI to generate a template for the readme.
