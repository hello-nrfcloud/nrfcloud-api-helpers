import { Type } from '@sinclair/typebox'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { FetchError } from '../FetchError.ts'
import { ValidationError } from '../validatedFetch.ts'
import {
	projectRequest,
	projectResourceURL,
	validatedProjectFetch,
} from './projectFetch.ts'
import { callOf, config, fakeFetch } from './testConfig.ts'

void describe('projectResourceURL()', () => {
	void it('should build the project-scoped URL', () =>
		assert.equal(
			projectResourceURL(
				config,
				'long-range/devices/oob-1/state',
				new URLSearchParams({ force: 'true' }),
			).toString(),
			'https://api.example.com/v1/organizations/some-org/projects/some-project/long-range/devices/oob-1/state?force=true',
		))

	void it('should not add an empty query string', () =>
		assert.equal(
			projectResourceURL(config, '/devices', new URLSearchParams()).toString(),
			'https://api.example.com/v1/organizations/some-org/projects/some-project/devices',
		))
})

void describe('projectRequest()', () => {
	void it('should send the organization auth token as Bearer token', async () => {
		const f = fakeFetch(() => Response.json({}))
		await projectRequest(config, f)({ resource: 'devices' })
		const { init } = callOf(f)
		assert.equal(
			(init.headers as Record<string, string>).Authorization,
			'Bearer oat_some-token',
		)
		assert.equal(init.method, 'GET')
	})

	void it('should handle 202 responses without a body', async () => {
		const res = await projectRequest(
			config,
			fakeFetch(() => new Response(null, { status: 202 })),
		)({ resource: 'devices/foo', method: 'DELETE' })
		assert.deepEqual(res, { result: undefined, status: 202 })
	})

	void it('should return errors', async () => {
		const res = await projectRequest(
			config,
			fakeFetch(
				() =>
					new Response(JSON.stringify({ message: 'Not found' }), {
						status: 404,
					}),
			),
		)({ resource: 'devices/foo' })
		assert.ok('error' in res)
		assert.ok(res.error instanceof FetchError)
		assert.equal(res.error.statusCode, 404)
		assert.equal(res.error.message, JSON.stringify({ message: 'Not found' }))
	})

	void it('should send the payload', async () => {
		const f = fakeFetch(() => Response.json({}))
		await projectRequest(
			config,
			f,
		)({
			resource: 'devices',
			payload: { type: 'text/csv', body: 'a,b' },
		})
		const { init } = callOf(f)
		assert.equal(init.method, 'POST')
		assert.equal(init.body, 'a,b')
		assert.equal(
			(init.headers as Record<string, string>)['Content-Type'],
			'text/csv',
		)
	})
})

void describe('validatedProjectFetch()', () => {
	void it('should return validation errors', async () => {
		const res = await validatedProjectFetch(
			config,
			fakeFetch(() => Response.json({ foo: 42 })),
		)({ resource: 'devices' }, Type.Object({ foo: Type.String() }))
		assert.ok('error' in res)
		assert.ok(res.error instanceof ValidationError)
	})
})
