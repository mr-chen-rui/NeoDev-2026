export type ApiUser = {
	id: string;
	name: string;
	email: string;
	role: 'student' | 'teacher' | 'admin';
};

const tokenKey = 'neolearn-token';

export function getToken() {
	return typeof localStorage === 'undefined' ? null : localStorage.getItem(tokenKey);
}

export function saveToken(token: string) {
	localStorage.setItem(tokenKey, token);
}

export function clearToken() {
	localStorage.removeItem(tokenKey);
}

export async function apiRequest<T>(
	path: string,
	options: RequestInit = {},
	token = getToken()
): Promise<T> {
	const headers = new Headers(options.headers);
	if (options.body && !headers.has('Content-Type')) {
		headers.set('Content-Type', 'application/json');
	}
	if (token) headers.set('Authorization', `Bearer ${token}`);

	let response: Response;
	try {
		response = await fetch(`/api${path}`, {
			...options,
			headers,
			cache: 'no-store'
		});
	} catch (error) {
		throw new Error(
			`Could not reach the classroom API. Make sure the backend is running. ${error instanceof Error ? error.message : ''}`
		);
	}

	const body: unknown = await response.json().catch(() => null);
	if (!response.ok) {
		const message =
			body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
				? body.error
				: `Request failed: ${response.status===404 ? "Could not find server" : response.status}`;
		throw new Error(message);
	}
	return body as T;
}
