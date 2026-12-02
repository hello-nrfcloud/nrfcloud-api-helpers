import type { FetchError } from '../FetchError.ts'
import type { ValidationError } from '../validatedFetch.ts'
import {
	LocationHistoryType,
	type LocationHistory,
} from './LocationHistorySchema.ts'
import { validatedProjectFetch, type ProjectAPIConfig } from './projectFetch.ts'

/**
 * Fetches the location history of a device.
 *
 * `config.endpoint` must point to the location API endpoint,
 * e.g. https://api.location.nrfcloud.com
 *
 * GET /location/history
 *
 * @see https://docs.memfault.com/docs/nrfcloud/location-services-transition
 */
export const getLocationHistory =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async ({
		deviceId,
		pageNextToken,
		start,
		end,
	}: {
		deviceId: string
		pageNextToken?: string
		start?: Date
		end?: Date
	}): Promise<
		{ error: FetchError | ValidationError } | { result: LocationHistory }
	> => {
		const query = new URLSearchParams({
			pageLimit: '100',
			deviceId,
		})
		if (start !== undefined) query.set('start', start.toISOString())
		if (end !== undefined) query.set('end', end.toISOString())
		if (pageNextToken !== undefined) query.set('pageNextToken', pageNextToken)
		return validatedProjectFetch(config, fetchImplementation)(
			{ resource: 'location/history', query },
			LocationHistoryType,
		)
	}
