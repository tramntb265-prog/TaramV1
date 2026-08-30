import type { Page } from '@playwright/test';
import { LeftMenuPage } from '../../ui/common/leftMenu.page.js';
import { NewQuotePage, PaymentMethodType } from '../../ui/quote-management/NewQuote.page.js';
import { WorkflowContract } from '../../architecture/contracts/workflow.contract.js';

export interface CreateQuoteInput {
  clientName: string;
  ndisKeyword: string;
  quantity: string;
  paymentMethod: PaymentMethodType;
  description?: string;
}

export interface CreateQuoteWithInventoryInput {
  clientName: string;
  inventoryKeyword: string;
  quantity: string;
  paymentMethod: PaymentMethodType;
}

export class AddQuoteWorkflow implements WorkflowContract<void> {
  private readonly newQuotePage: NewQuotePage;

  constructor(
    private readonly page: Page,
    private readonly leftMenu: LeftMenuPage,
  ) {
    this.newQuotePage = new NewQuotePage(page);
  }

  async execute(): Promise<void> {
    await this.openNewQuotePage();
  }

  async executeCreateQuoteWithNdisAndOnlinePayment(input: CreateQuoteInput): Promise<void> {
    await this.openNewQuotePage();
    await this.newQuotePage.openAndSearchClient(input.clientName);
    await this.newQuotePage.openAddNdisServiceItem();
    await this.newQuotePage.fillNdisItemData({
      searchKeyword: input.ndisKeyword,
      quantity: input.quantity,
      description: input.description,
    });
    await this.newQuotePage.saveNdisItem();
    await this.newQuotePage.selectPaymentMethod(input.paymentMethod);
    await this.newQuotePage.clickSendAndConfirm();
    await this.newQuotePage.expectQuoteSent();
  }

  async executeCreateQuoteWithInventoryAndOnlinePayment(input: CreateQuoteWithInventoryInput): Promise<void> {
    await this.openNewQuotePage();
    await this.newQuotePage.openAndSearchClient(input.clientName);
    await this.newQuotePage.openAddInventoryItem();
    await this.newQuotePage.fillInventoryItemData({
      searchKeyword: input.inventoryKeyword,
      quantity: input.quantity,
    });
    await this.newQuotePage.saveInventoryItem();
    await this.newQuotePage.selectPaymentMethod(input.paymentMethod);
    await this.newQuotePage.clickSendAndConfirm();
    await this.newQuotePage.expectQuoteSent();
  }

  private async openNewQuotePage(): Promise<void> {
    await this.leftMenu.navigateTo('QUOTES_NEW' as any);
    await this.newQuotePage.expectLoaded();
  }
}
