# Hindsight 控制面板 / Hindsight dashboard

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![DSH plugin](https://img.shields.io/badge/DSH-plugin-4f46e5.svg)](https://github.com/hpuhsp/dsh-hindsight-dashboard)

> 给 DeepSeek Harness（DSH）的侧栏底部加一个按钮，一点就在内置右侧栏 Browser 里打开 Hindsight Control Plane。

这是一个独立的小插件：它使用 **DSH 自带的右侧栏 Browser** 打开官方 [Hindsight Control Plane](https://www.npmjs.com/package/@vectorize-io/hindsight-control-plane) 记忆控制面板，方便在会话旁边查看本地 Hindsight 记忆库、Entities 与知识图谱。它不修改官方 Hindsight 记忆插件，也不接管 Hindsight daemon。

## 特性

- **一键进入控制面板** — 侧栏底部 Settings 旁出现 Hindsight 图标，悬停提示「Hindsight 控制面板」。
- **使用 DSH 内置右侧栏 Browser** — 不是主面板 iframe，不打断当前会话；Browser 自带返回/刷新/地址栏，也能在右侧栏里切换标签页。
- **同一会话只保留一个标签页** — 再次点击按钮会关闭本插件之前打开的标签页，并在同一位置重新打开（刷新）控制面板，不再不断新增浏览器标签页。
- **自己启动并固定版本** — Control Plane 是插件自己的依赖，固定 `@vectorize-io/hindsight-control-plane@1.4.1`；无需全局 npm 包、桌面快捷方式或 npx。
- **只在本机** — 监听 `127.0.0.1:9999`，不开放 `0.0.0.0`，不读取/打印任何 API Key。
- **只管理自己的进程** — 启动前会识别已有 Control Plane 并复用；端口被别的程序占用时只记日志，不会杀掉外部进程。插件卸载/禁用时只清理自己启动的子进程。
- **与 daemon 解耦** — Hindsight daemon 仍由官方 `@vectorize-io/hindsight-coding-agents`（或 `dsh-hindsight-config`）管理，默认地址 `http://127.0.0.1:9077`；本插件不启动、不修改它。

## 前提

- DSH Desktop **0.3.0-rc.4**（Windows 为主要验证路径；`engines.dsh` 为 `^0.3.0-rc.4`）。
- 本机已经通过官方 Hindsight 插件 / `dsh-hindsight-config` 跑起 Hindsight daemon（`http://127.0.0.1:9077/health` 为 `healthy` 即可；Control Plane 只读取它）。
- 安装 Control Plane 依赖时需要联网（Next.js standalone 的控制台本体约 94 MB）。安装后启动不再需要联网。

## 安装

### 从 GitHub 安装（推荐）

在 DSH 中执行（desktop profile）：

```powershell
dsh plugin --profile desktop add git@github.com:hpuhsp/dsh-hindsight-dashboard.git
```

没有配置 SSH key 可用 HTTPS：

```powershell
dsh plugin --profile desktop add https://github.com/hpuhsp/dsh-hindsight-dashboard.git
```

也可以在 DSH 的插件管理页面选择从 GitHub/本地目录添加本仓库。

> 第一次安装会拉取 Control Plane 的大量依赖。若 DSH 插件页提示待批准的依赖构建脚本（通常只需要确认 `@parcel/watcher`、`@swc/core` 这类构建脚本），点「允许这些脚本并重试」即可；这是 pnpm 的默认安全提示，不是本插件额外要求的命令。用命令行安装时若看到 `ERR_PNPM_IGNORED_BUILDS`，在 profile 里用插件页允许并重试更简单。
>
> 从本地目录 `link:` 安装不会自动安装被链接包的 dependencies：需要先在仓库目录执行 `pnpm install`（本仓库的开发安装步骤相同）。普通 GitHub/registry 安装走 pnpm 正常安装流程。

装好后如果侧栏按钮没有立即出现，完整重启一次 DSH。

## 使用

1. 启动 DSH，等几秒让插件后台拉起 Control Plane（首次可能需要一点时间）。
2. 点侧栏底部的 Hindsight 图标；右侧栏会打开 **Browser** 标签页，地址是 `http://127.0.0.1:9999`。
3. 在页面里选择 bank（例如 `coding-agent::hermes-machine-swap`）→ 浏览记忆概览、Entities 与记忆图谱。
4. 如果打开时页面还在启动，点 Browser 工具栏的刷新即可。

如果内置 Browser 被禁用（Web profile 或对应行被关掉），按钮会先弹出确认框；确认后才会改用系统默认浏览器打开同一地址，取消则不会打开。

## 配置（可选）

默认值即可用，通常不需要改。需要时修改 profile 中 `id: hindsight-dashboard` 这一行的 Cordis config：

| 字段 | 默认 | 说明 |
|---|---|---|
| `apiUrl` | `http://127.0.0.1:9077` | 传给 Control Plane 的 Hindsight API 地址；必须是不含账号密码的 http(s) URL |
| `port` | `9999` | Control Plane 的本地监听端口（只绑定 `127.0.0.1`，不可改绑其它地址） |

本版本不提供设置表单，也不开放 `hostname`/`0.0.0.0` 配置。插件自带只读路由 `GET /hindsight-dashboard/url` 供浏览器侧取地址（走 DSH 默认鉴权，无写接口）。

## 安全与隐私

- Control Plane 仅绑定 `127.0.0.1:9999`，不暴露到局域网。
- Control Plane 作为插件自有依赖固定为 `1.4.1`，启动不使用 `npx`、不使用 `latest`。
- 只停止**本插件自己启动的**子进程（Windows 用 `taskkill /PID /T /F` 清理自己的进程树）；端口上已有 Control Plane 时，通过 `/api/health` 核对其连接的 API 地址一致才复用；地址不一致记录 `api-mismatch`，不打开错误控制台；端口被其他程序占用只记录 `port-busy`，不杀外部程序。
- Host 只注册一条只读 `GET /hindsight-dashboard/url` 路由；没有 POST、没有配置写入接口。
- 不把 DSH 的完整环境变量传给 Control Plane 子进程，只传递启动所需变量以及 `HINDSIGHT_CP_*`；`apiUrl` 通过环境变量而非命令行传递，日志在 `%USERPROFILE%\.hindsight\control-plane\control-plane.log`。插件不读取或打印 API Key/Token。
- 不要同时启用第三方同名插件 `dsh-hindsight-control-plane`：它也会管理 9999。

## 故障排查

- **查看端口**：`Get-NetTCPConnection -LocalPort 9999 -State Listen | Select-Object LocalAddress,LocalPort,OwningProcess`；应只看到 `127.0.0.1:9999`。
- **查看日志**：`Get-Content "$env:USERPROFILE\.hindsight\control-plane\control-plane.log" -Tail 60`。
- **日志出现 `port-busy`**：9999 被非 Control Plane 程序占用，本插件不会替你结束它；请释放端口或修改 `port` 后重载插件。若日志出现 `api-mismatch`，说明 9999 上的 Control Plane 指向别的 Hindsight API；请让它指向配置的 `apiUrl` 或释放端口。
- **点击后提示 Hindsight 控制面板当前不可用**：Host 返回了 `port-busy`、`api-mismatch`、`failed` 等状态，插件不会自动打开一个可能错误的本地服务；请按日志修复后重试。若提示正在获取地址，则 Host 路由尚未返回 URL，稍等再点即可。
- **页面一直连不上 API**：检查 `http://127.0.0.1:9077/health` 是否 `healthy`；Control Plane 启动不依赖 daemon，但页面数据来自它，刷新即可。
- **点击后提示是否打开系统浏览器**：内置 Browser 被禁用或当前没有可用的右侧栏 Session，这是回退路径；只有确认后才会打开系统默认浏览器，跟踪标签页失败不会误触发该路径。

## 已知限制

- Windows 是主要验证平台；POSIX 分支按 `SIGTERM` 处理但未实测。
- DSH 被强杀时，Windows 不保证自动回收 Control Plane 子进程；下次启动会复用已健康的外部 Control Plane 或记录 `port-busy`，不会杀非 Control Plane 进程。
- 本版本不提供设置表单；`apiUrl`/`port` 通过 profile 行配置修改。
- 如果 Control Plane 页面自身拒绝被嵌入（CSP / X-Frame-Options），右侧栏 Browser 可能无法显示；本插件不代理页面。

## 开发

```powershell
node --check index.js
node --check client.js
Get-ChildItem lib\*.js | ForEach-Object { node --check $_.FullName }
```

源码结构：

```
index.js           Host 入口：启动器 + 只读 URL 路由
client.js          浏览器半边：侧栏底部按钮、右侧栏 Browser
lib/config.js      配置默认值与校验
lib/log.js         日志
lib/paths.js       解析 console 包 / CLI / DSH Node runtime
lib/probe.js       端口与 Control Plane 身份探测
lib/launcher.js    单实例启动器、状态与只清理自己子进程
cordis.patch.yml   插入 Host 行
locale/zh.json     插件中文标题与描述
locale/en.json     插件英文标题与描述
assets/icon-512.png  插件图标（Hindsight 主标 + 趋势线）
assets/icon-180.png  市场卡片图标
```

参考与依赖说明见 [NOTICE.md](NOTICE.md)。Control Plane 本身是 Vectorize 的官方包；本仓库只负责启动并把它带到 DSH 的右侧栏浏览器里。

## 许可证

MIT，见 [LICENSE](LICENSE)。
