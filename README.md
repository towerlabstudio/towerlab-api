# towerlab-api

the backend for `towerlab-plugin` and other towerlab products.

so far, this is only used for version control and MAYBE occasional telemetry if i ever get around to implementing it (and if it'll even be needed).

# docs

base url: `https://towerlab.acdev.app`

## GET /api/version

retrieves the latest published TowerLab version information.

**authentication:** none required.

**response: 200 OK**

```json
{
	"version": "0.2.1+42",
	"lastUpdated": "2026-12-14T12:00:00.000Z"
}
```

### version formatting

TowerLab uses the following version format:

`<MAJOR>.<MINOR>.<PATCH>+<BUILD>[H]`

for example:

- `0.2.1+42`
- `0.2.2+43`
- `1.0.3+21H`

the individual components mean:

- `MAJOR.MINOR.PATCH` -- semantic versioning.
- `BUILD` -- unique build number, allowing multiple builds under the same semantic version.
- `H` -- indicates an urgent hotfix.

the `H` suffix is optional and is used to highlight urgent updates to users. it does not affect version comparison. the order of importance is `MAJOR` > `MINOR` > `PATCH` > `BUILD`, meanwhile `H` is purely cosmetical.

## POST /api/version

publishes updated version information. intended for automated deployments through GitHub Actions.

**authentication:** Bearer token required.

**headers:**

```http
Authorization: Bearer YOUR_API_TOKEN
Content-Type: application/json
```

**request body:**

only the version string needs to be provided. `lastUpdated` is generated automatically by the backend.

```json
{
	"version": "0.2.2+43"
}
```

**response: 200 OK**

```json
{
	"success": true
}
```

### errors

| Status | Meaning                                |
| ------ | -------------------------------------- |
| `400`  | Malformed JSON or invalid version data |
| `401`  | Missing or invalid API token           |
| `413`  | Request body exceeds 16 KiB            |
| `500`  | Internal server error                  |
| `404`  | Unknown endpoint                       |

# development

1. clone the repository and install Node.js 24 LTS.

```sh
git clone https://github.com/towerlabstudio/towerlab-api.git
cd towerlab-api
```

2. install dependencies (if any).

3. create a `.env` file based on `.env.example`.

make sure `API_TOKEN` is configured. the server will refuse to start without it.

### Coolify setup

you MUST create a **Persistent Storage File Mount** (not a Volume Mount) for the version manifest:

- **Source:** `version.json`
- **Destination:** `/app/data/version.json`

the backend reads and writes this file directly.

if the file mount is missing, the backend will still start, but it will create a default manifest containing `0.0.0+0`. obviously, that's not the version you want users receiving.

### environment variables

| Variable       | Default                  | Description                             |
| -------------- | ------------------------ | --------------------------------------- |
| `PORT`         | `3000`                   | Server listening port                   |
| `VERSION_PATH` | `/app/data/version.json` | Path to the version manifest            |
| `API_TOKEN`    | None                     | Secret required for publishing versions |
