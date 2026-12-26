# 用文字设计原创音色

有角色设定、还没有参考录音时，可以用 `scripts/design-voice.py` 生成一段样音。它会把样音和对应台词存成 `.voice.json`，可直接导入声音库。设计阶段使用本地 Qwen3-TTS VoiceDesign，之后录音棚用原有的 ZipVoice 根据样音合成其他台词。两次合成可能产生音色或语气差异，入库前建议试读新句子。

## 使用条件

- 在单独的 Python 环境里准备好官方 `qwen-tts`、PyTorch 及其运行依赖。依赖环境可参考 [Qwen3-TTS 官方安装说明](https://github.com/QwenLM/Qwen3-TTS#quickstart)。普通录音棚、声音库与离线页面无需这些依赖。
- 需要已保存在本机的 [Qwen3-TTS-12Hz-1.7B-VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) 完整目录，包括配置、权重、处理器和 `speech_tokenizer`。脚本根据 `config.json` 验证模型类型，调用官方 `Qwen3TTSModel.generate_voice_design`，以离线模式读取已有文件。不会自动安装库、下载模型或调用云端推理。
- 请确认本地模型和生成素材的许可。声音包包含可提取的完整样音。录音棚仍使用仓库中限署名和非商业使用的 [ZipVoice 权重](../public/zipvoice/THIRD-PARTY.md)。

## 从设计到试读

进入 `12bb` 并激活已配置的独立环境。把示例的模型路径改为本机路径，指定一个尚不存在的输出文件。

```sh
python3 scripts/design-voice.py \
  --model "$HOME/Models/Qwen3-TTS-12Hz-1.7B-VoiceDesign" \
  --name 森林信使 \
  --description "清亮温暖的青年女声，语速适中，吐字清晰，像在安静地讲一个好消息。" \
  --text "早上好，我给大家带来一封信。等露水干了，我们就一起出发吧。" \
  --output ./forest.voice.json
```

1. 打开声音库，点「导入声音包」选择 `forest.voice.json`。试听参考录音，核对实际读出的台词与逐字稿。若漏字、读错或截尾，调整样本台词再生成。
2. 用另一句台词试读，按需调整头像、标签、语速、音调和效果，保存后在录音棚的角色列表里选择「森林信使」。之后直接复用保存的包，同一段描述再次生成可能得到不同音色。
3. 需要在其他项目复用时，可传递声音包或使用录音棚的 WAV 和分轨 ZIP。只有声音包会保存完整的参考录音和逐字稿，脚本不会把模型目录和设计描述写入包中。

## 运行与排查

- `python3 scripts/design-voice.py --help` 无需模型。默认使用 CPU 和单精度，速度与内存消耗受设备影响。可选 `--device cuda:0` 或 `--device mps` 使用半精度，实际兼容性取决于本机 PyTorch、设备和运行环境。遇到不支持的算子或无效采样可回退到 CPU。
- 提示缺文件时，请检查模型目录、子目录和实际使用的 Python 解释器。脚本要求 VoiceDesign 版本。Base、CustomVoice 适用的接口不同。
- 输出样音需要 24 kHz、2 至 15 秒。脚本转换为单声道 PCM16，拒绝过长、过短、静音和非有限采样，不会自动剪断台词。建议用约 20 至 35 个汉字的日常句子调试。已有文件受到保护，每次重试请指定新的文件名。
- 运行 `node --test tests/integration/voice-design.test.js` 可检查命令行、失败提示、离线参数与 JS 解码。该测试用正弦信号代替模型输出，不能验证真实权重的音质、速度或设备适配。
