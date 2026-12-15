namespace BusinessEsbjergEksamen.IntegrationTests.Fixtures;

using System.Net.Http.Headers;
using System.Net.Http.Json;
using Infrastructure.Entities;
using Service.DTOs;

public static class EmployeeHelper
{
    private const string Password = CustomWebApplicationFactory.TestSeedPassword;

    /// <summary>
    /// Creates a full-time employee (as admin) and returns the employee plus an HttpClient logged in as them.
    /// Starts 2025-01-01, so they have earned enough holiday for the tests.
    /// </summary>
    public static async Task<(EmployeeResponse Employee, HttpClient Client)> CreateEmployeeWithLoginAsync(
        this CustomWebApplicationFactory factory)
    {
        var admin = await factory.CreateAdminClientAsync();
        var email = $"test-{Guid.NewGuid():N}"[..17] + "@businessesbjerg.com";

        var createResponse = await admin.PostAsJsonAsync("/api/employee", new CreateEmployeeRequest
        {
            Name = "Test Employee",
            Email = email,
            StartDate = new DateOnly(2025, 1, 1),
            EmploymentType = EmploymentType.FullTime,
            InitialPassword = Password,
            WorkSchedule = FullTimeWeek()
        });
        createResponse.EnsureSuccessStatusCode();
        var employee = (await createResponse.Content.ReadFromJsonAsync<EmployeeResponse>())!;

        // The employee logs in with their email
        var client = factory.CreateClient();
        var loginResponse = await client.PostAsJsonAsync("/login", new LoginRequest { Username = email, Password = Password });
        loginResponse.EnsureSuccessStatusCode();
        var login = await loginResponse.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.token);

        return (employee, client);
    }

    /// <summary>Monday–Friday 08:00–15:24 (7.4 hours a day, 37 a week).</summary>
    public static WeeklyHoursRequest FullTimeWeek()
    {
        var from = new TimeOnly(8, 0);
        var to = new TimeOnly(15, 24);
        return new WeeklyHoursRequest
        {
            MondayFrom = from, MondayTo = to,
            TuesdayFrom = from, TuesdayTo = to,
            WednesdayFrom = from, WednesdayTo = to,
            ThursdayFrom = from, ThursdayTo = to,
            FridayFrom = from, FridayTo = to
        };
    }
}