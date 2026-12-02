import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { validateProjectAPISettings } from './settings.ts'

void describe('validateProjectAPISettings()', () => {
	void it('should apply defaults', () =>
		assert.deepEqual(
			validateProjectAPISettings({
				organizationAuthToken: 'oat_foo',
				organizationSlug: 'some-org',
				projectSlug: 'some-project',
			}),
			{
				apiEndpoint: new URL('https://api.nrfcloud.com'),
				locationApiEndpoint: new URL('https://api.location.nrfcloud.com'),
				organizationAuthToken: 'oat_foo',
				organizationSlug: 'some-org',
				projectSlug: 'some-project',
			},
		))

	for (const missing of [
		'organizationAuthToken',
		'organizationSlug',
		'projectSlug',
	]) {
		void it(`should throw if ${missing} is missing`, () => {
			const settings: Record<string, string> = {
				organizationAuthToken: 'oat_foo',
				organizationSlug: 'some-org',
				projectSlug: 'some-project',
			}
			delete settings[missing]
			assert.throws(() => validateProjectAPISettings(settings))
		})
	}
})
