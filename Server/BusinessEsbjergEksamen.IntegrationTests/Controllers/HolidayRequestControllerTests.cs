namespace BusinessEsbjergEksamen.IntegrationTests.Controllers;

using System.Net;
using System.Net.Http.Json;
using BusinessEsbjergEksamen.IntegrationTests.Fixtures;
using Infrastructure.Entities;
using Service.DTOs;

public class HolidayRequestControllerTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    // Accountant

    [Fact]
    public async Task Approve_AsAccountant_ReturnsOkAndRequestIsApproved()
    {
        // Arrange
        var (_, employeeClient) = await factory.CreateEmployeeWithLoginAsync();
        var request = await CreateRequestAsync(employeeClient);
        var accountant = await factory.CreateAccountantClientAsync();

        // Act
        var response = await accountant.PostAsJsonAsync(
            $"/api/holidayrequest/{request.Id}/approve", new HolidayDecisionRequest { Note = "Enjoy" });
        var result = await response.Content.ReadFromJsonAsync<HolidayRequestResponse>();

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Approved", result!.Status);
    }

    [Fact]
    public async Task Approve_AsEmployee_ReturnsForbidden()
    {
        // Arrange: an employee tries to approve their own request
        var (_, employeeClient) = await factory.CreateEmployeeWithLoginAsync();
        var request = await CreateRequestAsync(employeeClient);

        // Act
        var response = await employeeClient.PostAsJsonAsync(
            $"/api/holidayrequest/{request.Id}/approve", new HolidayDecisionRequest());

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetBalance_OfAnotherEmployee_ReturnsForbidden()
    {
        // Arrange
        var (_, employeeA) = await factory.CreateEmployeeWithLoginAsync();
        var (employeeB, _) = await factory.CreateEmployeeWithLoginAsync();

        // Act
        var response = await employeeA.GetAsync($"/api/holidayrequest/balance/employee/{employeeB.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // Employee

    [Fact]
    public async Task Create_AsEmployee_RequestIsPendingAndInMyRequests()
    {
        // Arrange
        var (_, employeeClient) = await factory.CreateEmployeeWithLoginAsync();

        // Act
        var created = await CreateRequestAsync(employeeClient);
        var mine = await employeeClient.GetFromJsonAsync<List<HolidayRequestResponse>>("/api/holidayrequest/me");

        // Assert
        Assert.Equal("Pending", created.Status);
        Assert.Equal(22.20m, created.Hours); // 3 days × 7.4 hours
        Assert.Contains(mine!, r => r.Id == created.Id);
    }

    [Fact]
    public async Task Create_WithoutEnoughNotice_ReturnsBadRequest()
    {
        // Arrange: holiday other than main holiday needs 1 month notice
        var (_, employeeClient) = await factory.CreateEmployeeWithLoginAsync();
        var start = NextMonday(DateOnly.FromDateTime(DateTime.Today).AddDays(7));

        // Act
        var response = await employeeClient.PostAsJsonAsync("/api/holidayrequest", new CreateHolidayRequestRequest
        {
            StartDate = start,
            EndDate = start.AddDays(2),
            Account = HolidayAccount.Weeks1To5
        });

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Cancel_ApprovedRequest_BecomesCancellationRequested()
    {
        // Arrange: an approved holiday that hasn't started yet
        var (_, employeeClient) = await factory.CreateEmployeeWithLoginAsync();
        var request = await CreateRequestAsync(employeeClient);
        var accountant = await factory.CreateAccountantClientAsync();
        (await accountant.PostAsJsonAsync($"/api/holidayrequest/{request.Id}/approve", new HolidayDecisionRequest()))
            .EnsureSuccessStatusCode();

        // Act
        var response = await employeeClient.PostAsJsonAsync(
            $"/api/holidayrequest/{request.Id}/cancel", new HolidayDecisionRequest());
        var result = await response.Content.ReadFromJsonAsync<HolidayRequestResponse>();

        // Assert: the employee can't cancel it alone, the accountant must approve the cancellation
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("CancellationRequested", result!.Status);
    }

    // Helpers

    /// <summary>
    /// Creates a 3-day holiday request (Mon–Wed) about two months ahead,
    /// so it passes the 1-month notice rule.
    /// </summary>
    private static async Task<HolidayRequestResponse> CreateRequestAsync(HttpClient employeeClient)
    {
        var start = NextMonday(DateOnly.FromDateTime(DateTime.Today).AddMonths(2));

        var response = await employeeClient.PostAsJsonAsync("/api/holidayrequest", new CreateHolidayRequestRequest
        {
            StartDate = start,
            EndDate = start.AddDays(2),
            Account = HolidayAccount.Weeks1To5,
            Comment = "Integration test"
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<HolidayRequestResponse>())!;
    }

    private static DateOnly NextMonday(DateOnly date)
    {
        while (date.DayOfWeek != DayOfWeek.Monday)
            date = date.AddDays(1);
        return date;
    }
}