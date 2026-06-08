import { Page, Locator, Response } from '@playwright/test';

export class HomePage {
  readonly page: Page;
  readonly url = 'https://www.junipersquare.com/';
  readonly signInButton: Locator;
  readonly heading: Locator;
  readonly logoLink: Locator;
  readonly portalLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.signInButton = page.getByText(/sign in/i).first();
    this.heading = page.locator('h1').first();
    this.logoLink = page.getByRole('link', { name: /juniper square/i }).first();
    this.portalLink = page.getByRole('link', { name: /portal/i }).first();
  }

  async goto(): Promise<Response | null> {
    return this.page.goto(this.url);
  }

  async clickSignIn(): Promise<void> {
    await this.signInButton.click();
  }

  async clickLogo(): Promise<void> {
    await this.logoLink.click();
  }
}
