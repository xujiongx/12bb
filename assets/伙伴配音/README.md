# 伙伴配音

七份 WAV 各是一句独立的普通话样音。声音库和试映台直接播放成品。录音棚在正常语速下用其中六句组成《云朵来信》和《星光森林》，句间停顿默认 0.3 秒。编辑台词后，本地 ZipVoice-Distill 以对应的 WAV 和[逐字稿](../../src/audio/transcripts.js)合成新内容。

| 角色 | 声音库名称与样音 | 说话情境 | 时长 | 生成种子 |
| --- | --- | --- | ---: | ---: |
| 赤狐信使柚柚 | [柚柚](yoyo.wav) | 急着叫住船长，再笑着问路，问句轻快上扬 | 4.385 秒 | 2780 |
| 海獭船长泊泊 | [泊泊](bobo.wav) | 浑厚、从容，邀请同伴上船，带一点沙哑 | 6.980 秒 | 1228 |
| 云朵小龙青芽 | [青芽](sprout.wav) | 清亮的童声，从高处招呼朋友，带一点得意 | 4.145 秒 | 3332 |
| 梅花鹿枫枫 | [林间向导](moss.wav) | 在夜色里轻声指路，声音偏低，语气平和 | 3.025 秒 | 1232 |
| 虎斑猫芒果 | [小电波](bolt.wav) | 少年发现亮光，兴奋地跟伙伴分享 | 2.985 秒 | 1231 |
| 长耳兔棉糖 | [星铃](nova.wav) | 从树丛里回应同伴，声音柔和，尾音放轻 | 2.640 秒 | 2786 |
| 垂耳犬吐司 | [晚安电台](fm.wav) | 面包店主提醒朋友小心烫，再放慢语速邀请对方坐下 | 6.085 秒 | 1230 |

## 来源和处理

- 造型设计参考 [SuperTuxKart 官方角色介绍](https://github.com/supertuxkart/stk-website/blob/master/wiki_untranslated/Characters.md)的物种、职业和道具搭配。语音按情境构思，参考 [Hedgewars 的语音包说明](https://www.hedgewars.org/kb/Voicepacks)。未导入两款游戏的网格、贴图、语音或台词。
- 文字设定和项目台词通过 [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) 在本机生成。使用 [MLX 4 位量化版](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit)，模型卡标注 Apache 2.0。制作环境为 mlx-audio 0.6.13，语言为中文，temperature 为 0.82，top_p 为 0.95。生成时只提供文字，没有输入真人参考声或游戏录音。不同设备和模型版本的输出可能不同。
- 从候选中筛除漏词、误读和过高的音区。用[音频处理函数](../../src/audio/voice.js)修剪边缘、缩短过长停顿、平衡音量和减轻齿音。保留自然语调，默认不叠加效果。输出 24 kHz 单声道 PCM16 WAV。换录音时同步更新[目录时长](../../src/audio/registry.js)和逐字稿，并按[检查方法](../../docs/voice-quality.md)回归。
- VoiceDesign 只用于这批样音的制作，权重不随项目发布。浏览器合成新台词仍使用项目原有的 ZipVoice-Distill，相关预训练权重按 CC BY-NC 授权，见[模型和许可](../../public/zipvoice/THIRD-PARTY.md)。
