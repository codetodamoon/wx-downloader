#!/usr/bin/env node

import { program } from 'commander';
import { downloadArticle } from './downloader.js';
import { downloadAlbum } from './album.js';

program
  .name('wx-downloader')
  .description('基于 Playwright 的微信公众号页面 PDF 下载器')
  .version('1.0.0');

program
  .command('download')
  .description('下载单篇文章')
  .argument('<url>', '微信文章URL')
  .option('-o, --output <dir>', '输出目录', 'downloads')
  .action(async (url, options) => {
    try {
      await downloadArticle(url, options.output);
    } catch (error) {
      console.error('下载失败:', error.message);
      process.exit(1);
    }
  });

program
  .command('album')
  .description('下载专辑/目录中的所有文章')
  .argument('<url>', '微信专辑URL')
  .option('-o, --output <dir>', '输出目录', 'downloads')
  .action(async (url, options) => {
    try {
      await downloadAlbum(url, options.output);
    } catch (error) {
      console.error('下载失败:', error.message);
      process.exit(1);
    }
  });

program.parse();