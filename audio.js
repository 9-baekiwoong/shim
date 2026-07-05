/* =================================================================
   audio.js — 실시간 사운드 엔진 (Web Audio API)

   외부 음원 파일 없이, 브라우저에서 직접 자연음을 "합성"합니다.
   · 빗소리   = 흰 노이즈를 밴드패스로 걸러 만든 쉬~ 소리 + 물방울
   · 장작     = 저역 노이즈(불의 웅얼거림) + 무작위 크랙(탁탁)
   · 파도     = 노이즈를 아주 느린 LFO로 밀물/썰물처럼 변조
   · 고양이   = 저주파 발진(골골) + 부드러운 숨소리
   · 촛불/눈  = 매우 낮은 볼륨의 은은한 환경음

   각 씬은 audio.playScene(id) 를 부르면 되고, 정리는 audio.stop() 이
   전담합니다. 사용자의 첫 클릭(제스처) 시점에 오디오가 깨어납니다.
   ================================================================= */
(function () {
  "use strict";

  const AudioEngine = {
    ctx: null,
    master: null,      // 전체 볼륨 게인
    _muted: false,
    _volume: 0.55,     // 0~1
    _nodes: [],        // 현재 씬이 만든 노드/타이머 정리용
    _timers: [],
    _current: null,

    /* 오디오 컨텍스트 준비 (사용자 제스처 후 호출) */
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this._muted ? 0 : this._volume;
        this.master.connect(this.ctx.destination);
        this._makeNoiseBuffer();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },

    /* 2초짜리 흰 노이즈 버퍼(루프 재생용)를 미리 만들어 둠 */
    _makeNoiseBuffer() {
      const ctx = this.ctx;
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noise = buf;
    },

    /* 루프되는 노이즈 소스 생성 */
    _noiseSource() {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noise;
      src.loop = true;
      src.start();
      this._nodes.push(src);
      return src;
    },

    _gain(v) {
      const g = this.ctx.createGain();
      g.gain.value = v;
      this._nodes.push(g);
      return g;
    },
    _filter(type, freq, q) {
      const f = this.ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      if (q != null) f.Q.value = q;
      this._nodes.push(f);
      return f;
    },
    /* 느린 저주파 발진기(LFO)로 파라미터를 부드럽게 흔든다 */
    _lfo(target, freq, depth, center) {
      const osc = this.ctx.createOscillator();
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = depth;
      osc.connect(g).connect(target);
      if (center != null) target.value = center;
      osc.start();
      this._nodes.push(osc, g);
      return osc;
    },

    /* ---------- 볼륨 / 음소거 ---------- */
    setVolume(v) {
      this._volume = Math.max(0, Math.min(1, v));
      if (this.master && !this._muted) {
        this.master.gain.setTargetAtTime(this._volume, this.ctx.currentTime, 0.08);
      }
    },
    toggleMute() {
      this._muted = !this._muted;
      if (this.master) {
        this.master.gain.setTargetAtTime(
          this._muted ? 0 : this._volume, this.ctx.currentTime, 0.12
        );
      }
      return this._muted;
    },
    isMuted() { return this._muted; },

    /* ---------- 씬 사운드 전환 ---------- */
    playScene(id) {
      this.ensure();
      this.stop();               // 이전 씬 소리 정리
      this._current = id;
      const build = this._scenes[id];
      if (build) build.call(this);
    },

    /* 현재 씬이 만든 모든 노드/타이머 정리 */
    stop() {
      this._timers.forEach((t) => clearInterval(t));
      this._timers = [];
      this._nodes.forEach((n) => {
        try { if (n.stop) n.stop(); } catch (e) {}
        try { n.disconnect(); } catch (e) {}
      });
      this._nodes = [];
      this._current = null;
    },

    /* 짧은 효과음을 예약 재생하는 반복 타이머 (무작위 간격) */
    _scheduleRandom(minMs, maxMs, fn) {
      const self = this;
      let stopped = false;
      function tick() {
        if (stopped) return;
        fn();
        const delay = minMs + Math.random() * (maxMs - minMs);
        const id = setTimeout(tick, delay);
        self._timers.push(id);
      }
      const first = setTimeout(tick, minMs + Math.random() * (maxMs - minMs));
      this._timers.push(first);
    },

    /* =============================================================
       씬별 사운드 정의
       ============================================================= */
    _scenes: {
      /* 🌧 빗소리 : 두 겹의 밴드패스 노이즈 + 이따금 물방울 */
      rain() {
        const now = this.ctx.currentTime;
        // 넓은 쉬~ 소리
        let bp = this._filter("bandpass", 1200, 0.5);
        let hp = this._filter("highpass", 400);
        let g = this._gain(0.0);
        this._noiseSource().connect(hp).connect(bp).connect(g).connect(this.master);
        g.gain.setTargetAtTime(0.16, now, 2.0);
        // 낮게 깔리는 빗소리 층
        let lp = this._filter("lowpass", 700);
        let g2 = this._gain(0.0);
        this._noiseSource().connect(lp).connect(g2).connect(this.master);
        g2.gain.setTargetAtTime(0.10, now, 2.4);
        // 세기를 아주 천천히 흔들어 자연스럽게
        this._lfo(g.gain, 0.05, 0.03, 0.16);

        // 이따금 떨어지는 물방울(맑은 핑)
        const self = this;
        this._scheduleRandom(900, 2600, function () {
          const o = self.ctx.createOscillator();
          const eg = self.ctx.createGain();
          const f = 700 + Math.random() * 900;
          o.frequency.value = f;
          o.type = "sine";
          const t = self.ctx.currentTime;
          eg.gain.setValueAtTime(0.0, t);
          eg.gain.linearRampToValueAtTime(0.06, t + 0.005);
          eg.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
          o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.25);
          o.connect(eg).connect(self.master);
          o.start(t); o.stop(t + 0.3);
        });
      },

      /* 🔥 벽난로 : 저역 노이즈의 웅얼거림 + 무작위 크랙(탁탁) */
      fireplace() {
        const now = this.ctx.currentTime;
        let lp = this._filter("lowpass", 380, 0.7);
        let g = this._gain(0.0);
        this._noiseSource().connect(lp).connect(g).connect(this.master);
        g.gain.setTargetAtTime(0.18, now, 2.0);
        // 불꽃 일렁임 → 세기 완만히 변조
        this._lfo(g.gain, 0.35, 0.06, 0.18);
        this._lfo(lp.frequency, 0.5, 120, 380);

        const self = this;
        this._scheduleRandom(400, 1800, function () {
          // 짧고 마른 '탁' 소리
          const src = self.ctx.createBufferSource();
          src.buffer = self._noise;
          const hp = self.ctx.createBiquadFilter();
          hp.type = "highpass"; hp.frequency.value = 1500 + Math.random() * 2500;
          const eg = self.ctx.createGain();
          const t = self.ctx.currentTime;
          const amp = 0.05 + Math.random() * 0.12;
          eg.gain.setValueAtTime(amp, t);
          eg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + Math.random() * 0.08);
          src.connect(hp).connect(eg).connect(self.master);
          src.start(t); src.stop(t + 0.2);
        });
      },

      /* 🌊 파도 : 아주 느린 LFO로 밀려왔다 빠지는 물소리 */
      waves() {
        const now = this.ctx.currentTime;
        let lp = this._filter("lowpass", 500, 0.4);
        let g = this._gain(0.0);
        this._noiseSource().connect(lp).connect(g).connect(this.master);
        g.gain.value = 0.02;
        // 밀물/썰물: 8초 주기로 크게 부풀었다 잦아듦
        this._lfo(g.gain, 0.11, 0.14, 0.15);
        this._lfo(lp.frequency, 0.11, 350, 550);
        // 잔잔한 배경 층
        let g2 = this._gain(0);
        let bp = this._filter("bandpass", 300, 0.3);
        this._noiseSource().connect(bp).connect(g2).connect(this.master);
        g2.gain.setTargetAtTime(0.05, now, 3);
      },

      /* 🐈 고양이 : 저주파 골골 + 부드러운 숨. 쓰다듬으면 커짐 */
      cat() {
        // 골골(purr): 아주 낮은 발진음을 2~3Hz로 진폭 변조
        const purr = this.ctx.createOscillator();
        purr.type = "sawtooth";
        purr.frequency.value = 26;
        const purrLp = this._filter("lowpass", 200);
        const purrGain = this._gain(0.0);
        purr.connect(purrLp).connect(purrGain).connect(this.master);
        purr.start();
        this._nodes.push(purr);
        // 숨쉬는 리듬으로 골골 세기 변조
        this._lfo(purrGain.gain, 1.6, 0.04, 0.05);
        // 이 게인 노드를 밖에서 조절할 수 있도록 노출
        this.purrGain = purrGain;

        // 부드러운 숨소리(공기)
        let lp = this._filter("lowpass", 600);
        let g = this._gain(0);
        this._noiseSource().connect(lp).connect(g).connect(this.master);
        g.gain.setTargetAtTime(0.025, this.ctx.currentTime, 2);
        this._lfo(g.gain, 0.45, 0.02, 0.03);
      },

      /* 🕯 촛불 : 거의 무음에 가까운, 아주 옅은 방 안의 공기 */
      candle() {
        let lp = this._filter("lowpass", 300);
        let g = this._gain(0);
        this._noiseSource().connect(lp).connect(g).connect(this.master);
        g.gain.setTargetAtTime(0.035, this.ctx.currentTime, 3);
        this._lfo(g.gain, 0.6, 0.02, 0.035);
        // 아주 낮게 깔리는 따뜻한 톤
        const o = this.ctx.createOscillator();
        o.type = "sine"; o.frequency.value = 70;
        const og = this._gain(0.015);
        o.connect(og).connect(this.master);
        o.start(); this._nodes.push(o);
      },

      /* ❄ 눈 : 아주 부드럽고 낮은 바람 소리 */
      snow() {
        let lp = this._filter("lowpass", 450, 0.3);
        let g = this._gain(0);
        this._noiseSource().connect(lp).connect(g).connect(this.master);
        g.gain.setTargetAtTime(0.07, this.ctx.currentTime, 3);
        // 바람이 느리게 부풀었다 잦아듦
        this._lfo(g.gain, 0.07, 0.045, 0.07);
        this._lfo(lp.frequency, 0.05, 200, 450);
      },
    },
  };

  // 고양이 쓰다듬기 강도를 씬에서 조절할 수 있도록 헬퍼 노출
  AudioEngine.setPurrLevel = function (level) {
    if (this.purrGain && this.ctx) {
      const target = 0.05 + level * 0.12;
      this.purrGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
  };

  window.HEAL = window.HEAL || {};
  window.HEAL.audio = AudioEngine;
})();
