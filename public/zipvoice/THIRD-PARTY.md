# 录音棚的语音模型与第三方许可

**ZipVoice-Distill（Emilia）预训练权重按 CC BY-NC 署名、非商业性使用。** 计划商用时，请先联系权利人取得许可。角色形象、参考声音、录音和生成内容的使用权需另行确认。

## 模型与代码

- **ZipVoice-Distill** 由 k2-fsa 发布，作者为 Han Zhu 等人。[官方模型卡第 1、4 节](https://huggingface.co/k2-fsa/ZipVoice#4-license)和[官方 ModelScope 模型卡](https://modelscope.cn/models/k2-fsa/ZipVoice)列明了 Emilia 训练数据及预训练权重的 CC BY-NC 许可。上游未在该段注明具体版本，附带的 [CC BY-NC 4.0 国际版](https://creativecommons.org/licenses/by-nc/4.0/legalcode.txt)仅供参考。文件 ZipVoice-LICENSE.txt 记录[源码的 Apache-2.0 许可](https://github.com/k2-fsa/ZipVoice/blob/master/LICENSE)。
- **sherpa-onnx v2.0.4** 来自 [k2-fsa 发布页](https://github.com/k2-fsa/sherpa-onnx/releases/tag/v2.0.4)，[源码许可为 Apache-2.0](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/LICENSE)。ZipVoice 实现标注 Copyright (c) 2025 Xiaomi Corporation。上游将官方模型的两个 INT8 ONNX 权重重命名，连同分词表、发音词典和 Vocos 打包进浏览器版。详见[模型组装脚本](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/.github/workflows/upload-zipvoice-models.yaml#L43-L78)与[浏览器打包脚本](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/scripts/wasm/generate-tts.py#L162-L181)。
- **Vocos 24 kHz** 的 [Charactr 源码](https://github.com/gemelo-ai/vocos/blob/main/LICENSE)采用 MIT 许可。文件 vocos-LICENSE.txt 保留 Charactr Inc. 的版权声明。包内声码器元数据指向[原始模型](https://huggingface.co/charactr/vocos-mel-24khz)与 [wetdog 的 ONNX 转换版](https://huggingface.co/wetdog/vocos-mel-24khz-onnx)。[k2-fsa 发布的文件](https://github.com/k2-fsa/sherpa-onnx/releases/tag/vocoder-models)与包内文件 SHA-256 一致。该发布页未单列权重许可，公开分发前请复核两份模型卡与转换版的授权范围。
- **ONNX Runtime 1.28.2** 的版本来自 [WASM 构建定义](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/cmake/onnxruntime-wasm-simd.cmake)。附 [Microsoft MIT 许可](https://github.com/microsoft/onnxruntime/blob/v1.28.2/LICENSE)和[第三方声明](https://github.com/microsoft/onnxruntime/blob/v1.28.2/ThirdPartyNotices.txt)。

## 词典与构建依赖

浏览器版 [ZipVoice 配置](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/wasm/tts/sherpa-onnx-tts.js#L1245-L1253)读取 lexicon.txt。该版本的数据包清单无 espeak-ng-data，运行时未使用 Piper 或 eSpeak NG。独立的通用模型包文件清单不同。

[词典生成脚本](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/scripts/zipvoice/zh-en/generate_lexicon.py)使用 [pypinyin](https://github.com/mozillazg/python-pinyin/blob/master/LICENSE.txt)。其上游数据包括 [pinyin-data](https://github.com/mozillazg/pinyin-data/blob/master/LICENSE) 与 [phrase-pinyin-data](https://github.com/mozillazg/phrase-pinyin-data/blob/master/LICENSE)。构建脚本没有锁定词典库具体版本，附三份上游 MIT 许可以供核对。

下列文件依据[构建清单](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/CMakeLists.txt#L572-L605)、[依赖版本](https://github.com/k2-fsa/sherpa-onnx/tree/v2.0.4/cmake)和 [WASM 工作流](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/.github/workflows/wasm-simd-hf-space-tts.yaml)收集。编译器可能裁剪未使用的组件。公开分发时请按实际保留的文件核对声明，并标明对上游源码的修改。

- [Emscripten 4.0.23](https://github.com/emscripten-core/emscripten/blob/4.0.23/LICENSE) 和 [musl](https://github.com/emscripten-core/emscripten/blob/4.0.23/system/lib/libc/musl/COPYRIGHT)
- [KISS FFT 版权声明](https://github.com/mborgerding/kissfft/blob/febd4caeed32e33ad8b2e0bb5ea77542c40f18ec/COPYING)和 [BSD-3-Clause 全文](https://github.com/mborgerding/kissfft/blob/febd4caeed32e33ad8b2e0bb5ea77542c40f18ec/LICENSES/BSD-3-Clause)、[utf8proc 2.12.0](https://github.com/JuliaStrings/utf8proc/blob/v2.12.0/LICENSE.md)、[nlohmann/json 3.12.0](https://github.com/nlohmann/json/blob/v3.12.0/LICENSE.MIT)
- [kaldi-native-fbank 1.23.3](https://github.com/csukuangfj/kaldi-native-fbank/blob/v1.23.3/LICENSE)、[kaldi_native_io 1.23.2](https://github.com/csukuangfj/kaldi_native_io/blob/v1.23.2/LICENSE)、[kaldifst 1.9.2](https://github.com/k2-fsa/kaldifst/blob/v1.9.2/LICENSE)、[kaldi-decoder 0.6.5](https://github.com/k2-fsa/kaldi-decoder/blob/v0.6.5/LICENSE)、[kaldi-hmm-gmm 1.4.0](https://github.com/csukuangfj/kaldi-hmm-gmm/blob/v1.4.0/LICENSE)
- [OpenFst 1.8.5-2026-11-21](https://github.com/csukuangfj/openfst/blob/v1.8.5-2026-11-21/COPYING)、[simple-sentencepiece 0.7](https://github.com/pkufool/simple-sentencepiece/blob/v0.7/LICENSE)

## 核对记录

- 上游压缩包为 sherpa-onnx-wasm-simd-2.0.4-sherpa-onnx-zipvoice-distill-int8-zh-en-emilia.tar.bz2
- 压缩包 SHA-256 为 318bc5904533f2ce9c983721630170a8297235590ad2deea92f197414313b0dc
- vocos_24khz.onnx SHA-256 为 bcb3b970e384161c4d634f0bb9e999ff1c471b34c9bc0b1049a5014065ed3cc0
