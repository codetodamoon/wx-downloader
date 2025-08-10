# CLAUDE.md

此文件为 Claude Code (claude.ai/code) 在此代码库中工作时提供指导。

## 项目概述

这是一个基于 Playwright 的 Node.js 应用程序，用于将微信公众号页面下载为 PDF 文件。项目目前处于初始设置阶段。

## 核心功能

- 下载单个微信公众号详情页面为 PDF
- 下载整个微信公众号专辑/目录页面，遍历所有文章并逐一下载
- 使用 Playwright 进行网页抓取和 PDF 生成

## 开发环境设置

项目提到使用虚拟环境和必要的依赖项，但具体的包管理器和依赖项尚未定义。需要检查：
- `package.json` 文件中的 Node.js 依赖项
- 环境变量设置（需要创建 .env.example）
- Playwright 浏览器安装要求

## 微信 URL 模式

应用程序处理两种类型的微信 URL：

1. **专辑/目录 URL**：包含 `mp/appmsgalbum` 的长 URL - 包含多篇文章
2. **单篇文章 URL**：包含 `/s?` 的较短 URL - 单篇文章

## 环境配置

项目需要：
- Gmail 配置（需求中提到）
- Brave 浏览器配置（需求中提到）
- 通过 python_dotenv 加载环境变量（注意：这暗示使用 Python，但项目是 Node.js - 可能需要澄清）

## 项目状态

这似乎是一个全新项目，只有初始需求文档。代码库结构、依赖项和实现尚待创建。

## 备忘录

- to memorize