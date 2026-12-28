# 从谱面到舞台

## 编配

public/score.js 的 song 接受标题、每分钟四分拍数和两条空格分隔的声部字符串。先长号后巴松。例子 `F3/2/0.85 -/0.5 E3/1.5` 表示两拍 F3、半拍休止、一拍半 E3，首音力度为 0.85。默认一拍，默认力度随小节重心变化。音名使用升号、中央 C 记作 C4。累加得到起止拍，声部总长必须相同。进阶巴松在每八拍边界起音以及休止后起音时吐音。扩曲只需追加歌曲并复测音域与密度。单采样裁为四秒，写更长持续音前需要延长音源或设计循环。

《小星星》先由巴松高音奏主题，长号做和声。中间两个重复乐句交换主从，长号在 G3、F3、E3、D3 下行，巴松用低音支撑，休止错开。最后长号高音再现。另两首采用领奏交替、短句模仿和原旋律的附点与八分节奏。三首旋律分别源于法国传统曲 Ah! vous dirai-je, maman、贝多芬第九交响曲终乐章、法国传统轮唱 Frère Jacques，均依公版曲调重新编配，未使用现代录音或他人编配谱。

## 模型和统计

public/game.js 是 120 Hz 的共享状态机。乐谱决定何时发声，输入决定所选区域或八度，物理状态决定音高和接触。NPC 读取乐谱、下一次移动和可见威胁，通过 input 切换相同的控制目标。可向 player 注入随机源做回归。

按降 B 次中音长号一把基音 B♭1，取第二至六、第八和第九泛音，近似为 MIDI 46、53、58、62、65、70、72。偏低较多的第七泛音未用。每伸一把降低一个平均律半音。由一把泛音减目标音再加一，筛出 1–7 的合法把位。与 [Yamaha 把位资料](https://www.yamaha.com/en/musical_instrument_guide/trombone/play/play002.html) 的常用把位及[图表](https://www.yamaha.com/en/musical_instrument_guide/common/images/trombone/fingering.pdf)对照，额外选择按泛音推导。没有模拟每把的微调、补偿管和嘴唇修音。分区优先合法且距离近的目标，非法区选目标偏差最小者。选定目的把位对应的最近泛音后，根据真实滑管位置连续变调。最大速度每秒 16 把，加减速按制动距离控制。巴松保留音级，按 C2 至 B4 的三组切换八度。

滑管前缘与头部使用舞台侧投影近似。向外速度大于每秒一把才触发，重叠不重复累计，必须退出至 4.1 把以内并待受惊结束才能再次触发。低头动作分下探、停留、回升，用同一 depth 控制画面和判定。击中产生 0.47 秒受惊，开头短暂破音，随后断音。热度随击中累积、随时间衰减。指挥和观众分别平滑跟随两声部当下错误占比，反应速度不同。

- 各声部正确率按非休止时长扣除错音与断音。音差容限 35 音分。滑管经过中间音高也计入。两声部等权平均后扣除高水位的音色损失。结算错音、断音为两声部人秒之和，可大于曲长。遇袭损失是受惊期间巴松错误的人秒，可能与已有错误重叠。
- 无损攻击从连续向外运动开始到停稳，必须击中且期间长号无错误。反向打断不追认。无损闪避从空格开始至恢复或曲终，必须避开滑管且期间巴松未损失发音。休止不产生错误。关系评价取决于真实击中与躲避，独立于合奏等级。

## 运行架构

server.js 提供同源 HTTP 与 WebSocket。五次探测选择最低往返样本估计偏移，服务器下发未来起点并以约 30 Hz 发布权威快照。客户端用约 65 ms 缓冲和本地固定步补齐采样间隙，最多外推 180 ms，碰撞与终局等待服务器确认。没有输入回滚。跨洲或高抖动连接会降低闪避成功率。房间码为短时邀请，非身份验证。面向朋友的小型部署，公开大规模运营前需增加入口限流、容量管理和共享房间存储。

public/audio.js 在本地解码采样，根据实际音高调整播放倍率和声像，起音包络、换音释放及混响在 Web Audio 图上完成。预备拍、击中、掌声另行合成。public/main.js 管理键盘、房间、时钟与评价，roll.js 画谱带，renderer.js 在 Worker 内驱动 stage.js。固定剧院按机位缓存，人物与器械每帧重新摆姿。游戏不读取验收录音。

## 资源

- [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) 的 Brass/Tenor Trombone/sus 与 Woodwinds/Bassoon/sus，取 v2_1。录制 Sam Gossner、Simon Dalzell，剪辑 Elan Hickler/Soundemote。见 [CC0](VSCO-LICENSE)。核对频谱后将源文件八度号加一并换算 MIDI 数字。截取前四秒、单声道、32 kHz、按稳定段约 −21 dB RMS 调整，MP3 80 kbps。文件前缀 T、B 对应两声部。
- 标题取自 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng)，按标题字符裁为 WOFF2，见 [OFL](FONT-LICENSE)。其他中文使用系统字体。
- Three.js 按 [MIT](THREE-LICENSE) 分发。客户端许可合并在 /credits.txt。其他依赖的许可随 npm 包提供。
- 人物、服装、乐器、灯光、贴图和界面为本项目程序化制作。结构参考 Yamaha [长号](https://www.yamaha.com/en/musical_instrument_guide/trombone/structure/)、[巴松](https://www.yamaha.com/en/musical_instrument_guide/bassoon/structure/)及[坐姿](https://www.yamaha.com/en/musical_instrument_guide/bassoon/play/)。为侧视可读性夸张头身和滑管行程。没有复用参考游戏素材。

## 同屏版修订

单人只为另一席创建 player。同屏由一个 120 Hz 循环驱动两个 roll 和一个舞台，按物理键码独立记录，方向键先移一步，245 ms 后每 110 ms 连移。在线和本地共用 input。长号 0–6 选区，7 按住排水，8 松开。巴松 0–2 换区，3 按下，4 松开。两个闪避键求并集。下探 105 ms，抬头 160 ms，动作可逆。受惊最初约 190 ms 后仍按住即可继续低头。

已可攻击的滑管接近前排时限制最大速度，短距离起伸更慢。空心菱形来自 positions 和实际接触半径，红光取决于已开始的行程、刹车距离和头部接触边界。有撞击可能的远把位先蓄势 52 帧，使用同一运动函数在当前目标下推算余下时间，进入 480 ms 窗口才发出闪避提示。按住水键锁定把位，倾斜约 70 ms 后每秒排出 265%，松开后复位约 90 ms。70% 起只影响合奏音色。100% 时停止发声，按断音计，水位降至 64% 才解除。三次击中相隔总计小于 4.2 秒触发 2.15 秒眩晕表演，无额外硬直。谢幕独立判断关系。得手零到一次握手，两次起拒绝。六次起，或至少三次且发生眩晕或峰值红温达到 95%，改为混战。完整攻击按首次有效越界计，低头按开奏后从直立下探计。旧 dodgeActions 仍只供独立成功动作奖使用。

参考 [Edmund Wayne 的巴松持琴照片](https://commons.wikimedia.org/wiki/File:EdmundWayneBassoon.JPG)、[Yamaha 演奏资料](https://www.yamaha.com/en/musical_instrument_guide/bassoon/play/) 和 [Klaus Thunemann 的演奏照片](https://en.wikipedia.org/wiki/Klaus_Thunemann) 核对手位与弯管。模型继续采用原创程序几何。音效通过 Web Audio 频率包络与带通噪声合成，音乐与效果分路进压缩器。普通效果并发上限十个声源，观众抱怨至少间隔 4.5 秒。

### 港湾剧院管乐团

剧院另用 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) 的短笛、长笛、双簧管、单簧管、圆号、小号、大号和四个打击乐单音，均按 CC0 使用。短笛 C5 素材实测主峰约 1043 Hz，以实际音高 C6 建库。打击乐取自同库 VSCO 1 Percussion 下的 bass、snare、susp、triangle。D36、S38、Y49、A81 为触发编号，不代表打击乐音高。原始路径、固定修订号和处理前后的 SHA-256 见 [band-samples.json](band-samples.json)，导入脚本为 scripts/import-band.py。录音转换为单声道 32 kHz MP3，每个最长四秒。小鼓、吊镲和三角铁按实测起音跳过开头约 27、56、34 毫秒的底噪。

低音单簧管 LC、中音萨克斯 SA、次中音萨克斯 ST、上低音萨克斯 SB、低音长号 BT、上低音号 EU 使用独立的合成音色，试音菜单用星号标记。共 19 个单音，运行 `python3 scripts/synth-winds.py` 可重新合成，需要 NumPy、SciPy 和 FFmpeg。脚本用泛音、频段增益、气压包络和滤波噪声构造四秒单音，并检查编码后的稳定音高与电平。参数为本游戏的听感设计。各席位的分谱、起音、增益、声像、音高微调及动作独立，未对每把乐器单独录音。
