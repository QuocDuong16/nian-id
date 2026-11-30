import type { PublicTrack } from "@/features/portfolio/types";

type AudioNodeWithStop = AudioNode & { stop?: () => void };

export class AudioController {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nodes: AudioNodeWithStop[] = [];
  private media: HTMLAudioElement | null = null;
  private volume = 0.35;

  private ensureContext() {
    if (!this.context) {
      const win = window as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const AudioContextCtor = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioContextCtor) {
        throw new Error("AudioContext unavailable");
      }
      this.context = new AudioContextCtor();
    }
    if (!this.masterGain) {
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = this.volume * 0.42;
      this.masterGain.connect(this.context.destination);
    }
    return this.context;
  }

  private clearNodes() {
    for (const node of this.nodes) {
      try {
        node.stop?.();
      } catch {
        // A previously stopped oscillator is safe to ignore.
      }
      node.disconnect();
    }
    this.nodes = [];
    this.media?.pause();
    this.media = null;
  }

  async play(track: PublicTrack, elapsedSeconds = 0) {
    const context = this.ensureContext();
    this.clearNodes();
    if (track.sourceType === "media" && track.mediaUrl) {
      const media = new Audio(track.mediaUrl);
      media.currentTime = elapsedSeconds;
      media.volume = this.volume;
      this.media = media;
      await media.play();
      return;
    }

    const recipe = track.recipe;
    if (!recipe || !this.masterGain) throw new Error("Track is missing a valid audio source");
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = recipe.lowpassHz;
    filter.Q.value = 0.65;
    filter.connect(this.masterGain);
    this.nodes.push(filter);

    recipe.frequencies.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const voiceGain = context.createGain();
      oscillator.type = recipe.oscillatorTypes[index] ?? "sine";
      oscillator.frequency.value = frequency;
      oscillator.detune.value = recipe.detuneCents[index] ?? 0;
      voiceGain.gain.value = index === 0 ? 0.035 : 0.018;
      oscillator.connect(voiceGain).connect(filter);
      oscillator.start();
      this.nodes.push(oscillator, voiceGain);
    });

    const lfo = context.createOscillator();
    const lfoGain = context.createGain();
    lfo.frequency.value = recipe.lfoHz;
    lfoGain.gain.value = recipe.lfoDepth;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    this.nodes.push(lfo, lfoGain);
    await context.resume();
  }

  async pause() {
    this.media?.pause();
    if (this.context?.state === "running") await this.context.suspend();
  }

  async resume() {
    if (this.media) await this.media.play();
    if (this.context?.state === "suspended") await this.context.resume();
  }

  seek(seconds: number) {
    if (this.media) this.media.currentTime = seconds;
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.media) this.media.volume = this.volume;
    if (this.masterGain && this.context) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.42, this.context.currentTime, 0.04);
    }
  }

  dispose() {
    this.clearNodes();
    void this.context?.close();
    this.context = null;
    this.masterGain = null;
  }
}
