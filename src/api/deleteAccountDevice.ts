import { slashless } from './slashless.ts'

/**
 * Legacy nRF Cloud API (API key). Used by the MQTT bridge, which connects to
 * nRF Cloud as the account device. There is no replacement in the
 * project-scoped API.
 *
 * @deprecated
 */
export const deleteAccountDevice = async ({
	apiKey,
	endpoint,
}: {
	apiKey: string
	endpoint: URL
}): Promise<void> => {
	await fetch(`${slashless(endpoint)}/v1/devices/account`, {
		method: 'DELETE',
		headers: {
			Authorization: `Bearer ${apiKey}`,
		},
	})
}
