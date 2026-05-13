/**
 * Matter Agent - Browser Automation
 * Uses Playwright to control a headless Chromium browser
 */

import { chromium, Browser, BrowserContext, Page } from 'playwright'
import * as path from 'path'
import * as fs from 'fs'

export class BrowserAutomation {
  private browser: Browser | null = null
  private context: BrowserContext | null = null
  private page: Page | null = null

  async launch() {
    const headless = process.env.BROWSER_HEADLESS !== 'false'
    
    this.browser = await chromium.launch({ 
      headless,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    
    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    })
    
    this.page = await this.context.newPage()
    
    console.log('[Browser] Launched browser')
  }

  async goto(url: string) {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    await this.page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })
    console.log(`[Browser] Navigated to ${url}`)
  }

  async click(selector: string) {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    await this.page.click(selector)
    console.log(`[Browser] Clicked ${selector}`)
  }

  async type(selector: string, text: string) {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    await this.page.fill(selector, text)
    console.log(`[Browser] Typed into ${selector}`)
  }

  async extractText(): Promise<string> {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    const content = await this.page.content()
    console.log(`[Browser] Extracted text (${content.length} chars)`)
    return content
  }

  async extractLinks(): Promise<{ text: string; href: string }[]> {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    const links = await this.page.evaluate(() => {
      const anchors = Array.from(document.querySelectorAll('a'))
      return anchors.map(a => ({
        text: a.textContent?.trim() || '',
        href: a.href || ''
      })).filter(l => l.href)
    })

    console.log(`[Browser] Extracted ${links.length} links`)
    return links
  }

  async extractTable(): Promise<string[][]> {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    const table = await this.page.evaluate(() => {
      const tables = document.querySelectorAll('table')
      if (tables.length === 0) return []

      const table = tables[0]
      const rows: string[][] = []
      
      for (const row of Array.from(table.querySelectorAll('tr'))) {
        const cells = Array.from(row.querySelectorAll('td, th'))
        if (cells.length > 0) {
          rows.push(cells.map(c => c.textContent?.trim() || ''))
        }
      }
      
      return rows
    })

    console.log(`[Browser] Extracted ${table.length} table rows`)
    return table
  }

  async screenshot(): Promise<string> {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    // Take screenshot and save to temp file
    const screenshotBuffer = await this.page.screenshot({ type: 'png' })
    
    // Create temp file path
    const tempDir = process.env.TEMP_DIR || '/tmp'
    const filename = `screenshot_${Date.now()}.png`
    const filepath = path.join(tempDir, filename)
    
    // Ensure directory exists
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }
    
    fs.writeFileSync(filepath, screenshotBuffer)
    
    console.log(`[Browser] Screenshot saved to ${filepath}`)
    return filepath
  }

  async wait(ms: number) {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    await this.page.waitForTimeout(ms)
    console.log(`[Browser] Waited ${ms}ms`)
  }

  async scroll(direction: 'up' | 'down') {
    if (!this.page) {
      throw new Error('Browser not initialized')
    }

    const scrollAmount = direction === 'down' ? 500 : -500
    await this.page.evaluate((amount) => {
      window.scrollBy(0, amount)
    }, scrollAmount)
    
    console.log(`[Browser] Scrolled ${direction}`)
  }

  async close() {
    if (this.page) {
      await this.page.close()
    }
    if (this.context) {
      await this.context.close()
    }
    if (this.browser) {
      await this.browser.close()
    }
    
    console.log('[Browser] Closed browser')
  }

  getPage(): Page | null {
    return this.page
  }
}