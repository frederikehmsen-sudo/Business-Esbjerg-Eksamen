/** Turns an error from an API call into a message we can show the user. */
export async function getErrorMessage(err: unknown): Promise<string> {
    if (err instanceof Response) {
        if (err.status === 401) return "Your session has expired. Please log in again.";
        if (err.status === 403) return "You don't have permission to do this.";
        // Never show server internals (stack traces etc.) to the user
        if (err.status >= 500) return "Something went wrong on the server. Please try again.";

        const text = await err.text().catch(() => "");
        if (text) {
            try {
                const json = JSON.parse(text);
                // ASP.NET validation errors: { errors: { Email: ["..."] } }
                if (json?.errors) return Object.values(json.errors).flat().join(" ");
                return json?.detail ?? json?.title ?? text;
            } catch {
                return text; // plain-text message from our controllers
            }
        }
        return `Request failed (${err.status}).`;
    }
    return "Could not reach the server. Please try again.";
}