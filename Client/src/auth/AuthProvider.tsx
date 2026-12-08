import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";
import type { LoginRequest, LoginResponse } from "@/api/Api";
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
        let data: LoginResponse;

        try {
            const res = await api.login.loginCreate(request);
            data = res.data;
        } catch (err) {
            // The generated client throws the Response itself when the status isn't 2xx,
            // and fetch throws a TypeError when the server can't be reached.
            if (err instanceof Response) {
                if (err.status === 401) throw new Error("Incorrect username or password.");
                throw new Error("Login failed. Please try again later.");
            }
            throw new Error("Could not reach the server. Please try again.");
        }

        if (typeof data.token !== "string" || !data.token || !data.role) {
            throw new Error("The server returned an invalid response.");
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