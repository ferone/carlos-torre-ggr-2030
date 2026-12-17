import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';

export async function browser(extraArgs = []) {
  const executablePath = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((p) => p && existsSync(p));
  return chromium.launch({
    executablePath,
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling', ...extraArgs],
  });
}
