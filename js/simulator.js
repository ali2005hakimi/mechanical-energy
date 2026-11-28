// ==========================================
// شبیه‌ساز پایستگی و اتلاف انرژی مکانیکی (سطح شیب‌دار)
// فصل ۳ فیزیک دهم (g = 10 m/s^2)
// ==========================================

(function () {
  const G = 10;

  const COLORS = {
    ink: '#1C1917',
    pine: '#1B4332',
    terra: '#C85A32',
    amber: '#B45309',
    teal: '#0F766E',
    ground: '#EAE5DA',
    groundLine: '#A8A29E',
    pillBg: 'rgba(252, 251, 248, 0.94)'
  };

  function drawVector(ctx, x1, y1, x2, y2, color, label, labelOffset = { x: 0, y: -12 }) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 4) return;

    const angle = Math.atan2(dy, dx);
    const headLen = Math.min(11, len * 0.35);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    if (label) {
      const lx = x2 + labelOffset.x;
      const ly = y2 + labelOffset.y;
      ctx.font = '700 11px Vazirmatn, sans-serif';
      const tw = ctx.measureText(label).width;

      ctx.fillStyle = COLORS.pillBg;
      ctx.beginPath();
      ctx.roundRect(lx - tw / 2 - 5, ly - 9, tw + 10, 17, 5);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  }

  function setupHiDPICanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }

  const Sim = {
    canvas: null,
    ctx: null,
    w: 0,
    h: 0,
    rafId: null,
    lastTime: 0,
    running: false,

    state: {
      m: 2,
      h1: 5,
      alpha: 30,
      hasFriction: false,
      fk: 4,
      s: 0,
      v: 0,
      finished: false,
      blocked: false
    },

    init() {
      this.canvas = document.getElementById('sim-canvas');
      if (!this.canvas) return;

      this.el = {
        mass: document.getElementById('sim-mass'),
        height: document.getElementById('sim-height'),
        alpha: document.getElementById('sim-alpha'),
        hasFriction: document.getElementById('sim-has-friction'),
        frictionWrap: document.getElementById('sim-friction-wrap'),
        friction: document.getElementById('sim-friction'),
        lblM: document.getElementById('sim-lbl-m'),
        lblH: document.getElementById('sim-lbl-h'),
        lblAlpha: document.getElementById('sim-lbl-alpha'),
        lblFk: document.getElementById('sim-lbl-fk'),
        barK: document.getElementById('sim-bar-k'),
        barU: document.getElementById('sim-bar-u'),
        barTh: document.getElementById('sim-bar-th'),
        barE: document.getElementById('sim-bar-e'),
        barKVal: document.getElementById('sim-bar-k-val'),
        barUVal: document.getElementById('sim-bar-u-val'),
        barThVal: document.getElementById('sim-bar-th-val'),
        barEVal: document.getElementById('sim-bar-e-val'),
        valH: document.getElementById('sim-val-h'),
        valV: document.getElementById('sim-val-v'),
        valEm: document.getElementById('sim-val-em'),
        valLoss: document.getElementById('sim-val-loss'),
        insight: document.getElementById('sim-insight'),
        badge: document.getElementById('sim-challenge-badge'),
        feedback: document.getElementById('sim-challenge-feedback'),
        btnPlay: document.getElementById('sim-play'),
        btnPause: document.getElementById('sim-pause'),
        btnReset: document.getElementById('sim-reset')
      };

      const onParamChange = () => {
        this.readControls();
        this.reset(false);
      };

      [this.el.mass, this.el.height, this.el.alpha, this.el.friction].forEach(inp => {
        inp.addEventListener('input', onParamChange);
      });
      this.el.hasFriction.addEventListener('change', onParamChange);

      this.el.btnPlay.addEventListener('click', () => this.play());
      this.el.btnPause.addEventListener('click', () => this.pause());
      this.el.btnReset.addEventListener('click', () => this.reset(true));

      this.readControls();
      this.resize();
      this.reset(false);
    },

    readControls() {
      const st = this.state;
      st.m = Number(this.el.mass.value);
      st.h1 = Number(this.el.height.value);
      st.alpha = Number(this.el.alpha.value);
      st.hasFriction = this.el.hasFriction.checked;
      st.fk = Number(this.el.friction.value);

      this.el.lblM.textContent = `${st.m} kg`;
      this.el.lblH.textContent = `${st.h1} m`;
      this.el.lblAlpha.textContent = `${st.alpha}°`;
      this.el.lblFk.textContent = `${st.fk} N`;

      this.el.frictionWrap.classList.toggle('opacity-40', !st.hasFriction);
      this.el.frictionWrap.classList.toggle('pointer-events-none', !st.hasFriction);

      this.updateInsight();
    },

    computePhysics() {
      const st = this.state;
      const rad = (st.alpha * Math.PI) / 180;
      const sinA = Math.sin(rad);
      const L = st.h1 / sinA;
      const fgSlope = st.m * G * sinA;
      const activeFk = st.hasFriction ? st.fk : 0;
      const fNet = fgSlope - activeFk;
      const blocked = fNet <= 0.001;
      const a = blocked ? 0 : fNet / st.m;
      const E0 = st.m * G * st.h1;
      return { rad, sinA, L, fgSlope, activeFk, fNet, blocked, a, E0 };
    },

    updateInsight() {
      const { blocked, activeFk, fgSlope } = this.computePhysics();
      let html = '';

      if (blocked) {
        html = `مؤلفه وزن در راستای شیب ($mg\\sin\\alpha = ${fgSlope.toFixed(1)}\\text{ N}$) از اصطکاک ($${activeFk}\\text{ N}$) بیشتر نیست؛ جسم روی سطح نمی‌لغزد.`;
      } else if (this.state.hasFriction) {
        html = 'در حضور اصطکاک، بخشی از انرژی مکانیکی به انرژی درونی تبدیل می‌شود و انرژی مکانیکی کاهش می‌یابد: $E_2 - E_1 = -f_k d$.';
      } else {
        html = 'در نبود اصطکاک، انرژی مکانیکی ($K+U$) پایسته است و تندی پایین سطح تنها به ارتفاع اولیه بستگی دارد: $v = \\sqrt{2gh}$.';
      }

      this.el.insight.innerHTML = html;
      window.AppUI?.renderMath(this.el.insight);
    },

    reset(clearChallenge = false) {
      this.pause();
      const phys = this.computePhysics();
      this.state.s = 0;
      this.state.v = 0;
      this.state.finished = false;
      this.state.blocked = phys.blocked;

      if (clearChallenge) {
        this.el.badge.textContent = 'در انتظار اجرا';
        this.el.badge.className = 'text-[11px] px-2.5 py-0.5 rounded-full bg-paper-200 text-ink-700 font-semibold';
        this.el.feedback.textContent = '';
      }

      this.updateUI();
      this.draw();
    },

    play() {
      if (this.state.finished) this.reset(false);
      const phys = this.computePhysics();
      this.state.blocked = phys.blocked;

      if (phys.blocked) {
        window.AppUI?.showToast('اصطکاک مانع حرکت است؛ جرم یا زاویه را بیشتر یا اصطکاک را کمتر کنید.', 'warning');
        this.draw();
        return;
      }

      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();

      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.step(dt);
        this.draw();
        if (this.running) this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    },

    pause() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },

    step(dt) {
      const st = this.state;
      const { L, a } = this.computePhysics();
      const nextS = st.s + st.v * dt + 0.5 * a * dt * dt;

      if (nextS >= L) {
        st.s = L;
        st.v = Math.sqrt(Math.max(0, 2 * a * L));
        st.finished = true;
        this.pause();
      } else {
        st.s = nextS;
        st.v = st.v + a * dt;
      }

      this.updateUI();
      if (st.finished) this.checkChallenge();
    },

    updateUI() {
      const st = this.state;
      const { sinA, activeFk, E0 } = this.computePhysics();
      const currH = Math.max(0, st.h1 - st.s * sinA);
      const U = st.m * G * currH;
      const K = 0.5 * st.m * st.v * st.v;
      const Eth = activeFk * st.s;
      const Em = K + U;

      const pct = (val) => `${Math.max(0, Math.min(100, (val / E0) * 100)).toFixed(1)}%`;

      this.el.barK.style.height = pct(K);
      this.el.barU.style.height = pct(U);
      this.el.barTh.style.height = pct(Eth);
      this.el.barE.style.height = '100%';

      this.el.barKVal.textContent = Math.round(K);
      this.el.barUVal.textContent = Math.round(U);
      this.el.barThVal.textContent = Math.round(Eth);
      this.el.barEVal.textContent = Math.round(E0);

      this.el.valH.textContent = `${currH.toFixed(1)} m`;
      this.el.valV.textContent = `${st.v.toFixed(1)} m/s`;
      this.el.valEm.textContent = `${Math.round(Em)} J`;
      this.el.valLoss.textContent = `${Math.round(Eth)} J`;
    },

    checkChallenge() {
      const st = this.state;
      if (!st.hasFriction && Math.abs(st.v - 10) < 0.08) {
        this.el.badge.textContent = 'دقیقاً درست!';
        this.el.badge.className = 'text-[11px] px-2.5 py-0.5 rounded-full bg-pine-800 text-paper-50 font-bold';
        this.el.feedback.innerHTML = 'آفرین! در ارتفاع $h_1 = 5\\text{ m}$ و بدون اصطکاک، تندی پایین سطح برای هر جرمی دقیقاً $10\\text{ m/s}$ است.';
        this.el.feedback.className = 'text-xs font-bold text-pine-800';
      } else if (st.hasFriction) {
        this.el.badge.textContent = 'اصطکاک روشن است';
        this.el.badge.className = 'text-[11px] px-2.5 py-0.5 rounded-full bg-terra-100 text-terra-700 font-bold';
        this.el.feedback.innerHTML = 'برای این تمرین ابتدا کلید اصطکاک را خاموش کنید و ارتفاع مناسب را پیدا کنید.';
        this.el.feedback.className = 'text-xs font-semibold text-terra-700';
      } else {
        this.el.badge.textContent = 'تلاش دوباره';
        this.el.badge.className = 'text-[11px] px-2.5 py-0.5 rounded-full bg-terra-100 text-terra-700 font-bold';
        this.el.feedback.innerHTML = `تندی فعلی $${st.v.toFixed(1)}\\text{ m/s}$ شد. از رابطه $v = \\sqrt{2gh}$ ارتفاع مناسب برای $10\\text{ m/s}$ را پیدا کنید.`;
        this.el.feedback.className = 'text-xs font-semibold text-terra-700';
      }
      window.AppUI?.renderMath(this.el.feedback);
    },

    resize() {
      if (!this.canvas) return;
      const info = setupHiDPICanvas(this.canvas);
      if (!info) return;
      this.ctx = info.ctx;
      this.w = info.w;
      this.h = info.h;
      this.draw();
    },

    draw() {
      if (!this.ctx || this.w === 0) return;
      const ctx = this.ctx;
      const { w, h } = this;
      const st = this.state;
      const { rad, L, blocked } = this.computePhysics();

      ctx.clearRect(0, 0, w, h);

      const baseY = h - 42;
      const maxRampH = h - 92;
      const maxRampW = w - 100;

      const visualH = (st.h1 / 10) * maxRampH * 0.85 + maxRampH * 0.15;
      const visualW = visualH / Math.tan(rad);
      const scaleFit = visualW > maxRampW ? maxRampW / visualW : 1;
      const drawH = visualH * scaleFit;
      const drawW = visualW * scaleFit;

      const startX = (w - drawW) / 2 + 10;
      const topX = startX;
      const topY = baseY - drawH;
      const botX = startX + drawW;
      const botY = baseY;

      // زمین
      ctx.fillStyle = COLORS.ground;
      ctx.fillRect(0, baseY, w, h - baseY);
      ctx.strokeStyle = COLORS.groundLine;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(w, baseY);
      ctx.stroke();

      // سطح شیب‌دار
      ctx.save();
      ctx.fillStyle = st.hasFriction ? '#EFE7DB' : '#F3F6F4';
      ctx.strokeStyle = st.hasFriction ? COLORS.terra : COLORS.pine;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.lineTo(botX, botY);
      ctx.lineTo(topX, botY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // هاشور زبری هنگام فعال بودن اصطکاک
      if (st.hasFriction) {
        ctx.strokeStyle = 'rgba(200, 90, 50, 0.45)';
        ctx.lineWidth = 1.5;
        for (let i = 1; i < 14; i++) {
          const t = i / 14;
          const rx = topX + (botX - topX) * t;
          const ry = topY + (botY - topY) * t;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 5 * Math.sin(rad), ry + 5 * Math.cos(rad));
          ctx.stroke();
        }
      }

      // خط ارتفاع h
      ctx.strokeStyle = COLORS.amber;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(topX - 18, topY);
      ctx.lineTo(topX - 18, botY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COLORS.amber;
      ctx.font = '700 12px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`h=${st.h1}m`, topX - 24, (topY + botY) / 2);

      // زاویه آلفا
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(botX, botY, 30, Math.PI, Math.PI + rad, false);
      ctx.stroke();

      ctx.fillStyle = COLORS.ink;
      ctx.font = '700 11px Vazirmatn, sans-serif';
      ctx.fillText(`${st.alpha}°`, botX - 44, botY - 8);
      ctx.restore();

      // رسم جسم روی شیب
      const progress = Math.max(0, Math.min(1, st.s / L));
      const boxW = 36 + st.m * 1.1;
      const boxH = 26 + st.m * 0.9;
      const slopeAngle = Math.atan2(botY - topY, botX - topX);
      const px = topX + (botX - topX) * progress;
      const py = topY + (botY - topY) * progress;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(slopeAngle);

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = COLORS.pine;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, -boxH, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.ink;
      ctx.font = '800 11px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${st.m}kg`, 0, -boxH / 2);

      if (st.v > 0.2) {
        const vLen = Math.min(60, 16 + st.v * 3.1);
        drawVector(ctx, boxW / 2 + 2, -boxH / 2, boxW / 2 + vLen, -boxH / 2, COLORS.teal, 'v', { x: 8, y: -12 });
      }
      if (st.hasFriction) {
        const fkLen = Math.min(52, 18 + st.fk * 2.1);
        drawVector(ctx, -boxW / 2 - 2, -6, -boxW / 2 - fkLen, -6, COLORS.terra, 'fk', { x: -4, y: -14 });
      }
      ctx.restore();

      // برچسب وضعیت بالا
      const statusText = blocked
        ? 'اصطکاک مانع لغزش جسم است'
        : st.hasFriction
          ? 'حالت با اصطکاک (اتلاف انرژی فعال)'
          : 'حالت بدون اصطکاک (انرژی مکانیکی پایسته)';

      ctx.save();
      ctx.font = '700 11px Vazirmatn, sans-serif';
      const tw = ctx.measureText(statusText).width;
      ctx.fillStyle = COLORS.pillBg;
      ctx.strokeStyle = 'rgba(28, 25, 23, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(w - tw - 28, 12, tw + 18, 26, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = blocked || st.hasFriction ? COLORS.terra : COLORS.pine;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(statusText, w - 19, 25);
      ctx.restore();
    }
  };

  window.SimController = {
    resize() {
      Sim.resize();
    }
  };

  window.addEventListener('DOMContentLoaded', () => Sim.init());
  window.addEventListener('resize', () => Sim.resize());
})();