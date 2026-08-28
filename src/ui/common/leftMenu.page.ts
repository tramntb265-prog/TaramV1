import { Locator, Page, expect } from '@playwright/test';
import { MenuPathKey, MenuPaths } from '../../constant/pageConst.js';


export class LeftMenuPage {
  readonly sidebar: Locator;
  private readonly MAX_RETRIES = 3;
  private readonly ANIMATION_DELAY = 300;

  constructor(private readonly page: Page) {
    this.sidebar = page.locator('[data-sidebar="sidebar"]');
  }

  /**
   * Navigate to the target page only when the browser is not already there.
   * @param pathKey  – menu path key (e.g. 'CLIENTS_MANAGE')
   * @param urlPattern – RegExp tested against the current URL (e.g. /\/clients/i)
   */
  async navigateIfNeeded(pathKey: MenuPathKey, urlPattern: RegExp): Promise<void> {
    const currentUrl = this.page.url();
    if (urlPattern.test(currentUrl)) {
      console.log(`[Menu Navigation] Already on ${pathKey} — skipping navigation`);
      return;
    }
    console.log(`[Menu Navigation] Not on ${pathKey} (url=${currentUrl}), navigating…`);
    await this.navigateTo(pathKey);
  }


  async navigateTo(pathKey: MenuPathKey): Promise<void> {
    const path = MenuPaths[pathKey];

    await this.ensureReady();

    for (let i = 0; i < path.length - 1; i++) {
      await this.expandMenu(path[i]);
    }

    await this.clickMenu(path.at(-1)!);
  }

  private async ensureReady(): Promise<void> {
    await expect(this.sidebar).toBeVisible({ timeout: 20000 });
    // Wait for sidebar animations to complete
    //await this.page.waitForLoadState('networkidle').catch(() => null);
  }

private async expandMenu(menuName: string): Promise<void> {
  const button = this.sidebar.getByRole('button', { name: menuName, exact: true });

  for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
    try {
      // 1. Chỉ dùng 1 lệnh kiểm tra trạng thái cần thiết
      // toBeVisible mặc định đã có timeout, không cần isVisible check trước
      await expect(button).toBeVisible({ timeout: 15000 });

      // 2. Lấy trạng thái hiện tại
      const expanded = await button.getAttribute('aria-expanded');

      // Nếu đã mở, return ngay
      if (expanded === 'true') return;

      // 3. Thực hiện hành động - ưu tiên click() trực tiếp, nếu lỗi mới dùng {force: true}
      await button.scrollIntoViewIfNeeded();
      await button.click({ timeout: 3000 });

      // 4. Kiểm tra kết quả (Auto-wait)
      // Thay vì waitForTimeout, ta dùng toHaveAttribute
      await expect(button).toHaveAttribute('aria-expanded', 'true', { timeout: 3000 });
      
      return; // Thành công
    } catch (error) {
      if (attempt === this.MAX_RETRIES) throw error;
      
      console.log(`[Menu] Retrying expand "${menuName}"... Attempt ${attempt}`);
      // Chỉ wait một chút nếu click không thành công
      await this.page.waitForTimeout(500); 
    }
  }
}

  private async clickMenu(menuName: string): Promise<void> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.MAX_RETRIES; attempt++) {
      try {
        const link = this.sidebar.getByRole('link', {
          name: menuName,
          exact: true,
        });

        // Ensure link is visible
        await expect(link).toBeVisible({ timeout: 15000 });

        // Scroll into view and wait for stability
        await link.scrollIntoViewIfNeeded();
        await this.page.waitForTimeout(100);

        // Attempt to click
        await link.click({ force: false, timeout: 5000 });

        // Wait for navigation to start
        // await this.page.waitForLoadState('networkidle').catch(() => null);
        console.log(`[Menu Navigation] Successfully clicked menu link "${menuName}"`);
        return;

      } catch (error) {
        lastError = error as Error;
        console.log(
          `[Menu Navigation] Attempt ${attempt + 1}/${this.MAX_RETRIES} to click "${menuName}" failed:`,
          (error as Error).message
        );

        // Wait before retrying
        if (attempt < this.MAX_RETRIES - 1) {
          await this.page.waitForTimeout(200);
        }
      }
    }

    throw new Error(
      `Failed to click menu "${menuName}" after ${this.MAX_RETRIES} attempts. Last error: ${lastError?.message}`
    );
  }
}