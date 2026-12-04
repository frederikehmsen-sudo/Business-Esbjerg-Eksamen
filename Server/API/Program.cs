using System.Globalization;
using API;
using Infrastructure.DataAccess;
using Infrastructure.Repositories;
using LinqToDB;
using LinqToDB.Mapping;
using Service;

var builder = WebApplication.CreateBuilder(args);

var mappingSchema = new MappingSchema();
mappingSchema.SetConverter<DateTime, TimeOnly>(dt => TimeOnly.FromDateTime(dt));
mappingSchema.SetConverter<string, TimeOnly>(s => TimeOnly.Parse(s, CultureInfo.InvariantCulture));

var connectionString = builder.Configuration.GetConnectionString("Default") ?? "Data Source=db.db";

var baseOptions = connectionString.StartsWith("Data Source", StringComparison.OrdinalIgnoreCase)
    ? new DataOptions().UseSQLite(connectionString)
    : new DataOptions().UsePostgreSQL(connectionString);

var options = new DataOptions<AppDatabase>(baseOptions.UseMappingSchema(mappingSchema));

builder.Services.AddScoped<AppDatabase>(_ => new AppDatabase(options));
builder.Services.AddScoped<Seeder>();

var jwtSecret = builder.Configuration["JwtSecret"];
if (string.IsNullOrWhiteSpace(jwtSecret) || jwtSecret.Length < 32)
{
    throw new InvalidOperationException("JwtSecret must be configured and at least 32 characters");
}

builder.Services.AddControllers();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IEmployeeRepository, EmployeeRepository>();
builder.Services.AddScoped<IWorkScheduleRepository, WorkScheduleRepository>();
builder.Services.AddScoped<IHolidayRuleSetRepository, HolidayRuleSetRepository>();
builder.Services.AddScoped<ICalendarDayOffRepository, CalendarDayOffRepository>();
builder.Services.AddScoped<IHolidayRequestRepository, HolidayRequestRepository>();
builder.Services.AddScoped<IHolidayTransferRepository, HolidayTransferRepository>();
builder.Services.ConfigureDomainServices(jwtSecret);

var allowedOrigins = builder.Configuration.GetSection("AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
        policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<Seeder>().Seed();
}

app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();

app.UseSwagger();
app.UseSwaggerUI();
app.MapGet("/", () => Results.Redirect("/swagger"));

app.MapControllers();

app.Run();