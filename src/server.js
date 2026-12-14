import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'

const PORT = process.env.PORT || 3000
const VERSION_FILE = process.env.VERSION_PATH || '/app/data/version.json'
const API_TOKEN = process.env.API_TOKEN || 'replace-me'

if (API_TOKEN == null || API_TOKEN === 'replace-me') {
	console.error(
		'process.env.API_TOKEN was not replaced or defined, this is a big security no-no!!!'
	)
	process.exit(1)
}

const server = createServer(async (req, res) => {
	res.setHeader('Content-Type', 'application/json')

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

		for await (const chunk of req) body += chunk

		const version = JSON.parse(body)

		await writeFile(VERSION_FILE, JSON.stringify(version, null, 2))

		res.writeHead(200)
		res.end(JSON.stringify({ success: true }))
		return
	}

	res.writeHead(404)
	res.end(JSON.stringify({ error: 'Not found' }))
})

server.listen(PORT)
