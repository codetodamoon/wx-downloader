import { chromium } from "playwright";
import { downloadArticle } from "./downloader.js";
import path from "path";
import fs from "fs/promises";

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
    await page.waitForTimeout(50000);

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
      
      // 等待专辑列表加载
      await page.waitForSelector(".album__list", { timeout: 10000 });
      
      const links = await page.$$eval("li.album__list-item", (items) => {
        return items.map((item) => {
          // 从 data-link 属性获取链接
          const url = item.getAttribute('data-link');
          
          // 获取标题
          let titleEl = item.querySelector(".album__list-item-title") ||
                       item.querySelector("h3") ||
                       item.querySelector("h4") ||
                       item.querySelector(".title");
          
          const title = titleEl ? titleEl.textContent.trim() : "未命名文章";

          return { url, title };
        }).filter(item => item.url && item.url.includes('/s?'));
      });

      if (links.length > 0) {
        articleLinks = links;
        console.log(`找到微信专辑结构，共 ${links.length} 篇文章`);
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

          const links = await page.$$eval(selector, (items) => {
            return items
              .map((item) => {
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
                  : (item.textContent || "").trim().substring(0, 50);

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
          console.log(`选择器 "${selector}" 未找到匹配元素`);
        }
      }
    }

    // 如果还是找不到，尝试更通用的方法
    if (articleLinks.length === 0) {
      console.log("尝试通用链接搜索...");
      try {
        articleLinks = await page.$$eval("a[href*='/s?']", (links) => {
          return links
            .map((link) => ({
              url: link.href,
              title: link.textContent.trim() || link.title || "未命名文章",
            }))
            .filter((item) => item.title.length > 0);
        });
        console.log(`通过通用搜索找到 ${articleLinks.length} 篇文章`);
      } catch (error) {
        console.error("通用搜索也失败了:", error.message);
      }
    }

    console.log(`最终发现 ${articleLinks.length} 篇文章`);

    // 逐一下载文章
    const results = [];
    for (let i = 0; i < articleLinks.length; i++) {
      const article = articleLinks[i];
      console.log(
        `正在下载第 ${i + 1}/${articleLinks.length} 篇: ${article.title}`
      );

      try {
        const pdfPath = await downloadArticle(article.url, albumOutputDir);
        results.push({ success: true, title: article.title, path: pdfPath });
      } catch (error) {
        console.error(`下载失败 "${article.title}":`, error.message);
        results.push({
          success: false,
          title: article.title,
          error: error.message,
        });
      }

      // 添加延迟避免请求过快
      await new Promise((resolve) => setTimeout(resolve, 2000));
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
