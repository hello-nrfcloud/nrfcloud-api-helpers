import { Type, type Static } from '@sinclair/typebox'
import { FetchError } from '../FetchError.ts'
import type { ValidationError } from '../validatedFetch.ts'
import {
	projectRequest,
	validatedProjectFetch,
	type ProjectAPIConfig,
} from './projectFetch.ts'

export const MAX_BULK_DEVICES = 1000

const CreateDevicesResult = Type.Object(
	{
		bulkOpsRequestId: Type.String({ minLength: 1 }),
		url: Type.Optional(Type.String()),
	},
	{ additionalProperties: true },
)

/**
 * Onboards devices in bulk using their certificate.
 *
 * POST /long-range/devices/bulk (text/csv)
 *
 * Use `getProjectBulkOpsRequest` to poll the status.
 */
export const createDevices =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async (
		devices: {
			deviceId: string
			/** ES256 X.509 certificate in PEM format */
			certificate: string
		}[],
	): Promise<
		| { error: FetchError | ValidationError }
		| { result: Static<typeof CreateDevicesResult> }
	> => {
		if (devices.length === 0)
			return { error: new FetchError(-1, 'No devices provided.') }
		if (devices.length > MAX_BULK_DEVICES)
			return {
				error: new FetchError(
					-1,
					`At most ${MAX_BULK_DEVICES} devices can be created at once, got ${devices.length}.`,
				),
			}
		const body = [
			'deviceId,certificate',
			...devices.map(
				// The certificate must end with a newline after -----END CERTIFICATE-----
				// @see https://docs.nrfcloud.com/api/create-bulk-devices
				({ deviceId, certificate }) => `${deviceId},"${certificate.trim()}\n"`,
			),
		].join('\n')
		return validatedProjectFetch(config, fetchImplementation)(
			{
				resource: 'long-range/devices/bulk',
				payload: { type: 'text/csv', body },
			},
			CreateDevicesResult,
		)
	}

/**
 * Deletes a device. This also releases the claim.
 *
 * DELETE /long-range/devices/{deviceId}
 */
export const deleteDevice =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async (
		deviceId: string,
	): Promise<{ error: FetchError } | { success: true }> => {
		const res = await projectRequest(
			config,
			fetchImplementation,
		)({
			resource: `long-range/devices/${encodeURIComponent(deviceId)}`,
			method: 'DELETE',
		})
		if ('error' in res) return res
		return { success: true }
	}

export const ProjectDevice = Type.Object(
	{
		device_serial: Type.String({ minLength: 1 }),
		hardware_version: Type.Optional(Type.Any()),
		nickname: Type.Optional(Type.Union([Type.String(), Type.Null()])),
		cohort: Type.Optional(
			Type.Union([
				Type.Object(
					{
						slug: Type.Optional(Type.String()),
						name: Type.Optional(Type.String()),
					},
					{ additionalProperties: true },
				),
				Type.Null(),
			]),
		),
		created_date: Type.Optional(Type.Union([Type.String(), Type.Null()])),
		last_seen: Type.Optional(Type.Union([Type.String(), Type.Null()])),
	},
	{ additionalProperties: true },
)
export type ProjectDeviceType = Static<typeof ProjectDevice>

const ProjectDevices = Type.Object(
	{
		data: Type.Array(ProjectDevice),
		paging: Type.Optional(
			Type.Object(
				{
					item_count: Type.Optional(Type.Number()),
					total_count: Type.Optional(Type.Number()),
					page: Type.Optional(Type.Number()),
					page_count: Type.Optional(Type.Number()),
					per_page: Type.Optional(Type.Number()),
				},
				{ additionalProperties: true },
			),
		),
	},
	{ additionalProperties: true },
)

/**
 * Lists devices in the project.
 *
 * GET /devices?page=&per_page=&sort=
 */
export const listDevices =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async (options?: {
		page?: number
		perPage?: number
		/**
		 * e.g. `-last_seen` for the most recently seen devices first
		 */
		sort?: string
	}): Promise<
		| { error: FetchError | ValidationError }
		| { result: Static<typeof ProjectDevices> }
	> => {
		const query = new URLSearchParams({
			page: String(options?.page ?? 1),
			per_page: String(options?.perPage ?? 100),
		})
		if (options?.sort !== undefined) query.set('sort', options.sort)
		return validatedProjectFetch(config, fetchImplementation)(
			{ resource: 'devices', query },
			ProjectDevices,
		)
	}

const ProjectDeviceResult = Type.Object(
	{ data: ProjectDevice },
	{ additionalProperties: true },
)

/**
 * Fetches a device of the project.
 *
 * Use `last_seen` to determine whether the device is online, the device state
 * no longer contains `reported.connection.status`.
 *
 * GET /devices/{deviceSerial}
 */
export const getDevice =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async (
		deviceId: string,
	): Promise<
		{ error: FetchError | ValidationError } | { result: ProjectDeviceType }
	> => {
		const res = await validatedProjectFetch(config, fetchImplementation)(
			{ resource: `devices/${encodeURIComponent(deviceId)}` },
			ProjectDeviceResult,
		)
		if ('error' in res) return res
		return { result: res.result.data }
	}
