import { Type, type Static } from '@sinclair/typebox'
import type { FetchError } from '../FetchError.ts'
import type { ValidationError } from '../validatedFetch.ts'
import {
	JSONProjectPayload,
	projectRequest,
	validatedProjectFetch,
	type ProjectAPIConfig,
} from './projectFetch.ts'

const StateSection = Type.Record(Type.String({ minLength: 1 }), Type.Any())

/**
 * @see https://docs.memfault.com/docs/nrfcloud/device-shadow-transition
 */
export const DeviceState = Type.Object(
	{
		reported: Type.Optional(StateSection),
		desired: Type.Optional(StateSection),
		delta: Type.Optional(StateSection),
		metadata: Type.Optional(StateSection),
		version: Type.Number(),
	},
	{ additionalProperties: true },
)
export type DeviceStateType = Static<typeof DeviceState>

/**
 * Fetches the device state (shadow).
 *
 * GET /long-range/devices/{deviceId}/state
 */
export const getDeviceState =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async (
		deviceId: string,
	): Promise<
		{ error: FetchError | ValidationError } | { result: DeviceStateType }
	> =>
		validatedProjectFetch(config, fetchImplementation)(
			{
				resource: `long-range/devices/${encodeURIComponent(deviceId)}/state`,
			},
			DeviceState,
		)

/**
 * Patches the device state (shadow). The patch is merged, `null` deletes a key.
 *
 * PATCH /long-range/devices/{deviceId}/state
 */
export const updateDeviceState =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async (
		deviceId: string,
		state: {
			desired?: Record<string, any>
			reported?: Record<string, any>
		},
		options?: {
			/**
			 * Allow writing platform-owned paths
			 */
			force?: boolean
		},
	): Promise<{ error: FetchError } | { success: true }> => {
		const res = await projectRequest(
			config,
			fetchImplementation,
		)({
			resource: `long-range/devices/${encodeURIComponent(deviceId)}/state`,
			method: 'PATCH',
			payload: JSONProjectPayload(state),
			query:
				options?.force === true
					? new URLSearchParams({ force: 'true' })
					: undefined,
		})
		if ('error' in res) return res
		return { success: true }
	}
