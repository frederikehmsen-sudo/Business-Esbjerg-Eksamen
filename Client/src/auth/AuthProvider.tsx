import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";
import type { LoginRequest } from "../models/login-request";
import type { LoginResponse } from "../models/login-response";
import { API_URL } from "@/config.ts";
import { api, UNAUTHORIZED_EVENT } from "@/api/client";

interface AuthContextValue {
    token: string | null;
    role: string | null;
    sessionExpired: boolean;
    login: (request: LoginRequest) => Promise<string>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(() =>
        sessionStorage.getItem("token"),
    );
    const [role, setRole] = useState<string | null>(() =>
        sessionStorage.getItem("role"),
    );
    const [sessionExpired, setSessionExpired] = useState(false);

    // When any API call returns 401, log out. RequireRole then sends the user to the login page.
    useEffect(() => {
        function handleUnauthorized() {
            if (!sessionStorage.getItem("token")) return; // already logged out
            logout();
            setSessionExpired(true);
        }
        window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
        return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    }, []);


    async function login(request: LoginRequest) {
        let response: Response;

        try {
            response = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(request),
            });
        } catch {
            throw new Error("Could not reach the server. Please try again.");
        }

        if (response.status === 401) {
            throw new Error("Incorrect username or password.");
        }

        if (!response.ok) {
            throw new Error("Login failed. Please try again later.");
        }

        const data: LoginResponse = await response.json();

        if (typeof data.token !== "string" || !data.token) {
            throw new Error("The server returned an invalid token.");
        }

        sessionStorage.setItem("token", data.token);
        sessionStorage.setItem("role", data.role);
        api.setSecurityData(data.token);
        setToken(data.token);
        setRole(data.role);
        setSessionExpired(false);
        return data.role;
    }

    function logout() {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
        api.setSecurityData(null);
        setToken(null);
        setRole(null);
    }

    return (
        <AuthContext.Provider value={{ token, role, sessionExpired, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside an AuthProvider.");
    }

    return context;
}