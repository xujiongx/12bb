// Public entry for other browser projects. No studio UI, local drafts or demo tracks.
export { createAudition, mouthOpenness } from './audition.js';
export { generateVoice } from './generate.js';
export { setModelPath, dispose as disposeVoice } from './synthesizer.js';
export { decodeVoicePack, encodeVoicePack } from './voice-pack.js';
export { builtins as builtInVoices, effects } from './registry.js';
export { rate, wav, decodeWav } from './wav.js';
