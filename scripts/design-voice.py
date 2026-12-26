"""用本机 Qwen3-TTS VoiceDesign 设计中文音色，生成可导入 12bb 的声音包。"""
import argparse
import array
import base64
import io
import json
import math
import os
from pathlib import Path
import re
import sys
import uuid
import wave

RATE = 24000


def design(model_dir, device, description, text):
    # Import after offline mode is set. The processor and the codec also load local files.
    os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1')
    try:
        import torch
        from qwen_tts import Qwen3TTSModel
    except ImportError as error:
        raise RuntimeError(f'请在已安装 qwen-tts 和 PyTorch 的独立环境中运行。{error}') from error

    model = Qwen3TTSModel.from_pretrained(
        str(model_dir), local_files_only=True, device_map=device,
        dtype=torch.float32 if device == 'cpu' else torch.float16,
        attn_implementation='eager',
    )
    # With the 12 Hz model this limit is longer than the maximum accepted 15 s sample.
    waves, rate = model.generate_voice_design(
        text=text, language='Chinese', instruct=description, max_new_tokens=216,
    )
    if len(waves) != 1 or rate != RATE:
        raise ValueError('需要 VoiceDesign 输出一段 24 kHz 单声道样音，请检查模型版本。')
    return waves[0]


def encode_wav(samples):
    n = len(samples)
    if not 2 * RATE <= n <= 15 * RATE:
        raise ValueError(f'样音长 {n/RATE:.2f} 秒。请调整台词或语速，生成 2 至 15 秒的完整样音。')
    pcm = array.array('h')
    for value in samples:
        x = float(value)
        if not math.isfinite(x):
            raise ValueError('样音中有无效采样，请尝试使用 CPU 重新生成。')
        pcm.append(round(max(-1, min(1, x)) * 32767))
    variance = sum(x * x for x in pcm) / n - (sum(pcm) / n) ** 2
    if variance / 32768 ** 2 < 1e-6:
        raise ValueError('生成的样音过轻或没有声音，请调整描述后重试。')
    if sys.byteorder == 'big':
        pcm.byteswap()
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as out:
        out.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        out.writeframes(pcm.tobytes())
    return base64.b64encode(buf.getvalue()).decode('ascii')


def generate(args):
    name, text, description = args.name.strip(), args.text.strip(), args.description.strip()
    if not name or len(name.encode('utf-16-le')) > 32 or re.search(r'[:：\\<>/\x00-\x1f]', name):
        raise ValueError('请填写 1 至 16 字的名称，避开冒号、斜杠和尖括号。')
    if not description:
        raise ValueError('请描述想要的声音。')
    if len(text.encode('utf-16-le')) > 320 or not re.search('[一-龥]', text):
        raise ValueError('请填写短中文台词，最多 160 字。')
    path = args.output.expanduser()
    if not path.name.endswith('.voice.json'):
        raise ValueError('输出文件名须以 .voice.json 结尾。')
    if path.exists():
        raise ValueError(f'文件已存在，请换一个输出文件名。{path}')
    if not path.parent.is_dir():
        raise ValueError(f'输出目录不存在。{path.parent}')
    model = args.model.expanduser().resolve()
    config = model / 'config.json'
    if not config.is_file():
        raise ValueError(f'找不到本地模型配置 {config}，请传入已备好的 VoiceDesign 模型目录。')
    if json.loads(config.read_text(encoding='utf-8')).get('tts_model_type') != 'voice_design':
        raise ValueError('请选择 Qwen3-TTS-12Hz-1.7B-VoiceDesign 的本地模型目录。')
    samples = design(model, args.device, description, text)
    pack = {
        'type': '12bb-voice', 'version': 1, 'id': 'v-' + uuid.uuid4().hex,
        'name': name, 'transcript': text, 'tags': ['声音设计'], 'avatar': 'star',
        'speed': 1, 'pitch': 0, 'effect': 'dry', 'wavBase64': encode_wav(samples),
    }
    with path.open('x', encoding='utf-8') as out:
        json.dump(pack, out, ensure_ascii=False)
    print(f'已保存 {path}（{len(samples)/RATE:.2f} 秒）。请在声音库导入、试听并核对逐字稿。')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--model', required=True, type=Path, help='本地 VoiceDesign 模型目录')
    parser.add_argument('--name', required=True, help='声音库中的显示名称')
    parser.add_argument('--description', '--instruct', required=True, help='音色、语气和节奏描述')
    parser.add_argument('--text', required=True, help='短中文样本台词，建议 20 至 35 字')
    parser.add_argument('--output', '--out', required=True, type=Path, help='新的 .voice.json 文件路径')
    parser.add_argument('--device', default='cpu', choices=['cpu', 'cuda:0', 'mps'], help='推理设备，默认 cpu')
    options = parser.parse_args()
    try:
        generate(options)
    except Exception as error:
        parser.exit(1, f'生成失败。{error}\n请参阅 docs/voice-design.md。\n')
