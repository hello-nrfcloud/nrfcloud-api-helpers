import { mock } from 'node:test'
import type { ProjectAPIConfig } from './projectFetch.ts'

export const config: ProjectAPIConfig = {
	endpoint: new URL('https://api.example.com/'),
	organizationAuthToken: 'oat_some-token',
	organizationSlug: 'some-org',
	projectSlug: 'some-project',
}

export const fakeFetch = (
	response: () => Response,
): ReturnType<typeof mock.fn<typeof fetch>> =>
	mock.fn<typeof fetch>(async () => Promise.resolve(response()))

export const callOf = (
	f: ReturnType<typeof fakeFetch>,
	n = 0,
): { url: string; init: RequestInit } => {
	const call = f.mock.calls[n]
	if (call === undefined) throw new Error(`No call ${n}!`)
	const input = call.arguments[0]
	return {
		url:
			input instanceof Request
				? input.url
				: typeof input === 'string'
					? input
					: (input?.toString() ?? ''),
		init: call.arguments[1] ?? {},
	}
}
