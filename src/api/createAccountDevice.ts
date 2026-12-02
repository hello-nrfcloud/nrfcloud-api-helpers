import { Type, type Static } from '@sinclair/typebox'
import { validatedFetch } from './validatedFetch.ts'

const CertificateCredentials = Type.Object({
	clientCert: Type.String(),
	privateKey: Type.String(),
})

/**
 * Legacy nRF Cloud API (API key). Used by the MQTT bridge, which connects to
 * nRF Cloud as the account device. There is no replacement in the
 * project-scoped API.
 *
 * @see https://api.nrfcloud.com/v1/#tag/Account-Devices/operation/CreateAccountDevice
 * @deprecated
 */
export const createAccountDevice = async ({
	apiKey,
	endpoint,
}: {
	apiKey: string
	endpoint: URL
}): Promise<Static<typeof CertificateCredentials>> => {
	const vf = validatedFetch({ endpoint, apiKey })
	const maybeResult = await vf(
		{ resource: 'devices/account', method: 'POST' },
		CertificateCredentials,
	)

	if ('error' in maybeResult) {
		throw maybeResult.error
	}

	return {
		clientCert: maybeResult.result.clientCert,
		privateKey: maybeResult.result.privateKey,
	}
}
