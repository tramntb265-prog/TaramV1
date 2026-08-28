import { expect, Locator } from '@playwright/test';

export class AddressFinderComponent {
    public readonly searchInput: Locator;
    public readonly options: Locator;
    public readonly noResultsMessage: Locator;

    constructor(private readonly popover: Locator) {

        this.searchInput =
            this.popover.locator('input[placeholder="Search..."]');

        this.options =
            this.popover.locator('[role="option"]');

        this.noResultsMessage =
            this.popover.locator('[cmdk-empty]');
    }

    async search(keyword: string): Promise<void> {
        await this.searchInput.fill(keyword);
    }

    async getResultsCount(): Promise<number> {
        return this.options.count();
    }

    async getAllAddresses(): Promise<string[]> {
        return this.options.evaluateAll(nodes =>
            nodes.map(node => node.getAttribute('data-value') ?? '')
        );
    }

    async selectFirstAddress(): Promise<string> {
        const count = await this.options.count();

        if (count === 0) {
            throw new Error('No address found');
        }

        const option = this.options.first();
        //await this.ensureOptionStable(option);
        const address =
            (await option.getAttribute('data-value')) ??
            (await option.textContent()) ??
            '';

        await option.click();
        

        return address.trim();
    }

    async selectRandomAddress(): Promise<string> {
        const count = await this.options.count();

        if (count === 0) {
            throw new Error('No address found');
        }

        const randomIndex = Math.floor(Math.random() * count);

        const option = this.options.nth(randomIndex);
        await this.ensureOptionStable(option);

        const address =
            (await option.getAttribute('data-value')) ??
            (await option.textContent()) ??
            '';

        await option.click();

        return address.trim();
    }

    async getSelectedAddress(): Promise<string> {
        return (
            await this.options
                .locator('[aria-selected="true"]')
                .getAttribute('data-value')
        ) ?? '';
    }

    private async ensureOptionStable(option: Locator): Promise<void> {
        await expect(option).toBeVisible({ timeout: 10000 });
        await expect(option).toBeEnabled({ timeout: 10000 });
        await option.scrollIntoViewIfNeeded();
        await option.click({ trial: true, timeout: 10000 });
    }
}