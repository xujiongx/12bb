# 一二布布的小屋 · 项目架构

[返回使用说明](../README.md)

## 一个入口，五个视图

[首页](../index.html) 提供四张入口卡片和四个房间容器。[主模块](../src/main.js) 根据地址中的片段显示视图。空片段、`#home` 和未知地址均显示首页。`#wardrobe`、`#studio`、`#broadcast` 与 `#theatre` 可直接收藏，不需要服务器重写路径。

| 模块 | 负责的内容 |
| --- | --- |
| [features/home](../src/features/home) | 首页插画和静态预览。录音棚预览复用实际房间的 SVG，通过图片隔离内部元素 ID |
| [features/wardrobe](../src/features/wardrobe) | 换装界面、衣服、配件、套装、相机、背景和拍照 |
| [characters](../src/characters) | 参数化几何、角色骨骼、动作和双人同步 |
| [render](../src/render) | Three.js 场景、光照、舞台道具、相机投影及三张摄影背景 |
| [features/studio](../src/features/studio) | 台本编辑、草稿、预设、逐句合成、播放、波形和下载 |
| [features/broadcast](../src/features/broadcast) | 对话视频的台本、配音、动画、字幕、预览与导出 |
| [features/theatre](../src/features/theatre) | 熊熊剧场的分镜剧本、角色表演、生活化场景、配音、字幕与三种画幅导出 |
| [audio](../src/audio) | 录音与转写、口播文本处理、WAV 编解码、Worker 和模型加载 |
| [ui](../src/ui) 和 [shared](../src/shared) | 共享头像和图标、舞台控制、基础数学函数 |
| [styles/index.css](../src/styles/index.css) | 汇总共享样式、首页与原有三个房间的样式，房间内的选择器以各自的页面容器为范围 |

首次进入房间时，主模块通过 `import()` 取得模块，调用 `mount(root)` 装入同目录的 `page.html` 并创建控制器。切换时先调用旧控制器的 `pause()`，再隐藏旧容器。重新进入时复用原有 DOM 和状态，按需调用 `resume()`。开发时 Vite 按需提供模块，生产构建将它们一起内联。打开首页无需创建 WebGL 场景、音频上下文或推理线程。

## 换装屋

[启动模块](../src/features/wardrobe/start.js) 持有两只角色各自的穿搭、动作进度和视角状态。`catalog.js` 定义品类、主题套装和调色板，`wardrobe.js` 在变更时替换网格。每帧先更新骨骼姿态，再调整衣摆、肩带和配件，最后交给 `Stage` 渲染。`window.workspace` 沿用已有的手动控制接口。普通模块之间使用显式导入。

离开时停止动画帧，解绑全局按键和尺寸监听，关闭合照弹窗并停止摄像头。正在等待授权的请求会过期，若摄像头随后返回视频流，也会立即停止。回到换装屋时按当前视口重新计算布局。

## 录音棚

[编辑器](../src/features/studio/editor.js) 将角色、台词、语速和停顿保存在 `12bb.studio.v1`。合成时 [text.js](../src/audio/text.js) 仅规范化送入模型的副本，保留编辑框原文。[合成模块](../src/features/studio/synthesis.js) 按角色、规范化文本和语速缓存最多 64 段音频。句间停顿在拼接阶段应用，改变停顿可复用语音。播放进度、波形着色和说话人高亮共用同一份采样区间。

[台本对话框](../src/features/studio/script-dialog.js) 在单句输入框截断粘贴内容前接收整篇对话。[台本解析器](../src/features/studio/script.js) 按角色名和中英文冒号识别台词，逐行校验角色、非空文本和 120 字上限。全部通过后才允许替换或追加。复制时将卡片内的反斜杠和换行符转义，重导时还原。新草稿默认行间停顿 0.3 秒。句末波浪号只在合成副本中转换为句末标点。

[预制配音](../src/features/studio/demos.js) 按角色、台词顺序和语速匹配录音，按句间停顿重排采样区间。编辑器恢复草稿时先匹配台本，无法匹配时禁用成品播放和导出。两个页面共用《公园野餐》和《自助餐》的录音与时间轴。Vite 将参考录音和示例录音作为数据 URL 内联，首次使用某一段时解码。只有缓存未命中时，[引擎](../src/audio/engine.js) 才会装载模型。分片通过普通脚本顺序传给 Worker，兼容从本机文件打开的浏览器。`inference.worker.js?raw` 保留 Worker 源码，由引擎与模型加载程序组合成 Blob，避免主包压缩改变引擎引用。离开房间、手动取消或空闲三分钟后释放推理线程。音频成品只驻留在当前页面内存。

[音频处理](../src/audio/voice.js) 只调整参考录音副本。先给一二原始录音末尾的气声做淡出，再对两段参考音限制电平。[重采样](../src/audio/pitch.js) 用加窗 sinc 插值抑制混叠。合成前把一二和布布的参考音高分别降至原来的 39/50 和 43/50，减轻模型合成高音时的失真。ZipVoice 使用 6 步推理，合成后按相反比例恢复音高和语速。

每段最多 38 个字。分段与拼接由应用负责，避免模型在一段内再次切分。裁剪按 5 毫秒一帧检测首尾低电平区间，在有效声音前后分别保留最多 40 和 60 毫秒，保留模型预测的句内停顿。

新合成的浮点样本和两段预制示例在写入缓存前走同一套处理流程。先减弱低频振动和过高频率，在 3.75 kHz 附近衰减 2 dB（Q = 1.1），再根据发声段的均方根电平调整音量，目标为 −14 dBFS。用 365 毫秒窗口平滑电平，补偿与参考值之差的 28%，限制在 −2.5 到 +3 dB 之间，保留音节间的轻重变化。停顿单独衰减，高频能量突出时只压低齿音频段。最后用前瞻限幅将样本峰值控制在 0.89 以内，并在片段开头加 8 毫秒淡入，末尾加 40 毫秒余弦淡出。野餐示例保存未处理的合成音。自助餐与多场景示例保存已处理的成品，按采样位置截取单句，避免重复处理。播放器用 6 毫秒音量渐变处理播放、暂停和拖动，不会改变缓存或导出的音频。

## 演播室

演播室独立保存草稿到 `12bb.broadcast.v1`，复用录音棚的台本格式和合成引擎。预制配音来自 [buffet.wav](../src/features/broadcast/buffet.wav) 和 [tour.wav](../src/features/broadcast/tour.wav)，[音轨模块](../src/features/broadcast/track.js) 按 24 kHz 采样区间匹配可复用的台词。替换音频时要同步校准每行起止采样点。[字幕模块](../src/features/broadcast/captions.js) 按标点和词边界拆分长句，在预计切换点附近搜索静音。

[场景列表](../src/features/broadcast/scenes.js) 管理固定场景、整篇匹配与逐句切换，兼容已保存的布尔值选择。缩略图按列表顺序排列。[导演模块](../src/features/broadcast/director.js) 按绝对时间选取场景，切场时更新穿搭与灯光，每帧更新表情、口型、手势和相机。六组[动态布景](../src/features/broadcast/sets) 分前后两层，分别在角色画面之前和之后绘制。Three.js 画面与场景、菜品和字幕合成在同一块画布。预览按音频的播放时间取帧。[导出模块](../src/features/broadcast/export.js) 以 24 帧每秒逐帧调用相同的绘制函数，音频先重采样至 48 kHz，再按画面时间戳分段送入 WebCodecs，最后封装为 MP4 或 WebM。

## 熊熊剧场

[剧本解析器](../src/features/theatre/script.js) 接收录音棚格式的「一二：」和「布布：」台词，也支持场景、动作、景别指令和无对白时长。编辑时先用预览计划保留卡片位置，只有校验通过才允许播放与导出。配音按角色和文字键复用录音棚示例，修改角色或文字会自动标记为待生成。[角色绘制](../src/features/theatre/actors.js) 参考项目三视图与 039、080、102、108、116 等动作素材，分别处理站姿、短黑脚尖、下巴衔接、递草莓、摘草莓、坐姿和贴贴。湖畔镜头增加野餐垫、篮子和环境音。剧场草稿独立保存到 `12bb.theatre.v1`。[播放器](../src/features/theatre/player.js) 共用预览时间线，并用独立画布导出，避免导出时改变预览中的选中镜头。支持横屏 1920 × 1080、竖屏 1080 × 1920 和方形 1080 × 1080。

## 构建和验收

- [Vite 配置](../vite.config.js) 使用相对路径和 `vite-plugin-singlefile`。构建输出只有一个 HTML 入口，附带 Three.js、mp4-muxer 和 webm-muxer 许可。除显式引入的照片和 WAV 外，原始素材库及预览文件不会被整目录复制。
- `public/zipvoice/` 由 Vite 直接复制。`runtime/` 可用 [prepare-model.py](../scripts/prepare-model.py) 重建。普通打包不会下载模型。
- [offline.js](../scripts/offline.js) 读取本次构建、模型清单和许可，逐块写入临时文件，校验总字节数后再替换完整离线文件。缺少分片时保留上一份成功产物。
- [单元测试](../tests/unit) 验证动作、换装、台词处理、重采样、起音与尾音处理和 WAV 编解码。[离线测试](../tests/e2e/offline.test.js) 在临时目录构建不带模型的应用，验证浏览器导航、换装拍照、原声、示例导出与草稿恢复。[语音集成测试](../tests/integration/voice.test.js) 单独调用实际模型，避免常规测试依赖大文件。
