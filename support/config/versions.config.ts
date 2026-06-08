function getNativeVersion(): string | undefined {
	if (typeof process.env.NATIVE_VERSION === 'string') {
		return process.env.NATIVE_VERSION;
	}

	if (typeof process.env.MOBILE_VERSION === 'string') {
		return process.env.MOBILE_VERSION;
	}

	return undefined;
}

export const VERSIONS = Object.freeze({
	commitSha: process.env.GITHUB_SHA,
	gitTag: process.env.GIT_TAG,
	nativeVersion: getNativeVersion(),
	webVersion: process.env.WEB_VERSION,
});
