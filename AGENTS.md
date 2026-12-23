每次先读 GAME_DESIGN.md 全文、PLAN.md 和验收记录。独立项目，保留原始设计。新增谱面只改曲库。服务端、离线、练习和 NPC 共用物理与输入。禁止硬编码攻防事件、伪造声音或测试。修改后运行 npm run check、npm test、npm run build 和受影响的浏览器场景。记录资源授权、截图、实测与未测边界。不要提交凭据。

## 工程交接

本作是带舞台对抗的非对称室内乐合奏。演奏与攻防共享真实动作，音乐表现和同事关系独立结算。原始设计中的部署任务是历史记录。

- public/score.js 编配，game.js 以 120 Hz 统一处理输入、NPC、音高、动作和碰撞。不要绕开物理或用录音替代现场发声。
- main.js 协调界面、时钟与房间，roll.js 绘谱，audio.js 解码采样。renderer.js 在 Worker 中调用 stage.js 绘制程序化人物与剧场。server.js 提供 HTTP 和权威 WebSocket 房间。
- Node 24，按 README 初始化。npm run dev 启动完整服务。执行开头要求及 node tests/sim.js。按改动复测 tests/browser.js 的 t、b、net，tests/sound.js 和 tests/portable.js。保留原始 docs 验收证据，新增记录注明环境与边界。
- npm run pages 生成 _site，静态发布支持试音、两种单人和同屏。保留相对 URL，静态隐藏房间，Node 版保留联机。修改资源需同步检查 pages.js、server.js 白名单、portable.js 内嵌映射与 credits.txt，核对 docs/SYSTEMS.md 的来源和许可。勿提交依赖、构建目录、凭据或录音缓存。

## 同屏版本优先

以 GAME_DESIGN.md 首节和 docs/SHARED.md 为准。使用开发分支和 PR，未经明确同意不合并或发布。保持左右纵向谱与共享时钟。同屏一份模拟、零 NPC。按键由 controls.js 映射，任何改动都要检查组合按键、松键、失焦、暂停与在线输入兼容。注意主备闪避键同时持有。按住成本来自音乐时长。红光只能依据实际运动，眩晕不锁定操作。改姿态需同时复查嘴、手、琴、杯架及站起离座。

用 Node 24 跑 README 的命令。重新生成 portable 和 pages，在 /bassoon-barrage/ 下跑 tests/static.js（含同屏），tests/poses.js 可用于抽查真实模拟的定格姿态。生成物保持忽略，交付时另附 HTML。

## 本地进度

读 GAME_DESIGN.md 开头的节目单增补。public/records.js 处理版本化本地进度。曲目 ID 与徽章 ID 一经发布保持稳定，勿把显示顺序当作标识。变更存档时保留 bb.keys 并兼容既有导出。完整正式演出在谢幕入口保存一次。个人奖限定人类席位，擦碰与主动击中分开。改动选曲或进度后在静态子路径运行 node tests/programme.js，核对三曲、分组和备份恢复。

长号 7/8 是按住与释放水键，改键、失焦与 NPC 都要配对。水位只随发音增加，个人准确率与合奏音色评分分开。谱面机会只读乐谱，实际预警与停管只读当前物理状态。调整速度后复测一至五把起伸、休止、错把、虚晃及分次排水。

水位 70% 影响音色，100% 失声算断音，排到 64% 解除。威胁轨用当前滑管运动预测，不读取未来输入。更新 UI 时同步检查 public/guide.js 与 public/guide 的真实截图。运行 npm run pages 和 npm run portable 后在 4173 子路径用 node tests/guide.js 验证网页、离线游戏与独立手册。
