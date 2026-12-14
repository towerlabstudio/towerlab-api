import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const PORT = process.env.PORT || 3000
const VERSION_FILE = process.env.VERSION_PATH || '/app/data/version.json'
const API_TOKEN = process.env.API_TOKEN || 'replace-me'
const VERSION_REGEX = /^\d+\.\d+\.\d+\+\d+H?$/
const DEFAULT_VERSION = {
	version: '0.0.0+0',
	build: 0,
	releaseType: 'stable',
	lastUpdated: new Date().toISOString(),
}

if (API_TOKEN == null || API_TOKEN === 'replace-me') {
	console.error(
		'process.env.API_TOKEN was not replaced or defined, this is a big security no-no!!!'
	)
	process.exit(1)
}

async function initializeVersionFile() {
	await mkdir(path.dirname(VERSION_FILE), { recursive: true })

	try {
		await readFile(VERSION_FILE, 'utf8')
		console.log('Version file found.')
	} catch (error) {
		if (error.code !== 'ENOENT') throw error

		console.warn('Version file missing. Creating default manifest.')

		await writeFile(VERSION_FILE, JSON.stringify(DEFAULT_VERSION, null, 2))
	}
}

function validateVersion(version) {
	if (
		typeof version !== 'object' ||
		version === null ||
		Array.isArray(version) ||
		!VERSION_REGEX.test(version.version)
	)
		return false

	if (typeof version.version !== 'string' || !version.version.trim())
		return false

	if (!Number.isSafeInteger(version.build) || version.build < 0) return false

	if (!['stable', 'experimental', 'hotfix'].includes(version.releaseType))
		return false

	if (
		typeof version.lastUpdated !== 'string' ||
		Number.isNaN(Date.parse(version.lastUpdated))
	)
		return false

	return true
}

const server = createServer(async (req, res) => {
	res.setHeader('Content-Type', 'application/json')

	try {
		if (req.method === 'GET' && req.url === '/api/version') {
			const version = await readFile(VERSION_FILE, 'utf8')
			res.writeHead(200)
			res.end(version)
			return
		}

		if (req.method === 'POST' && req.url === '/api/version') {
			const token = req.headers.authorization

			if (token !== `Bearer ${API_TOKEN}`) {
				res.writeHead(401)
				res.end(JSON.stringify({ error: 'Unauthorized' }))
				return
			}

			let body = ''

			for await (const chunk of req) {
				body += chunk

				if (Buffer.byteLength(body) > 16 * 1024) {
					res.writeHead(413)
					res.end(JSON.stringify({ error: 'Request body too large' }))
					return
				}
			}

			let version

			try {
				version = JSON.parse(body)
			} catch {
				res.writeHead(400)
				res.end(JSON.stringify({ error: 'Malformed JSON' }))
				return
			}

			if (!validateVersion(version)) {
				res.writeHead(400)
				res.end(JSON.stringify({ error: 'Invalid version manifest' }))
				return
			}

			await writeFile(VERSION_FILE, JSON.stringify(version, null, 2))

			res.writeHead(200)
			res.end(JSON.stringify({ success: true }))
			return
		}

		res.writeHead(404)
		res.end(JSON.stringify({ error: 'Not found' }))
	} catch (error) {
		console.error('Request failed:', error)

		if (!res.headersSent) {
			res.writeHead(500)
			res.end(JSON.stringify({ error: 'Internal server error' }))
		}
	}
})

await initializeVersionFile()
server.listen(PORT, () => {
	console.log(`TowerLab API listening on port ${PORT}`)
})
