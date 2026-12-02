import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getLocationHistory } from './locationHistory.ts'
import APIresponse from './test-data/location.json' with { type: 'json' }
import { callOf, config, fakeFetch } from './testConfig.ts'

void describe('getLocationHistory()', () => {
	void it('return the location history', async () => {
		const f = fakeFetch(() => Response.json(APIresponse))
		const res = await getLocationHistory(
			{ ...config, endpoint: new URL('https://location.example.com/') },
			f,
		)({
			deviceId: 'oob-355025930003742',
			start: new Date('2024-06-04T00:00:00.000Z'),
		})
		assert.equal(
			callOf(f).url,
			'https://location.example.com/v1/organizations/some-org/projects/some-project/location/history?pageLimit=100&deviceId=oob-355025930003742&start=2024-06-04T00%3A00%3A00.000Z',
		)
		assert.equal('error' in res, false)
		assert('result' in res)
		assert.partialDeepStrictEqual(res.result, {
			items: [
				{
					id: '3b45f2db-3b0c-4be8-be9a-273f12697fc4',
					deviceId: 'oob-355025930003742',
					serviceType: 'MCELL',
					insertedAt: '2024-06-04T09:54:52.651Z',
					uncertainty: '301',
					lat: '59.92335269',
					lon: '10.68829941',
					meta: {},
				},
			],
			total: 100,
		})
		assert(res.result.pageNextToken !== undefined)
	})
})
