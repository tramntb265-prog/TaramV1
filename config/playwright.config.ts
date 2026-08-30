import { defineConfig, devices } from '@playwright/test';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. ĐẢM BẢO: Định nghĩa đường dẫn tuyệt đối chuẩn xác cho file Auth
export const STORAGE_STATE = path.resolve(__dirname, '../playwright/.auth/user.json');

export default defineConfig({
  testDir: path.resolve(__dirname, '../tests'),
  timeout: 100000, 
  expect: {
    timeout: 40000, // Đổi từ 5000ms mặc định thành 30s cho TẤT CẢ các lệnh expect
  },

  // 2. ÉP BUỘC: Sử dụng globalSetup dạng hàm để chặn toàn bộ Suite cho đến khi ghi xong user.json
  globalSetup: path.resolve(__dirname, '../src/context/auth.setup.ts'),

  reporter: [
    ['html', { open: 'never' }], // 'never' giúp UI Mode không bị pop-up đè lên liên tục gây đứng máy
    ['list'] // Hiển thị kết quả dạng danh sách dưới terminal
  ],

  use: {
    baseURL: process.env.BASE_URL || 'https://dev.flexigrow.app',
    storageState: STORAGE_STATE,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',

    actionTimeout: 35000,
    navigationTimeout: 200000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'iPhone 13',
      use: { ...devices['iPhone 13'] },
    }
  ]
});