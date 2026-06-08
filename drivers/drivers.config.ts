import { freeze } from '../utils/object.utils';
import { FastmailEmailAdapter } from './messaging/fastmail-email.adapter';
import { GmailEmailAdapter } from './messaging/gmail-email.adapter';
import { MailhogEmailAdapter } from './messaging/mailhog-email.adapter';
import type { EmailAdapter, SmsAdapter } from './messaging/message.adapter';
import { TwilioSmsAdapter } from './messaging/twilio-sms.adapter';
import { createPlaywrightDriver } from './ui/browser/playwright.driver.factory';
import { createAppiumDriver } from './ui/native/appium.driver.factory';

export type EmailDriverRegistration = [
	name: string,
	factory: () => EmailAdapter,
];
export type SmsDriverRegistration = [name: string, factory: () => SmsAdapter];

export type BrowserDriverRegistration = [
	name: 'playwright',
	factory: () => ReturnType<typeof createPlaywrightDriver>,
];

export type NativeDriverRegistration = [
	name: 'appium',
	factory: () => ReturnType<typeof createAppiumDriver>,
];

export const BROWSER_DRIVER_REGISTRY: ReadonlyArray<BrowserDriverRegistration> =
	freeze([['playwright', createPlaywrightDriver]]);

export const EMAIL_DRIVER_REGISTRY: ReadonlyArray<EmailDriverRegistration> =
	freeze([
		['fastmail', () => new FastmailEmailAdapter()],
		['gmail', () => new GmailEmailAdapter()],
		['mailhog', () => new MailhogEmailAdapter()],
	]);

export const NATIVE_DRIVER_REGISTRY: ReadonlyArray<NativeDriverRegistration> =
	freeze([['appium', createAppiumDriver]]);

export const SMS_DRIVER_REGISTRY: ReadonlyArray<SmsDriverRegistration> = freeze(
	[['twilio', () => new TwilioSmsAdapter()]],
);
