# 12bb 素材库使用与接入

## 先试一次

- 双击本地的 `offline/一二布布的小屋.html` 进入完整制作工具。开发时也可运行 `pnpm dev`。推荐用桌面 Chrome。在录音棚的「成品试听」选择《云朵来信》听柚柚、泊泊和青芽，选择《星光森林》听林间向导、小电波与星铃。示例已配音，可直接下载分轨。修改台词后点「生成口播」，首次生成新台词会加载模型。
- 双击 `offline/12bb-kit/index.html` 运行独立的角色试映台，切换服装、动作和音色。点「听声音」可在不加载推理模型的情况下试听角色样音，口型跟随声音。整个目录可复制到其他位置。目录里的 catalog.json 列出了角色、音色来源、动作、套装、单品和颜色编号。只需要动作和换装时可省略 zipvoice 目录。
- 现场录播或游戏建议直接播放导出的 WAV。本机生成按句执行，首次加载和每句合成都需要时间。

## 挑口头禅和语录

[独立试听页](../assets/一二布布语录/index.html)默认打开抖音号 22159860699 的 24 条片段。点「复制筛选台本」提取常用语，或直接取[16 句台本](../assets/一二布布语录/小布一二台本.txt)。剪辑用单句 WAV。查看[来源说明](../assets/一二布布语录/README.md)核对原片、情节、标注方式及使用范围。

1. 在声音库展开「小布一二 · 常用语与音效」，按角色、用途、关键词挑选，点星号收藏。在录音棚选「粘贴导入」，加入收藏的常用语。台词按收藏顺序加到输入框末尾，跳过音效，保留已有文字。确认追加或替换后才会改台本。不同浏览器或不同文件地址的收藏可能独立。
2. 选 N07 或 N06 试配。工具以对应的内置声音为基础，参考片段音高预填半音。可以对照原片、改写试读台词、调参、另存为个人音色。台本里的「一二」「布布」仍对应内置角色，使用新音色时请选新名称。
3. 原片里有些不同字幕共用一段拟声。时长在 2 至 15 秒的常用语可带入编辑器，需核对使用权和单人录音，手动填写准确逐字稿。只有拟声时，请替换录音。不会自动保存或更新个人音色。

[清单](../assets/一二布布语录/素材清单.json)的 `supplement` 是 N 系列，`reference.clips` 是 [D01–D04 原片对照](../assets/一二布布语录/index.html#reference)，`clips` 是 [P61–P180](../assets/一二布布语录/index.html#douyin)。仅 P 系列使用 `douyinStart`、`douyinEnd` 定位[抖音连听](../assets/一二布布语录/抖音连听.wav)。D 系列的两轮问答使用 `reference.sequence`。采样点除以 `sampleRate` 得到秒数。旧 P01–P60、R、Q 已下架，旧链接会提示。

[视频页](../assets/一二布布语录/videos.html)的本地素材均无声。[视频清单](../assets/一二布布语录/视频清单.json)用 `local[].suggestion` 关联 N 或 P 编号。在线短剧仅保存来源链接。更新清单时同步两个页面内嵌的 `#catalog` 和 `#videos`。

## 制作音色

1. 从首页进入「声音库」选「新建声音」。填写名称，选头像，可添加标签。名称用于台本匹配，应唯一，最多 16 字。可以使用「用它新建」复制内置配置。
2. 选择一段 2 至 15 秒、16 MB 以内、有权使用的清晰单人录音，推荐 5 至 10 秒。避免背景音乐、多人重叠和长静音。选择 WAV、MP3 等浏览器能解码的音频，会转为 24 kHz 单声道 16 位 PCM WAV。逐字填写录音中真实说出的中文，含停顿标点，最多 160 字。
3. 调节语速、半音和效果，输入另一句话点「试读」。卡片「试听」直接播放参考录音并应用变调及效果，模型合成的语速和发音以「试读」为准。保存后进入录音棚，选择音色或粘贴台本。整篇语速与音色语速叠加，模型会限制极端值。
4. 从自定义声音卡片导出 `*.voice.json`，里面包含可还原的录音、逐字稿与参数。另一台设备选择「导入声音包」，核对后保存。冲突的 ID 会另存副本，同名时需改名。删除后旧台词保留缺失提示，重导原 ID 的包或手动重新选角可恢复。

九个内置音色各有独立参考声，默认不变调、不加特效。「一二」「布布」为项目原录音。其他七份参考声由 Qwen3-TTS VoiceDesign 依据文字设定在本地生成。四个旧预设的 ID 和名称保持不变，重新合成会使用新声线，原有历史成品与自定义声音包不受影响。参考录音决定模仿的上限，声调、人名及情绪可能有差异。模型预训练权重采用 CC BY-NC，须署名并限非商业使用。有关第三方许可见 zipvoice/THIRD-PARTY.md。形象、声音和其他资产的授权需分别确认。

## 编排与导出

每行用「声音名称＋冒号＋台词」，可混用中英文冒号。每行最多 120 字。名称为声音库中的音色名，角色库中的角色名可独立设置。

```text
林间向导：小路的尽头有一棵会发光的树。
小电波：我听见树上有声音！
星铃：快抬头，我在这里！
```

录音棚支持原声播放、单句试读、重配与整篇导出。点「分轨 ZIP」可得到下列文件。

| 文件 | 用法 |
| --- | --- |
| mix.wav | 合并后的完整音频 |
| lines/*.wav | 按序号排列的每行语音，适合游戏触发 |
| tracks/*.wav | 每个音色一条与整篇等长的音轨，其余部分留空 |
| subtitles.srt | 带角色名的字幕，可用于剪辑 |
| timeline.json | 按声音 ID 记录 who、从 0 起的 row、原文、文件路径及采样区间 [start, end)，时间秒数等于采样点除以 sampleRate |

「成品库」保留最近 10 条自定义整篇口播。重新打开后可查看台词、回听和再次下载 WAV 或 ZIP。每条使用合成时的名称及录音。修改、删除音色不会改动旧成品。示例、单句试听和单句重配不单独存档。存储空间不足时请直接下载当前成品。

演播室与熊熊剧场继续使用一二、布布两名固定演员。包含其他音色的台本请在录音棚制作。

## 创建可复用的形象

1. 进入换装屋，先选左侧或右侧演员。打开「角色库」，选模板后点击关联音色旁的「试听」，可直接上场，或点「新角色」复制为可编辑角色。
2. 设置名字、身体模板、毛色、关联音色和动作，点「保存并上场」。多个角色可复用同一个声音。模板为黑耳熊、圆耳熊、长耳兔、虎斑猫、垂耳犬、梅花鹿、赤狐信使、海獭船长、云朵小龙，使用统一骨架和服饰挂点。
3. 从 21 套穿搭中选一套，或将 78 件单品与 12 种配色混搭。36 个动作中有 31 个单人动作和 5 个双人动作。换好后重新打开角色库，直接保存当前搭配，或导出 `*.character.json`。点击列表中的角色会读取已保存的版本，可用「套用台上搭配」取回台上穿搭。内置角色可以导出当前穿搭，想保留改动可新建副本。角色包包含模板、颜色、三组穿戴编号、动作及关联的 voiceId，自定义声音需要单独导出。
4. 试映台中选择「导入角色包」。若提示需要音色，再选择匹配的声音包。也可以在换装屋的角色库选择「导入」，保存后继续编辑。当前换装屋同屏两个位置。支持已有模板上的定制，尚未提供任意外部骨架重定向。

### 中国风套装

角色包仍保存三组单品编号和色号。沿用原来的 0–21 号单品、0–15 号套装及全部色号。新版可直接读取旧包。读取含以下新增单品的包时，消费端也需要更新角色渲染模块和目录。

| 套装编号 | 名称 | 各类单品编号 | 服装 | 头饰 | 配饰 | 默认色号（衣 / 头 / 饰） |
| --- | --- | --- | --- | --- | --- | --- |
| 16 | 梅雪迎春 | 22 | 梅花袄裙 | 梅花步摇 | 如意香囊 | 5 / 5 / 5 |
| 17 | 青玉祥云 | 23 | 云纹锦袍 | 青玉发冠 | 盘长结 | 9 / 9 / 5 |
| 18 | 锦鲤纳福 | 24 | 锦鲤褂 | 莲花冠 | 双鱼佩 | 8 / 8 / 5 |
| 19 | 瑞羊送福 | 25 | 祥云羊绒袄 | 卷角小羊帽 | 金铃长命锁 | 9 / 9 / 5 |
| 20 | 绒羊报春 | 26 | 红梅羊绒袄裙 | 梅花羊角发箍 | 梅花璎珞 | 5 / 5 / 0 |

## 持久化与共享

本机音色保存在浏览器 IndexedDB，角色和台本草稿保存在 localStorage。域名、端口、文件路径、隐私窗口及不同浏览器之间的可见性可能不同。清除站点数据会影响本地素材，导出包后另行备份。页面不会主动上传素材。仓库目录是公开构建内容，放入前请核实隐私与授权。

把要随项目分发的声音包放在 `assets/voices/`，把角色包放在 `assets/characters/`，文件名保留双后缀，重新构建。制作工具会将这些素材作为只读条目加载。浏览器中保存的私有素材不会自动写入仓库。编号只向末尾追加，修改已有次序会破坏旧角色包。

## 在另一项目接入

在 12bb 项目根目录构建后复制 `offline/12bb-kit/`。目录中的 `index.html` 是独立示例，源码在 `examples/kit/`。试映台可预览全部 36 个动作。选中双人动作时可另选右侧搭档，服饰和音色应用于左侧演员。点击「合成并试听」可试听和下载 WAV。制作工具本身使用 `pnpm build:offline` 重建。

| 命令 | 适用场景 |
| --- | --- |
| `pnpm build:kit` | 仅分发内置素材和接口。跳过模型拷贝，保留输出目录中已有的模型 |
| `pnpm build:kit --with-model` | 复制本机 ZipVoice 模型，试映台可离线合成。缺模型时先运行 `pnpm model:setup` |
| `pnpm build:kit --with-assets --with-model` | 载入两个素材目录下的所有自定义包并复制模型。试映台会预装这些角色与声音。可以省略 `--with-model` |

批量打包会在输出前校验格式、名称、ID 和关联音色。若只分发形象且没有随包分发所需声音，可将角色的 `voiceId` 设为 `null`。只带入经过授权的素材。`--with-assets` 会把自定义录音写入 `voice-packs.json` 和试映台页面，`catalog.json` 只含目录和参数，也可能包含逐字稿。省略 `--with-assets` 重建会恢复内置目录和空的自定义声音表。

### 批量读取仓库角色及关联声音

把工具包部署在项目的静态路径下。下面假设当前页面旁边有 `12bb-kit/`，使用 Vite 解析模块和 Three.js。先从目录读取人物，无需启动模型。只在需要自定义声音时再读取声音包。

```js
import { createCharacter } from './12bb-kit/characters.mjs';
import { builtInVoices, generateVoice, setModelPath, disposeVoice } from './12bb-kit/voices.mjs';

const catalog = await fetch('./12bb-kit/catalog.json').then(r => r.json());
const profile = catalog.characters.find(p => p.id === 'cotton'); // 可换成自定义角色 ID
const actor = createCharacter(profile);
scene.add(actor.root);
if (profile.voiceId) {
  const id = profile.voiceId;
  const voice = builtInVoices.some(v => v.id === id)
    ? id
    : (await fetch('./12bb-kit/voice-packs.json').then(r => r.json()))[id];
  setModelPath('./12bb-kit/zipvoice/runtime/');
  try {
    const clip = await generateVoice({ voice, text: '今天的信已经送到了！' });
    // clip 是可供播放器、下载或缓存使用的 WAV Blob。
  } finally {
    disposeVoice();
  }
}
```

上例需要 HTTP 服务和宿主提供的 Three.js 场景。直接双击本地文件时可用自带的 `index.html`，它已内联试映数据。`builtInCharacters` 和 `builtInVoices` 始终只列出内置项，完整打包结果以 `catalog.json` 为准。

### 形象和动作

复制 characters.mjs 到使用 Three.js 的项目，安装与本库相同的 three@0.180.0，使用 Vite 等工具解析 three 与 three/addons。示例假设宿主已提供带灯光的 scene、camera 和 renderer。角色包可来自本地文件的 JSON.parse(await file.text())，或下方内置配置。

```js
import { createCharacter, builtInCharacters, sets, wearSet, actionNames } from './characters.mjs';

const profile = builtInCharacters.find(p => p.id === 'cotton');
const actor = createCharacter(profile);
scene.add(actor.root);
actor.wear(wearSet(sets.find(s => s.name === '森林花匠')));
const move = actionNames.indexOf('挥手');
renderer.setAnimationLoop(ms => {
  actor.pose(ms / 1000, move, 0);
  renderer.render(scene, camera);
});
// 卸载时调用 renderer.setAnimationLoop(null) 和 actor.dispose()。
```

root 为可放置的 Three.Group。pose 参数为秒数、动作序号、转向弧度和可选的口型开度（0 至 1，默认 0 时保持动作本身的表情）。双人动作的两个演员分别传入 { paired: true, slot: 0 } 和 { paired: true, slot: 1 } 作为 createCharacter 的第二个参数，使用相同的时间与动作。labels 的顺序为服装、头饰、配饰。choices 每项为 [单品编号, 颜色编号]。0 号单品为还原。调用 actor.wear(profile.choices) 恢复角色配置。可用 validateCharacter 检查外部 JSON。

### 音色

只需听参考声音时，可从 voices.mjs 引入 createAudition。使用 createAudition(onChange, onError) 创建播放器，onChange 接收是否在播放和可选的逐字稿，onError 接收错误对象。在点击事件中调用播放器的 play(voice)，voice 可传内置 ID 或声音包。active 在等待录音和播放时为真。切换演员和卸载时调用 stop()。动画循环中将 openness() 传给 pose 的第四个参数可同步口型。此路径不加载语音模型。播放已导出或新生成的 WAV 时，可用 decodeWav 解码一次，再用 mouthOpenness(samples, audio.currentTime) 获得相同的开度，暂停时传 0。

浏览器页面需能读取可信的 zipvoice/runtime/ 目录，允许本地脚本、Blob Worker 和 WebAssembly。只处理预生成 WAV 无需该目录。只取用 voices.mjs 时把模型目录一并放在站点静态目录，并根据部署路径设置 setModelPath。声音包参数仅接受数据。

```js
import { generateVoice, setModelPath, disposeVoice } from './voices.mjs';

setModelPath('./zipvoice/runtime/');
const voice = profile.voiceId; // 自定义声音改传 JSON.parse(await voiceFile.text())
try {
  const blob = await generateVoice({ voice, text: '准备好了吗？我们出发吧！', speed: 1 });
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.onended = () => URL.revokeObjectURL(url);
  await audio.play();
} finally {
  disposeVoice();
}
```

音色参数可以是内置 ID（yier、bubu、fm、bolt、moss、nova、yoyo、bobo、sprout），或导出的完整声音包对象。generateVoice 返回 WAV Blob，可选 onProgress 接收 fraction、index、count、attempt。先完成上一句再请求下一句，多句可共用一个会话。结束或取消时调用 disposeVoice。不要用来自素材文件的字符串设置模型脚本目录。
