import { Provider, type ProviderContract } from '../common/provider';
import type { NormalizedSms, SmsAdapter } from './message.adapter';
import { smsManager } from './sms.manager';

export interface SmsStrategyContract {
	init(): Promise<void>;
	getAdapter(): SmsAdapter;
	close(): Promise<void>;
}

class SmsProvider
	extends Provider<SmsAdapter>
	implements ProviderContract<SmsAdapter>
{
	async init(): Promise<void> {
		this._adapter = await smsManager().get();
	}
}

export function getSmsProvider(): SmsStrategyContract {
	return new SmsProvider();
}

/** Options for waitForSms. */
export interface WaitForSmsOptions {
	readonly bodyIncludes?: string;
	readonly onlyAfter?: number;
}

/** Parse SMS createdAt (e.g. Twilio format) to timestamp; returns 0 if missing/invalid. */
function getCreatedAtTime(sms: NormalizedSms): number {
	if (!sms.createdAt) return 0;
	const t = Date.parse(sms.createdAt);
	return Number.isNaN(t) ? 0 : t;
}

/**
 * Wait for an SMS to the given number, optionally only accepting messages created after a time.
 * Use onlyAfter when you need the brand-new SMS (e.g. right after triggering login code).
 */
export async function waitForSms(
	toNumber: string,
	options?: WaitForSmsOptions,
	timeoutMs = 30_000,
	pollMs = 1000,
): Promise<NormalizedSms> {
	const deadline = Date.now() + timeoutMs;
	const needle = options?.bodyIncludes;
	const onlyAfter = options?.onlyAfter ?? 0;
	const sms = await smsManager().get();
	let lastFetchError: unknown;

	while (Date.now() < deadline) {
		let list: NormalizedSms[];
		try {
			list = await sms.fetchSmsForNumber(toNumber);
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			const transient =
				/network|timeout|ECONNRESET|ETIMEDOUT|fetch|unavailable|5\d{2}/i.test(
					message,
				);
			if (transient) {
				lastFetchError = err;
				await new Promise((resolve) => setTimeout(resolve, pollMs));
				continue;
			}
			throw new Error(`fetchSmsForNumber failed: ${message}`, { cause: err });
		}
		const match = list.find((item) => {
			const createdAt = getCreatedAtTime(item);
			if (onlyAfter > 0) {
				if (createdAt <= onlyAfter) return false;
			}
			if (needle) {
				if (!item.body.includes(needle)) return false;
			}
			return true;
		});
		if (match) return match;

		await new Promise((resolve) => setTimeout(resolve, pollMs));
	}

	throw new Error(
		`Timeout waiting for SMS (${timeoutMs}ms). to=${toNumber} bodyIncludes=${needle ?? ''} onlyAfter=${onlyAfter || 'none'}`,
		{ cause: lastFetchError },
	);
}
