# 一二布布的小屋 · 项目架构

[返回使用说明](../README.md)

## 一个入口，三个视图

[首页](../index.html) 提供两张入口卡片和两个房间容器。[主模块](../src/main.js) 根据地址中的片段显示视图。空片段、`#home` 和未知地址均显示首页。`#wardrobe` 与 `#studio` 可直接收藏，不需要服务器重写路径。

| 模块 | 负责的内容 |
| --- | --- |
| [features/home](../src/features/home) | 首页插画和静态预览。录音棚预览复用实际房间的 SVG，通过图片隔离内部元素 ID |
| [features/wardrobe](../src/features/wardrobe) | 换装界面、衣服、配件、套装、相机、背景和拍照 |
| [characters](../src/characters) | 参数化几何、角色骨骼、动作和双人同步 |
| [render](../src/render) | Three.js 场景、光照、舞台道具、相机投影及三张摄影背景 |
| [features/studio](../src/features/studio) | 台本编辑、草稿、预设、逐句合成、播放、波形和下载 |
| [audio](../src/audio) | 录音与转写、口播文本处理、WAV 编解码、Worker 和模型加载 |
| [ui](../src/ui) 和 [shared](../src/shared) | 共享头像和图标、舞台控制、基础数学函数 |
| [styles/index.css](../src/styles/index.css) | 汇总共享样式、首页与两个房间的样式，房间内的选择器以各自的页面容器为范围 |

首次进入房间时，主模块通过 `import()` 取得模块，调用 `mount(root)` 装入同目录的 `page.html` 并创建控制器。切换时先调用旧控制器的 `pause()`，再隐藏旧容器。重新进入时复用原有 DOM 和状态，按需调用 `resume()`。开发时 Vite 按需提供模块，生产构建将它们一起内联。打开首页无需创建 WebGL 场景、音频上下文或推理线程。

## 换装屋

[启动模块](../src/features/wardrobe/start.js) 持有两只角色各自的穿搭、动作进度和视角状态。`catalog.js` 定义品类、主题套装和调色板，`wardrobe.js` 在变更时替换网格。每帧先更新骨骼姿态，再调整衣摆、肩带和配件，最后交给 `Stage` 渲染。`window.workspace` 沿用已有的手动控制接口。普通模块之间使用显式导入。

离开时停止动画帧，解绑全局按键和尺寸监听，关闭合照弹窗并停止摄像头。正在等待授权的请求会过期，若摄像头随后返回视频流，也会立即停止。回到换装屋时按当前视口重新计算布局。

## 录音棚

[编辑器](../src/features/studio/editor.js) 将角色、台词、语速和停顿保存在 `12bb.studio.v1`。合成时 [text.js](../src/audio/text.js) 仅规范化送入模型的副本，保留编辑框原文。[合成模块](../src/features/studio/synthesis.js) 按角色、规范化文本和语速缓存最多 64 段音频。句间停顿在拼接阶段应用，改变停顿可复用语音。播放进度、波形着色和说话人高亮共用同一份采样区间。

Vite 将两段参考录音和两段预制示例作为数据 URL 内联，首次使用某一段时解码。只有缓存未命中时，[引擎](../src/audio/engine.js) 才会装载模型。分片通过普通脚本顺序传给 Worker，兼容从本机文件打开的浏览器。`inference.worker.js?raw` 保留 Worker 源码，由引擎与模型加载程序组合成 Blob，避免主包压缩改变引擎引用。离开房间、手动取消或空闲三分钟后释放推理线程。音频成品只驻留在当前页面内存。

## 构建和验收

- [Vite 配置](../vite.config.js) 使用相对路径和 `vite-plugin-singlefile`。构建输出只有一个 HTML 入口，附带 Three.js 许可。除显式引入的照片和 WAV 外，原始素材库及预览文件不会被整目录复制。
- `public/zipvoice/` 由 Vite 直接复制。`runtime/` 可用 [prepare-model.py](../scripts/prepare-model.py) 重建。普通打包不会下载模型。
- [offline.js](../scripts/offline.js) 读取本次构建、模型清单和许可，逐块写入临时文件，校验总字节数后再替换完整离线文件。缺少分片时保留上一份成功产物。
- [单元测试](../tests/unit) 验证动作、换装、台词处理和 WAV 编解码。[离线测试](../tests/e2e/offline.test.js) 在临时目录构建不带模型的应用，验证浏览器导航、换装拍照、原声、示例导出与草稿恢复。[语音集成测试](../tests/integration/voice.test.js) 单独调用实际模型，避免常规测试依赖大文件。
