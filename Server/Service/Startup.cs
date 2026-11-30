using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Service.Implementation;
using Service.Security;
using Service.Security.Auth;
using Service.Holiday;

namespace Service;

public static class Startup
{
    public static void ConfigureDomainServices(this IServiceCollection services, string jwtSecret)
    {
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IPasswordHasher, Argon2PasswordHasher>();
        services.AddScoped<ITokenService, JwtAuthorizationService>();
        services.AddScoped<IEmployeeService, EmployeeService>();
        services.AddScoped<IWorkScheduleService, WorkScheduleService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IHolidayRuleSetService, HolidayRuleSetService>();
        services.AddScoped<ICalendarDayOffService, CalendarDayOffService>();
        services.AddScoped<IHolidayRequestService, HolidayRequestService>();
        services.AddScoped<IHolidayTransferService, HolidayTransferService>();
        services.AddSingleton<HolidayBalanceCalculator>();
        services.AddSingleton(TimeProvider.System);

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = "security-api",
                    ValidateAudience = true,
                    ValidAudience = "security-api",
                    ClockSkew = TimeSpan.Zero,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret))
                };
            });


        services.AddSwaggerGen(options =>
        {
            options.AddSecurityDefinition("bearer", new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description = "Indsæt tokenet fra /login."
            });

            options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("bearer", document)] = []
            });
        });

    }
}