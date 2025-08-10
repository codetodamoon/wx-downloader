# 微信公众号PDF下载器

基于 Playwright 的微信公众号页面 PDF 下载工具，支持单篇文章和专辑批量下载。

## 功能特性

- 📄 下载单篇微信公众号文章为PDF
- 📚 批量下载微信公众号专辑/目录中的所有文章
- 🎨 保持原文格式和样式
- 📁 自动创建专辑目录结构
- ⚡ 支持命令行操作

## 安装

```bash
# 克隆项目
git clone <repository-url>
cd wx-downloader

# 安装依赖
npm install

# 安装 Playwright 浏览器
npx playwright install chromium
```

## 使用方法

### 下载单篇文章

```bash
npm start download <微信文章URL>

# 指定输出目录
npm start download <微信文章URL> -o ./my-downloads
```

### 下载专辑

```bash
npm start album <微信专辑URL>

# 指定输出目录
npm start album <微信专辑URL> -o ./my-downloads
```

## URL 示例

### 单篇文章URL
```
https://mp.weixin.qq.com/s?__biz=MzUxODg5NzUwOQ==&mid=2247488675&idx=1&sn=c791268786feb198517cf91e2eaf0ca0&chksm=f980bea9cef737bf8d754cb3a749525122486ad0703cfa353a952c9c42c7bc34db4fdf686b31&scene=178&cur_album_id=1893556366493925376&search_click_id=#rd
```

### 专辑URL
专辑URL通常包含 `mp/appmsgalbum` 和 `album_id` 参数。

## 项目结构

```
wx-downloader/
├── src/
│   ├── index.js      # CLI 入口文件
│   ├── downloader.js # 单篇文章下载逻辑
│   └── album.js      # 专辑下载逻辑
├── downloads/        # 默认下载目录
├── package.json
└── README.md
```

## 配置

复制 `.env.example` 为 `.env` 来自定义配置（可选）：

```bash
cp .env.example .env
```

## 注意事项

- 下载过程中会自动添加延迟避免请求过快
- PDF文件名会自动清理不合法字符
- 专辑下载会创建以专辑名命名的子目录
- 失败的文章会在控制台显示错误信息

## 开发

```bash
# 开发模式（带文件监听）
npm run dev

# 普通启动
npm start
```

## 依赖项

- **Playwright**: 浏览器自动化和PDF生成
- **Commander**: 命令行界面
- **dotenv**: 环境变量管理