# Bassoon Barrage v0.2.0 · 巴松生存指南

网页版可从主菜单进入[港湾剧院 · 探索版](docs/REBUILD.md)。持巴松离席、与观众交流，或领奏原创八重奏《末班渡船》和 46 席合奏《潮线》。从观众席后排穿过中央门，在临港前厅的柜台按 F 接船长和检票员的委托。按 P 找后台哨片台和长号旁的合排凳，按 O 切换镜头。按 U 看巴松双手，按 Y 切换力度，排练前按 H 开启换气练习。本地运行 `npm run theatre:lab` 后访问 http://localhost:4175/theatre.html 。原版单人和同屏可选不记成绩的自由排练，结束时展开排练笔记。

[在线演奏](https://zhuzai-2007.github.io/bassoon-barrage/) · [下载离线游戏和八页图文手册](https://github.com/zhuzai-2007/bassoon-barrage/releases/tag/v0.2.0)

一台双人室内乐闹剧。两位乐手一起把曲子吹完，音乐评价和同事关系分别结算。可选《小星星》《欢乐颂》《两只老虎》。

![舞台](public/guide/duet.jpg)

## 选曲与存档

进入「单人排练」或「同屏双人」，直接点节目单中的曲名，或按 ↑ ↓ 选曲。金色行是本场曲目。可以从任何一首开始，结算页点「换曲」继续。「后台试音」只有教学谱。

主菜单的「乐团荣誉墙」可查看 41 枚徽章与各曲最佳纪录。切换难度、玩家席位或巴松的长号搭档性格会切换纪录分组。单人只为自己领取个人徽章。同屏两席都能获奖。合奏最佳、个人最佳和事故纪录分别取各自最高值。

完成正式单人或同屏演出后自动存到本浏览器。不同网址、浏览器和离线文件通常不共享存档。要换设备，先在「乐团荣誉墙 → 演出纪录」导出 JSON，再到新设备导入。确认导入会替换旧纪录、音量、键位与偏好。清空纪录保留偏好和键位。隐私模式或禁用本地存储时请在关闭前导出。

长号停在远把位时，巴松可以侧身继续演奏。抬头轻擦只记擦碰，收回再伸才有下一次完整攻击。

## 指挥与谢幕

预备拍偶尔出现「跟我一起呼吸」，曲中还有机会目睹指挥棒脱手。乐谱和音乐照常前进。演完后，指挥先向观众致意，再依次邀请准确率达到 90% 的长号和巴松。95% 起掌声更热烈。长号得手三次以上再起立，前排的表情值得一看。最后是握手、拒绝或混战。按 Esc 或点左上角跳过，正式单人和同屏成绩在谢幕开始时已入档。

![长号致谢](public/guide/honour.jpg)

长号攻击计有速度的外伸首次越过直立头部边界，撞到才算得手。巴松闪避计正式开奏后从直立开始的低头动作，成功躲避按躲开的攻击次数计算。低头一次可以躲开多次。无损要求得手或躲开且动作期间自身未错音或断音。谱底波纹是倒影，真实水位看右侧水柱。荣誉墙记录首次获得配置、最高级别、累计进度和彩蛋次数。v1 备份仍可直接导入，旧记录缺失的动作数显示为横线。

[本轮实测与舞台截图](docs/CURTAIN.md)

## 第一场

用横屏桌面电脑、键盘、耳机和新版 Chrome 或 Edge。需要 WebGL 2、OffscreenCanvas 和 Web Audio。第一次可从主菜单进入「演奏指南」，点击章节或按 ← → 翻页，Esc 返回，再去「后台试音」。同屏双人共用一台电脑，各自选择难度。单人可选任一乐器，巴松手可选正经、调皮（默认）或恶霸长号搭档。

- 白线代表现在，音条从上向下走。让金点留在同一排的任意合法音条上。红色表示实际音高不符或断音。维持状态就会继续演奏。
- **长号**用 ← 收管、→ 伸管，可长按。基础四列分别覆盖一、二至三、四至五、六至七把。系统只在本区选把。留意谱面下方的实际把位，长距离移动要留时间。进阶直接控制七把位。趁蓝色休止带按住 ↓ 分次排水。右侧水柱到 70% 时有咕噜声与音色损失，不记错音。100% 会失声，排到 64% 或以下再松开恢复吹奏。
- **巴松**按 A、S、D 选择低、中、高音区，按住空格或左 Shift 低头涮哨片。期间可换音区，松开后抬头再发声。进阶模式下，见 ◆ 请在起音时再按一次对应音区键，可提前 230 毫秒准备。错过后补按就会续上。基础模式不需要吐音。
- **第一招**可以在《小星星》开头 G3 尾声预先伸向第四区。下一音 F3 在一、六把都合适。巴松右侧小轨的空心 ◇ 只表示可能伸管。蓝色 ▼ 越靠近横线就越危险。变成红色 ! 并响起两声提示时立即按住空格，别等碰线。看到「可抬头」再松开。紫色 ＝ 表示停管，可抬头继续演奏，可能轻擦。中段轮到长号领奏，巴松看到「休」时可提前低头。
- 单人和同屏 Esc 或失焦暂停，联机保持全团前进，退出会取消本次合奏。顶部可分别调音乐和音效。
- 开场前点「键位」，同时按 D、空格和 → 检查是否一起亮起。若键盘漏报可换用左 Shift 或点键帽重新分配。在浏览器允许时会保存到本地。

## 开始游戏

交付包内的 **Bassoon-Barrage.html** 含单人和同屏版的全部模型、字体和声音，可用支持本地脚本和 Blob Worker 的浏览器打开。重新生成用 `npm ci && npm run portable`，同时得到可在手机阅读的独立图文手册 **Bassoon-Guide.html**。若本地文件被单位浏览器拦截，使用下方 HTTP 版。

完整版只需一台主机运行 Node.js 24，玩家无需安装。仓库根目录执行

```sh
npm ci
npm run build
npm start
```

本机访问 <http://localhost:3000/>。同一局域网的另一台设备访问主机的局域网 IP 和同一端口。可用 PORT 环境变量改端口。修改客户端后重新构建，修改服务端或共用逻辑后重启。没有外部 CDN、数据库或密钥。

**可选的双设备模式**仅在 Node 版选择「在线房间」。一方建房，把六位码交给搭档，另一方打开同一服务网址并输入房间码。后加入者分到空席。双方准备前可换席、选曲，各自设置难度。两人都准备后有四拍预备。刷新或断线会中止当场演出，留在房内的一方保留原码。重进后重新准备。两人都离开时房间销毁。

## 可选的 WebSocket 部署

需要一台支持持续进程和 WebSocket Upgrade 的服务器。使用单实例，内存房间不跨进程。反向代理保留 Host 并转发 Upgrade、Connection，生产环境启用 HTTPS，同源自动切换 WSS。仅发布静态目录不能联机。

- **Render** 将本项目放入自己的私有仓库，使用 New → Blueprint 关联根目录的 render.yaml，核对免费规格仍可用后部署。若服务要求升级，先停止。部署后访问服务根网址，把同一网址发给搭档。空闲休眠和重启会清空房间。此配置未在 Render 远程实测。
- **Docker** 在主机运行下列命令。对外提供域名时将 HTTPS 代理指向服务端口。健康检查 GET /health 返回 ready。

```sh
docker build -t bassoon-barrage .
docker run --rm -p 3000:3000 bassoon-barrage
```

在使用自有 CA 的网络可给 build 传入 `--secret id=ca,src=/etc/ssl/certs/ca-certificates.crt`，仅供构建时 npm 验证 TLS。镜像以 node 用户运行。

## 维护与迁移

若拿到 Git bundle，先执行 `git clone bassoon-barrage.bundle bassoon-barrage`。进入新目录后按上述步骤构建。远端需由有创建权限的账户另行设置。

- [完整产品设计](GAME_DESIGN.md) · [开发计划](PLAN.md) · [交接规则](AGENTS.md)
- [实现与授权](docs/SYSTEMS.md) · [验收与边界](docs/QA.md) · [实际浏览器音频](docs/concert.mp3)

## 在线与离线

从 [v0.2.0 发布页](https://github.com/zhuzai-2007/bassoon-barrage/releases/tag/v0.2.0) 下载 `Bassoon-Barrage.html` 和 `Bassoon-Guide.html`。两份文件均可独立打开。切换到离线版前，可在原网址的荣誉墙导出存档，再到离线版导入。

正式站点和离线版支持后台试音、单人排练和同屏双人。点击开始后浏览器才会解锁音频。刷新会回到菜单。双设备在线房间需要运行上面的 Node 版。

## 开发、验证和发布

使用 Node.js 24 和 npm，Windows 本地也可使用 Node 22.23。安装依赖后用 `npm run dev` 构建并启动完整服务，或双击 `start-game.cmd` 后打开上面的本机地址。没有热更新。重新安装用 `npm ci`，只生成单文件用 `npm run portable`（会重新构建）。

Codex Cloud 选本仓库 main，配置 Node 24，联网初始化阶段运行下列命令。安装系统库需要相应权限，已有库时去掉 --with-deps。保持浏览器缓存对执行用户可见。无需环境秘密。

```sh
npm ci
npx playwright install --with-deps --only-shell chromium
```

```sh
npm run check
npm test
node tests/sim.js
npm run pages
npm run portable
```

运行 `npm start` 后在另一终端执行 `node tests/browser.js b`、`node tests/browser.js t`、`node tests/browser.js net` 与 `node tests/sound.js`。浏览器默认使用 Playwright 自带版本，可用 CHROME 指定可执行文件。截图保存在 test-results，双端和单人录音写入运行目录，频谱测试录音写入 test-results。完整命令见 [CI](.github/workflows/pages.yml)。

Pages 在 Settings → Pages 选择 GitHub Actions。推送和 PR 均测试，只有 main 验收成功才部署 _site。静态测试可设 BASE_URL 为带末尾斜杠的站点地址，运行 `node tests/static.js`。在线房间仍为单进程内存状态，未验证跨公网实体双机同步。移动端、Safari 和 Firefox 未验收。静态测试包含 tests/local.js 的双人完整演出。同一静态地址运行 node tests/programme.js 可逐曲验证换曲、刷新、徽章和 JSON 备份恢复。可选运行 node tests/poses.js 检查关键姿态。详见[同屏验收](docs/SHARED.md)和[原始 QA](docs/QA.md)。

项目整体许可证待定。资源许可及来源见 [SYSTEMS](docs/SYSTEMS.md) 和 [网页许可](public/credits.txt)。原始设计与 QA 记录保留 Cloud 交付时的环境和建库说明，当前部署以本文为准。
