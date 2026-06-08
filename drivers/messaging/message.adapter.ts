export type NormalizedSms = {
	body: string;
	createdAt?: string;
	from: string;
	id: string;
	raw: unknown;
	status?: string;
	to: string;
};

export type NormalizedMessage = {
	html?: string;
	id?: string;
	raw: unknown;
	subject: string;
	text?: string;
	to: string[];
};

export interface SmsAdapter {
	fetchSmsForNumber(toNumber: string): Promise<NormalizedSms[]>;
}

export interface EmailAdapter {
	purgeInbox(): Promise<void>;
	/** Fetch messages from the inbox.
	 *  - `predicate`: stop fetching as soon as a matching message is found (early termination for large inboxes).
	 *  - `opts.onlyAfterMs`: only return messages received at or after this epoch-millisecond timestamp. */
	fetchMessages(
		predicate?: (msg: NormalizedMessage) => boolean,
		opts?: { onlyAfterMs?: number },
	): Promise<NormalizedMessage[]>;
}
