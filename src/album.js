import { chromium } from "playwright";
import { downloadArticle } from "./downloader.js";
import path from "path";
import fs from "fs/promises";

// 重试失败的下载
export async function retryFailedDownloads(failedLinksFilePath) {
  try {
    const failedData = await fs.readFile(failedLinksFilePath, 'utf-8');
    const failedDownloads = JSON.parse(failedData);
    
    if (!Array.isArray(failedDownloads) || failedDownloads.length === 0) {
      console.log("没有找到失败的下载记录");
      return;
    }
    
    console.log(`找到 ${failedDownloads.length} 个失败的下载，开始重试...`);
    
    const outputDir = path.dirname(failedLinksFilePath);
    const results = [];
    const stillFailed = [];
    
    for (let i = 0; i < failedDownloads.length; i++) {
      const item = failedDownloads[i];
      console.log(`正在重试第 ${i + 1}/${failedDownloads.length} 个: ${item.title}`);
      
      try {
        const pdfPath = await downloadArticle(item.url, outputDir);
        results.push({ success: true, title: item.title, url: item.url, path: pdfPath });
        console.log(`重试成功: ${item.title}`);
      } catch (error) {
        console.error(`重试仍然失败 "${item.title}":`, error.message);
        const failedItem = {
          success: false,
          title: item.title,
          url: item.url,
          error: error.message,
          timestamp: new Date().toISOString(),
          retryCount: (item.retryCount || 0) + 1
        };
        results.push(failedItem);
        stillFailed.push(failedItem);
      }
      
      // 添加延迟避免请求过快
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    
    // 更新失败记录文件
    if (stillFailed.length > 0) {
      await fs.writeFile(failedLinksFilePath, JSON.stringify(stillFailed, null, 2), 'utf-8');
      console.log(`仍有 ${stillFailed.length} 个下载失败，记录已更新`);
    } else {
      // 所有重试都成功了，删除失败记录文件
      await fs.unlink(failedLinksFilePath);
      console.log("所有重试都成功！失败记录文件已删除");
    }
    
    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;
    console.log(`重试完成！成功: ${successful}, 失败: ${failed}`);
    
    return results;
  } catch (error) {
    console.error("读取失败记录文件时出错:", error.message);
    throw error;
  }
}

export async function downloadAlbum(url, outputDir) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    console.log("正在访问专辑页面:", url);
    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 300000,
    });

    // 等待页面加载并添加调试信息
    console.log("正在分析页面结构...");

    // 等待更长时间让页面完全加载
    await page.waitForTimeout(5000);
    
    // 尝试滚动页面加载更多内容
    console.log("正在滚动页面加载更多文章...");
    let previousCount = 0;
    let stableCount = 0;
    const maxScrollAttempts = 10;
    
    for (let scrollAttempt = 0; scrollAttempt < maxScrollAttempts; scrollAttempt++) {
      // 滚动到页面底部
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      
      // 等待可能的懒加载
      await page.waitForTimeout(3000);
      
      // 检查当前文章数量
      const currentCount = await page.$$eval("li.album__list-item", items => items.length).catch(() => 0);
      console.log(`滚动尝试 ${scrollAttempt + 1}: 发现 ${currentCount} 篇文章`);
      
      if (currentCount === previousCount) {
        stableCount++;
        if (stableCount >= 3) {
          console.log("文章数量稳定，停止滚动");
          break;
        }
      } else {
        stableCount = 0;
        previousCount = currentCount;
      }
    }

    // 尝试多种可能的选择器
    let articleLinks = [];
    let albumTitle = "未命名专辑";

    // 调试：打印页面标题和URL
    const pageTitle = await page.title();
    console.log("页面标题:", pageTitle);

    // 尝试不同的专辑标题选择器
    try {
      albumTitle = await page.$eval("h1", (el) => el.textContent.trim());
      console.log("找到专辑标题:", albumTitle);
    } catch {
      try {
        albumTitle = await page.$eval(".rich_media_title", (el) =>
          el.textContent.trim()
        );
        console.log("找到专辑标题 (备选):", albumTitle);
      } catch {
        albumTitle = pageTitle || "未命名专辑";
        console.log("使用页面标题作为专辑名:", albumTitle);
      }
    }

    // 清理专辑标题
    const sanitizedAlbumTitle = albumTitle
      .replace(/[<>:"/\\|?*]/g, "_")
      .substring(0, 30);

    // 创建专辑专用目录
    const albumOutputDir = path.join(outputDir, sanitizedAlbumTitle);
    await fs.mkdir(albumOutputDir, { recursive: true });

    // 首先尝试专门的微信专辑页面结构
    console.log("正在搜索文章列表...");
    
    try {
      console.log("尝试微信专辑页面结构...");
      
      // 等待专辑列表加载，增加更长的等待时间
      await page.waitForSelector(".album__list", { timeout: 15000 });
      
      // 额外等待确保所有动态内容加载完成
      await page.waitForTimeout(2000);
      
      const links = await page.$$eval("li.album__list-item", (items) => {
        console.log(`在页面中找到 ${items.length} 个专辑项目`);
        
        return items.map((item, index) => {
          // 从 data-link 属性获取链接
          let url = item.getAttribute('data-link');
          
          // 如果没有 data-link，尝试其他方式获取链接
          if (!url) {
            const linkEl = item.querySelector('a[href*="/s?"]');
            url = linkEl ? linkEl.href : null;
          }
          
          // 获取标题
          let titleEl = item.querySelector(".album__list-item-title") ||
                       item.querySelector("h3") ||
                       item.querySelector("h4") ||
                       item.querySelector(".title") ||
                       item.querySelector("a");
          
          const title = titleEl ? titleEl.textContent.trim() : `未命名文章${index + 1}`;

          console.log(`文章 ${index + 1}: ${title} - ${url}`);
          return { url, title };
        }).filter(item => item.url && item.url.includes('/s?'));
      });

      if (links.length > 0) {
        articleLinks = links;
        console.log(`找到微信专辑结构，共 ${links.length} 篇文章`);
      } else {
        console.log("微信专辑结构中没有找到有效链接");
      }
    } catch (error) {
      console.log("微信专辑结构识别失败，尝试其他方法:", error.message);
    }

    // 如果上面的方法没找到文章，尝试其他选择器
    if (articleLinks.length === 0) {
      const possibleSelectors = [
        ".appmsgalbum__item",
        ".album_item", 
        ".msg_item",
        ".weui-media-box",
        "li[data-pid]",
        ".appmsg_item",
      ];

      for (const selector of possibleSelectors) {
        try {
          console.log(`尝试选择器: ${selector}`);
          
          // 检查是否存在该选择器的元素
          const elementCount = await page.$$eval(selector, items => items.length).catch(() => 0);
          if (elementCount === 0) {
            console.log(`选择器 "${selector}" 未找到匹配元素`);
            continue;
          }
          
          console.log(`选择器 "${selector}" 找到 ${elementCount} 个元素`);

          const links = await page.$$eval(selector, (items) => {
            return items
              .map((item, index) => {
                // 先尝试 data-link 属性
                let url = item.getAttribute('data-link');
                
                // 如果没有 data-link，再尝试 a 标签
                if (!url) {
                  const link = item.querySelector("a");
                  url = link && link.href ? link.href : null;
                }

                let titleEl =
                  item.querySelector(".album__list-item-title") ||
                  item.querySelector(".appmsgalbum__item-title") ||
                  item.querySelector(".weui-media-box__title") ||
                  item.querySelector("h3") ||
                  item.querySelector("h4") ||
                  item.querySelector(".title");

                const title = titleEl
                  ? titleEl.textContent.trim()
                  : (item.textContent || "").trim().substring(0, 50) || `未命名文章${index + 1}`;

                return { url, title };
              })
              .filter((item) => item.url && item.url.includes("/s?"));
          });

          if (links.length > 0) {
            articleLinks = links;
            console.log(`使用选择器 "${selector}" 找到 ${links.length} 篇文章`);
            break;
          }
        } catch (error) {
          console.log(`选择器 "${selector}" 处理出错:`, error.message);
        }
      }
    }

    // 如果还是找不到，尝试更通用的方法和更强的滚动策略
    if (articleLinks.length === 0) {
      console.log("尝试通用链接搜索...");
      try {
        // 先尝试更激进的滚动策略
        console.log("执行更激进的滚动策略...");
        for (let i = 0; i < 20; i++) {
          await page.evaluate(() => {
            window.scrollTo(0, document.body.scrollHeight);
          });
          await page.waitForTimeout(1000);
          
          // 检查是否有加载更多按钮并点击
          const loadMoreBtn = await page.$('.album__more, .js_more, .weui-loadmore, [data-action="more"]').catch(() => null);
          if (loadMoreBtn) {
            console.log("发现加载更多按钮，尝试点击");
            await loadMoreBtn.click().catch(() => {});
            await page.waitForTimeout(3000);
          }
        }
        
        articleLinks = await page.$$eval("a[href*='/s?']", (links) => {
          return links
            .map((link, index) => ({
              url: link.href,
              title: link.textContent.trim() || link.title || `未命名文章${index + 1}`,
            }))
            .filter((item) => item.title && item.title.length > 0 && !item.title.includes("展开全文"))
            .filter((item, index, self) => 
              index === self.findIndex(t => t.url === item.url) // 去重
            );
        });
        console.log(`通过通用搜索找到 ${articleLinks.length} 篇文章`);
      } catch (error) {
        console.error("通用搜索也失败了:", error.message);
      }
    }

    console.log(`最终发现 ${articleLinks.length} 篇文章`);

    // 创建失败记录文件路径
    const failedLinksFile = path.join(albumOutputDir, "failed_downloads.json");
    
    // 逐一下载文章
    const results = [];
    const failedDownloads = [];
    
    for (let i = 0; i < articleLinks.length; i++) {
      const article = articleLinks[i];
      console.log(
        `正在下载第 ${i + 1}/${articleLinks.length} 篇: ${article.title}`
      );

      try {
        const pdfPath = await downloadArticle(article.url, albumOutputDir);
        results.push({ success: true, title: article.title, url: article.url, path: pdfPath });
      } catch (error) {
        console.error(`下载失败 "${article.title}":`, error.message);
        const failedItem = {
          success: false,
          title: article.title,
          url: article.url,
          error: error.message,
          timestamp: new Date().toISOString()
        };
        results.push(failedItem);
        failedDownloads.push(failedItem);
      }

      // 添加延迟避免请求过快
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    
    // 保存失败的下载记录
    if (failedDownloads.length > 0) {
      try {
        await fs.writeFile(failedLinksFile, JSON.stringify(failedDownloads, null, 2), 'utf-8');
        console.log(`失败下载记录已保存到: ${failedLinksFile}`);
      } catch (writeError) {
        console.error("保存失败记录时出错:", writeError.message);
      }
    }

    // 输出结果统计
    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    console.log(`\n下载完成！成功: ${successful}, 失败: ${failed}`);
    console.log(`文件保存在: ${albumOutputDir}`);

    if (failed > 0) {
      console.log("\n失败的文章:");
      results
        .filter((r) => !r.success)
        .forEach((r) => {
          console.log(`- ${r.title}: ${r.error}`);
        });
    }

    return results;
  } catch (error) {
    console.error("专辑下载过程中出错:", error.message);
    throw error;
  } finally {
    await browser.close();
  }
}
