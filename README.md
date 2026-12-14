# towerlab-api

the backend for `towerlab-plugin` and other towerlab products. so far this will be only used for version control and MAYBE occasional telemetry if i will ever get to implementing that/if it will be even needed

# docs

base url: `https://towerlab.acdev.app`

## GET /api/version

retrieves the latest published TowerLab version information.

**authentication:** none required.

**response: 200 OK**

```json
{
	"version": "0.2.1+42",
	"build": 42,
	"releaseType": "stable",
	"lastUpdated": "2026-12-14T12:00:00Z"
}
```

TowerLab's version formatting: `<MAJOR>.<MINOR>.<PATCH>+<BUILD><H for HOTFIX>` (for example `0.2.1+42`, `1.0.3+21H`, etc)

`releaseType` is an enum between `stable`, `experimental` and `hotfix`.

## POST /api/version

publishes updated version information. intended for automated deployments through GitHub Actions.

**authentication**: Bearer token required.

**headers:**

```
Authorization: Bearer YOUR_API_TOKEN
Content-Type: application/json
```

**request body:** same JSON structure as the GET response.

**response: 200 OK**

```json
{
	"success": true
}
```

# development

setup the repo and install nodejs 24 lts

```sh
git clone https://github.com/towerlabstudio/towerlab-api.git
cd TowerLab
```

create `.env` based off of `.env.example`

you should also create a Persistent Storage File mount (not Volume mount) inside of Coolify named `version.json` inside `/app/data` (very important), or else the backend wont start!!! (actually, it will, but it will create a default and weird `0.0.0+0` version json file)
