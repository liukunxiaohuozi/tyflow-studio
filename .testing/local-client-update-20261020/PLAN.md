# 本地 Studio 更新：等待任务结束后切换

**已完成：2026-10-20 11:19（UTC+8）已切换真实客户端至 0.3.14，进程 PID 33000，窗口响应正常，14 条任务 ID 和凭据字节保留，旧版文件保留。临时 automationId=studio 已删除。不要再次关闭或启动客户端。详见 activation.json 与 VERIFY.md。下文是过程记录，不是未完成的待办。**

用户授权：2026-10-20 请求更新本地最新客户端；发现一个开发任务执行中后，用户明确选择“等任务完成后再更新”。不得停止、暂停、终止或重试该业务任务，不得立即退出旧客户端。

本聊天已创建临时 heartbeat 跟进，automationId=`studio`，每 5 分钟检查。更新成功或用户撤销后应关闭此跟进；修改时先检查该自动化的实际配置，保留其他字段。

## 已准备

- 项目：D:/C-Drive-Offload/Desktop/tyflow-studio。
- 将 package.json 和 package-lock.json 的版本由 0.3.13 升为本地修复版 0.3.14；未提交或发布远程。
- 原测试入口修复源码摘要与 `.testing/test-entry-fix/source-snapshot.json` 一致；先前全量 328 通过、2 平台跳过，详见该目录 VERIFY.md。
- 本轮打包正在 exec 会话 **31413** 中执行：STUDIO_PACK_VERSIONED=1、STUDIO_PACK_SUFFIX=local-test-entry-20261020、npm run pack:portable:win。已有 bundle 的绝对路径确认位于本项目内，新版本输出和 ZIP 原先不存在。不要重复并行打包。
- 新目录：`release/build-0.3.14-local-test-entry-20261020/win-unpacked`；ZIP：`release/TingYun-Studio-0.3.14-Windows-x64-portable.zip`。
- 当前旧版真实可执行文件：`D:/C-Drive-Offload/Desktop/tyflow-studio/release/build-0.3.11-local-requirement-import-20261016/win-unpacked/TingYun Studio.exe`。
- 真实用户数据：`C:/Users/tingyun/AppData/Roaming/TingYun Studio`；有 state.json、credentials.json 等。不得输出配置或凭据内容。
- 当前关注任务 ID：ac01ddc6-d45a-489c-a3e1-5328305a1744，业务 checkout 是 C:/Users/tingyun/Desktop/project/explore，2026-10-20 03:06 UTC 仍 developing。不要对业务 checkout 执行命令或修改。

## 继续步骤

1. 先核对打包状态（会话输出或进程），等正常结束；失败保留日志、不要替换客户端。不得用旧 ZIP 冒充新包。运行 scripts/verify-packaged-source.cjs 对新目录核对 dist 与 app.asar，报告写至 test-results/local-0.3.14-package-source.json。
2. 隔离数据验证新二进制。已读 scripts/smoke-windows.ps1、verify-packaged-source.cjs、verify-quick-flow-ui.cjs，主代理继续执行前按需重读。执行 smoke-windows.ps1 -Executable 新路径 -Packaged；再用 STUDIO_VERIFY_EXECUTABLE=新路径、STUDIO_VERIFY_OPTIONAL_TEST=1 运行 verify-quick-flow-ui.cjs，NODE_PATH 使用 Codex 自带依赖目录（此前为 C:/Users/tingyun/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules，可用 load_workspace_dependencies 验证）。这些脚本只接触各自临时仓库/用户数据/模拟 Agent。清除测试环境变量，绝对不能把隔离数据传给真实启动。
3. 只读检查真实 state.json 的 tasks。queued/analyzing/developing/testing/starting 任一状态存在都继续等待，保持安静；不能提前退出旧版。waiting-review 等表示当前执行结束，但不代表业务已验收，不能替用户验收或提交。
4. 全部执行和队列空闲，短间隔复查后才切换。先确定旧进程的绝对 ExecutablePath 与上述旧路径相符，调用正常 CloseMainWindow 并等待退出；若无法正常退出，不强杀、不删文件，向用户说明。
5. 旧版退出后再备份最新 state.json、credentials.json、notification-receipts.json、repository-sync.json、Local State、Preferences（存在才复制），以及两处快捷方式，到真实用户数据 updates/manual-backups 下唯一目录。任务证据/工作区不移动，原 appdata 目录继续用。记录任务 ID/状态和 credentials.json SHA256，不输出凭据内容。保留完整旧版文件夹，便于恢复。
6. 将桌面与开始菜单这两个既有快捷方式指向新 EXE，保留快捷方式原有其他属性：C:/Users/tingyun/Desktop/TingYun Studio.lnk；C:/Users/tingyun/AppData/Roaming/Microsoft/Windows/Start Menu/Programs/TingYun Studio.lnk。不得改动 Visual Studio Code 的快捷方式。用 WScript.Shell 创建对应 Shortcut 并保存。
7. 正常启动新 EXE（真实用户要使用的交互窗口可显示；其他后台脚本必须 Hidden），核对进程路径、新包 resources/studio-version.json=0.3.14、窗口响应。确认全部原任务 ID 保留、凭据字节未变、没有任务被自动重跑或业务文件被修改。应用可能正常更新已退休的禅道配置标志，不要用旧 state.json 整体覆盖启动后的新状态。
8. 记录真实结果与备份路径，再告知用户是否已完成。不要宣称 GitHub/Mac 包已发布。完成后关闭本次临时跟进自动化，防止反复操作；若用户撤回或要求继续保留旧版，停止后续切换。

## 安全限制

不要打断当前任务；不要强杀、不重置仓库、不清空用户数据、不删除旧版。不持久修改代理/环境变量，不访问业务系统、不发送测试企业微信。用户只授权本地更新，没有授权推送、打标签或 GitHub 发布。
