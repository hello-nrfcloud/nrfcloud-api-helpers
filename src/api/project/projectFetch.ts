import { validateWithTypeBox } from '@hello.nrfcloud.com/proto'
import { type Static, type TSchema } from '@sinclair/typebox'
import { FetchError } from '../FetchError.ts'
import { slashless } from '../slashless.ts'
import { ValidationError } from '../validatedFetch.ts'

/**
 * Configuration for the project-scoped nRF Cloud API.
 *
 * @see https://docs.memfault.com/docs/nrfcloud/rest-api-transition
 */
export type ProjectAPIConfig = {
	/**
	 * @example https://api.nrfcloud.com
	 */
	endpoint: URL
	/**
	 * Organization Auth Token (OAT)
	 *
	 * @see https://docs.memfault.com/docs/platform/organization-auth-tokens
	 */
	organizationAuthToken: string
	organizationSlug: string
	projectSlug: string
}

export type ProjectRequestPayload = {
	/** The content-type of body */
	type: string
	body: string
}

export type ProjectRequest = {
	/**
	 * Resource relative to `/v1/organizations/<org>/projects/<project>/`
	 */
	resource: string
	method?: string
	payload?: ProjectRequestPayload
	query?: URLSearchParams
}

export const projectResourceURL = (
	{
		endpoint,
		organizationSlug,
		projectSlug,
	}: Omit<ProjectAPIConfig, 'organizationAuthToken'>,
	resource: string,
	query?: URLSearchParams,
): URL =>
	new URL(
		`${slashless(endpoint)}/v1/organizations/${encodeURIComponent(organizationSlug)}/projects/${encodeURIComponent(projectSlug)}/${resource.replace(/^\//, '')}${query !== undefined && query.size > 0 ? `?${query.toString()}` : ''}`,
	)

const readBody = async (response: Response): Promise<unknown> => {
	if (response.status === 204) return undefined
	if (response.headers?.get('content-length') === '0') return undefined
	const text = await response.text()
	if (text.length === 0) return undefined
	try {
		return JSON.parse(text)
	} catch {
		return text
	}
}

const toError = async (response: Response): Promise<FetchError> => {
	let message = 'No content returned from server'
	try {
		const text = await response.text()
		if (text.length > 0) message = text
	} catch {
		// ignore
	}
	return new FetchError(response.status, message)
}

/**
 * Sends a request to the project-scoped nRF Cloud API.
 *
 * Responses without a body (e.g. `202 Accepted`) resolve to `{ result: undefined }`.
 */
export const projectRequest =
	(
		{ organizationAuthToken, ...config }: ProjectAPIConfig,
		fetchImplementation?: typeof fetch,
	) =>
	async ({
		resource,
		method,
		payload,
		query,
	}: ProjectRequest): Promise<
		{ error: FetchError } | { result: unknown; status: number }
	> => {
		const headers: Record<string, string> = {
			Authorization: `Bearer ${organizationAuthToken}`,
			Accept: 'application/json; charset=utf-8',
		}
		const init: RequestInit = {
			method: method ?? (payload !== undefined ? 'POST' : 'GET'),
			headers,
		}
		if (payload !== undefined) {
			headers['Content-Type'] = payload.type
			init.body = payload.body
		}
		try {
			const response = await (fetchImplementation ?? fetch)(
				projectResourceURL(config, resource, query),
				init,
			)
			if (!response.ok) return { error: await toError(response) }
			return { result: await readBody(response), status: response.status }
		} catch (error) {
			return {
				error: new FetchError(-1, (error as Error).message ?? 'Request failed'),
			}
		}
	}

/**
 * Like `projectRequest`, but validates the response body against the given schema.
 */
export const validatedProjectFetch =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async <Schema extends TSchema>(
		params: ProjectRequest,
		schema: Schema,
	): Promise<
		{ error: FetchError | ValidationError } | { result: Static<Schema> }
	> => {
		const res = await projectRequest(config, fetchImplementation)(params)
		if ('error' in res) return res
		const maybeValid = validateWithTypeBox(schema)(res.result)
		if ('errors' in maybeValid) {
			console.error('Validation failed', { error: maybeValid.errors })
			return { error: new ValidationError(maybeValid.errors) }
		}
		return { result: maybeValid.value }
	}

export const JSONProjectPayload = (
	payload: Record<string, unknown>,
): ProjectRequestPayload => ({
	type: 'application/json',
	body: JSON.stringify(payload),
})
