# 港湾剧院交接

当前分支 `work`，游戏代码截至 `412b6b5`，本地提交，未推送、未合并。用户要求停止本轮迭代，交给下一位 agent。目标仍是以巴松为主角、自由探索与乐团专业细节并重的幽默 3D 游戏。目前是风格化可玩原型，距离商业 3A 品质还有较大差距。

## 开始工作

- 阅读 README.md、docs/REBUILD.md。先用 Node 24 在仓库根目录运行 `npm ci`（已有依赖可跳过），再用 `npm run theatre:lab` 访问 http://localhost:4175/theatre.html 。不要只看根页面的旧音游。
- `src/theatre/theatre.js` 管输入、UI 和音频时钟。world.js 以 120 Hz 推进。worker.js、view.js、players.js、hall.js 负责舞台；raster.js 与 lighting.js 覆盖软件绘制和 WebGL。布局改动同时核对 seating.js、地图、碰撞、视线与混音。
- 主菜单「右肘休止符」直达合排凳。F 收肘，G 交换两小节，吹准八成解锁小鼓和三角铁加演。碰撞后按反引号回看。对应 exchange.js、scherzo.js、replay.js、percussion.js。
- 「夜渡写曲」按 F 登船，七音任意顺序各吹稳 0.28 秒。回台把七种音分别吹准至少 0.25 秒并让乐团在该小节应答，演完整首后点「还灯」。第二巴松重奏实际音序，96 人举灯。对应 voyage.js、music.js、return.js、listeners.js。0 换座，望远镜跟随目光，Esc 查 46 席，I 看试奏，9 巡场校音。
- `npm run portable` 生成 Harbour-Theatre.html。源码包与历史包不含忽略的构建产物和 test-results 录屏。无需推送或部署。

## 验证与局限

本轮 npm run check、npm test（101 通过）、node tests/sim.js、build、pages、portable 均通过。离线浏览器测试用断网 setContent，约 4.34 秒样本 25.8 FPS。受管 Chrome 禁止直接 file URL，尚未在用户本机双击验证。已测 CPU 和 SwiftShader，未验证独显。灯光最终版本通过两条渲染路径，完整夜曲浏览器流程在灯光微调前通过，交接时中止重复运行。Lanterns.mp4 为新版固定步长脚本演示，Tide.mp4、Voyage.mp4 是较早快照。六类音色为合成，动作、指法和碰撞简化。

浏览器验收先启动上述本地服务器，设置 `export CHROME=/usr/bin/chromium BASE_URL=http://127.0.0.1:4175/`。分别运行 `node tests/lamps-browser.js`、`node tests/stool.js`、`node tests/wind-browser.js`、`node tests/house-browser.js`、`BACKEND=gl node tests/band-poses.js`。录制用 `FINALE=1 node tests/tide-film.js`、`DUET=1 node tests/tide-record.js`。避免同时跑多个软件渲染浏览器。

## 建议接手顺序

1. 先录制真实设备上的长时帧率和音画延迟，检查窄屏、手指与乐器穿插、临近机位遮挡。
2. 优先提高角色骨骼、表情、服装、金属材质、厅堂声学和六类合成音色的质量。保留现有采样授权记录。
3. 将现有前厅两项委托、校音、合排、登船与谢幕串成有持续后果的演出季。维持自由进入和跳过各环节的能力。
