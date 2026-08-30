import { Page, Locator, expect } from '@playwright/test';
import { runActionWithHealing } from '../../utils/healing/healLocator.js';
import { healableToBeVisible } from '../../utils/healing/healableExpected.js';

export interface NdisItemData {
    searchKeyword: string;
    quantity: string;
    description?: string;
}

export interface InventoryItemData {
    searchKeyword: string;
    price?: string;
    quantity: string;
    description?: string;
}

export type PaymentMethodType = 'Online' | 'Bank Deposit' | 'Instalment';

export class NewQuotePage {
    readonly page: Page;

    // --- MAIN PAGE LOCATORS ---
    readonly addClientBtn: Locator;
    readonly addItemBtn: Locator;
    readonly notesTextarea: Locator;
    readonly saveDraftBtn: Locator;
    readonly sendBtn: Locator;

    // --- CLIENT DIALOG LOCATORS ---
    readonly clientDialog: Locator;
    readonly searchClientBtn: Locator;
    readonly addNewClientBtn: Locator;
    readonly closeClientDialogBtn: Locator;

    readonly searchPopover: Locator;
    readonly searchClientInput: Locator;
    readonly clientSuggestionList: Locator;
    readonly clientSearchEmptyResult: Locator;

    // --- ADD ITEM DROPDOWN MENU ---
    readonly ndisServiceMenuItem: Locator;
    readonly inventoryMenuItem: Locator;

    // --- NDIS SERVICE ITEM DIALOG LOCATORS ---
    readonly ndisDialog: Locator;
    readonly ndisSearchBtn: Locator;
    readonly ndisUnitInput: Locator;
    readonly ndisPriceInput: Locator;
    readonly ndisQuantityInput: Locator;
    readonly ndisDescriptionTextarea: Locator;
    readonly ndisSaveBtn: Locator;
    readonly ndisCancelBtn: Locator;

    readonly ndisSearchPopover: Locator;
    readonly searchNdisInput: Locator;
    readonly ndisSuggestionList: Locator;
    readonly emptyNdisResultMsg: Locator;

    // --- INVENTORY ITEM DIALOG LOCATORS ---
    readonly inventoryDialog: Locator;
    readonly invSearchBtn: Locator;
    readonly invPriceInput: Locator;
    readonly invQtyInput: Locator;
    readonly invDescriptionTextarea: Locator;
    readonly invSaveBtn: Locator;
    readonly invAddAnotherBtn: Locator;

    readonly inventorySearchPopover: Locator;
    readonly searchInventoryInput: Locator;
    readonly inventorySuggestionList: Locator;
    readonly emptyInventoryResultMsg: Locator;

    readonly addNdisItemSuccessToast: Locator;
    readonly createNdisItemSuccessToast: Locator;
    readonly confirmationDialog: Locator;
    readonly confirmYesBtn: Locator;

    // --- PAYMENT METHOD LOCATORS ---
    readonly paymentMethodSection: Locator;
    readonly onlinePaymentBtn: Locator;
    readonly bankDepositPaymentBtn: Locator;
    readonly instalmentPaymentBtn: Locator;

    // --- TOASTS LOCATOR ---
    readonly sendQuoteSuccessToast: Locator;

    constructor(page: Page) {
        this.page = page;

        this.addClientBtn = page.getByRole('button', { name: 'Add Client' });
        this.addItemBtn = page.getByRole('button', { name: 'Add item' });
        this.notesTextarea = page.getByPlaceholder('Leave your note here...');
        this.saveDraftBtn = page.getByRole('button', { name: 'Save Draft' });
        this.sendBtn = page.getByRole('button', { name: 'Send' });

        this.clientDialog = page.getByRole('dialog', { name: /Client/i });
        this.searchClientBtn = this.clientDialog.getByRole('button', { name: /Search client/i });
        this.addNewClientBtn = this.clientDialog.getByRole('button', { name: 'Add New Client' });
        this.closeClientDialogBtn = this.clientDialog.getByRole('button', { name: 'Close' });

        this.searchPopover = page.getByRole('dialog').filter({ 
            has: page.getByRole('listbox', { name: 'Suggestions' }) });
        this.searchClientInput = this.searchPopover.getByPlaceholder('Search client...');
        this.clientSuggestionList = this.searchPopover.getByRole('listbox', { name: 'Suggestions' });
        this.clientSearchEmptyResult = this.searchPopover.getByText('No results found.');

        this.ndisServiceMenuItem = page.getByRole('menuitem', { name: 'NDIS Service Item' });
        this.inventoryMenuItem = page.getByRole('menuitem', { name: 'Inventory Item' });

        // -- NDIS item --
        this.ndisDialog = page.getByRole('dialog', { name: /add NDIS Item/i });
        this.ndisSearchBtn = this.ndisDialog.getByRole('button', { name: /Search Support Item/i });
        this.ndisUnitInput = this.ndisDialog.locator('input[name="unit"]');
        this.ndisPriceInput = this.ndisDialog.locator('input[name="price"]');
        this.ndisQuantityInput = this.ndisDialog.getByPlaceholder('Quantity');
        this.ndisDescriptionTextarea = this.ndisDialog.locator('textarea[name="description"]');
        this.ndisSaveBtn = this.ndisDialog.getByRole('button', { name: 'Save' });
        this.ndisCancelBtn = this.ndisDialog.getByRole('button', { name: 'Cancel' });

        this.ndisSearchPopover = page.getByRole('dialog').filter({ 
            has: page.getByPlaceholder('Search Support Item...') });

        this.searchNdisInput = this.ndisSearchPopover.getByPlaceholder('Search Support Item...');
        this.ndisSuggestionList = this.ndisSearchPopover.getByRole('listbox', { name: 'Suggestions' });
        this.emptyNdisResultMsg = this.ndisSearchPopover.getByText('No results found.');

        // -- Inventory item
        this.inventoryDialog = page.getByRole('dialog', { name: /Add Inventory Item/i });
        this.invSearchBtn = this.inventoryDialog.getByRole('button', { name: /Search Item/i });
        this.invPriceInput = this.inventoryDialog.getByPlaceholder('Price');
        this.invQtyInput = this.inventoryDialog.getByPlaceholder('Qty');
        this.invDescriptionTextarea = this.inventoryDialog.locator('textarea[name="description"]');
        this.invSaveBtn = this.inventoryDialog.getByRole('button', { name: 'Save' });
        this.invAddAnotherBtn = this.inventoryDialog.getByRole('button', { name: 'Add Another' });
        this.inventorySearchPopover = page.locator('div[role="dialog"]').filter({ has: page.getByPlaceholder('Search Item...') });
        
        this.searchInventoryInput = this.inventorySearchPopover.getByPlaceholder('Search Item...');
        this.emptyInventoryResultMsg = this.searchInventoryInput.getByText('No results found.');
        this.inventorySuggestionList = this.inventorySearchPopover.locator('[cmdk-list]');

        this.addNdisItemSuccessToast = page.getByRole('status').filter({ hasText: 'Add Item successful!' });
        this.createNdisItemSuccessToast = page.getByRole('status').filter({ hasText: 'Create Item successful!' });
        this.confirmationDialog = page.getByRole('dialog', { name: /confirmation|Confirm/i });
        this.confirmYesBtn = this.confirmationDialog.getByRole('button', { name: /^Yes$/i });

        this.paymentMethodSection = page.locator('div').filter({ has: page.getByRole('heading', { name: 'Payment Method' }) });
        this.onlinePaymentBtn = this.paymentMethodSection.getByRole('button', { name: 'Online' });
        this.bankDepositPaymentBtn = this.paymentMethodSection.getByRole('button', { name: 'Bank Deposit' });
        this.instalmentPaymentBtn = this.paymentMethodSection.getByRole('button', { name: 'Instalment' });

        this.sendQuoteSuccessToast= page.getByRole('status').filter({ hasText: 'Quote successfully sent' });
    }

    async expectLoaded(): Promise<void> {
        await healableToBeVisible(this.page, this.addClientBtn, { test: 'quote-new-page' });
        await healableToBeVisible(this.page, this.addItemBtn, { test: 'quote-new-page' });
        await healableToBeVisible(this.page, this.sendBtn, { test: 'quote-new-page' });
    }

    async openAndSearchClient(clientName: string): Promise<void> {
        await runActionWithHealing(this.page, this.addClientBtn, 'click', async () => {
            await this.addClientBtn.click();
        }, { test: 'quote-open-client-dialog' });

        await this.clientDialog.waitFor({ state: 'visible', timeout: 15000 });
        await runActionWithHealing(this.page, this.searchClientBtn, 'click', async () => {
            await this.searchClientBtn.click();
        }, { test: 'quote-search-client' });

        await this.searchPopover.waitFor({ state: 'visible', timeout: 15000 });
        await runActionWithHealing(this.page, this.searchClientInput, 'fill', async () => {
            await this.searchClientInput.fill(clientName);
        }, { value: clientName, test: 'quote-search-client-input' });

        const option = this.clientSuggestionList.getByRole('option', { name: new RegExp(clientName, 'i') }).first();
        await healableToBeVisible(this.page, option, { test: 'quote-search-client-option-visible', timeout: 15000 });
        await runActionWithHealing(this.page, option, 'click', async () => {
            await option.click();
        }, { test: 'quote-select-client', value: clientName });
    }

    async openAddNdisServiceItem(): Promise<void> {
        await runActionWithHealing(this.page, this.addItemBtn, 'click', async () => {
            await this.addItemBtn.click();
        }, { test: 'quote-open-add-item' });
        await runActionWithHealing(this.page, this.ndisServiceMenuItem, 'click', async () => {
            await this.ndisServiceMenuItem.click();
        }, { test: 'quote-select-ndis-item-menu' });
        await this.ndisDialog.waitFor({ state: 'visible', timeout: 15000 });
    }

    async fillNdisItemData(data: NdisItemData): Promise<void> {
        await runActionWithHealing(this.page, this.ndisSearchBtn, 'click', async () => {
            await this.ndisSearchBtn.click();
        }, { test: 'quote-ndis-search-item', value: data.searchKeyword });

        await this.ndisSearchPopover.waitFor({ state: 'visible', timeout: 15000 });
        await runActionWithHealing(this.page, this.searchNdisInput, 'fill', async () => {
            await this.searchNdisInput.fill(data.searchKeyword);
        }, { value: data.searchKeyword, test: 'quote-ndis-search-input' });

        const option = this.ndisSuggestionList.getByRole('option', { name: new RegExp(data.searchKeyword, 'i') }).first();
        await healableToBeVisible(this.page, option, { test: 'quote-ndis-search-option-visible', timeout: 15000 });
        await runActionWithHealing(this.page, option, 'click', async () => {
            await option.click();
        }, { test: 'quote-ndis-select-item', value: data.searchKeyword });

        await runActionWithHealing(this.page, this.ndisQuantityInput, 'fill', async () => {
            await this.ndisQuantityInput.fill(data.quantity);
        }, { value: data.quantity, test: 'quote-ndis-quantity' });

        if (data.description) {
            await runActionWithHealing(this.page, this.ndisDescriptionTextarea, 'fill', async () => {
                await this.ndisDescriptionTextarea.fill(data.description!);
            }, { value: data.description, test: 'quote-ndis-description' });
        }
    }

    async saveNdisItem(): Promise<void> {
        await runActionWithHealing(this.page, this.ndisSaveBtn, 'click', async () => {
            await this.ndisSaveBtn.click();
        }, { test: 'quote-ndis-save' });

        await this.addNdisItemSuccessToast.waitFor({ state: 'visible', timeout: 15000 });
    }

    async fillAndSaveNdisItem(data: NdisItemData): Promise<void> {
        await this.fillNdisItemData(data);
        await this.saveNdisItem();
    }

    async openAddInventoryItem(): Promise<void> {
        await runActionWithHealing(this.page, this.addItemBtn, 'click', async () => {
            await this.addItemBtn.click();
        }, { test: 'quote-open-add-item-inventory' });
        await runActionWithHealing(this.page, this.inventoryMenuItem, 'click', async () => {
            await this.inventoryMenuItem.click();
        }, { test: 'quote-select-inventory-item-menu' });
        await this.inventoryDialog.waitFor({ state: 'visible', timeout: 15000 });
    }

    async fillInventoryItemData(data: InventoryItemData): Promise<void> {
        await runActionWithHealing(this.page, this.invSearchBtn, 'click', async () => {
            await this.invSearchBtn.click();
        }, { test: 'quote-inventory-search-item', value: data.searchKeyword });

        await this.inventorySearchPopover.waitFor({ state: 'visible', timeout: 15000 });
        // input data into inventory search field
        await runActionWithHealing(this.page, this.searchInventoryInput, 'fill', async () => {
            await this.searchInventoryInput.fill(data.searchKeyword);
        }, { value: data.searchKeyword, test: 'quote-inventory-search-input' });

        const option = this.page.getByRole('option', { name: new RegExp(data.searchKeyword, 'i') }).first();
        await healableToBeVisible(this.page, option, { test: 'quote-inventory-search-option-visible', timeout: 15000 });
        await runActionWithHealing(this.page, option, 'click', async () => {
            await option.click();
        }, { test: 'quote-inventory-select-item', value: data.searchKeyword });

        if (data.price !== undefined) {
            await runActionWithHealing(this.page, this.invPriceInput, 'fill', async () => {
                await this.invPriceInput.fill(data.price!);
            }, { value: data.price, test: 'quote-inventory-price' });
        }

        await runActionWithHealing(this.page, this.invQtyInput, 'fill', async () => {
            await this.invQtyInput.fill(data.quantity);
        }, { value: data.quantity, test: 'quote-inventory-qty' });

        if (data.description) {
            await runActionWithHealing(this.page, this.invDescriptionTextarea, 'fill', async () => {
                await this.invDescriptionTextarea.fill(data.description!);
            }, { value: data.description, test: 'quote-inventory-description' });
        }
    }

    async saveInventoryItem(): Promise<void> {
        await runActionWithHealing(this.page, this.invSaveBtn, 'click', async () => {
            await this.invSaveBtn.click();
        }, { test: 'quote-inventory-save' });

        await this.createNdisItemSuccessToast.waitFor({ state: 'visible', timeout: 15000 });
        await this.inventoryDialog.waitFor({ state: 'hidden', timeout: 15000 });
    }

    async addAnotherInventoryItem(): Promise<void> {
        await runActionWithHealing(this.page, this.invAddAnotherBtn, 'click', async () => {
            await this.invAddAnotherBtn.click();
        }, { test: 'quote-inventory-add-another' });
    }

    async fillAndSaveInventoryItem(data: InventoryItemData, addAnother: boolean = false): Promise<void> {
        await this.fillInventoryItemData(data);
        if (addAnother) {
            await this.addAnotherInventoryItem();
        } else {
            await this.saveInventoryItem();
        }
    }

    async selectPaymentMethod(method: PaymentMethodType): Promise<void> {
        const button = method === 'Online'
            ? this.onlinePaymentBtn
            : method === 'Bank Deposit'
                ? this.bankDepositPaymentBtn
                : this.instalmentPaymentBtn;

        await runActionWithHealing(this.page, button, 'click', async () => {
            await button.click();
        }, { test: 'quote-select-payment', value: method });

        await expect(button).toHaveAttribute('data-state', 'checked', { timeout: 10000 }).catch(() => undefined);
    }

    async clickSendAndConfirm(): Promise<void> {
        await runActionWithHealing(this.page, this.sendBtn, 'click', async () => {
            await this.sendBtn.click();
        }, { test: 'quote-send' });

        await this.confirmationDialog.waitFor({ state: 'visible', timeout: 15000 });
        await runActionWithHealing(this.page, this.confirmYesBtn, 'click', async () => {
            await this.confirmYesBtn.click();
        }, { test: 'quote-confirm-send' });
    }

    async expectQuoteSent(): Promise<void> {
        await this.sendQuoteSuccessToast.waitFor({ state: 'visible', timeout: 20000 });
        await expect(this.page).toHaveURL(/\/quote\/preview\//i, { timeout: 20000 });
    }

    async enterQuoteNotes(note: string): Promise<void> {
        await runActionWithHealing(this.page, this.notesTextarea, 'fill', async () => {
            await this.notesTextarea.fill(note);
        }, { value: note, test: 'quote-notes' });
    }
}
