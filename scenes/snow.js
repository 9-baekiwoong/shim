/* =================================================================
   scenes/snow.js — ❄ 눈 오는 창밖
   · 따뜻한 실내에서 창밖을 바라보는 풍경.
   · 눈송이가 아주 느리게 흩날리고, 창틀에 눈이 소복이 쌓입니다.
   · 화면을 스치면 그 자리 눈송이들이 부드럽게 흩어집니다.
   ================================================================= */
(function () {
  "use strict";

  HEAL.register({
    id: "snow",
    emoji: "❄",
    title: "눈 오는 창밖",
    desc: "고요히 내리는 눈 바라보기",
    colors: ["#dbe6ef", "#eae4ee"],
    hint: "창밖에 눈이 내려요. 화면을 스치면 눈송이가 살며시 흩어져요.",

    init(root, audio, H) {
      const { ctx, state, destroy: destroyCanvas } = H.makeCanvas(root);

      let flakes = [];
      let pile = 0;          // 창틀에 쌓인 눈 높이(px)
      let mouse = { x: -999, y: -999, active: false };

      function seed() {
        flakes = [];
        const n = Math.round(state.w * state.h / 14000);
        for (let i = 0; i < n; i++) flakes.push(newFlake(true));
      }
      function newFlake(anywhere) {
        return {
          x: Math.random() * state.w,
          y: anywhere ? Math.random() * state.h : -10,
          r: 1.5 + Math.random() * 3.5,
          sp: 14 + Math.random() * 26,        // 낙하 속도(느리게)
          sway: Math.random() * Math.PI * 2,
          swaySp: 0.3 + Math.random() * 0.6,
          amp: 8 + Math.random() * 16,
        };
      }
      seed();

      function draw(dt, time) {
        const w = state.w, h = state.h;

        // 창밖: 차분한 겨울 하늘 → 눈 덮인 지평
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, "#c3d0dd");
        sky.addColorStop(0.6, "#d7dee8");
        sky.addColorStop(1, "#eef1f5");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // 멀리 흐릿한 나무 실루엣
        ctx.fillStyle = "rgba(150, 165, 180, 0.35)";
        drawHills(ctx, w, h);

        // 눈송이
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        for (const f of flakes) {
          f.y += f.sp * dt;
          f.sway += f.swaySp * dt;
          f.x += Math.sin(f.sway) * f.amp * dt;

          // 포인터 근처면 부드럽게 밀어냄
          if (mouse.active) {
            const dx = f.x - mouse.x, dy = f.y - mouse.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 9000) {
              const d = Math.sqrt(d2) || 1;
              const push = (1 - d / 95) * 60 * dt;
              f.x += (dx / d) * push;
              f.y += (dy / d) * push;
            }
          }

          if (f.y > h - pile) {
            // 바닥(쌓인 눈)에 닿으면 위에서 다시 시작
            Object.assign(f, newFlake(false));
          }
          if (f.x < -10) f.x = w + 10;
          if (f.x > w + 10) f.x = -10;

          ctx.globalAlpha = 0.55 + (f.r / 5) * 0.45;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 창틀 아래 소복이 쌓이는 눈 (아주 천천히 증가, 최대치 제한)
        pile = Math.min(h * 0.14, pile + dt * 1.2);
        const py = h - pile;
        ctx.fillStyle = "#f7f9fb";
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, py + Math.sin(time) * 2);
        for (let x = 0; x <= w; x += 40) {
          ctx.quadraticCurveTo(x + 20, py - 8 + Math.sin(x * 0.02) * 5, x + 40, py);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // ---- 창틀(따뜻한 실내에서 바라보는 느낌의 프레임) ----
        drawWindowFrame(ctx, w, h);
      }

      function drawHills(ctx, w, h) {
        ctx.beginPath();
        ctx.moveTo(0, h * 0.72);
        for (let x = 0; x <= w; x += 60) {
          ctx.lineTo(x, h * 0.7 + Math.sin(x * 0.01) * 20);
        }
        ctx.lineTo(w, h); ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();
      }

      function drawWindowFrame(ctx, w, h) {
        const b = Math.max(18, Math.min(w, h) * 0.045);   // 프레임 두께
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#b9a284");
        grad.addColorStop(1, "#a08a6d");
        ctx.fillStyle = grad;
        // 테두리
        ctx.fillRect(0, 0, w, b);
        ctx.fillRect(0, h - b, w, b);
        ctx.fillRect(0, 0, b, h);
        ctx.fillRect(w - b, 0, b, h);
        // 십자 창살
        ctx.fillRect(w / 2 - b * 0.4, 0, b * 0.8, h);
        ctx.fillRect(0, h / 2 - b * 0.4, w, b * 0.8);
        // 창살 위 살짝 쌓인 눈
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fillRect(0, b, w, 3);
        ctx.fillRect(w / 2 - b * 0.4, h / 2, b * 0.8, 3);
      }

      const ptr = H.pointer(root, {
        down(p) { mouse.x = p.x; mouse.y = p.y; mouse.active = true; },
        move(p) { mouse.x = p.x; mouse.y = p.y; mouse.active = true; },
        up() { mouse.active = false; mouse.x = mouse.y = -999; },
      });
      // 데스크톱: 버튼 안 눌러도 마우스 근처 눈이 반응하도록
      function bareMove(e) {
        const r = root.getBoundingClientRect();
        mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true;
      }
      root.addEventListener("mousemove", bareMove);
      root.addEventListener("mouseleave", () => { mouse.active = false; });

      const stop = H.loop(draw);
      function onResize() { seed(); pile = 0; }
      window.addEventListener("resize", onResize);

      return {
        destroy() {
          stop(); ptr(); destroyCanvas();
          root.removeEventListener("mousemove", bareMove);
          window.removeEventListener("resize", onResize);
        },
      };
    },
  });
})();
