/// <reference types="node" />

import { chromium, FullConfig, Page, BrowserContext, BrowserContextOptions } from '@playwright/test';
import { LoginPage } from '../ui/common/login.page.js';
import { DashboardPage } from '../ui/common/dashboard.page.js';
import { STORAGE_STATE } from '../../config/playwright.config.js'; // Đồng bộ hóa đường dẫn lưu trữ tập trung
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const dashboardUrl = 'https://dev.flexigrow.app/';
const defaultOtpSecret = 'TEAA3D5E5NDXYKMC';

/**
 * CHUYỂN ĐỔI KIẾN TRÚC: Biến đổi từ một bài test (setup Runner) 
 * thành hàm globalSetup mặc định chạy độc lập trước Test Suite.
 */
async function globalSetup(config: FullConfig): Promise<void> {
    console.log(`\n[Global Setup] 🔑 Checking security session for Flexigrow...`);

    // Kiểm tra và tự động cấp phát hạ tầng thư mục nếu chưa tồn tại trên ổ đĩa
    const dirPath = path.dirname(STORAGE_STATE);
    if (!fs.existsSync(dirPath)) {
        console.log(`[Global Setup] 📁 Directory missing. Auto-creating directory: ${dirPath}`);
        fs.mkdirSync(dirPath, { recursive: true });
    }

    // Xử lý an toàn cấu hình TypeScript exactOptionalPropertyTypes
    const contextOptions: BrowserContextOptions = {};
    if (fs.existsSync(STORAGE_STATE)) {
        contextOptions.storageState = STORAGE_STATE;
    }

    // Khởi tạo trình duyệt ngầm độc lập cho worker luồng setup
    const browser = await chromium.launch();
    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();

    try {
        await ensureSessionAndPersistAuth(page, context);
    } catch (error) {
        console.error(`[Global Setup] ❌ Failed to refresh/login to session:`, error);
        throw error;
    } finally {
        // Dọn dẹp bộ nhớ và giải phóng luồng an toàn sau khi hoàn tất
        await page.goto('about:blank', { waitUntil: 'commit' }).catch(() => { });
        await page.close({ runBeforeUnload: false }).catch(() => { });
        await context.close().catch(() => { });
        console.log('[Global Setup] 🚀 Worker context killed! Releasing thread for functional tests.\n');
    }
}

async function ensureSessionAndPersistAuth(page: Page, context: BrowserContext): Promise<void> {
    const dashboardPage = new DashboardPage(page);
    console.log(`Navigating to application URL: ${dashboardUrl}`);
    await page.goto(dashboardUrl, { waitUntil: 'domcontentloaded', timeout: 55000 });

    // Đợi phản hồi điều hướng để phân tích trạng thái Session
    await Promise.race([
        page.waitForURL(/.*\/dashboards?.*/i, { timeout: 55000 }),
        page.waitForURL(/.*\/login.*/i, { timeout: 55000 }),
    ]).catch(() => {
        console.log('[Global Setup] Timeout waiting for URL redirection.');
    });

    if (/\/dashboards?\/?/i.test(page.url())) {
        await dashboardPage.expectLoaded();
        await context.storageState({ path: STORAGE_STATE });
        console.log('✔ Dashboard loaded from existing session. Auth file refreshed, moving to tests.');
        return;
    } else {
        console.log('Session verification expired or invalid. Running fallback login flow with Multi-Factor Authentication...');
        await loginAndSaveAuth(page, context);
        return;
    }
}

async function loginAndSaveAuth(page: Page, context: BrowserContext): Promise<void> {
    const loginPage = new LoginPage(page);
    console.log('Navigating to login interface...');
    await loginPage.expectLoaded();

    await loginPage.emailInput.fill('testy132_16@yopmail.com');
    await loginPage.signInButton.click();
    await loginPage.expectPasswordStep();

    await loginPage.passwordInput.fill('PasswordA@12');
    await loginPage.continueButton.click();

    const otp = await promptOtp();
    console.log(`[MFA System] Generated active dynamic OTP code: ${otp}`);
    await loginPage.otpCodeInput.fill(otp);
    await loginPage.continueButton.click();
    
    await page.waitForURL(/.*\/dashboards?.*/i, { timeout: 150000 });
    await loginPage.expectLoggedIn();
    
    await context.storageState({ path: STORAGE_STATE });
    console.log('✔ Dashboard loaded after MFA. Auth file refreshed, moving to tests.');
}

async function promptOtp(): Promise<string> {
    const otpSecret = (defaultOtpSecret).trim();
    if (otpSecret) {
        return generateTotp(otpSecret);
    }
    throw new Error('Unable to obtain OTP Secret key configuration.');
}

/**
 * Thuật toán sinh mã TOTP (6 chữ số - Chu kỳ 30 giây) dựa trên cơ chế mã hóa HMAC-SHA1
 */
function generateTotp(secretBase32: string): string {
    const timeStep = 30;
    const digits = 6;
    const counter = Math.floor(Date.now() / 1000 / timeStep);

    const key = base32ToBuffer(secretBase32);
    const msg = Buffer.alloc(8);
    msg.writeBigUInt64BE(BigInt(counter), 0);

    const hmac = crypto.createHmac('sha1', key).update(msg).digest();
    const offset = hmac[hmac.length - 1]! & 0x0f;

    const code =
        ((hmac[offset]! & 0x7f) << 24) |
        ((hmac[offset + 1]! & 0xff) << 16) |
        ((hmac[offset + 2]! & 0xff) << 8) |
        (hmac[offset + 3]! & 0xff);

    const otp = (code % 10 ** digits).toString();
    return otp.padStart(digits, '0');
}

function base32ToBuffer(input: string): Buffer {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');

    let bits = '';
    for (const char of clean) {
        const val = alphabet.indexOf(char);
        bits += val.toString(2).padStart(5, '0');
    }

    const bytes: number[] = [];
    for (let i = 0; i + 8 <= bits.length; i += 8) {
        bytes.push(parseInt(bits.slice(i, i + 8), 2));
    }

    return Buffer.from(bytes);
}

// BẮT BUỘC: Xuất hàm ra làm điểm cấu hình đầu vào cho globalSetup của Playwright
export default globalSetup;