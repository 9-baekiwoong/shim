/* =================================================================
   scenes/cat.js — 🐈 코를 골며 자는 고양이
   · 둥글게 웅크려 자는 고양이. 배가 천천히 오르내리고,
     귀가 살짝 움찔, 꼬리가 이따금 흔들립니다.
   · 쓰다듬으면(포인터로 문지르면) 골골송이 커지고 하트가 피어오릅니다.
   ================================================================= */
(function () {
  "use strict";

  HEAL.register({
    id: "cat",
    emoji: "🐈",
    title: "자는 고양이",
    desc: "새근새근 잠든 고양이 쓰다듬기",
    colors: ["#f2ddc9", "#e6d6ea"],
    hint: "고양이를 천천히 쓰다듬어 보세요. 골골 소리가 커져요.",

    init(root, audio, H) {
      // 아늑한 방 배경 + 고양이 SVG
      const wrap = document.createElement("div");
      wrap.style.cssText =
        "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;" +
        "background:radial-gradient(120% 90% at 50% 30%, #f3e6d3, #e7d3c4 60%, #d8c2b4);";

      // 부드러운 방석
      wrap.innerHTML =
        '<div class="cat-scene" style="position:relative;width:min(70vmin,460px);height:min(70vmin,460px);">' +
          '<div class="cushion"></div>' +
          catSVG() +
          '<div class="zzz" aria-hidden="true"></div>' +
        "</div>";
      root.appendChild(wrap);

      injectStyle();

      const svg = wrap.querySelector("svg");
      const belly = svg.querySelector("#belly");
      const earL = svg.querySelector("#earL");
      const earR = svg.querySelector("#earR");
      const tail = svg.querySelector("#tail");
      const zzz = wrap.querySelector(".zzz");
      const catBox = wrap.querySelector(".cat-scene");

      let t = 0;
      let purr = 0;          // 0~1, 쓰다듬으면 증가
      let nextEar = 3, nextTail = 4;
      let zzzTimer = 0;

      const stop = H.loop((dt) => {
        t += dt;

        // 배 오르내림(숨쉬기) — 골골할수록 조금 빨라짐
        const breathe = 1 + Math.sin(t * (1.1 + purr * 0.6)) * 0.05;
        belly.setAttribute("transform", "translate(0," + (Math.sin(t * 1.1) * 3) + ") scale(1," + breathe + ")");

        // 귀 움찔 (가끔)
        nextEar -= dt;
        if (nextEar <= 0) {
          nextEar = 2.5 + Math.random() * 4;
          twitch(earL); twitch(earR);
        }

        // 꼬리 흔들 (가끔, 부드럽게)
        nextTail -= dt;
        const tailBase = Math.sin(t * 0.7) * 3;
        tail.setAttribute("transform", "rotate(" + tailBase + " 250 300)");
        if (nextTail <= 0) {
          nextTail = 4 + Math.random() * 5;
          swishTail(tail);
        }

        // 쓰다듬기가 멈추면 골골 서서히 잦아듦
        purr = Math.max(0, purr - dt * 0.25);
        audio.setPurrLevel && audio.setPurrLevel(purr);

        // Zzz 는 골골이 약할 때(깊이 잠들 때) 이따금
        zzzTimer -= dt;
        if (zzzTimer <= 0 && purr < 0.4) {
          zzzTimer = 3 + Math.random() * 3;
          floatZzz(zzz);
        }
      });

      // ----- 쓰다듬기 -----
      let lastX = null;
      function pet(p) {
        // 문지르는 움직임의 양만큼 골골 증가
        if (lastX != null) {
          const d = Math.abs(p.x - lastX);
          purr = Math.min(1, purr + d * 0.004);
          if (d > 2 && Math.random() < 0.3) heart(catBox, p);
        }
        lastX = p.x;
        catBox.classList.add("petting");
      }
      const ptr = H.pointer(root, {
        down(p) { lastX = null; pet(p); },
        move(p, e) {
          if (e.buttons === 1 || (e.pressure && e.pressure > 0) || e.type === "touchmove") pet(p);
        },
        up() { lastX = null; catBox.classList.remove("petting"); },
      });

      return {
        destroy() { stop(); ptr(); wrap.remove(); },
      };
    },
  });

  /* ---------- 고양이 SVG (부드러운 파스텔, 둥근 형태) ---------- */
  function catSVG() {
    return (
      '<svg viewBox="0 0 500 500" width="100%" height="100%" role="img" ' +
      'aria-label="둥글게 웅크려 자는 회갈색 고양이">' +
        // 꼬리 (몸 뒤로 감싸는)
        '<path id="tail" d="M250 320 C 360 340, 430 300, 400 230 C 385 265, 330 285, 300 280 Z" ' +
              'fill="#c9a88f" transform-origin="250 300"/>' +
        // 몸통 (배)
        '<g id="belly" transform-origin="250 300">' +
          '<ellipse cx="250" cy="315" rx="150" ry="105" fill="#d8b89e"/>' +
          '<ellipse cx="250" cy="335" rx="120" ry="72" fill="#e7cdb8"/>' +
        "</g>" +
        // 머리
        '<g id="head">' +
          '<ellipse id="earL" cx="185" cy="235" rx="30" ry="34" fill="#d8b89e" transform-origin="185 260"/>' +
          '<ellipse id="earR" cx="250" cy="228" rx="30" ry="34" fill="#d8b89e" transform-origin="250 255"/>' +
          '<circle cx="215" cy="270" r="72" fill="#e0c2a8"/>' +
          // 감은 눈 (곡선)
          '<path d="M178 268 q 14 12 28 0" fill="none" stroke="#7c6353" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M228 266 q 14 12 28 0" fill="none" stroke="#7c6353" stroke-width="4" stroke-linecap="round"/>' +
          // 코 & 입
          '<path d="M212 288 l 6 0 l -3 5 z" fill="#c98b86"/>' +
          '<path d="M215 293 q -8 8 -16 4 M215 293 q 8 8 16 4" fill="none" stroke="#a5806e" stroke-width="2.5" stroke-linecap="round"/>' +
          // 수염
          '<g stroke="#efe0d2" stroke-width="2" stroke-linecap="round">' +
            '<path d="M170 285 L 120 278"/><path d="M170 292 L 122 296"/>' +
            '<path d="M258 285 L 308 278"/><path d="M258 292 L 306 296"/>' +
          "</g>" +
          // 볼 홍조
          '<circle cx="168" cy="292" r="12" fill="#eab7a6" opacity="0.5"/>' +
          '<circle cx="262" cy="290" r="12" fill="#eab7a6" opacity="0.5"/>' +
        "</g>" +
      "</svg>"
    );
  }

  /* ---------- 애니메이션 헬퍼 ---------- */
  function twitch(ear) {
    ear.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(-7deg)" }, { transform: "rotate(0deg)" }],
      { duration: 500, easing: "ease-in-out" }
    );
  }
  function swishTail(tail) {
    tail.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(9deg)" },
       { transform: "rotate(-4deg)" }, { transform: "rotate(0deg)" }],
      { duration: 1800, easing: "ease-in-out" }
    );
  }
  function floatZzz(layer) {
    const s = document.createElement("span");
    s.textContent = "z";
    s.className = "zchar";
    layer.appendChild(s);
    setTimeout(() => s.remove(), 4200);
  }
  function heart(box, p) {
    const h = document.createElement("span");
    h.className = "petheart";
    h.textContent = "♥";
    const r = box.getBoundingClientRect();
    h.style.left = (p.x - r.left) + "px";
    h.style.top = (p.y - r.top) + "px";
    box.appendChild(h);
    setTimeout(() => h.remove(), 2000);
  }

  /* ---------- 씬 전용 스타일 (한 번만 주입) ---------- */
  function injectStyle() {
    if (document.getElementById("cat-style")) return;
    const st = document.createElement("style");
    st.id = "cat-style";
    st.textContent = `
      .cat-scene { touch-action: none; }
      .cushion {
        position:absolute; left:50%; bottom:6%; transform:translateX(-50%);
        width:82%; height:26%; border-radius:50%;
        background:radial-gradient(closest-side,#cdb7d6,#b89ec6);
        box-shadow:0 20px 40px -20px rgba(90,70,110,.5); opacity:.85;
      }
      .cat-scene svg { position:relative; z-index:1; cursor:grab; transition:transform 1.2s cubic-bezier(.33,.02,.24,1); }
      .cat-scene.petting svg { transform:scale(1.012); cursor:grabbing; }
      .zzz { position:absolute; left:64%; top:30%; z-index:2; pointer-events:none; }
      .zchar {
        position:absolute; font-size:22px; color:#9a86b8; font-weight:700;
        animation: zfloat 4.2s cubic-bezier(.33,.02,.24,1) forwards; opacity:0;
      }
      @keyframes zfloat {
        0%{opacity:0;transform:translate(0,0) scale(.6)}
        20%{opacity:.8}
        100%{opacity:0;transform:translate(26px,-90px) scale(1.3)}
      }
      .petheart {
        position:absolute; z-index:3; color:#e79baa; font-size:20px; pointer-events:none;
        transform:translate(-50%,-50%);
        animation: hfloat 2s cubic-bezier(.33,.02,.24,1) forwards;
      }
      @keyframes hfloat {
        0%{opacity:0;transform:translate(-50%,-50%) scale(.4)}
        30%{opacity:.9}
        100%{opacity:0;transform:translate(-50%,-140%) scale(1.1)}
      }
      @media (prefers-reduced-motion: reduce){
        .zchar,.petheart{animation-duration:.01s}
      }
    `;
    document.head.appendChild(st);
  }
})();
