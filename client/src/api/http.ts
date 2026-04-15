export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const isFormDataBody = init.body instanceof FormData;

  const response = await fetch(path, {
    credentials: "include",
    headers: isFormDataBody
      ? init.headers
      : {
          "Content-Type": "application/json",
          ...(init.headers || {}),
        },
    ...init,
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    let message = `Request failed with status ${response.status}`;
    if (contentType.includes("application/json")) {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        message = body.error;
      }
    } else {
      const text = await response.text();
      if (text.trim()) {
        message = text;
      }
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
