import 'dotenv/config';
import { env } from 'node:process';
import type { RequestHandler } from './$types';

const forward: RequestHandler = async ({ request, url, fetch }) => {
	const backendUrl = env.CLASSROOM_API_URL ?? 'http://localhost:3000';
	const target = new URL(`${url.pathname}${url.search}`, backendUrl);
	const headers = new Headers();

	for (const header of ['authorization', 'content-type', 'accept']) {
		const value = request.headers.get(header);
		if (value) headers.set(header, value);
	}

	const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
	const upstream = await fetch(target, {
		method: request.method,
		headers,
		body: hasBody ? await request.arrayBuffer() : undefined,
		redirect: 'manual'
	});

	const responseHeaders = new Headers();
	const contentType = upstream.headers.get('content-type');
	if (contentType) responseHeaders.set('content-type', contentType);
	return new Response(upstream.body, {
		status: upstream.status,
		headers: responseHeaders
	});
};

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
