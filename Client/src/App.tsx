import { APITester } from "./APITester";
import "./index.css";


import be_logo from "./assets/be_logo.png";
import {type FormEvent, useState} from "react";
import type { LoginRequest } from "./models/login-request"
import {useAuth} from "./auth/AuthProvider";
import { Navigate, Route, Routes, useNavigate} from "react-router-dom"
import { RequireRole } from "./auth/RequireRole";
import AdminLayout from "./pages/admin/AdminLayout";
import EmployeesPage from "./pages/admin/EmployeesPage";
import EmployeeDetailPage from "./pages/admin/EmployeeDetailPage";
import RulesPage from "./pages/admin/RulesPage";
import CalendarPage from "./pages/admin/CalendarPage";
import NewEmployeePage from "./pages/admin/NewEmployeePage";
import NewRuleSetPage from "./pages/admin/NewRuleSetPage";
import AccountantLayout from "./pages/accountant/AccountantLayout";
import RequestsPage from "./pages/accountant/RequestsPage";
import AccountantEmployeesPage from "./pages/accountant/AccountantEmployeesPage";
import AccountantEmployeeDetailPage from "./pages/accountant/AccountantEmployeeDetailPage";
import AccountantCalendarPage from "./pages/accountant/AccountantCalendarPage";
import EmployeeLayout from "./pages/employee/EmployeeLayout";
import MyHolidayPage from "./pages/employee/MyHolidayPage";
import RequestHolidayPage from "./pages/employee/RequestHolidayPage";
import TransferPage from "./pages/employee/TransferPage";
import EmployeeCalendarPage from "./pages/employee/EmployeeCalenderPage";


const homeFor = (role: string | null) => {
    if (role === "Admin") return "/admin";
    if (role === "Accountant") return "/accountant";
    if (role === "Employee") return "/employee";
    return "/";
};

function LoginPage() {
    const { token, role, sessionExpired, login } = useAuth();
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isLoading) return;

        setError("");
        setIsLoading(true);

        const request: LoginRequest = { username, password };

        try {
            const loggedInRole = await login(request);
            setPassword("");
            navigate(homeFor(loggedInRole));
        } catch (error) {
            setError(error instanceof Error ? error.message : "Login failed.");
        } finally {
            setIsLoading(false);
        }
    }


    const home = homeFor(role);
    if (token && home !== "/") return <Navigate to={home} replace />;

    return (
        <div className="app">
            <div className="logo-container">
                <img src={be_logo} alt="be-logo" className="logo bun-logo" />
            </div>

            <h1>Login Page</h1>

            <form className="login-form" onSubmit={handleSubmit} aria-busy={isLoading}>
                <label htmlFor="username">Username </label>
                <input
                    id="username"
                    name="username"
                    autoComplete="username"
                    value={username}
                    onChange={event => setUsername(event.target.value)}
                    disabled={isLoading}
                    required
                />

                <label htmlFor="password">Password </label>
                <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    disabled={isLoading}
                    required
                />
                {sessionExpired && !error && (
                    <p className="login-error" role="alert">Your session has expired. Please log in again.</p>
                )}

                {error && <p className="login-error" role="alert">{error}</p>}

                <button className="send-button" type="submit" disabled={isLoading}>
                    {isLoading ? "Logging In…" : "Login"}
                </button>
            </form>
        </div>
    );
}

export function App() {
    return (
        <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route
                path="/employee"
                element={<RequireRole role="Employee"><EmployeeLayout /></RequireRole>}
            >
                <Route index element={<Navigate to="holiday" replace />} />
                <Route path="holiday" element={<MyHolidayPage />} />
                <Route path="request" element={<RequestHolidayPage />} />
                <Route path="transfer" element={<TransferPage />} />
                <Route path="calendar" element={<EmployeeCalendarPage />} />
            </Route>
            <Route
                path="/admin"
                element={<RequireRole role="Admin"><AdminLayout /></RequireRole>}
            >
                <Route index element={<Navigate to="employees" replace />} />
                <Route path="employees" element={<EmployeesPage />} />
                <Route path="employees/:id" element={<EmployeeDetailPage />} />
                <Route path="employees/new" element={<NewEmployeePage />} />
                <Route path="rules" element={<RulesPage />} />
                <Route path="rules/new" element={<NewRuleSetPage />} />
                <Route path="calendar" element={<CalendarPage />} />
            </Route>
            <Route
                path="/accountant"
                element={<RequireRole role="Accountant"><AccountantLayout /></RequireRole>}
            >
                <Route index element={<Navigate to="requests" replace />} />
                <Route path="requests" element={<RequestsPage />} />
                <Route path="employees" element={<AccountantEmployeesPage />} />
                <Route path="employees/:id" element={<AccountantEmployeeDetailPage />} />
                <Route path="calendar" element={<AccountantCalendarPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;