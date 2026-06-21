# Domain Checker

Chrome 浏览器扩展，用于检测当前页面中无法访问的域名，支持一键复制。

## 功能特性

- **自动检测** — 实时监听页面请求，自动捕获网络错误
- **错误分类** — 支持 40+ 种网络错误类型，包含中文错误说明
- **一键复制** — 支持复制单个域名或批量复制所有无法访问的域名
- **暗色主题** — 默认暗色主题，视觉友好
- **页面刷新** — 点击刷新按钮重新检测当前页面

## 支持的错误类型

| 错误 | 说明 |
|------|------|
| `net::ERR_CONNECTION_RESET` | 连接重置 |
| `net::ERR_TIMED_OUT` | 连接超时 |
| `net::ERR_CONNECTION_REFUSED` | 连接被拒绝 |
| `net::ERR_NAME_NOT_RESOLVED` | DNS 解析失败 |
| `net::ERR_SSL_PROTOCOL_ERROR` | SSL 协议错误 |
| `net::ERR_CERT_DATE_INVALID` | 证书已过期 |
| `net::ERR_BLOCKED_BY_ADMINISTRATOR` | 被管理员阻止 |
| `net::ERR_ADDRESS_UNREACHABLE` | 地址不可达 |
| `net::ERR_INTERNET_DISCONNECTED` | 网络已断开 |
| ... | 等 40+ 种错误 |

此外，还会检测 HTTP 4xx/5xx 响应状态码。

## 安装方式

1. 打开 Chrome 浏览器，进入 `chrome://extensions/`
2. 打开右上角「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本项目目录

## 使用方法

1. 访问任意网页，扩展会自动检测并记录无法访问的域名
2. 点击浏览器工具栏中的扩展图标，查看检测结果
3. 点击域名旁边的复制按钮复制单个域名，或点击「复制全部域名」批量复制
4. 点击「清空」按钮清除当前检测结果

## 项目结构

```
├── background.js       # 后台服务，监听网络请求错误
├── manifest.json       # 扩展配置文件 (Manifest V3)
├── popup.html          # 弹出窗口 HTML
├── popup.js            # 弹出窗口逻辑
├── popup.css           # 弹出窗口样式
├── icons/              # 扩展图标
└── generate-icons.js   # 图标生成脚本
```

## 技术说明

- 基于 Chrome Extension Manifest V3
- 使用 `chrome.webRequest` API 监听网络请求
- 使用 `chrome.storage.local` 存储每个标签页的检测数据
- 标签页关闭时自动清理对应数据
