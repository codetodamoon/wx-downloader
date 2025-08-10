import { chromium } from "playwright";
import path from "path";
import fs from "fs/promises";

export async function downloadArticle(url, outputDir, retryCount = 5) {
  let lastError;
  
  for (let attempt = 1; attempt <= retryCount; attempt++) {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    try {
      if (attempt > 1) {
        console.log(`正在重试 (${attempt}/${retryCount}):`, url);
      } else {
        console.log("正在访问页面:", url);
      }
    
    // 设置更长的超时时间和更好的网络等待策略
    await page.goto(url, { 
      waitUntil: "domcontentloaded",
      timeout: 30000 
    });

    // 等待页面内容加载
    await page.waitForSelector(".rich_media_content", { timeout: 15000 });

    console.log("正在处理图片加载...");
    
    // 处理懒加载图片 - 滚动页面触发图片加载
    await page.evaluate(async () => {
      // 滚动到页面底部以触发懒加载图片
      const scrollStep = 500;
      const scrollDelay = 100;
      let currentScroll = 0;
      const maxScroll = document.body.scrollHeight;

      while (currentScroll < maxScroll) {
        window.scrollTo(0, currentScroll);
        currentScroll += scrollStep;
        await new Promise(resolve => setTimeout(resolve, scrollDelay));
      }
      
      // 滚回顶部
      window.scrollTo(0, 0);
    });

    // 等待所有图片加载完成
    await page.evaluate(() => {
      return Promise.all(
        Array.from(document.images).map(img => {
          if (img.complete) return Promise.resolve();
          return new Promise(resolve => {
            img.onload = resolve;
            img.onerror = resolve; // 即使图片加载失败也继续
          });
        })
      );
    });

    // 额外等待确保图片渲染完成
    await page.waitForTimeout(2000);

    // 获取文章标题
    const title = await page
      .$eval("#activity-name", (el) => el.textContent.trim())
      .catch(() =>
        page.$eval(".rich_media_title", (el) => el.textContent.trim())
      )
      .catch(() => "未命名文章");

    // 清理标题，移除不合法的文件名字符
    const sanitizedTitle = title.replace(/[<>:"/\\|?*]/g, "_").substring(0, 50);

    // 确保输出目录存在
    await fs.mkdir(outputDir, { recursive: true });

    // 设置PDF选项
    const pdfPath = path.join(outputDir, `${sanitizedTitle}.pdf`);

    console.log("正在生成PDF:", sanitizedTitle);
    await page.pdf({
      path: pdfPath,
      format: "A4",
      printBackground: true,
      preferCSSPageSize: false,
      displayHeaderFooter: false,
      margin: {
        top: "1cm",
        right: "1cm",
        bottom: "1cm",
        left: "1cm",
      },
      // 等待网络空闲确保所有资源加载完成
      waitUntil: 'networkidle'
    });

      console.log("下载完成:", pdfPath);
      return pdfPath;
    } catch (error) {
      lastError = error;
      if (attempt < retryCount) {
        console.error(`下载失败 (${attempt}/${retryCount}):`, error.message);
        await new Promise(resolve => setTimeout(resolve, 2000 * attempt)); // 递增延迟
      } else {
        console.error("下载过程中出错:", error.message);
      }
    } finally {
      await browser.close();
    }
  }
  
  throw lastError;
}
