"""Prepare the optional offline ZipVoice engine for Vite."""
import argparse
import base64
import hashlib
import json
import tarfile
import tempfile
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
RUNTIME = PROJECT / 'public/zipvoice/runtime'
VERSION = '2.0.4'
ARCHIVE = f'sherpa-onnx-wasm-simd-{VERSION}-sherpa-onnx-zipvoice-distill-int8-zh-en-emilia'
URL = f'https://github.com/k2-fsa/sherpa-onnx/releases/download/v{VERSION}/{ARCHIVE}.tar.bz2'
DIGEST = '318bc5904533f2ce9c983721630170a8297235590ad2deea92f197414313b0dc'
BLOCK = 12 * 1024 * 1024


def encode(data):
    return base64.b64encode(data).decode('ascii')


def bundle_engine(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('模型包 SHA-256 不匹配，请检查文件和版本。')
    RUNTIME.mkdir(parents=True, exist_ok=True)
    # Sequential reads avoid repeated bzip2 decompression. Never extract to a path from the archive.
    files = {}
    with tarfile.open(path, 'r|bz2') as tar:
        for entry in tar:
            name = Path(entry.name).name
            if entry.isfile() and name.startswith('sherpa-onnx-') and name.endswith(('.js', '.data', '.wasm')):
                files[name] = tar.extractfile(entry).read()
    prefix = 'sherpa-onnx-wasm-main-tts.'
    program = files['sherpa-onnx-tts.js'].decode() + '\n' + files[prefix + 'js'].decode()
    blob = files[prefix + 'data'] + files[prefix + 'wasm']
    parts = []
    # Classic scripts work with file:// too. Only load these local files when synthesizing.
    for offset in range(0, len(blob), BLOCK):
        name = f'part-{len(parts):02d}.js'
        (RUNTIME / name).write_text('studioModelPart("' + encode(blob[offset:offset + BLOCK]) + '");\n', encoding='ascii')
        parts.append(name)
    info = dict(parts=parts, size=len(blob), dataSize=len(files[prefix + 'data']), program=program)
    (RUNTIME / 'loader.js').write_text('// sherpa-onnx ' + VERSION + ' · ../THIRD-PARTY.md\n' +
                                       'window.studioRuntime = ' + json.dumps(info) + ';\n', encoding='utf8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group(required=True)
    options.add_argument('--model', type=Path, help='使用本地的官方 tar.bz2 模型包')
    options.add_argument('--download', action='store_true', help='从 k2-fsa 下载并校验浏览器语音模型')
    flags = parser.parse_args()
    if flags.download:
        with tempfile.TemporaryDirectory() as tmp:
            archive = Path(tmp) / (ARCHIVE + '.tar.bz2')
            print('下载模型', URL, flush=True)
            urllib.request.urlretrieve(URL, archive)
            bundle_engine(archive)
    elif flags.model:
        bundle_engine(flags.model)
