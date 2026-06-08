import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join as joinPaths, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';

const envPath = joinPaths(
	resolvePath(dirname(fileURLToPath(import.meta.url)), '..'),
	'.env',
);

const CONFIG = {
	clientId: process.env.GMAIL_OAUTH_CLIENT_ID ?? '',
	clientSecret: process.env.GMAIL_OAUTH_CLIENT_SECRET ?? '',
	scopes: (process.env.GMAIL_SCOPES ?? '')
		.split(/[\s,]+/)
		.map((string) => string.trim())
		.filter(Boolean),
};

const LOCAL_URI = '127.0.0.1';
const DEFAULT_SCOPES = ['https://www.googleapis.com/auth/gmail.modify'];
const STATUS_OK = 200;
const STATUS_NOT_FOUND = 404;

/** @type {`/${string}`} */
const OAUTH_PATH = '/oauth2callback';
const OAUTH_STATE_ENTROPY = 32;
const OAUTH_TIMEOUT = 180_000;

/**
 * @typedef {{type: 'blank'|'comment'|'pair'|'other', raw: string, key?: string, value?: string}} EnvEntry
 * @type {EnvEntry[]}
 */
let envStructure = [];

/**
 * @param {string} key
 * @returns {string}
 */
function validateEnvKey(key) {
	if (!key) throw new Error('Env key is empty');
	if (/\s/.test(key)) throw new Error(`Env key contains whitespace: ${key}`);
	if (key.includes('=')) throw new Error(`Env key contains '=': ${key}`);

	if (/[\r\n]/.test(key)) {
		throw new Error('Env key contains newline characters');
	}

	return key;
}

/**
 * @param {string | undefined} value
 * @returns {string}
 */
function validateEnvValue(value) {
	const stringValue = String(value ?? '');

	if (/[\r\n]/.test(stringValue)) {
		throw new Error('Env value contains newline characters');
	}

	return stringValue;
}

/**
 * @returns {string}
 */
function getOpenCommand() {
	switch (process.platform) {
		case 'darwin':
			return 'open';

		case 'win32':
			return 'start';
	}

	return 'xdg-open';
}

/**
 * @param {string | URL} url
 * @returns {Promise<void>}
 */
async function openUrl(url) {
	const { spawn } = await import('node:child_process');

	try {
		const childProcess = spawn(getOpenCommand(), [url.toString()], {
			shell: process.platform === 'win32',
			stdio: 'ignore',
		});

		childProcess.unref();
	} catch {
		console.log('\nCould not open browser. Please copy the URL above.');
	}
}

/**
 * @returns {Map<string,string>}
 */
function readEnvMap() {
	if (!existsSync(envPath)) {
		envStructure = [];

		return new Map();
	}

	const content = readFileSync(envPath, 'utf8');

	/** @type {Map<string, string>} */
	const map = new Map();

	/** @type {EnvEntry[]} */
	const structure = [];

	for (const line of content.split(/\r?\n/)) {
		if (line === '') {
			structure.push({ raw: line, type: 'blank' });

			continue;
		}

		const trimmed = line.trim();

		if (trimmed.startsWith('#')) {
			structure.push({ raw: line, type: 'comment' });

			continue;
		}

		const equalIndex = line.indexOf('=');

		if (equalIndex === -1) {
			structure.push({ raw: line, type: 'other' });

			continue;
		}

		const key = line.slice(0, equalIndex).trim();
		const value = line.slice(equalIndex + 1);
		structure.push({ key, raw: line, type: 'pair', value });

		if (key) map.set(key, value);
	}

	envStructure = structure;

	return map;
}

/**
 * @param {EnvEntry[]} structure
 * @param {Map<string,string>} map
 * @returns {{lines: string[], seen: Set<string>}}
 */
function renderExistingStructure(structure, map) {
	/** @type {string[]} */
	const lines = [];
	const seen = new Set();

	for (const entry of structure) {
		if (entry.type !== 'pair' || !entry.key) {
			lines.push(entry.raw);
			continue;
		}

		const key = entry.key;

		if (!map.has(key)) {
			lines.push(entry.raw);
			continue;
		}

		const safeKey = validateEnvKey(key);
		const safeValue = validateEnvValue(map.get(key));

		lines.push(`${safeKey}=${safeValue}`);
		seen.add(key);
	}

	return { lines, seen };
}

/**
 * @param {Map<string,string>} map
 * @param {Set<string>} seen
 * @returns {string[]}
 */
function renderNewKeys(map, seen) {
	const lines = [];

	for (const [key, value] of map.entries()) {
		if (seen.has(key)) continue;

		const safeKey = validateEnvKey(key);
		const safeValue = validateEnvValue(value);

		lines.push(`${safeKey}=${safeValue}`);
	}

	return lines;
}

/**
 * @param {Map<string,string>} map
 * @returns {string[]}
 */
function renderAllFromMap(map) {
	const lines = [];

	for (const [key, value] of map.entries()) {
		const safeKey = validateEnvKey(key);
		const safeValue = validateEnvValue(value);
		lines.push(`${safeKey}=${safeValue}`);
	}

	return lines;
}

/**
 * @param {Map<string,string>} map
 * @returns {void}
 */
function writeEnvMap(map) {
	let lines;

	if (envStructure.length > 0) {
		const rendered = renderExistingStructure(envStructure, map);
		lines = rendered.lines.concat(renderNewKeys(map, rendered.seen));
	} else {
		lines = renderAllFromMap(map);
	}

	const content = `${lines.join('\n')}\n`;
	writeFileSync(envPath, content, 'utf8');
}

/**
 * @returns {void}
 */
function validateCredentials() {
	if (!CONFIG.clientId) {
		console.error('Missing client credentials. Set `GMAIL_OAUTH_CLIENT_ID`.');

		process.exit(1);
	}

	if (!CONFIG.clientSecret) {
		console.error(
			'Missing client credentials. Set `GMAIL_OAUTH_CLIENT_SECRET`.',
		);

		process.exit(1);
	}
}

/**
 * @param {string} redirectUri
 * @returns {import('google-auth-library').OAuth2Client}
 */
function makeClient(redirectUri) {
	return new google.auth.OAuth2({
		clientId: CONFIG.clientId,
		clientSecret: CONFIG.clientSecret,
		redirectUri,
	});
}

/**
 * @returns {Promise<{server: import('http').Server, port: number}>}
 */
async function listenOnRandomPort() {
	const server = createServer();

	await new Promise((resolve) =>
		server.listen({ host: LOCAL_URI, port: 0 }, () => resolve(undefined)),
	);

	const address = server.address();

	if (!address || typeof address === 'string') {
		server.close();

		throw new Error('Unexpected server address');
	}

	return { port: address.port, server };
}

/**
 * @param {import('http').Server} server
 * @param {number} port
 * @param {string} state
 * @returns {Promise<string>}
 */
function waitForOauthCode(server, port, state) {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			try {
				server.close();
			} catch {
				/* ignore close errors */
			}
			reject(new Error('OAuth authorization timed out'));
		}, OAUTH_TIMEOUT);

		server.on('request', (request, response) => {
			try {
				const authCode = extractAuthCodeFromRequest(
					request,
					`http://${LOCAL_URI}:${port}`,
					state,
				);

				if (authCode == null) {
					response.statusCode = STATUS_NOT_FOUND;
					response.end();

					return;
				}

				response.statusCode = STATUS_OK;
				response.setHeader('Content-Type', 'text/plain');

				response.end(
					'Authorization complete. You can close this tab and return to the terminal.',
				);

				clearTimeout(timer);
				resolve(authCode);
			} catch (error) {
				clearTimeout(timer);
				reject(error);
			} finally {
				server.close();
			}
		});
	});
}

/**
 * @param {import('http').IncomingMessage} request
 * @param {string | URL} baseUrl
 * @param {string} expectedState
 * @returns {string | null}
 * @throws {Error}
 */
function extractAuthCodeFromRequest(request, baseUrl, expectedState) {
	if (!request.url) return null;

	const url = new URL(request.url, baseUrl);

	if (url.pathname !== OAUTH_PATH) return null;

	if (url.searchParams.get('state') !== expectedState) {
		throw new Error('Invalid OAuth state');
	}

	const code = url.searchParams.get('code');

	if (!code) throw new Error('No auth code in callback');

	return code;
}

/**
 * @param {string | URL} url
 * @returns {string}
 */
function redactUrlForLog(url) {
	try {
		const parsedUrl = new URL(url);

		if (parsedUrl.searchParams.has('state')) {
			parsedUrl.searchParams.set('state', '***');
		}

		return parsedUrl.toString();
	} catch {
		return url.toString();
	}
}

/**
 * @param {import('google-auth-library').Credentials} tokens
 * @param {string[]} scopes
 * @returns {void}
 */
function writeTokensToEnv(tokens, scopes) {
	const env = readEnvMap();
	env.set('GMAIL_ACCESS_TOKEN', tokens.access_token ?? '');

	if (tokens.refresh_token) {
		env.set('GMAIL_REFRESH_TOKEN', tokens.refresh_token);
	}

	if (scopes?.length) env.set('GMAIL_SCOPES', scopes.join(' '));

	writeEnvMap(env);
}

/**
 * @returns {Promise<void>}
 */
async function main() {
	validateCredentials();

	const { server, port } = await listenOnRandomPort();
	const redirectUri = `http://${LOCAL_URI}:${port}${OAUTH_PATH}`;
	const client = makeClient(redirectUri);
	const scopes = CONFIG.scopes.length ? CONFIG.scopes : DEFAULT_SCOPES;
	const state = randomBytes(OAUTH_STATE_ENTROPY).toString('hex');

	const authUrl = client.generateAuthUrl({
		access_type: 'offline',
		prompt: 'consent',
		scope: scopes,
		state,
	});

	console.log('\nAuthorize this app to access Gmail:');
	console.log(redactUrlForLog(authUrl));
	console.log('\nWaiting for browser callback on', redirectUri);

	await openUrl(authUrl);

	const code = await waitForOauthCode(server, port, state);

	console.log('Exchanging code for tokens...');
	const { tokens } = await client.getToken(code);

	if (!tokens.access_token) {
		console.error('No access_token received.');
		process.exit(1);
	}

	writeTokensToEnv(tokens, scopes);

	console.log('\nSuccess! Wrote tokens to .env:');
	console.log('  GMAIL_ACCESS_TOKEN=***');

	if (tokens.refresh_token) console.log('  GMAIL_REFRESH_TOKEN=***');

	console.log(
		'\nNote: The adapter currently uses only GMAIL_ACCESS_TOKEN. If it expires, re-run this command to refresh.',
	);
}

main()
	.then(() => {
		process.exit(0);
	})
	.catch((error) => {
		console.error('Authorization failed:', error);
		process.exit(1);
	});
