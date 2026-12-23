// Each plate is a real performance, menu or score canvas. Only load the open spread.
const chapters = [
  {
    tab: '入席',
    title: '先挑一首想吹的曲子',
    images: ['programme.jpg'],
    caption: '点曲名选曲　→　选难度　→　上台演奏',
    paragraphs: [
      '<b>单人排练</b>　选巴松或长号，另一席由电脑搭档接手。第一次推荐《小星星》基础模式。',
      '<b>同屏双人</b>　共用一台键盘。左谱是巴松，右谱是长号，两人可以各选难度。',
      '三首曲子都能直接点，也可按 <kbd>↑</kbd> <kbd>↓</kbd> 切换。想先熟悉乐器？去主菜单的「后台试音」。',
    ],
  },
  {
    tab: '读谱',
    title: '跟着金点，守住音区',
    images: ['duet.jpg'],
    caption: '左谱 · 巴松　　↓ 音条碰到横线就开始吹　　右谱 · 长号',
    paragraphs: [
      '从上往下读谱。音条越长，吹得越久。金点标出当前选择，变红时检查音区、把位或断音。',
      '<b>巴松</b>　按 <kbd>A</kbd> 低、<kbd>S</kbd> 中、<kbd>D</kbd> 高。选好就能连吹，同一列不用重复按。',
      '<b>进阶吐音</b>　遇到 ◆，在音条碰线时再按一下对应键。漏了就补按。蓝色「休止」不用吹。',
    ],
  },
  {
    tab: '伸管',
    title: '同一个音，两条路',
    images: ['positions.png'],
    caption: '↑ 左右两条 F3 都合法，右边那条够得着前排',
    paragraphs: [
      '<kbd>←</kbd> 收管，<kbd>→</kbd> 伸管。按一下移一列，长按连续移。滑管要时间赶到，留意下方实际把位。',
      '<b>基础四区</b>　只在选中区内自动找把。图中 F3 可选第一或第四区。<b>进阶七把</b>直接选一把或六把。',
      '伸远会先蓄势，提前动手！向外撞上巴松才算击中。停着只会轻擦，想再捅得先收回四把以内。',
    ],
  },
  {
    tab: '闪避',
    title: '菱形先看，红叹号就躲',
    images: ['blue.png', 'red.png', 'clear.png'],
    caption: '蓝 ▼ 逼近　→　红 ! 按住　→　紫 ＝ 可抬头',
    paragraphs: [
      '<b>橙色 ◇</b>　乐谱允许伸远，对方还不一定出手。蓝色圆标才表示滑管在逼近，越靠近横线越危险。',
      '<b>听到两声短音、看到红 !</b>　立刻按住 <kbd>空格</kbd> 或 <kbd>左 Shift</kbd>，别等碰线！低头时能换音区，但会停吹。趁蓝色休止带闪避最划算。',
      '看到「可抬头」就松键。紫色 ＝ 表示停管，起身可能轻擦，巴松会侧身继续吹。对方虚晃收管，也能提前松手。',
    ],
  },
  {
    tab: '排水',
    title: '咕噜声是长号在求救',
    images: ['gurgle.png', 'mute.png', 'saved.png'],
    caption: '第一线 · 警戒　→　第二线 · 失声　→　松键复吹',
    paragraphs: [
      '谱底波纹是倒影，水位看右侧水柱和百分比。趁休止按住 <kbd>↓</kbd>，松开就能接着吹。几次短排也管用。',
      '<b>70% 警戒</b>　咕噜声、起音发颤，合奏音色分会受影响，音准照常评。',
      '<b>100% 失声</b>　按住排到 64% 或更低再松开。错过换气也能救场，只损失停吹的那一小段。',
    ],
  },
  {
    tab: '键位',
    title: '先来一次四手联弹',
    images: ['keys.jpg'],
    caption: '试按 S ＋ 空格 ＋ →　检查三处是否同时亮起',
    paragraphs: [
      '<b>左手区 · 巴松</b>　A S D 换音区，空格或左 Shift 低头。两个低头键都松开才会抬头。',
      '<b>右手区 · 长号</b>　左右换把，下键排水。单人和同屏按 <kbd>Esc</kbd> 暂停，在线房间不能暂停。',
      '打开「键位」，点击键帽换键。若同时按有键不亮，可能是键盘硬件冲突，试试左 Shift 或换个组合。图中为默认键位。',
    ],
  },
  {
    tab: '谢幕',
    title: '曲终了，同事还好吗？',
    images: ['honour.jpg'],
    caption: '开场看指挥，曲终等点名　·　Esc 跳过谢幕',
    paragraphs: [
      '正式演出预备拍偶尔会听见吸气声，看到「跟我一起呼吸」。指挥棒飞了？节拍照走，跟着白线继续吹。',
      '<b>个人准确率 ≥ 90%</b>　指挥先请长号，再请巴松。达到 95% 掌声更响。长号得手三次还起立？当心台下笑出声。',
      '握手、拒绝还是混战，看得手次数、红温与眩晕。音乐再好也不抵消恩怨。进入谢幕即结算，跳过不丢荣誉。',
    ],
  },
  {
    tab: '荣誉',
    title: '看懂演出评价单',
    images: ['review.jpg'],
    caption: '音乐归音乐，恩怨归恩怨',
    paragraphs: [
      '<b>长号攻击</b>　外伸到头部才算，碰到算得手。<b>巴松闪避</b>　主动低头一次记一次，成功躲避按避开的攻击数计。',
      '无损攻击或闪避还要求动作期间自己无错音、断音。虚晃、预备拍越界和停管擦碰不计攻击。',
      '正式单人和同屏可收集 41 枚徽章，个人奖只发给真人。荣誉墙显示等级、进度和彩蛋次数。「演出纪录」可导入 v1 备份。',
    ],
  },
]
export function spread(page, printImages = null) {
  const leaf = chapters[page]
  const plate = (file) => {
    const src = printImages
      ? printImages[file]
      : typeof offlineGuide === 'undefined'
        ? './guide/' + file
        : offlineGuide[file]
    return '<img src="' + src + '" alt="' + leaf.caption + '">'
  }
  const content = `<figure class="${leaf.images[0].endsWith('png') ? 'strip' : ''}"><div>${leaf.images.map(plate).join('')}</div><figcaption>${leaf.caption}</figcaption></figure>
 <section aria-live="polite"><small>✦　乐团新成员手册 v0.2.0　/　0${page + 1}</small>
 <h2>${leaf.title}</h2>${leaf.paragraphs.map((p) => '<p>' + p + '</p>').join('')}`
  if (printImages)
    return `<article class="book"><div class="spread">${content}</section></div></article>`
  return `<div class="veil"><article class="book">
 <div class="index">${chapters.map((c, i) => `<button data-page="${i}" aria-pressed="${i === page}">${c.tab}</button>`).join('')}</div>
 <div class="spread">
 ${content}
 <footer><button id="prev" ${page ? '' : 'disabled'}>‹ 上页</button> <button id="next">${page + 1 === chapters.length ? '返回主菜单' : '下页 · ' + chapters[page + 1].tab + ' ›'}</button></footer>
 </section></div></article></div>`
}
export const pageCount = chapters.length
