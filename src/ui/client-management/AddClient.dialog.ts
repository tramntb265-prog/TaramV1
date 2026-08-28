import { Locator, Page, expect } from '@playwright/test';
import { AddressFinderComponent } from '../components/AddressFinder.component.js';
import {
    runActionWithHealing
} from '../../utils/healing/healLocator.js';

export interface AddClientProfileData {
    firstName: string;
    lastName: string;
    email: string;
    mobile: string;
    language?: string;
    ndisNumber?: string;
}

export type MandatoryClientField = 'firstName' | 'lastName' | 'email' | 'mobile';
export type AddClientField = MandatoryClientField | 'primaryLanguage' | 'ndisNumber' | 'address';

export class AddClientModal {
    public readonly modalDialog: Locator; // Có thể không tìm thấy nếu không phải là <dialog>

    public readonly firstNameInput: Locator;
    public readonly lastNameInput: Locator;
    public readonly emailInput: Locator;
    public readonly mobileInput: Locator;
    public readonly primaryLanguageInput: Locator;
    public readonly ndisNumberInput: Locator;

    private readonly addressFieldContainer: Locator;
    public readonly addressSearchButton: Locator;

    public readonly addressFinderComponent: AddressFinderComponent;

    public readonly saveButton: Locator;
    public readonly cancelButton: Locator;
    public readonly closeButton: Locator;

    private readonly fieldLocatorByName: Record<AddClientField, Locator>;

    constructor(private readonly page: Page) {
        this.modalDialog = this.page.getByRole('dialog', { name: 'Add Client' });
        this.firstNameInput = this.modalDialog.locator('input[name="firstName"]');
        this.lastNameInput = this.modalDialog.locator('input[name="lastName"]');
        this.emailInput = this.modalDialog.locator('input[name="email"]');
        this.mobileInput = this.modalDialog.locator('input[name="mobile"]');
        this.primaryLanguageInput = this.modalDialog.locator('input[name="language"]');
        this.ndisNumberInput = this.modalDialog.locator('input[name="ndisNo"]');

        this.addressFieldContainer = this.modalDialog.locator(
            'xpath=.//*[normalize-space(text())="Address"]/ancestor::div[contains(@class,"space-y-2")][1]',
        );
        this.addressSearchButton = this.addressFieldContainer.getByRole('button').first();

        this.addressFinderComponent = new AddressFinderComponent(
            this.page
                .getByRole('dialog')
                .filter({ has: this.page.getByRole('textbox', { name: 'Search...' }) })
                .last());

        this.saveButton = this.modalDialog.getByRole('button', { name: 'Save', exact: true });
        this.cancelButton = this.modalDialog.getByRole('button', { name: 'Cancel', exact: true });
        this.closeButton = this.modalDialog.getByRole('button', { name: 'Close', exact: true });

        this.fieldLocatorByName = {
            firstName: this.firstNameInput,
            lastName: this.lastNameInput,
            email: this.emailInput,
            mobile: this.mobileInput,
            primaryLanguage: this.primaryLanguageInput,
            ndisNumber: this.ndisNumberInput,
            address: this.addressSearchButton,
        };
    }

    private getFieldContainer(input: Locator): Locator {
        return input.locator(
            'xpath=ancestor::div[contains(@class,"flex") and contains(@class,"flex-col") and contains(@class,"space-y-2")][1]',
        );
    }

    public getRequiredErrorLocatorForField(field: MandatoryClientField): Locator {
        const inputByField: Record<MandatoryClientField, Locator> = {
            firstName: this.firstNameInput,
            lastName: this.lastNameInput,
            email: this.emailInput,
            mobile: this.mobileInput,
        };

        return this.getFieldContainer(inputByField[field]).getByText('Required', { exact: true });
    }

    // Helper method nếu cần thiết
    private getFieldTextbox(label: string | RegExp) {
        return this.page.getByLabel(label);
    }

    public async expectLoaded(): Promise<void> {
        await expect(this.modalDialog).toBeVisible();
        await expect(this.firstNameInput).toBeVisible();
        await expect(this.lastNameInput).toBeVisible();
        await expect(this.emailInput).toBeVisible();
        await expect(this.mobileInput).toBeVisible();
    }

    public async expectAllFieldsDisplayed(): Promise<void> {
        await this.expectLoaded();
        await expect(this.primaryLanguageInput).toBeVisible();
        await expect(this.ndisNumberInput).toBeVisible();
        await expect(this.addressSearchButton).toBeVisible();
        await expect(this.cancelButton).toBeVisible();
        await expect(this.saveButton).toBeVisible();
    }

    public async fillClientProfile(data: AddClientProfileData): Promise<void> {
        await runActionWithHealing(this.page, this.firstNameInput, 'fill', async () => {
            await this.firstNameInput.fill(data.firstName);
        }, { value: data.firstName });

        await runActionWithHealing(this.page, this.lastNameInput, 'fill', async () => {
            await this.lastNameInput.fill(data.lastName);
        }, { value: data.lastName });

        await runActionWithHealing(this.page, this.emailInput, 'fill', async () => {
            await this.emailInput.fill(data.email);
        }, { value: data.email });

        await runActionWithHealing(this.page, this.mobileInput, 'fill', async () => {
            await this.mobileInput.fill(data.mobile);
        }, { value: data.mobile });

        if (data.language) {
            await runActionWithHealing(this.page, this.primaryLanguageInput, 'fill', async () => {
                await this.primaryLanguageInput.fill(data.language!);
            }, { value: data.language });
        }
        if (data.ndisNumber) {
            await runActionWithHealing(this.page, this.ndisNumberInput, 'fill', async () => {
                await this.ndisNumberInput.fill(data.ndisNumber!);
            }, { value: data.ndisNumber });
        }
    }

    public async openAddressFinder(): Promise<void> {
        const isOpen = await this.addressFinderComponent.searchInput.isVisible().catch(() => false);
        if (!isOpen) {
            await expect(this.addressSearchButton).toBeVisible();
            await this.addressSearchButton.click();
        }
        await expect(this.addressFinderComponent.searchInput).toBeVisible();
    }

    public async selectAddressByKeyword(keyword: string): Promise<string> {
        await this.openAddressFinder();
        const responsePromise = this.expectSearchAPISuccess(keyword);
        await this.typeAddressSearchKeyword(keyword);
        await responsePromise;
        await expect(this.addressFinderComponent.options.first()).toBeVisible({ timeout: 10000 });
        let selectedAddress = await this.addressFinderComponent.selectFirstAddress();

        const selectedByClick = await this.waitForAddressSelectionApplied();
        if (!selectedByClick) {
            await this.openAddressFinder();
            await this.typeAddressSearchKeyword(keyword);
            await expect(this.addressFinderComponent.options.first()).toBeVisible({ timeout: 10000 });
            await this.addressFinderComponent.searchInput.press('ArrowDown');
            await this.addressFinderComponent.searchInput.press('Enter');
            await this.waitForAddressSelectionApplied(true);
            selectedAddress = (await this.addressSearchButton.textContent())?.trim() ?? selectedAddress;
        }

        await this.closeAddressFinderIfOpen();
        return selectedAddress;
    }

    public async typeAddressSearchKeyword(keyword: string): Promise<void> {
        await runActionWithHealing(
            this.page,
            this.addressFinderComponent.searchInput,
            'fill',
            async () => {
                await this.addressFinderComponent.searchInput.fill(keyword);
            },
            { value: keyword }
        );
    }

    public async expectAddressFinderOpened(): Promise<void> {
        await expect(this.addressFinderComponent.searchInput).toBeVisible();
        await expect(this.addressFinderComponent.noResultsMessage).toBeVisible();
    }

    public async expectAddressNoResults(): Promise<void> {
        await expect(this.addressFinderComponent.searchInput).toBeVisible();
        await expect(this.addressFinderComponent.noResultsMessage).toBeVisible();
        await expect(this.addressFinderComponent.options).toHaveCount(0);
    }

    public async expectRequiredErrors(fields: MandatoryClientField[]): Promise<void> {
        for (const field of fields) {
            await expect(this.getRequiredErrorLocatorForField(field)).toBeVisible();
        }
    }

    public async expectNoRequiredErrorFor(fields: AddClientField[]): Promise<void> {
        for (const field of fields) {
            await expect(this.getFieldContainer(this.fieldLocatorByName[field]).getByText('Required', { exact: true })).toHaveCount(0);
        }
    }

    public async expectNoRequiredErrorsFor(fields: MandatoryClientField[]): Promise<void> {
        for (const field of fields) {
            await expect(this.getRequiredErrorLocatorForField(field)).toHaveCount(0);
        }
    }

    public async getRequiredErrorCount(): Promise<number> {
        return this.modalDialog.getByText('Required', { exact: true }).count();
    }

    public async expectValidationMessage(field: AddClientField, message: string): Promise<void> {
        await expect(this.getFieldContainer(this.fieldLocatorByName[field]).getByText(message, { exact: true })).toBeVisible();
    }

    public async expectFieldInvalid(field: AddClientField): Promise<void> {
        const fieldLocator = this.fieldLocatorByName[field];
        await expect(fieldLocator).toHaveAttribute('aria-invalid', 'true');
    }

    public async expectRemainOpened(): Promise<void> {
        await expect(this.modalDialog).toBeVisible();
    }

    public async expectClosed(): Promise<void> {
        try {
            await expect(this.modalDialog).toBeHidden({ timeout: 8000 });
            return;
        } catch {
            // Fall through to include enriched diagnostics.
        }

        const isVisible = await this.modalDialog.isVisible().catch(() => false);
        if (!isVisible) {
            return;
        }

        const debugState = await this.getModalValidationState();
        throw new Error(
            `Add Client dialog still open after save. validationMessages=${JSON.stringify(debugState.validationMessages)} alerts=${JSON.stringify(debugState.alerts)} addressButton=${JSON.stringify(debugState.addressButtonText)}`,
        );
    }


    public async clickSave(): Promise<void> {
        await this.closeAddressFinderIfOpen();
        await expect(this.saveButton).toBeVisible();
        await expect(this.saveButton).toBeEnabled();
        await this.saveButton.click({ trial: true, timeout: 5000 }).catch(async () => {
            await this.closeAddressFinderIfOpen();
            await this.page.keyboard.press('Escape').catch(() => undefined);
            await expect(this.saveButton).toBeVisible();
            await expect(this.saveButton).toBeEnabled();
        });

        await runActionWithHealing(this.page, this.saveButton, 'click', async () => {
            await this.saveButton.click({ timeout: 10000 });
        }, { test: 'add-client-save' }).catch(async () => {
            await this.closeAddressFinderIfOpen();
            await this.saveButton.click({ force: true, timeout: 5000 });
        });
    }

    public async clickCancel(): Promise<void> {
        await this.cancelButton.click();
    }

    public async clickClose(): Promise<void> {
        await this.closeButton.click({ force: true, timeout: 5000 });
    }

    public async expectSearchAPISuccess(trackedSearchKeyword: string): Promise<void> {
        const normalizedKeyword = trackedSearchKeyword.trim().toLowerCase();

        await this.page.waitForResponse((response) => {
            if (response.status() !== 200) {
                return false;
            }

            try {
                const parsed = new URL(response.url());
                if (!parsed.pathname.includes('/api/proxy/api/address/')) {
                    return false;
                }

                const actualKeyword = (parsed.searchParams.get('keywords') ?? '').trim().toLowerCase();
                return actualKeyword.includes(normalizedKeyword);
            } catch {
                return false;
            }
        });
    }

    public async expectUIResultContainTrackerKeyword(trackedSearchKeyword: string): Promise<void> {
        await expect(this.addressFinderComponent.options.first()).toContainText(trackedSearchKeyword);
    }

    private async closeAddressFinderIfOpen(): Promise<void> {
        const isFinderOpen = await this.addressFinderComponent.searchInput.isVisible().catch(() => false);
        if (!isFinderOpen) {
            return;
        }

        await this.page.keyboard.press('Escape');
        await expect(this.addressFinderComponent.searchInput).toBeHidden({ timeout: 5000 });
    }

    private async getModalValidationState(): Promise<{ validationMessages: string[]; alerts: string[]; addressButtonText: string | null }> {
        const validationMessages = (await this.modalDialog
            .locator('p, span, div')
            .filter({ hasText: /required|valid|must|error|invalid/i })
            .allTextContents())
            .map(text => text.trim())
            .filter(Boolean);

        const alerts = (await this.page
            .locator('[role="alert"]')
            .allTextContents())
            .map(text => text.trim())
            .filter(Boolean);

        const addressButtonText = (await this.addressSearchButton.textContent())?.trim() ?? null;

        return { validationMessages, alerts, addressButtonText };
    }

    private async waitForAddressSelectionApplied(strict: boolean = false): Promise<boolean> {
        const isApplied = async () => {
            const text = (await this.addressSearchButton.textContent())?.trim().toLowerCase() ?? '';
            return text.length > 0 && text !== 'search...';
        };

        if (strict) {
            await expect.poll(isApplied, { timeout: 5000 }).toBe(true);
            return true;
        }

        return expect.poll(isApplied, { timeout: 3000 }).toBe(true).then(() => true).catch(() => false);
    }

    

}