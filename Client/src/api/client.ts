import { Api } from "./Api";
import { API_URL } from "@/config.ts";

/** Fired when the backend says our token is no longer valid. AuthProvider listens for it. */
export const UNAUTHORIZED_EVENT = "auth:unauthorized";

export const api = new Api<string | null>({
    baseUrl: API_URL,
    securityWorker: (token) =>
        token ? { headers: { Authorization: `Bearer ${token}` } } : {},
    customFetch: async (...args) => {
        const response = await fetch(...args);
        if (response.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
        return response;
    },
});

api.setSecurityData(sessionStorage.getItem("token"));