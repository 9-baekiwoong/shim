/* =================================================================
   scenes/waves.js — 🌊 파도 소리와 모래사장
   · 잔잔한 바다에서 파도가 느리게 밀려왔다 빠집니다.
   · 젖은 모래 위에 손가락으로 그림을 그릴 수 있고,
     파도가 밀려오면 그림이 부드럽게 씻겨 사라집니다.
   ================================================================= */
(function () {
  "use strict";

  HEAL.register({
    id: "waves",
    emoji: "🌊",
    title: "파도와 모래사장",
    desc: "모래 위에 그림을 그려요",
    colors: ["#cfe6e6", "#e8dcc4"],
    hint: "젖은 모래 위에 그림을 그려보세요. 파도가 밀려오면 살며시 지워져요.",

    init(root, audio, H) {
      const sea = H.makeCanvas(root);     // 하늘+바다+파도
      const sand = H.makeCanvas(root);    // 모래 위 그림(포인터로 그림)
      const sctx = sea.ctx;
      const dctx = sand.ctx;

      // 모래 캔버스를 투명하게(그림만 얹힘)
      function clearSand() { dctx.clearRect(0, 0, sand.state.w, sand.state.h); }
      clearSand();

      let t = 0;
      // 파도 밀려옴 정도: 0(빠짐)~1(가장 높이 밀려옴). 느린 사인 곡선.
      function tide() { return 0.5 + 0.5 * Math.sin(t * 0.32 - Math.PI / 2); }

      function drawSea(dt) {
        t += dt;
        const w = sea.state.w, h = sea.state.h;
        const horizon = h * 0.34;

        // 하늘
        const sky = sctx.createLinearGradient(0, 0, 0, horizon);
        sky.addColorStop(0, "#e7eef0");
        sky.addColorStop(1, "#f3ecde");
        sctx.fillStyle = sky;
        sctx.fillRect(0, 0, w, horizon);

        // 바다
        const ocean = sctx.createLinearGradient(0, horizon, 0, h * 0.72);
        ocean.addColorStop(0, "#a9cdcf");
        ocean.addColorStop(1, "#bcd6cd");
        sctx.fillStyle = ocean;
        sctx.fillRect(0, horizon, w, h * 0.72 - horizon);

        // 잔물결(가로선 몇 개, 아주 은은하게)
        sctx.strokeStyle = "rgba(255,255,255,0.25)";
        sctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const yy = horizon + 18 + i * 22 + Math.sin(t + i) * 3;
          sctx.beginPath();
          sctx.moveTo(0, yy);
          for (let x = 0; x <= w; x += 20) {
            sctx.lineTo(x, yy + Math.sin(x * 0.02 + t * 1.5 + i) * 2);
          }
          sctx.stroke();
        }

        // 젖은 모래
        const beach = sctx.createLinearGradient(0, h * 0.72, 0, h);
        beach.addColorStop(0, "#d8c6a4");
        beach.addColorStop(1, "#e9dcc0");
        sctx.fillStyle = beach;
        sctx.fillRect(0, h * 0.72, w, h * 0.28);

        // 파도 거품(밀려왔다 빠지는 경계선)
        const tv = tide();
        const foamY = h * 0.72 + (h * 0.24) * (1 - tv);   // 위(먼바다)~아래(발치)
        const grad = sctx.createLinearGradient(0, foamY - 40, 0, foamY + 30);
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(0.6, "rgba(255,255,255,0.55)");
        grad.addColorStop(1, "rgba(255,255,255,0.15)");
        sctx.fillStyle = grad;
        sctx.beginPath();
        sctx.moveTo(0, foamY);
        for (let x = 0; x <= w; x += 16) {
          sctx.lineTo(x, foamY + Math.sin(x * 0.03 + t * 2) * 6);
        }
        sctx.lineTo(w, h);
        sctx.lineTo(0, h);
        sctx.closePath();
        sctx.fill();

        // 얇은 거품선
        sctx.strokeStyle = "rgba(255,255,255,0.8)";
        sctx.lineWidth = 2;
        sctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
          const yy = foamY + Math.sin(x * 0.03 + t * 2) * 6;
          x === 0 ? sctx.moveTo(x, yy) : sctx.lineTo(x, yy);
        }
        sctx.stroke();

        // 파도가 발치까지 밀려오면(썰물→밀물 정점) 모래 그림을 서서히 지움
        if (tv > 0.78) {
          const erase = (tv - 0.78) / 0.22;    // 0~1
          dctx.globalCompositeOperation = "destination-out";
          dctx.fillStyle = "rgba(0,0,0," + (erase * 0.06) + ")";
          dctx.fillRect(0, 0, sand.state.w, sand.state.h);
          dctx.globalCompositeOperation = "source-over";
        }
      }

      // ----- 모래에 그림 그리기 (파인 자국처럼 어둡게) -----
      let last = null;
      function drawLine(p) {
        // 모래가 있는 아래쪽 영역에서만
        if (p.y < sand.state.h * 0.7) { last = null; return; }
        dctx.strokeStyle = "rgba(120, 96, 62, 0.55)";
        dctx.lineWidth = 6;
        dctx.lineCap = "round";
        dctx.lineJoin = "round";
        dctx.beginPath();
        if (last) { dctx.moveTo(last.x, last.y); dctx.lineTo(p.x, p.y); }
        else { dctx.moveTo(p.x, p.y); dctx.lineTo(p.x + 0.1, p.y); }
        dctx.stroke();
        last = p;
      }

      const ptr = H.pointer(root, {
        down(p) { last = null; drawLine(p); },
        move(p, e) {
          if (e.buttons === 1 || (e.pressure && e.pressure > 0) || e.type === "touchmove") drawLine(p);
          else last = null;
        },
        up() { last = null; },
      });

      const stop = H.loop(drawSea);
      function onResize() { clearSand(); }
      window.addEventListener("resize", onResize);

      return {
        destroy() {
          stop(); ptr(); sea.destroy(); sand.destroy();
          window.removeEventListener("resize", onResize);
        },
      };
    },
  });
})();
