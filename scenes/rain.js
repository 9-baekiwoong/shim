/* =================================================================
   scenes/rain.js — 🌧 빗소리 창가
   · 창밖에 빗줄기가 흐르고, 창은 뿌옇게 김이 서려 있습니다.
   · 손가락(포인터)으로 문지르면 김이 닦여 바깥 풍경이 드러나고,
     시간이 지나면 다시 서서히 김이 서립니다.
   ================================================================= */
(function () {
  "use strict";

  HEAL.register({
    id: "rain",
    emoji: "🌧",
    title: "빗소리 창가",
    desc: "김 서린 창에 그림을 그려요",
    colors: ["#cfe0e8", "#d7d3e6"],
    hint: "손가락이나 마우스로 뿌연 창을 문질러 보세요. 곧 다시 김이 서려요.",

    init(root, audio, H) {
      // 두 겹의 캔버스: (뒤) 풍경+빗줄기  /  (앞) 뿌연 김
      const back = H.makeCanvas(root);
      const fog = H.makeCanvas(root);
      const bctx = back.ctx;
      const fctx = fog.ctx;

      // 빗방울(창밖 배경) & 흘러내리는 물줄기
      let drops = [];
      let trickles = [];

      function seed() {
        drops = [];
        const n = Math.round(back.state.w * back.state.h / 9000);
        for (let i = 0; i < n; i++) drops.push(newDrop());
      }
      function newDrop() {
        return {
          x: Math.random() * back.state.w,
          y: Math.random() * back.state.h,
          len: 8 + Math.random() * 16,
          sp: 220 + Math.random() * 260,   // 낙하 속도(px/s)
        };
      }

      // 앞 유리에 김을 다시 채우는 함수 (뿌연 서리빛 흰색)
      function refog(alpha) {
        fctx.globalCompositeOperation = "source-over";
        fctx.fillStyle = "rgba(226, 232, 236, " + alpha + ")";
        fctx.fillRect(0, 0, fog.state.w, fog.state.h);
      }
      // 처음엔 창을 뿌옇게 덮음
      function fullFog() {
        fctx.clearRect(0, 0, fog.state.w, fog.state.h);
        refog(0.94);
      }
      fullFog();
      seed();

      /* ----- 창밖 풍경 그리기 (은은한 저채도) ----- */
      function drawBack(dt) {
        const w = back.state.w, h = back.state.h;
        // 부드러운 하늘 그라데이션
        const g = bctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#8ea3b0");
        g.addColorStop(0.55, "#a9b8bf");
        g.addColorStop(1, "#c2c7cb");
        bctx.fillStyle = g;
        bctx.fillRect(0, 0, w, h);

        // 창밖 가로등·창문 불빛 — 김을 닦았을 때 확실히 드러나도록 조금 더 또렷하게
        const lights = [[0.2, 0.68, "#ffe8b0"], [0.74, 0.5, "#f0d9f5"],
                        [0.5, 0.8, "#d7ecc9"], [0.86, 0.78, "#ffdca6"]];
        lights.forEach(([lx, ly, c]) => {
          const rg = bctx.createRadialGradient(lx * w, ly * h, 0, lx * w, ly * h, 150);
          rg.addColorStop(0, c);
          rg.addColorStop(1, "rgba(0,0,0,0)");
          bctx.globalAlpha = 0.7;
          bctx.fillStyle = rg;
          bctx.fillRect(0, 0, w, h);
          bctx.globalAlpha = 1;
        });

        // 빗줄기
        bctx.strokeStyle = "rgba(255,255,255,0.35)";
        bctx.lineWidth = 1.2;
        bctx.beginPath();
        for (const d of drops) {
          d.y += d.sp * dt;
          d.x -= d.sp * dt * 0.18;   // 살짝 비스듬히
          if (d.y > h + 20) { d.y = -20; d.x = Math.random() * w; }
          bctx.moveTo(d.x, d.y);
          bctx.lineTo(d.x - 2, d.y + d.len);
        }
        bctx.stroke();
      }

      /* ----- 앞 유리(김) : 물방울이 스스로 흘러내려 자국을 남김 ----- */
      let dropletTimer = 0;
      function updateFog(dt) {
        // 아주 천천히 다시 김이 서림
        refog(0.0016);

        // 이따금 물방울이 생겨 아래로 흐르며 김을 지움(자연스러운 자국)
        dropletTimer -= dt;
        if (dropletTimer <= 0 && trickles.length < 14) {
          dropletTimer = 0.6 + Math.random() * 1.4;
          trickles.push({
            x: Math.random() * fog.state.w,
            y: Math.random() * fog.state.h * 0.4,
            r: 3 + Math.random() * 4,
            sp: 18 + Math.random() * 30,
          });
        }
        fctx.globalCompositeOperation = "destination-out";
        for (let i = trickles.length - 1; i >= 0; i--) {
          const t = trickles[i];
          t.y += t.sp * dt;
          t.x += Math.sin(t.y * 0.05) * 0.4;   // 살짝 구불구불
          fctx.beginPath();
          fctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
          fctx.fill();
          if (t.y > fog.state.h + 10) trickles.splice(i, 1);
        }
        fctx.globalCompositeOperation = "source-over";
      }

      /* ----- 포인터로 김 닦기 ----- */
      let lastPt = null;
      function wipe(p) {
        fctx.globalCompositeOperation = "destination-out";
        const r = 22;
        // 포인터가 멀리 건너뛰면(창 밖으로 나갔다 들어온 경우 등)
        // 선으로 잇지 않고 새 점부터 시작해 엉뚱한 줄이 그어지지 않게 함
        if (lastPt && Math.hypot(p.x - lastPt.x, p.y - lastPt.y) > 90) lastPt = null;
        if (lastPt) {
          // 이전 점과 이어 부드러운 선으로 지움
          const dx = p.x - lastPt.x, dy = p.y - lastPt.y;
          const dist = Math.hypot(dx, dy);
          const steps = Math.max(1, Math.round(dist / (r * 0.4)));
          for (let i = 0; i <= steps; i++) {
            const x = lastPt.x + (dx * i) / steps;
            const y = lastPt.y + (dy * i) / steps;
            fctx.beginPath();
            fctx.arc(x, y, r, 0, Math.PI * 2);
            fctx.fill();
          }
        } else {
          fctx.beginPath();
          fctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          fctx.fill();
        }
        fctx.globalCompositeOperation = "source-over";
        lastPt = p;
      }

      // 마우스는 그냥 갖다 대고 움직이기만 해도 김이 닦이고(호버),
      // 터치는 손가락으로 문지르면 닦입니다.
      // (터치에서는 pointermove가 화면에 닿아 움직일 때만 발생하므로
      //  버튼 조건 없이 항상 닦아도 자연스럽게 동작합니다.)
      const ptr = H.pointer(root, {
        down(p) { lastPt = null; wipe(p); },
        move(p) { wipe(p); },
        up() { lastPt = null; },
      });
      // 포인터가 창을 벗어나면 다음 진입 때 줄이 이어지지 않도록 초기화
      const onLeave = () => { lastPt = null; };
      root.addEventListener("pointerleave", onLeave);
      // 터치 드래그가 스크롤/제스처로 가로채이지 않도록
      const prevTouchAction = root.style.touchAction;
      root.style.touchAction = "none";

      const stop = H.loop((dt) => {
        drawBack(dt);
        updateFog(dt);
      });

      // 리사이즈 시 다시 뿌옇게(내용 유지가 어려우므로 초기화)
      function onResize() { seed(); fullFog(); }
      window.addEventListener("resize", onResize);

      return {
        destroy() {
          stop();
          ptr();
          root.removeEventListener("pointerleave", onLeave);
          root.style.touchAction = prevTouchAction;
          back.destroy();
          fog.destroy();
          window.removeEventListener("resize", onResize);
        },
      };
    },
  });
})();
