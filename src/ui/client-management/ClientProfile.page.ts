import { Page, Locator, expect } from '@playwright/test';

export class ClientProfilePage {
  readonly page: Page;

  // --- Header & Navigation ---
  readonly nameHeader: Locator;
  readonly profileTab: Locator;
  readonly notesTab: Locator;
  readonly claimsTab: Locator;
  readonly documentsTab: Locator;

  // --- Sections / Cards ---
  readonly aboutCard: Locator;
  readonly emergencyContactCard: Locator;

  constructor(page: Page) {
    this.page = page;

    // ==========================================
    // 1. HEADER & NAVIGATION TABS
    // ==========================================
    // Tốt nhất nên dùng Role 'heading' + level 6. Tránh hardcode 'achu2 lastname' 
    // vì khi test client khác, tên sẽ thay đổi.
    this.nameHeader = page.getByRole('heading', { level: 6 });

    // Dùng role 'link' (hoặc 'button' tùy thẻ HTML) để lấy các tab
    this.profileTab = page.getByRole('link', { name: 'Profile', exact: true });
    this.notesTab = page.getByRole('link', { name: 'Notes', exact: true });
    this.claimsTab = page.getByRole('link', { name: 'Claims', exact: true });
    this.documentsTab = page.getByRole('link', { name: 'Documents', exact: true });

    // ==========================================
    // 2. MAIN CARDS
    // ==========================================
    this.aboutCard = page.locator('div').filter({ hasText: /^About$/ }).first();
    this.emergencyContactCard = page.locator('div').filter({ hasText: /^Emergency contact$/ }).first();
  }

  // ==========================================
  // HÀNH ĐỘNG (ACTIONS)
  // ==========================================

  /**
   * Lấy tên Client hiển thị trên Header (h6)
   */
  async getClientNameFromHeader(): Promise<string> {
    const name = await this.nameHeader.innerText();
    return name.trim();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.nameHeader).toBeVisible();
    await expect(this.profileTab).toBeVisible();
    await expect(this.aboutCard).toBeVisible();
  }

  async expectClientNameInHeader(expectedName: string): Promise<void> {
    await expect(this.nameHeader).toHaveText(new RegExp(`^${this.escapeRegex(expectedName)}$`, 'i'));
  }

  async navigateToNotes(): Promise<void> {
    await this.notesTab.click();
    await this.page.waitForLoadState('networkidle'); // Đợi data load sau khi chuyển tab
  }

  async navigateToClaims(): Promise<void> {
    await this.claimsTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async navigateToDocuments(): Promise<void> {
    await this.documentsTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  // ==========================================
  // ĐỌC DỮ LIỆU ĐỘNG (DYNAMIC DATA EXTRACTION)
  // ==========================================

  /**
   * Hàm dùng chung để quét TẤT CẢ Label & Content trong một Card bất kỳ.
   * Đây là kỹ thuật cực kỳ mạnh mẽ để tránh phải khai báo hàng chục Locator.
   * 
   * @param cardLocator Locator của Card (ví dụ: this.aboutCard)
   * @returns Dữ liệu dạng Object (vd: { "Full Name": "achu2 lastname", "Status": "Active" })
   */
  private async extractCardData(cardLocator: Locator): Promise<Record<string, string>> {
    const data: Record<string, string> = {};

    // 💡 PRO TIP (Giải pháp Playwright cho UI Tailwind/Flexbox):
    // Thay vì quét DOM phức tạp, ta có thể tận dụng hàm innerText() của Playwright.
    // Dựa vào cấu trúc UI (Label nằm trên, Value nằm dưới), khi lấy text của từng cụm (row),
    // nó sẽ trả về chuỗi có chứa ký tự xuống dòng '\n'.
    
    // GHI CHÚ CHO EM: Thay '.flex.items-center' bằng class thực tế đang bọc 1 hàng (1 field)
    // Nếu các field không có class chung, có thể trỏ vào thẻ div con sát nhất bên trong Card.
    const fieldRows = await cardLocator.locator('.flex, .grid > div').all(); 

    for (const row of fieldRows) {
      // Đọc toàn bộ text của 1 field và tách theo dấu xuống dòng
      const rawText = await row.innerText();
      const textLines = rawText.split('\n').filter(line => line.trim() !== '');

      // Nếu cụm này có ít nhất 2 dòng (Label và Value)
      // Loại trừ dòng có chữ "About" hoặc nút "Edit" nếu lỡ quét trúng
      if (textLines.length >= 2 && !['About', 'Emergency contact'].includes(textLines[0].trim())) {
        const label = textLines[0].trim();
        const value = textLines[1].trim();
        data[label] = value;
      }
    }

    return data;
  }

  /**
   * Lấy toàn bộ dữ liệu của phần About
   */
  async getAboutDetails(): Promise<Record<string, string>> {
    return this.extractCardData(this.aboutCard);
  }

  /**
   * Lấy toàn bộ dữ liệu của phần Emergency Contact
   */
  async getEmergencyContactDetails(): Promise<Record<string, string>> {
    return this.extractCardData(this.emergencyContactCard);
  }

  private escapeRegex(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}