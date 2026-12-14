import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const PORT = Number(process.env.PORT) || 3000
const VERSION_FILE = process.env.VERSION_PATH || '/app/data/version.json'
const API_TOKEN = process.env.API_TOKEN

const VERSION_REGEX = /^\d+\.\d+\.\d+\+\d+H?$/
const MAX_BODY_SIZE = 16 * 1024

if (!API_TOKEN || API_TOKEN === 'replace-me') {
	console.error(
		'API_TOKEN was not replaced or defined, this is a big security no-no!!!'
	)
	process.exit(1)
}

function respond(res, status, data) {
	res.writeHead(status, { 'Content-Type': 'application/json' })
	res.end(JSON.stringify(data))
}

function validateVersion(data) {
	return (
		typeof data === 'object' &&
		data !== null &&
		!Array.isArray(data) &&
		Object.keys(data).length === 1 &&
		typeof data.version === 'string' &&
		VERSION_REGEX.test(data.version)
	)
}

async function initializeVersionFile() {
	await mkdir(path.dirname(VERSION_FILE), { recursive: true })

	try {
		await readFile(VERSION_FILE, 'utf8')
		console.log('Version manifest found.')
	} catch (error) {
		if (error.code !== 'ENOENT') throw error

		const manifest = {
			version: '0.0.0+0',
			lastUpdated: new Date().toISOString(),
		}

		await writeFile(VERSION_FILE, JSON.stringify(manifest, null, 2))
		console.log('Created default version manifest.')
	}
}

const server = createServer(async (req, res) => {
	try {
		if (req.method === 'GET' && req.url === '/api/version') {
			const manifest = await readFile(VERSION_FILE, 'utf8')

			res.writeHead(200, { 'Content-Type': 'application/json' })
			res.end(manifest)
			return
		}

		if (req.method === 'POST' && req.url === '/api/version') {
			if (req.headers.authorization !== `Bearer ${API_TOKEN}`) {
				respond(res, 401, { error: 'Unauthorized' })
				return
			}

			const chunks = []
			let size = 0

			for await (const chunk of req) {
				size += chunk.length

				if (size > MAX_BODY_SIZE) {
					respond(res, 413, { error: 'Request body too large' })
					return
				}

				chunks.push(chunk)
			}

			let data

			try {
				data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
			} catch {
				respond(res, 400, { error: 'Malformed JSON' })
				return
			}

			if (!validateVersion(data)) {
				respond(res, 400, { error: 'Invalid version manifest' })
				return
			}

			const manifest = {
				version: data.version,
				lastUpdated: new Date().toISOString(),
			}

			await writeFile(VERSION_FILE, JSON.stringify(manifest, null, 2))

			respond(res, 200, { success: true })
			return
		}

		respond(res, 404, { error: 'Not found' })
	} catch (error) {
		console.error('Request failed:', error)

		respond(res, 500, { error: 'Internal server error' })
	}
})

await initializeVersionFile()

server.listen(PORT, () => {
	console.log(`TowerLab API listening on port ${PORT}`)
})
