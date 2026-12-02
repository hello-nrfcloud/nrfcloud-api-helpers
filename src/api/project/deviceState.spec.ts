import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getDeviceState, updateDeviceState } from './deviceState.ts'
import { callOf, config, fakeFetch } from './testConfig.ts'

const base =
	'https://api.example.com/v1/organizations/some-org/projects/some-project'

void describe('getDeviceState()', () => {
	void it('should return the state', async () => {
		const f = fakeFetch(() =>
			Response.json({
				reported: {
					device: { connectionInfo: { protocol: 'CoAP', method: 'LTE' } },
				},
				desired: {},
				delta: {},
				metadata: {},
				version: 42,
			}),
		)
		const res = await getDeviceState(config, f)('oob-352656108602296')
		assert.equal(
			callOf(f).url,
			`${base}/long-range/devices/oob-352656108602296/state`,
		)
		assert.ok('result' in res)
		assert.equal(res.result.version, 42)
		assert.deepEqual(res.result.reported, {
			device: { connectionInfo: { protocol: 'CoAP', method: 'LTE' } },
		})
	})
})

void describe('updateDeviceState()', () => {
	void it('should PATCH the state and handle 202 without body', async () => {
		const f = fakeFetch(() => new Response(null, { status: 202 }))
		const res = await updateDeviceState(config, f)('oob-352656108602296', {
			desired: { config: { activeMode: true } },
		})
		assert.deepEqual(res, { success: true })
		const { url, init } = callOf(f)
		assert.equal(url, `${base}/long-range/devices/oob-352656108602296/state`)
		assert.equal(init.method, 'PATCH')
		assert.equal(
			init.body,
			JSON.stringify({ desired: { config: { activeMode: true } } }),
		)
		assert.equal(
			(init.headers as Record<string, string>)['Content-Type'],
			'application/json',
		)
	})

	void it('should pass force', async () => {
		const f = fakeFetch(() => new Response(null, { status: 202 }))
		await updateDeviceState(config, f)(
			'oob-1',
			{ reported: { foo: 'bar' } },
			{ force: true },
		)
		assert.equal(
			callOf(f).url,
			`${base}/long-range/devices/oob-1/state?force=true`,
		)
	})

	void it('should return errors', async () => {
		const res = await updateDeviceState(
			config,
			fakeFetch(
				() =>
					new Response(JSON.stringify({ message: 'Invalid request.' }), {
						status: 422,
					}),
			),
		)('oob-1', { desired: { pairing: {} } })
		assert.ok('error' in res)
		assert.equal(res.error.statusCode, 422)
	})
})
