# 港湾剧院 · 探索版

从网页主菜单进入「港湾剧院 · 探索版」，或直接打开服务下的 theatre.html。使用带 WebGL 2、OffscreenCanvas 与 Web Audio 的桌面浏览器。运行 npm run portable 会生成独立的 Harbour-Theatre.html，内嵌三维线程和采样。Bassoon-Barrage.html 仍提供原来的演出、自由排练与笔记。

## 走进乐团

WASD 或方向键沿舞台坐标移动。鼠标拖动环视，滚轮拉近。离开巴松席后绕过指挥台可走到中央过道、两侧和后排通廊。舞台后墙两侧有后台入口。按 E 在自己的椅子旁回座。靠近观众按 F 可以询问本场见闻，靠近长号手按 F 可以请他在接下来 25 秒的热身时多留空间。空格低头会中断吹奏。升高的长号滑管与右肘均参与接触检测。

编制为 46 席，第一排短笛 1、长笛 2、双簧管 2、巴松 2、单簧管 4。第二排单簧管 6、低音单簧管 2、三类萨克斯共 6。第三排圆号 4、小号 4、长号 3。第四排低音长号 1、上低音号 2、大号 3。第五排 4 个打击乐位置。座位布局是本剧院的选择。六排共 96 位观众，外形与听觉距离随座位变化。

## 末班渡船

本项目原创八重奏。四个预备拍后，每小节巴松先吹两拍，其他声部接两拍。1 到 7 对应 C3 至 B3，Shift 同按升高八度，Z X C V B N M 对应 C2 至 B2。首小节先按 2，第二拍换 6，第三拍松开。前一拍半累计吹准 180 毫秒即能给出领奏信号。躲到后墙后面可能挡住指挥的视线。

按 Q 选木管，R 选铜管，T 选两组，G 立即收音并保持独奏。指挥在第二拍过半确定应答组，之后改选会留到下一小节。木管由长笛、双簧管和单簧管组成，铜管由圆号、小号、长号和大号组成。其他乐手休息。也可选择原有三首二重奏。休息时按住 I 试音。Esc 暂停，切出窗口时自动暂停排练。

## 实现和验证

src/theatre/world.js 在 120 Hz 固定步中处理碰撞、起身、舞台家具、观众记忆和演奏。theatre.js 使用音频时钟推进，长时间卡顿会暂停。worker.js 在独立线程绘制三维场景，未完成绘制时跳过过期快照。剧院采用程序几何，未依赖外部模型。模型比例、打击乐和其他声部的指法仍为简化表现。接触按每步头部到滑管和肘部的距离计算，没有完整物体动力学。观众反应为本次访问内的规则与文字对白，暂不跨场保存。空间声场使用简化的声像、距离与后墙遮挡。

新增单音素材采用 [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) 的 [CC0 许可](VSCO-LICENSE)，详见 [来源与 SHA-256](band-samples.json)。scripts/import-band.py 使用 curl 和 ffmpeg 从固定版本重建。音源为八种乐器的有限延音采样，未覆盖全部声部、演奏法及力度层。

在 Node 24 下运行 npm run check、npm test、node tests/sim.js、npm run pages 和 npm run portable。启动 npm run theatre:lab 后运行 CHROME=/usr/bin/chromium node tests/theatre-browser.js 和 tests/rehearsal.js。浏览器截图保存到 test-results。tests/ferry-record.js 用脚本按分谱驱动同一采样器，输出立体声试听 test-results/ferry.mp3，按峰值调整电平。测试录音没有在游戏中播放。浏览器实测限于 Chromium 软件 WebGL，低帧率可能使画面落后于演奏。

### 当前实测范围

重建后的测试集包含 29 项。实机测试在 Chromium 的软件渲染环境下从 Node 主菜单和静态子路径进入，也在断网状态下注入单文件 HTML 验证了加载、领奏、七声部回应、暂停、收音及起身。按此环境的管理策略，直接打开 file:// 地址会得到 ERR_BLOCKED_BY_ADMINISTRATOR，未验证本地双击。离线测试命令为 THEATRE_OFFLINE=1 CHROME=/usr/bin/chromium node tests/theatre-browser.js，在允许本地文件的环境加 TEST_FILE=1 可复测直接打开方式。

四拍预备的目标时长为 2.86 秒，软件渲染下实测约 3.04 至 3.08 秒。计时从按下开始到页面显示第一拍，包含页面更新延迟。此环境三维画面仍有明显掉帧。八重奏试听使用独立的离线音频上下文，不能据此判断实时画面表现。
