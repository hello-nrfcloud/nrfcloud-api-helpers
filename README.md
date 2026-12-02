# nRF Cloud API helpers [![npm version](https://img.shields.io/npm/v/@hello.nrfcloud.com/nrfcloud-api-helpers.svg)](https://www.npmjs.com/package/@hello.nrfcloud.com/nrfcloud-api-helpers)

[![GitHub Actions](https://github.com/hello-nrfcloud/nrfcloud-api-helpers/workflows/Test%20and%20Release/badge.svg)](https://github.com/hello-nrfcloud/nrfcloud-api-helpers/actions)
[![semantic-release](https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg)](https://github.com/semantic-release/semantic-release)
[![Renovate](https://img.shields.io/badge/renovate-enabled-brightgreen.svg)](https://renovatebot.com)
[![@commitlint/config-conventional](https://img.shields.io/badge/%40commitlint-config--conventional-brightgreen)](https://github.com/conventional-changelog/commitlint/tree/master/@commitlint/config-conventional)
[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg)](https://github.com/prettier/prettier/)
[![ESLint: TypeScript](https://img.shields.io/badge/ESLint-TypeScript-blue.svg)](https://github.com/typescript-eslint/typescript-eslint)

Helper functions for integrating nRF Cloud APIs in AWS lambdas written in
TypeScript.

## Installation

    npm i --save --save-exact @hello.nrfcloud.com/nrfcloud-api-helpers

## Node & NPM

This project requires Node.js `>=24.19.0 <25 || >=26.13.1 <27` and npm
`>=12.2.3 <13` (enforced via `check-node-version` on `npm install` and
`npm ci`).

The check is skipped during `npm publish` and `npm pack`, because
`semantic-release` bundles its own npm (`@semantic-release/npm` depends on
`npm@^11.6.2`) and runs the publish with that version rather than the one
installed in CI.

## TypeScript 6 and 7

This repo
[runs TypeScript 6 and 7 side by side](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0),
[so that eslint works](https://github.com/typescript-eslint/typescript-eslint/issues/10940#issuecomment-4922812181).

## nRF Cloud project API

With the
[transition of nRF Cloud to Memfault](https://docs.memfault.com/docs/nrfcloud/transition-guide)
the nRF Cloud REST API is scoped to an organization and project
(`/v1/organizations/<org>/projects/<project>/...`) and is authenticated using an
[Organization Auth Token (OAT)](https://docs.memfault.com/docs/platform/organization-auth-tokens).

The helpers in `@hello.nrfcloud.com/nrfcloud-api-helpers/api` (`getDeviceState`,
`updateDeviceState`, `getLocationHistory`, `createDevices`, `getBulkOpsRequest`,
`deleteDevice`, `getDevice`, `listDevices`) all take a `ProjectAPIConfig`:

```typescript
import { getProjectAPISettings } from "@hello.nrfcloud.com/nrfcloud-api-helpers/settings";
import { getDeviceState } from "@hello.nrfcloud.com/nrfcloud-api-helpers/api";

const { apiEndpoint, organizationAuthToken, organizationSlug, projectSlug } =
  await getProjectAPISettings({ ssm, stackName })();

const state = await getDeviceState({
  endpoint: apiEndpoint,
  organizationAuthToken,
  organizationSlug,
  projectSlug,
})("oob-352656108602296");
```

`getLocationHistory` must be called with the `locationApiEndpoint` as the
`endpoint`.

The settings are read from SSM parameters under
`/<stackName>/thirdParty/nordic/`. Only a single nRF Cloud account is supported.

### Legacy FOTA

The legacy FOTA endpoints (`getFOTABundles`, `createFOTAJob`, `getFOTAJob`,
`cancelFOTAJob`) have no replacement in the project API and still use the legacy
API key (`getLegacyAPISettings`). They will be removed once FOTA has been
migrated to
[Memfault OTA](https://docs.memfault.com/docs/nrfcloud/fota-transition).

### Legacy account device

The MQTT bridge connects to nRF Cloud as the account device. The account device
helpers (`createAccountDevice`, `deleteAccountDevice`, `getAccountInfo`) have no
replacement in the project API and use the legacy API key
(`getLegacyAPISettings`). The account device credentials are stored with
`putAccountDeviceSettings` and read with `getAccountDeviceSettings`.
