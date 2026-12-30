# 一二布布的小屋 · 项目架构

[返回使用说明](../README.md)

## 一个入口，六个视图

[首页](../index.html) 有四张房间卡片和一个声音库入口。[主模块](../src/main.js) 根据地址片段显示对应视图。换装屋 `#wardrobe`、录音棚 `#studio`、声音库 `#voices`、演播室 `#broadcast` 和熊熊剧场 `#theatre` 均可直接收藏。空片段、`#home` 和未知地址返回首页。角色库和成品库分别在换装屋和录音棚内以对话框打开。

| 模块 | 负责的内容 |
| --- | --- |
| [features/home](../src/features/home) | 首页插画和静态预览。录音棚预览复用实际房间的 SVG，通过图片隔离内部元素 ID |
| [features/wardrobe](../src/features/wardrobe) | 角色库、衣服、配件、套装、相机、背景和拍照 |
| [characters](../src/characters) | 角色配置、参数化几何、共享骨架、动作、双人同步与独立接口 |
| [render](../src/render) | Three.js 场景、光照、舞台道具、相机投影及三张摄影背景 |
| [features/voices](../src/features/voices) | 声音库初始化、录音导入、配置编辑、试听、试读与声音包交换 |
| [features/studio](../src/features/studio) | 多人台本、草稿、预设、逐句合成、播放、波形、成品库和分轨导出 |
| [features/broadcast](../src/features/broadcast) | 对话视频的台本、配音、动画、字幕、预览与导出 |
| [features/theatre](../src/features/theatre) | 熊熊剧场的分镜剧本、角色表演、生活化场景、配音、字幕与三种画幅导出 |
| [audio](../src/audio) | 音色注册与存储、参考录音与逐字稿、口播文本处理、音效、WAV 编解码、Worker 和模型加载 |
| [ui](../src/ui) 和 [shared](../src/shared) | 共享头像和图标、舞台控制、基础数学函数 |
| [styles/index.css](../src/styles/index.css) | 汇总共享样式、首页、换装屋、录音棚与演播室样式。声音库、角色库和剧场另由各功能模块引入样式 |

首次进入房间时，主模块通过 `import()` 取得模块，调用 `mount(root)` 安装界面并创建控制器。进入声音库、录音棚或换装屋前，先等待 [prepareLibrary()](../src/features/voices/setup.js) 装入声音目录。三处共用一次初始化，异步加载完成后会核对当前路由，避免快速切换时打开旧页面。

切换时先调用旧控制器的 `pause()`，再隐藏旧容器。重新进入时复用原有 DOM 和状态，按需调用 `resume()`。开发时 Vite 按需提供模块，生产构建将它们一起内联。打开首页无需创建 WebGL 场景、音频上下文或推理线程。

## 换装屋与角色库

[角色配置](../src/characters/profiles.js) 将身份 `id`、身体模板 `template` 和关联音色 `voiceId` 分开管理。左右两个位置决定双人动作的分工。同一角色可以同时占用两个位置，各自保留穿搭和动作。

| 内置角色 | 身体模板 | 关联音色 |
| --- | --- | --- |
| 一二 | 黑耳熊 `panda` | 一二 `yier` |
| 布布 | 圆耳熊 `bear` | 布布 `bubu` |
| 棉糖 | 长耳兔 `rabbit` | 星铃 `nova` |
| 芒果 | 虎斑猫 `cat` | 小电波 `bolt` |
| 吐司 | 垂耳犬 `puppy` | 晚安电台 `fm` |
| 枫枫 | 梅花鹿 `fawn` | 林间向导 `moss` |
| 柚柚 | 赤狐信使 `fox` | 柚柚 `yoyo` |
| 泊泊 | 海獭船长 `otter` | 泊泊 `bobo` |
| 青芽 | 云朵小龙 `dragon` | 青芽 `sprout` |

[三位伙伴](../src/characters/companions.js)沿用耳部关节、身体骨架和穿搭接口。狐耳和蓬尾通过同一网格分区着色。赤狐和海獭的浅色脸谱按头部局部坐标计算，避免多层网格在下巴交替遮挡。尾巴跟随呼吸、坐姿和动作变化。角色库、声音库和台本统一使用[模板头像](../src/features/wardrobe/portraits.js)。

[角色库](../src/features/wardrobe/characters.js) 将内置配置和[仓库角色包](../assets/characters/README.md) 作为只读条目，允许复制为可编辑的本机角色。导入时遇到 ID 冲突会生成新 ID，重名时会补上副本名。仓库新条目与既有本机角色冲突时，优先显示仓库版本并保留本机记录。对话框草稿、保存的配置和舞台上的形象分别维护。重新打开时会[检查保存版本](../src/features/wardrobe/cast.js)，可以重新套用台上搭配。

`*.character.json` 使用 `type: 12bb-character`、`version: 1`，保存 ID、名称、模板、毛色、关联音色 ID、穿搭 `choices` 和动作编号 `action`。`choices` 按服装、头饰、配饰的顺序保存三组 `[单品编号, 颜色编号]`。角色包只引用音色，迁移自定义声音时需要另带声音包。新增角色可沿用已有模板。新增体型需要在[角色构造](../src/characters/bears.js)和[动物造型](../src/characters/animals.js)中适配共享骨架和服饰挂点，当前没有外部骨架重定向功能。

[搭配目录](../src/features/wardrobe/catalog.js) 提供 21 套主题搭配、每类 26 件单品及 12 种配色，另有编号 0 用来还原各部位。[动作目录](../src/characters/actions.js) 含 36 个动作，其中 5 个需要双人配合。角色包通过编号引用这些列表，扩充时应在末尾追加并保留原有次序。

[中国风套装](asset-library.md#中国风套装)使用 22–26 号单品。[衣服](../src/features/wardrobe/clothes.js)沿用现有的衣身和袖口挂点，[头饰和腰饰](../src/features/wardrobe/brocade.js)分别跟随头部和躯干。腰饰根据坐姿和手臂位置调整高度与大小，双手可自由做动作。[套装缩略图](../src/features/wardrobe/art.js)分别读取衣服和头饰的颜色。

[启动模块](../src/features/wardrobe/start.js) 持有舞台状态，切换角色时由 [Stage.replaceCharacter](../src/render/stage.js) 接管阴影并释放旧角色资源。[换装模块](../src/features/wardrobe/wardrobe.js) 在穿搭变更时替换网格。每帧先更新骨骼姿态，再调整衣摆、肩带和配件，最后交给 `Stage` 渲染。`window.workspace` 保留手动控制接口。

离开时停止动画帧，解绑全局按键和尺寸监听，关闭合照弹窗并停止摄像头。正在等待授权的请求会过期，若摄像头随后返回视频流，也会立即停止。回到换装屋时按当前视口重新计算布局。

## 声音库

[音色目录](../src/audio/registry.js) 维护 ID、名称、标签、头像、来源、语速、音调、效果和修订号。九个内置音色分别关联九份参考录音。七份[新样音](../assets/伙伴配音/README.md)按文字设定独立合成。晚安电台、小电波、林间向导和星铃保留原 ID 与名称，重新合成时会用新的参考声。音调、机器人、回声、复古电台和和声仍可在自定义声音中设置。要增加独立声线，可以在[声音库](../src/features/voices/app.js) 导入新的单人参考录音和逐字稿，也可用[本地文字设计工具](voice-design.md) 单独制作声音包。

[声音包模块](../src/audio/voice-pack.js) 接收 2 至 15 秒、最多 16 MB 的参考录音。原生格式为 24 kHz 单声道 PCM16 WAV，其他浏览器支持的录音经 `OfflineAudioContext` 解码、重采样并混为单声道。校验时会拒绝静音、过低电平和无效参数。`*.voice.json` 使用 `type: 12bb-voice`、`version: 1` 和 `v-` 开头的 ID，内含中文逐字稿、调音参数、标签及 Base64 编码的 WAV。导出包可以还原录音，分发前需核对录音授权。

[初始化模块](../src/features/voices/setup.js) 读取[仓库声音包](../assets/voices/README.md)，逐个校验并注册为只读音色，单个坏包会产生警告。随后[本机声音库](../src/audio/library.js) 读取本机音色元数据，播放或合成时再取对应录音。保存或删除后更新内存目录和修订号。[角色试听](../src/audio/audition.js)供换装屋和试映台调用，支持内置 ID 或声音包，切换时丢弃过期结果。试映台以播放位置附近 44 毫秒的均方根电平驱动口型。样音跟随 Web Audio 时钟，合成后的 WAV 跟随音频元素播放位置，暂停时恢复动作表情。声音库卡片「试听」对参考录音应用调音和效果，「试读」通过 [generate.js](../src/audio/generate.js) 合成新台词，和独立接口共用同一套处理流程。

## 录音棚与成品库

[编辑器](../src/features/studio/editor.js) 的每行台词用 `who` 保存音色 ID。草稿还保留名称快照 `voiceLabels`、语速和句间停顿。切回录音棚时根据目录修订号刷新选项。缺失的音色仍显示原名称，[生成流程](../src/features/studio/app.js) 会定位到对应行，提示重选或导入原声音包。

[台本对话框](../src/features/studio/script-dialog.js) 在单句输入框截断粘贴内容前接收整篇对话。[台本解析器](../src/features/studio/script.js) 按声音名称和中英文冒号识别台词，逐行校验音色、非空文本和 120 字上限。全部通过后才允许替换或追加。复制时将卡片内的反斜杠和换行符转义，重导时还原。新草稿默认行间停顿 0.3 秒。演播室与熊熊剧场继续使用一二、布布两名固定演员。

[录音间](../src/features/studio/booth.js)在台本包含新伙伴且仅有一到三位内置演员时，按首次出场顺序生成角色插画与试听按钮。播放时按发声区间切换说话动作。仅有双熊、包含自定义音色或超过三人时，保留原来的双熊插画，台本和波形仍显示实际说话人。

[预制配音](../src/features/studio/demos.js) 按角色、台词顺序和语速匹配录音，按句间停顿重排采样区间。编辑器恢复草稿时先匹配台本，无法匹配时禁用成品播放和导出。[文本模块](../src/audio/text.js) 仅规范化送入模型的副本，保留编辑框原文。句末波浪号只在合成副本中转换为句末标点。

[合成模块](../src/features/studio/synthesis.js) 按音色 ID、音色修订号、规范化文本和语速缓存最多 64 段音频。改变停顿时只需重新拼接。重配以当前行对象为 `WeakMap` 键，整行成功后才替换本行配音，其他同文行仍可沿用已有录音。整篇缓存键包含音色修订号和重配版本，重配结果仅在当前页面有效。播放进度、波形着色和说话人高亮共用同一份采样区间。

完整生成一篇自定义台本后，[成品库](../src/features/studio/history.js) 异步存入台本快照与合成结果。直接命中整篇预制示例、单句试听、重配、取消和失败都不会新增记录。成品可回听、下载 WAV、导出分轨或删除。即使原音色改名或被删除，也能按当时的名称导出。保存失败时会提示用户直接下载当前成品。

[分轨模块](../src/features/studio/bundle.js) 用 fflate 生成 ZIP，包含完整混音 `mix.wav`、逐句切片 `lines/*.wav`、各音色与混音等长的音轨 `tracks/*.wav`、字幕 `subtitles.srt` 和时间轴 `timeline.json`。时间轴记录从 0 开始的行号、音色 ID、原文及半开采样区间 `[start, end)`。采样点除以 `sampleRate` 即为秒数。

## 本机存储和迁移

| 存储位置 | 数据及更新方式 |
| --- | --- |
| localStorage · `12bb:characters:1` | 本机角色配置列表，写入前重新比对保存版本，发现其他页面有修改时提示重新打开 |
| localStorage · `12bb.studio.v1`、`12bb.broadcast.v1`、`12bb.theatre.v1` | 录音棚、演播室、剧场分别保存各自的草稿 |
| IndexedDB · `12bb-voices` | `profiles` 保存音色元数据，`recordings` 保存录音采样。两表在同一事务更新，用 `stamp` 检测其他标签页的修改 |
| IndexedDB · `12bb-studio-history` | [成品存储](../src/features/studio/history-store.js) 在 `entries` 中保存台本、音色名、时间、时长、语速、间隔及采样区间，在 `audio` 中保存 WAV Blob。写入时在同一事务中清理超出最近 10 条的旧记录 |

浏览器、站点来源和本地文件路径会影响数据的可见性。禁用持久化时仍可用内置素材，声音库可试读并导出声音包。本机记录不会自动写回仓库。跨项目迁移时导出角色包、声音包或音频成品。需要随制作工具分发时，将选定的包放入 `assets/characters/` 和 `assets/voices/` 后重新构建。

## 音频处理与推理

[音视频素材](../assets/一二布布语录/README.md)的两个独立页面内嵌 JSON，支持断网打开。视频通过 `suggestion` 引用单句，如 `index.html#N01`。音频分为 `supplement`（小布一二）、`reference.clips`（指定对照）、`clips`（其他抖音对白）。`sourceMs` 表示原片区间。P 系列保留 `douyinStart` 和 `douyinEnd`，D 系列使用 `reference.sequence`。旧编号只提示下架。

[常用语模块](../src/features/voices/phrases.js)按 N 编号取元数据，和独立页共用 `12bb.phrases.v1` 的收藏编号数组。读写时保留其他选集，存储受限时退回内存。录音棚仅导入 N 系列收藏的常用语文字，复用既有台本校验、追加和撤销流程。[声音库面板](../src/features/voices/clips.js)通过 Vite 内嵌 N 组 WAV，切换来源和页面时停止播放。试配以角色内置录音、逐字稿为基础，根据 `pitchHz` 和 `pitchBaseHz` 计算整数半音，限制在 ±6。使用原片另建时保留原速和原音高，逐字稿留空。两条路径均沿用声音库的显式保存、名称冲突校验、声音包和 IndexedDB 格式。

[参考录音](../src/audio/references.js) 和[示例配音](../src/audio/recordings.js) 以数据 URL 内联，首次使用时按段解码。[engine.js](../src/audio/engine.js) 保留已有播放器和录音棚使用的接口。[synthesizer.js](../src/audio/synthesizer.js) 解析音色、加载模型、控制取消，并在同一 Worker 中逐句推理。同一时间只接受一个请求。预制录音和合成缓存都未命中时才需要加载模型。

模型分片通过普通脚本顺序传给 Worker，兼容本地文件打开方式。`inference.worker.js?raw` 保留 Worker 源码，由合成器与模型加载程序组合成 Blob，避免主包压缩改变引擎引用。录音棚在离开、手动取消或空闲三分钟后释放推理线程。

[参考音预处理](../src/audio/voice.js) 调整录音副本，对一二原始录音末尾的气声做淡出并限制参考电平。[重采样](../src/audio/pitch.js) 用加窗 sinc 插值抑制混叠。一二和布布两份源录音分别先降至原音高的 39/50 和 43/50，合成后按相反比例恢复音高和语速。七份新样音与自定义参考录音保持原音高。合成器结合整篇语速、音色语速和变调比例调整模型速度，生成后由 [effects.js](../src/audio/effects.js) 应用音调和自然、复古电台、机器人、山谷回声或星光和声效果。

[逐段合成](../src/audio/utterance.js) 为最多 38 个字符的片段补齐句末标点。ZipVoice-Distill 使用 8 步推理。6 个汉字以内的短句引导强度为 2.5，较长台词为 3。两份内置源录音在采样标记和转写匹配时，可为短句选取对齐的参考片段。自定义声音用完整参考录音，周期性检查兼顾低音声线。

根据参考录音长度、估计音素数和目标语速换算传给模型的速度，单独预留尾音时间。先排除相对电平过高的孤立跳变。再按 25 毫秒一帧检查周期性、差分能量和连续异常帧，并检查末尾 10 毫秒的能量。强嘶声或低电平段中的窄带尖音连续出现至少 6 帧时，优先重选。遇到空结果或疑似异常时，尝试切换可用参考片段并延长预留时间。短句总计最多尝试 3 次，长句 2 次。没有合格片段时提示重试，取消和模型加载错误直接上报。详见[参考音选择与试听检查](voice-quality.md)。

裁剪按 5 毫秒一帧检测首尾低电平区间，在有效声音前后分别保留最多 40 和 60 毫秒。无标点长句尽量避开「一二」「布布」内部切分。以「布布」开头且首个发声段折算到标准语速为 90–300 毫秒时，首个明显的字间空白若超过 180 毫秒，会缩到 80 毫秒。其余位置沿用原规则。句中有标点时，超过 500 毫秒的近静音缩至 360 毫秒。其余片段中超过 380 毫秒的近静音缩至 220 毫秒，拼接处做 10 毫秒交叉淡化。同一行的片段按上一段结尾追加间隔，句末标点、逗号和无标点分别为 180、100 和 40 毫秒。台词行之间仍使用滑块指定的间隔。

新合成的语音先减弱低频振动和过高频率，在 3.75 kHz 附近衰减 2 dB（Q = 1.1）。一二在 2 kHz 附近提升 1.8 dB，布布在 3.1 kHz 附近衰减 1.2 dB。再根据发声段的均方根电平调整音量，目标为 −14 dBFS。用 365 毫秒窗口平滑电平，补偿与参考值之差的 28%，限制在 −2.5 到 +3 dB 之间，保留音节间的轻重变化。停顿单独衰减，高频能量突出时只压低齿音频段。最后用前瞻限幅将样本峰值控制在 0.89 以内，并在片段开头加 8 毫秒淡入，末尾加 40 毫秒余弦淡出。野餐示例保存未处理的合成音，沿用原先的通用均衡设置。自助餐与多场景示例按成品采样位置截取单句。《星光森林》《云朵来信》用[逐字稿](../src/audio/transcripts.js)生成台本，以各角色完整样音拼接，避免重复处理与打包。

声音库卡片、试读和录音棚通过[共享播放器](../src/audio/playback.js)播放浮点采样。每段声音的播放峰值上限为 0.89，播放、换声、暂停和拖动使用最长 6 毫秒的音量渐变。上段释放结束时才启动下段，过期的读取结果和结束通知会被忽略。录音棚跟随音频时钟更新进度，在说话行变化时更新高亮。播放增益不改变原录音和已导出的成品。

## 演播室

演播室独立保存草稿到 `12bb.broadcast.v1`，复用录音棚的台本格式和合成引擎。预制配音来自 [buffet.wav](../src/features/broadcast/buffet.wav) 和 [tour.wav](../src/features/broadcast/tour.wav)，[音轨模块](../src/features/broadcast/track.js) 按 24 kHz 采样区间匹配可复用的台词。替换音频时要同步校准每行起止采样点。[字幕模块](../src/features/broadcast/captions.js) 按标点和词边界拆分长句，在预计切换点附近搜索静音。

[场景列表](../src/features/broadcast/scenes.js) 管理固定场景、整篇匹配与逐句切换，兼容已保存的布尔值选择。缩略图按列表顺序排列。[导演模块](../src/features/broadcast/director.js) 按绝对时间选取场景，切场时更新穿搭与灯光，每帧更新表情、口型、手势和相机。六组[动态布景](../src/features/broadcast/sets) 分前后两层，分别在角色画面之前和之后绘制。Three.js 画面与场景、菜品和字幕合成在同一块画布。预览按音频的播放时间取帧。[导出模块](../src/features/broadcast/export.js) 以 24 帧每秒逐帧调用相同的绘制函数，音频先重采样至 48 kHz，再按画面时间戳分段送入 WebCodecs，最后封装为 MP4 或 WebM。

## 熊熊剧场

[剧本解析器](../src/features/theatre/script.js) 接收录音棚格式的「一二：」和「布布：」台词，也支持场景、动作、景别指令和无对白时长。编辑时先用预览计划保留卡片位置，只有校验通过才允许播放与导出。配音按角色和文字键复用录音棚示例，修改角色或文字会自动标记为待生成。[角色绘制](../src/features/theatre/actors.js) 参考项目三视图与 039、080、102、108、116 等动作素材，分别处理站姿、短黑脚尖、下巴衔接、递草莓、摘草莓、坐姿和贴贴。湖畔镜头增加野餐垫、篮子和环境音。剧场草稿独立保存到 `12bb.theatre.v1`。[播放器](../src/features/theatre/player.js) 共用预览时间线，并用独立画布导出，避免导出时改变预览中的选中镜头。支持横屏 1920 × 1080、竖屏 1080 × 1920 和方形 1080 × 1080。

## 独立接口与试映台

[工具包构建脚本](../scripts/build-kit.js) 通过 `pnpm build:kit` 在 `offline/12bb-kit/` 生成两个浏览器 ES 模块、内置素材目录 `catalog.json`、[试映台](../examples/kit) 的单文件页面、接入说明与许可。默认跳过模型运行时复制，保留目录中已有的模型文件。`pnpm build:kit --with-model` 会复制已准备好的本地模型。添加 `--with-assets` 时，[素材收集脚本](../scripts/kit-library.js) 先校验仓库角色包与声音包，通过后将角色及音色元数据写入 `catalog.json`，自定义声音包按 ID 写入 `voice-packs.json`。试映台内联这些数据，支持离线直接打开。省略该选项会重建仅含内置项的目录，声音包表为空。具体接入示例见[素材库使用与接入](asset-library.md)。

- [角色接口](../src/characters/runtime.js) 从 `characters.mjs` 导出 `createCharacter(profile, { slot, paired })`。宿主项目提供 Three.js 0.180.0、场景、灯光、相机和时钟，将 `root` 加入场景后用 `pose(seconds, action, yaw)` 驱动动作，以 `wear(choices)` 变更穿搭。双人动作需两人分别占用位置 0 和 1，启用 `paired` 并共用时间和动作。卸载时调用 `dispose()`。
- [声音接口](../src/audio/runtime.js) 从 `voices.mjs` 导出 `generateVoice({ voice, text, speed, onProgress })`，接受内置音色 ID 或完整声音包对象，返回 WAV Blob。宿主可通过 `setModelPath` 指定可信的模型脚本目录，按句串行调用，完成或取消时调用 `disposeVoice()`。

## 构建和验收

- [Vite 配置](../vite.config.js) 使用相对路径和 `vite-plugin-singlefile`。构建输出只有一个 HTML 入口，附带 Three.js、fflate、mp4-muxer 和 webm-muxer 许可。构建会内联显式引用的照片和 WAV，以及角色库、声音库匹配的素材包，原始素材库及预览文件不会被整目录复制。
- `public/zipvoice/` 由 Vite 直接复制。`runtime/` 可用 [prepare-model.py](../scripts/prepare-model.py) 重建。普通打包不会下载模型。
- [offline.js](../scripts/offline.js) 读取本次构建、模型清单和许可，逐块写入临时文件，校验总字节数后再替换完整离线文件。缺少分片时保留上一份成功产物。
- `pnpm test` 运行[单元测试](../tests/unit)和[离线浏览器测试](../tests/e2e)。单测涵盖角色配置、动作、穿搭、声音包、台本和音频处理。浏览器测试在临时目录构建无模型应用，验证导航、换装拍照、示例导出、草稿恢复以及角色包和声音包的迁移。
- `pnpm test:assets` 验证[工具包构建与试映台](../tests/integration/kit.test.js)、[成品库](../tests/integration/studio-history.test.js)的容量、回听、分轨和存储失败处理，以及[文字设计工具](../tests/integration/voice-design.test.js)与浏览器声音包格式的兼容性。后者使用 Python 模型替身。
- `pnpm test:voice` 构建应用后运行[真实语音集成测试](../tests/integration/voice.test.js)，需要本机已有模型和 Chrome，覆盖断网合成、切页取消、重试、调整停顿、重配与导出。
