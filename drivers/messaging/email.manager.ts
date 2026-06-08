import { BaseManager } from '#drivers/common/manager.js';
import { INBOX_DRIVER } from '#support/config/inbox.config';
import { EMAIL_DRIVER_REGISTRY } from '../drivers.config';
import type { EmailAdapter } from './message.adapter';

export class EmailManager extends BaseManager<EmailAdapter> {
	constructor() {
		super(EMAIL_DRIVER_REGISTRY, {
			cache: true,
			defaultName: INBOX_DRIVER,
		});
	}
}

const emailManagerInstance = new EmailManager();

export function emailManager(): EmailManager {
	return emailManagerInstance;
}
