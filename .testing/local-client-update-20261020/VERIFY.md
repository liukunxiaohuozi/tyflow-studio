# 本地更新完成：0.3.14

2026-10-20 11:19 UTC+8，本机由 0.3.11 正常退出并切换至 0.3.14；未终止开发任务、未推送代码或发布 GitHub/Mac 安装包。

## 实际结果

- 激活结果 `activation.json`：PID 33000，窗口 TingYun Studio，Responding=true，14 条任务 ID 保留，credentials.json 字节摘要不变，未自动重跑任务。
- 桌面和开始菜单既有 TingYun Studio 快捷方式已指向新版；旧版目录未删除、未覆盖。
- 用户先选择等待任务结束；切换前两次复查执行和队列空闲，正常 CloseMainWindow 后才备份及启动新版，无强杀。
- 备份：`C:/Users/tingyun/AppData/Roaming/TingYun Studio/updates/manual-backups/local-0.3.14-20261020-111908-03b7be1e`，包含最新配置、任务状态、凭据文件及旧快捷方式；不输出秘密内容。
- 临时等待更新 heartbeat 已删除，避免反复切换。

## 安装包与验证

- 程序：`D:/C-Drive-Offload/Desktop/tyflow-studio/release/build-0.3.14-local-test-entry-20261020/win-unpacked/TingYun Studio.exe`。
- 安装包：`D:/C-Drive-Offload/Desktop/tyflow-studio/release/TingYun-Studio-0.3.14-Windows-x64-portable.zip`，192927133 字节。
- `test-results/local-0.3.14-package-source.json`：10 个 dist 文件、5 项运行清单字段全部一致；app.asar SHA256 `bd074c03f048c99243885d4281064a25d6aed222524cc993b0c250887af40dfc`。
- `test-results/local-0.3.14-regression.json`：禅道移除、计划 schema、浏览器策略 19 项通过。产品修复主体与已完成 328 项回归的 `.testing/test-entry-fix/source-snapshot.json` 一致，本轮仅额外升级版本元数据。
- `test-results/quick-flow-packaged-ui/result.json`：实际最终 EXE 的轻量手动验证及点击可选测试入口通过；模拟 Agent + 隔离仓库/数据，证明 UI/编排，不冒充真实业务验收。
- `test-results/local-0.3.14-smoke-normal.json`：正常交互启动 ready=true、bootstrapServed=true、visible=true、minimized=false。
- 首次用 Windows Hidden 模式启动的旧烟测报告记录了 visible=false/minimized=true，保存为 `test-results/local-0.3.14-smoke-hidden-first.json`，不当成通过，也没有修改产品代码或放宽可见性断言。后续用本次实际安装采用的 Normal 启动路径独立验证；真实客户端亦已呈现响应窗口。

本轮验证仅限本机 Windows 安装和声明的隔离测试；未验证真实模型/公司业务测试、Mac 设备或团队发布。
