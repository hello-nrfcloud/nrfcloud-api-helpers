import { Type, type Static } from '@sinclair/typebox'
import type { FetchError } from '../FetchError.ts'
import type { ValidationError } from '../validatedFetch.ts'
import { validatedProjectFetch, type ProjectAPIConfig } from './projectFetch.ts'

export const BulkOpsRequest = Type.Object(
	{
		status: Type.Union([
			Type.Literal('IN_PROGRESS'),
			Type.Literal('SUCCEEDED'),
			Type.Literal('FAILED'),
		]),
		errorSummary: Type.Optional(
			Type.Object(
				{
					errorCount: Type.Number(),
					errors: Type.Array(
						Type.Object(
							{
								row: Type.Number(),
								deviceId: Type.Optional(Type.String()),
								error: Type.String(),
							},
							{ additionalProperties: true },
						),
					),
				},
				{ additionalProperties: true },
			),
		),
	},
	{ additionalProperties: true },
)
export type BulkOpsRequestType = Static<typeof BulkOpsRequest>

/**
 * GET /bulk-ops-requests/{id}
 */
export const getBulkOpsRequest =
	(config: ProjectAPIConfig, fetchImplementation?: typeof fetch) =>
	async (
		bulkOpsRequestId: string,
	): Promise<
		{ error: FetchError | ValidationError } | { result: BulkOpsRequestType }
	> =>
		validatedProjectFetch(config, fetchImplementation)(
			{
				resource: `bulk-ops-requests/${encodeURIComponent(bulkOpsRequestId)}`,
			},
			BulkOpsRequest,
		)
