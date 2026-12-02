import type { SSMClient } from '@aws-sdk/client-ssm'
import {
	remove as deleteSSMSettings,
	get as getSSMSettings,
	put as putSSMSettings,
} from '@bifravst/aws-ssm-settings-helpers'
import { NRFCLOUD_ACCOUNT_SCOPE, nrfCloudAccount } from './scope.ts'

export const defaultApiEndpoint = new URL('https://api.nrfcloud.com')
export const defaultLocationApiEndpoint = new URL(
	'https://api.location.nrfcloud.com',
)
export const defaultCoAPEndpoint = new URL('coaps://coap.nrfcloud.com')

export type Settings = {
	/**
	 * @default https://api.nrfcloud.com
	 */
	apiEndpoint: URL
	/**
	 * Endpoint for the project-scoped location API
	 *
	 * @default https://api.location.nrfcloud.com
	 */
	locationApiEndpoint: URL
	/**
	 * Organization Auth Token (OAT) used for the project-scoped nRF Cloud API.
	 *
	 * @see https://docs.memfault.com/docs/platform/organization-auth-tokens
	 */
	organizationAuthToken: string
	/**
	 * Slug of the organization (Project Settings > General)
	 */
	organizationSlug: string
	/**
	 * Slug of the project (Project Settings > General)
	 */
	projectSlug: string
	/**
	 * Legacy nRF Cloud API key.
	 *
	 * Needed for the legacy FOTA endpoints (`/v1/firmwares`, `/v1/fota-jobs`)
	 * which have no replacement in the project-scoped API.
	 */
	apiKey: string
	coapEndpoint: URL
	coapPort: number
}

export type ProjectAPISettings = Pick<
	Settings,
	| 'apiEndpoint'
	| 'locationApiEndpoint'
	| 'organizationAuthToken'
	| 'organizationSlug'
	| 'projectSlug'
>

export type LegacyAPISettings = {
	apiEndpoint: URL
	apiKey: string
}

const reader = ({
	ssm,
	stackName,
	account,
}: {
	ssm: SSMClient
	stackName: string
	account: string
}) =>
	getSSMSettings(ssm)({
		stackName,
		scope: NRFCLOUD_ACCOUNT_SCOPE,
		context: nrfCloudAccount(account),
	})

/**
 * Returns the settings needed to use the project-scoped nRF Cloud API
 * (`/v1/organizations/<org>/projects/<project>/...`) with an Organization Auth Token.
 */
export const getProjectAPISettings = (args: {
	ssm: SSMClient
	stackName: string
	account: string
}): (() => Promise<ProjectAPISettings>) => {
	const settingsReader = reader(args)
	return async (): Promise<ProjectAPISettings> =>
		validateProjectAPISettings(await settingsReader())
}

/**
 * Returns the settings needed to use the legacy nRF Cloud API with an API key.
 *
 * Only use this for the legacy FOTA endpoints.
 *
 * @deprecated
 */
export const getLegacyAPISettings = (args: {
	ssm: SSMClient
	stackName: string
	account: string
}): (() => Promise<LegacyAPISettings>) => {
	const settingsReader = reader(args)
	return async (): Promise<LegacyAPISettings> => {
		const { apiEndpoint, apiKey } = await settingsReader()
		if (apiKey === undefined)
			throw new Error(`No legacy nRF Cloud API key configured!`)
		return {
			apiEndpoint: toURL(apiEndpoint, defaultApiEndpoint),
			apiKey,
		}
	}
}

export const putSetting = (args: {
	ssm: SSMClient
	stackName: string
	account: string
}): ((
	property: keyof Settings,
	value: string,
	deleteBeforeUpdate: boolean,
) => ReturnType<ReturnType<ReturnType<typeof putSSMSettings>>>) => {
	const settingsWriter = putSSMSettings(args.ssm)({
		stackName: args.stackName,
		scope: NRFCLOUD_ACCOUNT_SCOPE,
		context: nrfCloudAccount(args.account),
	})
	return async (property, value, deleteBeforeUpdate) =>
		settingsWriter({
			property,
			value,
			deleteBeforeUpdate,
		})
}

export const deleteSettings = (args: {
	ssm: SSMClient
	stackName: string
	account: string
}): ((
	property: string,
) => ReturnType<ReturnType<ReturnType<typeof deleteSSMSettings>>>) => {
	const settingsDeleter = deleteSSMSettings(args.ssm)({
		stackName: args.stackName,
		scope: NRFCLOUD_ACCOUNT_SCOPE,
		context: nrfCloudAccount(args.account),
	})
	return async (property) => settingsDeleter({ property })
}

const toURL = (value: string | undefined, defaultValue: URL): URL =>
	value === undefined ? defaultValue : new URL(value)

export const validateProjectAPISettings = (
	p: Record<string, string>,
): ProjectAPISettings => {
	const {
		apiEndpoint,
		locationApiEndpoint,
		organizationAuthToken,
		organizationSlug,
		projectSlug,
	} = p
	if (organizationAuthToken === undefined)
		throw new Error(`No nRF Cloud organization auth token configured!`)
	if (organizationSlug === undefined)
		throw new Error(`No nRF Cloud organization slug configured!`)
	if (projectSlug === undefined)
		throw new Error(`No nRF Cloud project slug configured!`)
	return {
		apiEndpoint: toURL(apiEndpoint, defaultApiEndpoint),
		locationApiEndpoint: toURL(locationApiEndpoint, defaultLocationApiEndpoint),
		organizationAuthToken,
		organizationSlug,
		projectSlug,
	}
}

/**
 * Credentials of the nRF Cloud account device, used by the MQTT bridge.
 *
 * Legacy: the account device is created using the legacy API key
 * (`createAccountDevice`).
 *
 * @deprecated
 */
export type AccountDeviceSettings = {
	accountDeviceClientCert: string
	accountDevicePrivateKey: string
	accountDeviceClientId: string
}

/**
 * @deprecated
 */
export const getAccountDeviceSettings = (args: {
	ssm: SSMClient
	stackName: string
	account: string
}): (() => Promise<AccountDeviceSettings>) => {
	const settingsReader = reader(args)
	return async (): Promise<AccountDeviceSettings> => {
		const {
			accountDeviceClientCert,
			accountDevicePrivateKey,
			accountDeviceClientId,
		} = await settingsReader()
		if (accountDeviceClientCert === undefined)
			throw new Error(
				`No nRF Cloud account device client certificate configured!`,
			)
		if (accountDevicePrivateKey === undefined)
			throw new Error(`No nRF Cloud account device private key configured!`)
		if (accountDeviceClientId === undefined)
			throw new Error(`No nRF Cloud account device client ID configured!`)
		return {
			accountDeviceClientCert,
			accountDevicePrivateKey,
			accountDeviceClientId,
		}
	}
}

/**
 * @deprecated
 */
export const putAccountDeviceSettings = (args: {
	ssm: SSMClient
	stackName: string
	account: string
}): ((settings: AccountDeviceSettings) => Promise<void>) => {
	const settingsWriter = putSSMSettings(args.ssm)({
		stackName: args.stackName,
		scope: NRFCLOUD_ACCOUNT_SCOPE,
		context: nrfCloudAccount(args.account),
	})
	return async (settings): Promise<void> => {
		await Promise.all(
			Object.entries(settings).map(async ([property, value]) =>
				settingsWriter({ property, value }),
			),
		)
	}
}
