import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getBulkOpsRequest } from './bulkOps.ts'
import {
	createDevices,
	deleteDevice,
	getDevice,
	listDevices,
	MAX_BULK_DEVICES,
} from './devices.ts'
import { callOf, config, fakeFetch } from './testConfig.ts'

const base =
	'https://api.example.com/v1/organizations/some-org/projects/some-project'

const cert = `-----BEGIN CERTIFICATE-----
MIIBfoo
-----END CERTIFICATE-----
`

void describe('createDevices()', () => {
	void it('should POST a CSV', async () => {
		const f = fakeFetch(() =>
			Response.json(
				{ bulkOpsRequestId: '01EZZJVDQJPWT7V4FWNVDHNMM5', url: 'https://x' },
				{ status: 202 },
			),
		)
		const res = await createDevices(
			config,
			f,
		)([
			{ deviceId: 'oob-1', certificate: cert },
			{ deviceId: 'oob-2', certificate: cert },
		])
		assert.ok('result' in res)
		assert.equal(res.result.bulkOpsRequestId, '01EZZJVDQJPWT7V4FWNVDHNMM5')
		const { url, init } = callOf(f)
		assert.equal(url, `${base}/long-range/devices/bulk`)
		assert.equal(init.method, 'POST')
		assert.equal(
			(init.headers as Record<string, string>)['Content-Type'],
			'text/csv',
		)
		assert.equal(
			init.body,
			[
				'deviceId,certificate',
				`oob-1,"${cert.trim()}\n"`,
				`oob-2,"${cert.trim()}\n"`,
			].join('\n'),
		)
	})

	void it('should reject too many devices', async () => {
		const f = fakeFetch(() => Response.json({}))
		const res = await createDevices(
			config,
			f,
		)(
			Array.from({ length: MAX_BULK_DEVICES + 1 }, (_, i) => ({
				deviceId: `oob-${i}`,
				certificate: cert,
			})),
		)
		assert.ok('error' in res)
		assert.equal(f.mock.callCount(), 0)
	})
})

void describe('getBulkOpsRequest()', () => {
	void it('should return the status', async () => {
		const f = fakeFetch(() =>
			Response.json({
				status: 'FAILED',
				errorSummary: {
					errorCount: 1,
					errors: [{ row: 1, deviceId: 'oob-1', error: 'Invalid cert' }],
				},
			}),
		)
		const res = await getBulkOpsRequest(config, f)('some-id')
		assert.equal(callOf(f).url, `${base}/bulk-ops-requests/some-id`)
		assert.ok('result' in res)
		assert.equal(res.result.status, 'FAILED')
		assert.equal(res.result.errorSummary?.errorCount, 1)
	})
})

void describe('deleteDevice()', () => {
	void it('should DELETE the device', async () => {
		const f = fakeFetch(() => new Response(null, { status: 202 }))
		const res = await deleteDevice(config, f)('oob-1')
		assert.deepEqual(res, { success: true })
		const { url, init } = callOf(f)
		assert.equal(url, `${base}/long-range/devices/oob-1`)
		assert.equal(init.method, 'DELETE')
	})
})

void describe('listDevices()', () => {
	void it('should list devices', async () => {
		const f = fakeFetch(() =>
			Response.json({
				data: [
					{
						device_serial: 'oob-1',
						cohort: { slug: 'default', name: 'Default' },
						some_other_property: true,
					},
				],
				paging: { page: 1, per_page: 100, total_count: 1 },
			}),
		)
		const res = await listDevices(config, f)({ page: 2 })
		assert.equal(callOf(f).url, `${base}/devices?page=2&per_page=100`)
		assert.ok('result' in res)
		assert.equal(res.result.data[0]?.device_serial, 'oob-1')
	})
})

void describe('getDevice()', () => {
	void it('should unwrap the device', async () => {
		const f = fakeFetch(() =>
			Response.json({
				data: {
					id: 42,
					device_serial: 'oob-1',
					last_seen: '2026-12-02T10:33:00Z',
					staged: false,
				},
			}),
		)
		const res = await getDevice(config, f)('oob-1')
		assert.equal(callOf(f).url, `${base}/devices/oob-1`)
		assert.ok('result' in res)
		assert.equal(res.result.device_serial, 'oob-1')
		assert.equal(res.result.last_seen, '2026-12-02T10:33:00Z')
	})
})

void describe('listDevices() sort', () => {
	void it('should pass the sort parameter', async () => {
		const f = fakeFetch(() => Response.json({ data: [] }))
		await listDevices(config, f)({ sort: '-last_seen' })
		assert.equal(
			callOf(f).url,
			`${base}/devices?page=1&per_page=100&sort=-last_seen`,
		)
	})
})
