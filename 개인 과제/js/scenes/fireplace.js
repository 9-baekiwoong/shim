/* =================================================================
   scenes/fireplace.js — 🔥 장작 타는 벽난로
   · 따뜻하고 부드러운 불꽃이 자연스럽게 일렁이고,
     이따금 작은 불씨(ember)가 위로 떠오릅니다.
   · 클릭하면 그 자리에서 불씨가 살짝 피어오릅니다(부지깽이 느낌).
   ================================================================= */
(function () {
  "use strict";

  HEAL.register({
    id: "fireplace",
    emoji: "🔥",
    title: "장작 벽난로",
    desc: "타오르는 불꽃을 멍하니",
    colors: ["#f3d3b5", "#e7b7a0"],
    hint: "가만히 불꽃을 바라보세요. 화면을 누르면 불씨가 살짝 피어올라요.",

    init(root, audio, H) {
      const { ctx, state, destroy: destroyCanvas } = H.makeCanvas(root);

      const flames = [];   // 불꽃 입자
      const embers = [];   // 떠오르는 불씨

      // 불꽃 입자 하나 생성 (바닥의 장작 근처에서 태어남)
      function spawnFlame() {
        const w = state.w, h = state.h;
        const baseY = h * 0.82;
        const cx = w / 2;
        const spread = Math.min(w * 0.22, 190);
        return {
          x: cx + (Math.random() * 2 - 1) * spread,
          y: baseY + Math.random() * 20,
          life: 0,
          max: 1.1 + Math.random() * 1.1,
          r: 26 + Math.random() * 34,
          vx: (Math.random() * 2 - 1) * 14,
          vy: -(70 + Math.random() * 70),
          sway: Math.random() * Math.PI * 2,
        };
      }

      function draw(dt, time) {
        const w = state.w, h = state.h;

        // 어둑하고 따뜻한 배경
        const g = ctx.createRadialGradient(w / 2, h * 0.7, 20, w / 2, h * 0.7, Math.max(w, h) * 0.75);
        g.addColorStop(0, "#3a2a24");
        g.addColorStop(0.5, "#241a18");
        g.addColorStop(1, "#16100f");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // 벽난로 바닥의 따뜻한 빛무리(불빛 반사)
        const glow = ctx.createRadialGradient(w / 2, h * 0.8, 10, w / 2, h * 0.8, Math.min(w, h) * 0.55);
        glow.addColorStop(0, "rgba(255, 176, 90, 0.28)");
        glow.addColorStop(1, "rgba(255, 150, 70, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // ---- 불꽃 입자 (부드럽게 겹쳐 그려 자연스러운 불꽃 형태) ----
        const target = HEAL.reducedMotion ? 30 : 60;
        while (flames.length < target) flames.push(spawnFlame());

        ctx.globalCompositeOperation = "lighter";
        for (let i = flames.length - 1; i >= 0; i--) {
          const f = flames[i];
          f.life += dt;
          const k = f.life / f.max;
          if (k >= 1) { flames.splice(i, 1); continue; }

          f.sway += dt * 2;
          f.x += (f.vx + Math.sin(f.sway) * 22) * dt;
          f.y += f.vy * dt * (1 - k * 0.3);

          const alpha = Math.sin(k * Math.PI) * 0.5;   // 태어나고 사라짐
          const radius = f.r * (0.5 + k * 0.9);
          // 색: 아래는 밝은 노랑, 위로 갈수록 주황빛
          const rg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius);
          if (k < 0.4) {
            rg.addColorStop(0, "rgba(255, 236, 170," + alpha + ")");
            rg.addColorStop(0.5, "rgba(255, 176, 78," + alpha * 0.7 + ")");
          } else {
            rg.addColorStop(0, "rgba(255, 170, 80," + alpha + ")");
            rg.addColorStop(0.5, "rgba(228, 110, 60," + alpha * 0.6 + ")");
          }
          rg.addColorStop(1, "rgba(180, 70, 40, 0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(f.x, f.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";

        // ---- 장작 (단순한 실루엣) ----
        drawLogs(w, h);

        // ---- 떠오르는 불씨 ----
        ctx.globalCompositeOperation = "lighter";
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i];
          e.life += dt;
          if (e.life > e.max) { embers.splice(i, 1); continue; }
          e.x += Math.sin(e.life * 3 + e.seed) * 16 * dt;
          e.y += e.vy * dt;
          e.vy *= 0.995;
          const a = (1 - e.life / e.max) * 0.9;
          ctx.fillStyle = "rgba(255, 190, 110," + a + ")";
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";

        // 이따금 자연 발생하는 불씨
        if (Math.random() < dt * 3) spawnEmber(w / 2 + (Math.random() * 2 - 1) * 90, h * 0.78);
      }

      function drawLogs(w, h) {
        const cx = w / 2, y = h * 0.84;
        ctx.save();
        ctx.translate(cx, y);
        const logW = Math.min(w * 0.4, 260);
        // 두 개의 장작이 X자로 놓인 모습
        [-0.32, 0.32].forEach((ang) => {
          ctx.save();
          ctx.rotate(ang);
          const grad = ctx.createLinearGradient(0, -14, 0, 16);
          grad.addColorStop(0, "#4a352a");
          grad.addColorStop(1, "#2c1d17");
          ctx.fillStyle = grad;
          roundRect(ctx, -logW / 2, -13, logW, 26, 13);
          ctx.fill();
          // 장작 끝의 은은한 잔불
          ctx.fillStyle = "rgba(255,150,70,0.5)";
          ctx.beginPath();
          ctx.ellipse(-logW / 2, 0, 7, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      }

      function spawnEmber(x, y) {
        embers.push({
          x, y, life: 0,
          max: 1.6 + Math.random() * 1.8,
          vy: -(40 + Math.random() * 50),
          r: 1 + Math.random() * 2,
          seed: Math.random() * 10,
        });
      }

      // 클릭 시 부지깽이로 쑤신 듯 불씨가 피어오름
      const ptr = H.pointer(root, {
        down(p) {
          for (let i = 0; i < 14; i++) spawnEmber(p.x + (Math.random() * 2 - 1) * 30, p.y);
          // 그 자리에 불꽃도 잠깐 더 활발히
          for (let i = 0; i < 8; i++) {
            const f = spawnFlame();
            f.x = p.x + (Math.random() * 2 - 1) * 30;
            f.y = p.y;
            flames.push(f);
          }
        },
      });

      const stop = H.loop(draw);

      return {
        destroy() { stop(); ptr(); destroyCanvas(); },
      };
    },
  });

  // 둥근 모서리 사각형 헬퍼
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
})();
