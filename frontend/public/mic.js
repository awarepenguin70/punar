// AudioContext is created at 16 kHz. Its input resampler handles device rates.
class PunarMic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Int16Array(1600);
    this.n = 0;
  }
  process(inputs) {
    for (const x of inputs[0]?.[0] || []) {
      this.frame[this.n++] = Math.round(Math.max(-1, Math.min(1, x)) * 32767);
      if (this.n === 1600) {
        this.port.postMessage(this.frame);
        this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor("punar-mic", PunarMic);
