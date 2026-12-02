namespace BusinessEsbjergEksamen.IntegrationTests.Controllers;

using System.Net;
using System.Net.Http.Json;
using BusinessEsbjergEksamen.IntegrationTests.Fixtures;
using Service.DTOs;

public class WorkScheduleControllerTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task Add_StartingInThePast_ReturnsBadRequest()
    {
        // Arrange
        var (employee, _) = await factory.CreateEmployeeWithLoginAsync();
        var accountant = await factory.CreateAccountantClientAsync();
        var week = EmployeeHelper.FullTimeWeek();

        // Act
        var response = await accountant.PostAsJsonAsync($"/api/workschedule/employee/{employee.Id}", new CreateWorkScheduleRequest
        {
            ValidFrom = DateOnly.FromDateTime(DateTime.Today).AddDays(-1),
            MondayFrom = week.MondayFrom, MondayTo = week.MondayTo,
            TuesdayFrom = week.TuesdayFrom, TuesdayTo = week.TuesdayTo
        });

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}