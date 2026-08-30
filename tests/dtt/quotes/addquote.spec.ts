import { test } from '../../../src/fixtures/fixture.js';
import { AddQuoteWorkflow } from '../../../src/workflows/quotes/addQuote.workflow.js';

test.describe('@QuoteManagement Create Quote', () => {
  test('QUOTE_HAPPY_001 Create new quote successfully with NDIS item and Online payment', async ({ appPage, leftMenu }) => {
    const workflow = new AddQuoteWorkflow(appPage, leftMenu);

    await workflow.executeCreateQuoteWithNdisAndOnlinePayment({
      clientName: 'Noiter Mr',
      ndisKeyword: 'house',
      quantity: '3',
      paymentMethod: 'Online',
    });
  });

  test('QUOTE_HAPPY_002 Create new quote successfully with Inventory item and Online payment', async ({ appPage, leftMenu }) => {
    const workflow = new AddQuoteWorkflow(appPage, leftMenu);

    await workflow.executeCreateQuoteWithInventoryAndOnlinePayment({
      clientName: 'Noiter Mr',
      inventoryKeyword: 'ree',
      quantity: '2',
      paymentMethod: 'Online',
    });
  });

  test('QUOTE_HAPPY_003 Create new quote successfully with NDIS item with description and Online payment', async ({ appPage, leftMenu }) => {
    const workflow = new AddQuoteWorkflow(appPage, leftMenu);

    await workflow.executeCreateQuoteWithNdisAndOnlinePayment({
      clientName: 'Noiter Mr',
      ndisKeyword: 'house',
      quantity: '3',
      paymentMethod: 'Online',
      description: 'Test description',
    });
  });
});
