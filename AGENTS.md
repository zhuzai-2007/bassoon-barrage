每次先读 GAME_DESIGN.md 全文、PLAN.md 和验收记录。独立项目，保留原始设计。新增谱面只改曲库。服务端、离线、练习和 NPC 共用物理与输入。禁止硬编码攻防事件、伪造声音或测试。修改后运行 npm run check、npm test、npm run build 和受影响的浏览器场景。记录资源授权、截图、实测与未测边界。不要提交凭据。

## 工程交接

本作是带舞台对抗的非对称室内乐合奏。演奏与攻防共享真实动作，音乐表现和同事关系独立结算。原始设计中的部署任务是历史记录。

- public/score.js 编配，game.js 以 120 Hz 统一处理输入、NPC、音高、动作和碰撞。不要绕开物理或用录音替代现场发声。
- main.js 协调界面、时钟与房间，roll.js 绘谱，audio.js 解码采样。renderer.js 在 Worker 中调用 stage.js 绘制程序化人物与剧场。server.js 提供 HTTP 和权威 WebSocket 房间。
- Node 24，按 README 初始化。npm run dev 启动完整服务。执行开头要求及 node tests/sim.js。按改动复测 tests/browser.js 的 t、b、net，tests/sound.js 和 tests/portable.js。保留原始 docs 验收证据，新增记录注明环境与边界。
- npm run pages 生成 _site，静态发布仅试音和单人。保留相对 URL、禁用的联机按钮和本地联机流程。修改资源需同步检查 pages.js、server.js 白名单、portable.js 内嵌映射与 credits.txt，核对 docs/SYSTEMS.md 的来源和许可。勿提交依赖、构建目录、凭据或录音缓存。
