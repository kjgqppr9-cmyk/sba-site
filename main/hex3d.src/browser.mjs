import { chromium } from 'playwright-core'
import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const demo = new URL('demo.html', import.meta.url).href
export const dir = fileURLToPath(new URL('.qa/',import.meta.url))
export async function withBrowser(run) {
  mkdirSync(dir,{recursive:true})
  const executablePath = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ].find(path => path && existsSync(path))
  const browser = await chromium.launch({
    executablePath,headless:true,
    args:['--enable-webgl','--enable-gpu','--use-angle=d3d11','--allow-file-access-from-files']
  })
  try { await run(browser) } finally { await browser.close() }
}
