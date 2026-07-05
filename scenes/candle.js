/* =================================================================
   scenes/candle.js — 🕯 촛불 바라보기
   · 어둑한 방, 촛불 하나가 부드럽게 흔들립니다.
   · 화면을 향해 "후~" 부는 듯 클릭/드래그하면 불꽃이 그쪽으로 눕고,
     이따금 작은 불티가 피어오릅니다. (절대 꺼지지 않아요)
   ================================================================= */
(function () {
  "use strict";

  HEAL.register({
    id: "candle",
    emoji: "🕯",
    title: "촛불",
    desc: "흔들리는 불꽃을 바라봐요",
    colors: ["#f3e2c6", "#e8d2d8"],
    hint: "촛불을 가만히 바라보세요. 화면을 스치면 불꽃이 살랑 흔들려요.",

    init(root, audio, H) {
      const { ctx, state, destroy: destroyCanvas } = H.makeCanvas(root);

      let t = 0;
      let bend = 0;         // 불꽃이 눕는 정도(바람)
      let bendTarget = 0;
      const sparks = [];

      function draw(dt) {
        t += dt;
        const w = state.w, h = state.h;
        const cx = w / 2;
        const flameBaseY = h * 0.6;

        // 어둑한 방
        const bg = ctx.createRadialGradient(cx, flameBaseY - 40, 30, cx, flameBaseY, Math.max(w, h) * 0.7);
        bg.addColorStop(0, "#2a2320");
        bg.addColorStop(0.5, "#1a1512");
        bg.addColorStop(1, "#0e0b0a");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // 촛불이 만드는 따뜻한 빛무리(부드럽게 맥동)
        const flick = 1 + Math.sin(t * 7) * 0.04 + Math.sin(t * 13) * 0.02;
        const glowR = Math.min(w, h) * 0.5 * flick;
        const glow = ctx.createRadialGradient(cx, flameBaseY - 30, 10, cx, flameBaseY - 30, glowR);
        glow.addColorStop(0, "rgba(255, 190, 120, 0.35)");
        glow.addColorStop(0.4, "rgba(255, 165, 95, 0.12)");
        glow.addColorStop(1, "rgba(255, 150, 80, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // 바람(bend) 부드럽게 목표값으로 수렴, 목표는 서서히 0으로
        bend += (bendTarget - bend) * Math.min(1, dt * 4);
        bendTarget *= 0.94;

        // ---- 촛대 ----
        const candleW = Math.min(w * 0.12, 70);
        const candleTop = flameBaseY;
        const candleH = h * 0.28;
        const cg = ctx.createLinearGradient(cx - candleW / 2, 0, cx + candleW / 2, 0);
        cg.addColorStop(0, "#e8dccb");
        cg.addColorStop(0.5, "#f6efe2");
        cg.addColorStop(1, "#d8cab6");
        ctx.fillStyle = cg;
        ctx.fillRect(cx - candleW / 2, candleTop, candleW, candleH);
        // 촛농 흐른 자국(윗면)
        ctx.fillStyle = "#f0e7d6";
        ctx.beginPath();
        ctx.ellipse(cx, candleTop, candleW / 2, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // 심지
        ctx.strokeStyle = "#3a2c22";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, candleTop);
        ctx.lineTo(cx, candleTop - 14);
        ctx.stroke();

        // ---- 불꽃 ---- (부드럽게 흔들리는 물방울 모양)
        const sway = Math.sin(t * 3) * 5 + Math.sin(t * 6.3) * 3 + bend * 60;
        const flameH = 60 + Math.sin(t * 5) * 6;
        const tipX = cx + sway;
        const tipY = candleTop - 16 - flameH;

        ctx.globalCompositeOperation = "lighter";
        // 겉불꽃(주황)
        drawFlame(ctx, cx, candleTop - 14, tipX, tipY, 20,
          ["rgba(255,170,70,0.9)", "rgba(255,120,50,0.2)"]);
        // 속불꽃(밝은 노랑)
        drawFlame(ctx, cx, candleTop - 14, cx + sway * 0.6, tipY + flameH * 0.35, 10,
          ["rgba(255,240,190,0.95)", "rgba(255,210,120,0.3)"]);
        // 심지 끝 파란 기운
        ctx.fillStyle = "rgba(150,180,220,0.4)";
        ctx.beginPath();
        ctx.ellipse(cx + sway * 0.2, candleTop - 20, 5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";

        // ---- 불티 ----
        if (Math.random() < dt * 1.2) {
          sparks.push({ x: tipX, y: tipY, vy: -(20 + Math.random() * 30),
                        vx: (Math.random() * 2 - 1) * 20 + bend * 40,
                        life: 0, max: 1.2 + Math.random() });
        }
        ctx.globalCompositeOperation = "lighter";
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.life += dt;
          if (s.life > s.max) { sparks.splice(i, 1); continue; }
          s.x += s.vx * dt; s.y += s.vy * dt; s.vy *= 0.99;
          const a = (1 - s.life / s.max);
          ctx.fillStyle = "rgba(255,190,110," + a + ")";
          ctx.beginPath();
          ctx.arc(s.x, s.y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
      }

      function drawFlame(ctx, baseX, baseY, tipX, tipY, width, colors) {
        const g = ctx.createLinearGradient(baseX, baseY, tipX, tipY);
        g.addColorStop(0, colors[0]);
        g.addColorStop(1, colors[1]);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(baseX - width, baseY);
        ctx.quadraticCurveTo(baseX - width, (baseY + tipY) / 2, tipX, tipY);
        ctx.quadraticCurveTo(baseX + width, (baseY + tipY) / 2, baseX + width, baseY);
        ctx.quadraticCurveTo(baseX, baseY + 10, baseX - width, baseY);
        ctx.closePath();
        ctx.fill();
      }

      // 포인터가 지나가면 그 방향으로 불꽃이 살짝 눕는다
      const ptr = H.pointer(root, {
        move(p) {
          const dir = (p.x - state.w / 2) / state.w;   // -0.5~0.5
          bendTarget = Math.max(-0.6, Math.min(0.6, dir));
        },
        down(p) {
          const dir = (p.x - state.w / 2) / state.w;
          bendTarget = Math.max(-0.9, Math.min(0.9, dir * 1.6));
        },
      });

      const stop = H.loop(draw);
      return { destroy() { stop(); ptr(); destroyCanvas(); } };
    },
  });
})();
