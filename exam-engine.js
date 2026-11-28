// ==========================================
// موتور آزمون ۵ مرحله‌ای (بارم ۵ نمره)
// شامل: جورچینی خط‌کشی SVG، فرمول‌ساز خام شبیه Symbolab،
// بوم رسم شکل و بردار، صدور برگه رسمی A4 (PDF) و تصحیح + روبریک
// ==========================================

(function () {
  const STAGES = [
    { key: 'trueFalse', title: 'صحیح / غلط', scoreLabel: '۰.۵ نمره' },
    { key: 'matching', title: 'جورچینی خط‌کشی', scoreLabel: '۱ نمره' },
    { key: 'mcq', title: 'چندگزینه‌ای', scoreLabel: '۱ نمره' },
    { key: 'fillBlank', title: 'جای خالی', scoreLabel: '۱ نمره' },
    { key: 'descriptive', title: 'تشریحی و رسم شکل', scoreLabel: '۱.۵ نمره' }
  ];

  const PERSIAN_LETTERS = ['الف', 'ب', 'ج', 'د', 'هـ'];
  const MATCH_COLORS = ['#1B4332', '#C85A32', '#0F766E', '#B45309'];

  function escapeHtml(raw) {
    return String(raw || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function formatFaNum(num) {
    return String(num);
  }

  // رسم خط منحنی SVG بین آیتم‌های دو ستون جورچینی
  function drawMatchingSvgLines(wrapperEl, stems, matchesMap) {
    if (!wrapperEl) return;
    const svg = wrapperEl.querySelector('.match-svg-layer');
    if (!svg) return;

    const wrapRect = wrapperEl.getBoundingClientRect();
    if (wrapRect.width === 0 || wrapRect.height === 0) return;

    svg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);
    svg.setAttribute('width', wrapRect.width);
    svg.setAttribute('height', wrapRect.height);

    let pathsHtml = '';

    stems.forEach((stem, idx) => {
      const optKey = matchesMap[stem.id];
      if (!optKey) return;

      const stemAnchor = wrapperEl.querySelector(`.stem-anchor[data-stem="${stem.id}"]`);
      const optAnchor = wrapperEl.querySelector(`.opt-anchor[data-opt="${optKey}"]`);
      if (!stemAnchor || !optAnchor) return;

      const sRect = stemAnchor.getBoundingClientRect();
      const oRect = optAnchor.getBoundingClientRect();

      const x1 = sRect.left + sRect.width / 2 - wrapRect.left;
      const y1 = sRect.top + sRect.height / 2 - wrapRect.top;
      const x2 = oRect.left + oRect.width / 2 - wrapRect.left;
      const y2 = oRect.top + oRect.height / 2 - wrapRect.top;

      const dx = Math.abs(x2 - x1);
      const cpOffset = Math.max(36, dx * 0.45);
      const c1x = x1 > x2 ? x1 - cpOffset : x1 + cpOffset;
      const c2x = x1 > x2 ? x2 + cpOffset : x2 - cpOffset;
      const color = MATCH_COLORS[idx % MATCH_COLORS.length];

      pathsHtml += `
        <path d="M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}"
          fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" opacity="0.92" />
        <circle cx="${x1}" cy="${y1}" r="4.5" fill="${color}" />
        <circle cx="${x2}" cy="${y2}" r="4.5" fill="${color}" />
      `;
    });

    svg.innerHTML = pathsHtml;
  }

  // =========================================================
  // بوم نقاشی و رسم بردار فیزیکی (پشتیبانی از خط صاف، پیکان، قلم و لمس)
  // =========================================================
  const DrawingPad = {
    canvas: null,
    ctx: null,
    w: 0,
    h: 0,
    tool: 'arrow', // pen | line | arrow | eraser
    color: '#1C1917',
    strokes: [],
    currentStroke: null,
    isDrawing: false,
    onChangeCallback: null,

    resetAll() {
      this.strokes = [];
      this.currentStroke = null;
      this.isDrawing = false;
      this.tool = 'arrow';
      this.color = '#1C1917';
    },

    mount(canvasEl, onChange) {
      this.canvas = canvasEl;
      this.onChangeCallback = onChange || null;
      if (!this.canvas) return;

      this.resize();
      this.bindEvents();
      this.redraw();
    },

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = window.devicePixelRatio || 1;
      this.w = rect.width;
      this.h = rect.height;
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx = this.canvas.getContext('2d');
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.redraw();
    },

    getPos(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height
      };
    },

    bindEvents() {
      const c = this.canvas;
      c.style.touchAction = 'none';

      c.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        c.setPointerCapture(e.pointerId);
        this.isDrawing = true;
        const p = this.getPos(e);

        if (this.tool === 'pen' || this.tool === 'eraser') {
          this.currentStroke = {
            type: this.tool,
            color: this.tool === 'eraser' ? '#FCFBF8' : this.color,
            width: this.tool === 'eraser' ? 16 : 2.6,
            points: [p]
          };
        } else {
          this.currentStroke = {
            type: this.tool, // line | arrow
            color: this.color,
            width: 2.6,
            x1: p.x,
            y1: p.y,
            x2: p.x,
            y2: p.y
          };
        }
        this.redraw();
      });

      c.addEventListener('pointermove', (e) => {
        if (!this.isDrawing || !this.currentStroke) return;
        const p = this.getPos(e);
        if (this.currentStroke.type === 'pen' || this.currentStroke.type === 'eraser') {
          this.currentStroke.points.push(p);
        } else {
          this.currentStroke.x2 = p.x;
          this.currentStroke.y2 = p.y;
        }
        this.redraw();
      });

      const finishStroke = () => {
        if (!this.isDrawing || !this.currentStroke) return;
        this.isDrawing = false;
        const st = this.currentStroke;
        this.currentStroke = null;

        let valid = false;
        if (st.type === 'pen' || st.type === 'eraser') {
          valid = st.points.length > 1;
        } else {
          valid = Math.hypot((st.x2 - st.x1) * this.w, (st.y2 - st.y1) * this.h) > 5;
        }
        if (valid) {
          this.strokes.push(st);
          if (this.onChangeCallback) this.onChangeCallback();
        }
        this.redraw();
      };

      c.addEventListener('pointerup', finishStroke);
      c.addEventListener('pointercancel', finishStroke);
    },

    undo() {
      if (this.strokes.length === 0) return;
      this.strokes.pop();
      this.redraw();
      if (this.onChangeCallback) this.onChangeCallback();
    },

    clear() {
      this.strokes = [];
      this.currentStroke = null;
      this.redraw();
      if (this.onChangeCallback) this.onChangeCallback();
    },

    drawStrokeOnContext(ctx, w, h, st) {
      ctx.save();
      ctx.strokeStyle = st.color;
      ctx.fillStyle = st.color;
      ctx.lineWidth = st.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (st.type === 'pen' || st.type === 'eraser') {
        if (st.points.length < 2) {
          ctx.restore();
          return;
        }
        ctx.beginPath();
        ctx.moveTo(st.points[0].x * w, st.points[0].y * h);
        for (let i = 1; i < st.points.length; i++) {
          ctx.lineTo(st.points[i].x * w, st.points[i].y * h);
        }
        ctx.stroke();
      } else if (st.type === 'line') {
        ctx.beginPath();
        ctx.moveTo(st.x1 * w, st.y1 * h);
        ctx.lineTo(st.x2 * w, st.y2 * h);
        ctx.stroke();
      } else if (st.type === 'arrow') {
        const x1 = st.x1 * w;
        const y1 = st.y1 * h;
        const x2 = st.x2 * w;
        const y2 = st.y2 * h;
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const len = Math.hypot(x2 - x1, y2 - y1);
        const head = Math.min(13, len * 0.35);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    },

    redraw() {
      if (!this.ctx || this.w === 0) return;
      this.ctx.clearRect(0, 0, this.w, this.h);
      this.strokes.forEach(st => this.drawStrokeOnContext(this.ctx, this.w, this.h, st));
      if (this.currentStroke) {
        this.drawStrokeOnContext(this.ctx, this.w, this.h, this.currentStroke);
      }
    },

    hasDrawing() {
      return this.strokes.some(s => s.type !== 'eraser');
    },

    // خروجی باکیفیت همراه با خطوط شطرنجی ملایم برای چاپ در برگه A4
    exportDataUrl() {
      if (!this.hasDrawing()) return '';
      const exportW = 900;
      const exportH = 380;
      const off = document.createElement('canvas');
      off.width = exportW;
      off.height = exportH;
      const ctx = off.getContext('2d');

      ctx.fillStyle = '#FCFBF8';
      ctx.fillRect(0, 0, exportW, exportH);

      // شبکه شطرنجی ظریف
      ctx.strokeStyle = 'rgba(27, 67, 50, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= exportW; x += 25) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, exportH);
        ctx.stroke();
      }
      for (let y = 0; y <= exportH; y += 25) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(exportW, y);
        ctx.stroke();
      }

      this.strokes.forEach(st => this.drawStrokeOnContext(ctx, exportW, exportH, st));
      return off.toDataURL('image/png');
    }
  };

  // =========================================================
  // موتور اصلی آزمون
  // =========================================================
  const ExamEngine = {
    student: null,
    exam: null,
    examCode: '',
    submittedAt: '',
    currentStage: 0,
    timerId: null,
    remainingSeconds: 0,
    selectedStemId: null,
    activeMathIndex: 0,
    gradedResult: null,
    selfRubricChecks: {},

    answers: {
      trueFalse: {},
      matching: {},
      mcq: {},
      fillBlank: {},
      descriptiveMathLines: [''],
      descriptiveText: '',
      drawingDataUrl: ''
    },

    init() {
      this.el = {
        startScreen: document.getElementById('exam-start-screen'),
        activeScreen: document.getElementById('exam-active-screen'),
        sheetScreen: document.getElementById('exam-sheet-screen'),
        feedbackScreen: document.getElementById('exam-feedback-screen'),
        authForm: document.getElementById('exam-auth-form'),
        inpName: document.getElementById('student-name'),
        inpNid: document.getElementById('student-nid'),
        inpPhone: document.getElementById('student-phone'),
        activeAvatar: document.getElementById('active-student-avatar'),
        activeName: document.getElementById('active-student-name'),
        stageLabel: document.getElementById('active-stage-label'),
        timer: document.getElementById('exam-timer'),
        stepper: document.getElementById('exam-stepper'),
        stageContainer: document.getElementById('exam-stage-container'),
        btnPrev: document.getElementById('btn-exam-prev'),
        btnNext: document.getElementById('btn-exam-next'),
        btnFinish: document.getElementById('btn-exam-finish'),
        paperSheet: document.getElementById('exam-paper-sheet'),
        btnPrintPdf: document.getElementById('btn-print-pdf'),
        btnGoFeedback: document.getElementById('btn-go-feedback'),
        fbAutoScore: document.getElementById('fb-auto-score'),
        fbReviewContainer: document.getElementById('fb-review-container'),
        btnBackToSheet: document.getElementById('btn-back-to-sheet'),
        btnRestart: document.getElementById('btn-exam-restart')
      };

      if (!this.el.authForm) return;

      this.el.authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.startExam();
      });

      this.el.btnPrev.addEventListener('click', () => this.goToStage(this.currentStage - 1));
      this.el.btnNext.addEventListener('click', () => this.goToStage(this.currentStage + 1));
      this.el.btnFinish.addEventListener('click', () => this.finishExam(false));

      this.el.btnPrintPdf.addEventListener('click', () => {
        this.redrawSheetMatchingLines();
        window.print();
      });

      this.el.btnGoFeedback.addEventListener('click', () => this.openFeedbackScreen());
      this.el.btnBackToSheet.addEventListener('click', () => this.openSheetScreen());
      this.el.btnRestart.addEventListener('click', () => this.resetToStart());

      // بازآرایی خطوط SVG و بوم نقاشی هنگام تغییر اندازه صفحه یا پیش از چاپ
      window.addEventListener('resize', () => {
        if (!this.exam) return;
        if (this.currentStage === 1 && !this.el.activeScreen.classList.contains('hidden')) {
          const wrap = this.el.stageContainer.querySelector('#matching-board');
          drawMatchingSvgLines(wrap, this.exam.matching.stems, this.answers.matching);
        }
        if (this.currentStage === 4 && !this.el.activeScreen.classList.contains('hidden')) {
          DrawingPad.resize();
        }
        if (!this.el.sheetScreen.classList.contains('hidden')) {
          this.redrawSheetMatchingLines();
        }
      });

      window.addEventListener('beforeprint', () => {
        if (!this.el.sheetScreen.classList.contains('hidden')) {
          this.redrawSheetMatchingLines();
        }
      });
    },

    startExam() {
      const name = this.el.inpName.value.trim();
      const nid = window.AppUI.toEnglishDigits(this.el.inpNid.value.trim()).replace(/\D/g, '');
      const phone = window.AppUI.toEnglishDigits(this.el.inpPhone.value.trim()).replace(/\D/g, '');

      if (name.length < 3) {
        window.AppUI.showToast('لطفاً نام و نام خانوادگی کامل را وارد کنید.', 'warning');
        return;
      }
      if (nid.length !== 10) {
        window.AppUI.showToast('کد ملی باید دقیقاً ۱۰ رقم باشد.', 'warning');
        return;
      }
      if (phone.length < 10 || phone.length > 11) {
        window.AppUI.showToast('شماره تماس معتبر وارد کنید (۱۱ رقم).', 'warning');
        return;
      }

      this.student = { name, nationalId: nid, phone };
      this.exam = window.ExamData.generateExam();
      this.examCode = `PH10-${Math.floor(1000 + Math.random() * 9000)}`;
      this.currentStage = 0;
      this.selectedStemId = null;
      this.activeMathIndex = 0;
      this.gradedResult = null;
      this.selfRubricChecks = {};
      DrawingPad.resetAll();

      this.answers = {
        trueFalse: {},
        matching: {},
        mcq: {},
        fillBlank: {},
        descriptiveMathLines: [''],
        descriptiveText: '',
        drawingDataUrl: ''
      };

      this.el.activeName.textContent = name;
      this.el.activeAvatar.textContent = name.charAt(0);

      this.el.startScreen.classList.add('hidden');
      this.el.sheetScreen.classList.add('hidden');
      this.el.feedbackScreen.classList.add('hidden');
      this.el.activeScreen.classList.remove('hidden');

      this.startTimer();
      this.renderCurrentStage();
    },

    startTimer() {
      this.stopTimer();
      this.remainingSeconds = window.ExamData.CONFIG.DURATION_SECONDS || 720;
      this.updateTimerDisplay();

      this.timerId = setInterval(() => {
        this.remainingSeconds--;
        this.updateTimerDisplay();
        if (this.remainingSeconds <= 0) {
          this.stopTimer();
          window.AppUI.showToast('زمان آزمون به پایان رسید؛ برگه امتحانی شما صادر می‌شود.', 'warning');
          this.finishExam(true);
        }
      }, 1000);
    },

    stopTimer() {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    },

    updateTimerDisplay() {
      const m = Math.floor(Math.max(0, this.remainingSeconds) / 60);
      const s = Math.max(0, this.remainingSeconds) % 60;
      this.el.timer.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      this.el.timer.classList.toggle('text-red-600', this.remainingSeconds <= 60);
      this.el.timer.classList.toggle('animate-pulse', this.remainingSeconds <= 60);
    },

    syncDescriptiveState() {
      const fields = this.el.stageContainer.querySelectorAll('math-field.physics-math-field');
      if (fields.length > 0) {
        this.answers.descriptiveMathLines = Array.from(fields).map(f => (f.value || '').trim());
      }
      if (DrawingPad.hasDrawing()) {
        this.answers.drawingDataUrl = DrawingPad.exportDataUrl();
      } else {
        this.answers.drawingDataUrl = '';
      }
    },

    goToStage(idx) {
      if (idx < 0 || idx >= STAGES.length) return;
      if (this.currentStage === 4) this.syncDescriptiveState();
      this.selectedStemId = null;
      this.currentStage = idx;
      this.renderCurrentStage();
    },

    isStageAnswered(idx) {
      const ex = this.exam;
      if (idx === 0) return ex.trueFalse.every(q => typeof this.answers.trueFalse[q.id] === 'boolean');
      if (idx === 1) return ex.matching.stems.every(s => !!this.answers.matching[s.id]);
      if (idx === 2) return ex.mcq.every(q => !!this.answers.mcq[q.id]);
      if (idx === 3) return ex.fillBlank.every(q => (this.answers.fillBlank[q.id] || '').trim() !== '');
      if (idx === 4) {
        const hasMath = this.answers.descriptiveMathLines.some(l => l.trim().length > 0);
        const hasText = this.answers.descriptiveText.trim().length > 0;
        const hasDraw = DrawingPad.hasDrawing();
        return hasMath || hasText || hasDraw;
      }
      return false;
    },

    renderStepper() {
      this.el.stepper.innerHTML = STAGES.map((st, idx) => {
        const active = idx === this.currentStage;
        const done = this.isStageAnswered(idx);
        let classes = 'bg-paper-50 border-paper-300 text-ink-500';
        if (active) classes = 'bg-pine-800 border-pine-900 text-paper-50 shadow-sm';
        else if (done) classes = 'bg-pine-50 border-pine-800/30 text-pine-800';

        return `
          <button type="button" data-step="${idx}"
            class="step-pill p-2.5 rounded-xl border text-center transition-all cursor-pointer ${classes}">
            <div class="text-[10px] opacity-80">مرحله ${idx + 1}</div>
            <div class="text-xs font-extrabold truncate mt-0.5">${st.title}</div>
          </button>
        `;
      }).join('');

      this.el.stepper.querySelectorAll('.step-pill').forEach(btn => {
        btn.addEventListener('click', () => this.goToStage(Number(btn.dataset.step)));
      });
    },

    renderCurrentStage() {
      const stage = STAGES[this.currentStage];
      this.el.stageLabel.textContent = `مرحله ${this.currentStage + 1} از ${STAGES.length} — ${stage.title} (${stage.scoreLabel})`;
      this.renderStepper();

      this.el.btnPrev.disabled = this.currentStage === 0;
      const isLast = this.currentStage === STAGES.length - 1;
      this.el.btnNext.classList.toggle('hidden', isLast);
      this.el.btnFinish.classList.toggle('hidden', !isLast);

      const container = this.el.stageContainer;
      if (this.currentStage === 0) this.renderTrueFalse(container);
      else if (this.currentStage === 1) this.renderMatching(container);
      else if (this.currentStage === 2) this.renderMcq(container);
      else if (this.currentStage === 3) this.renderFillBlank(container);
      else if (this.currentStage === 4) this.renderDescriptive(container);

      window.AppUI.renderMath(container);

      if (this.currentStage === 1) {
        requestAnimationFrame(() => {
          const wrap = container.querySelector('#matching-board');
          drawMatchingSvgLines(wrap, this.exam.matching.stems, this.answers.matching);
        });
      }
    },

    // --- مرحله ۱: صحیح / غلط (۰.۵ نمره) ---
    renderTrueFalse(container) {
      const items = this.exam.trueFalse;
      container.innerHTML = `
        <div class="mb-5 pb-3 border-b border-paper-200 flex items-center justify-between">
          <div>
            <h3 class="text-base sm:text-lg font-extrabold text-ink-900">بخش اول: سوالات صحیح و غلط</h3>
            <p class="text-xs text-ink-500 mt-0.5">درستی یا نادرستی هر گزاره علمی را مشخص کنید (هر مورد ۰.۲۵ نمره).</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-bold bg-paper-100 text-pine-800 border border-paper-300">۰.۵ نمره</span>
        </div>
        <div class="space-y-4">
          ${items.map((q, i) => {
            const val = this.answers.trueFalse[q.id];
            return `
              <div class="p-4 sm:p-5 rounded-2xl bg-paper-50 border border-paper-300 space-y-3.5">
                <div class="text-sm sm:text-base font-semibold text-ink-900 leading-relaxed">
                  <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-pine-800 text-paper-50 text-xs font-bold ml-2">${i + 1}</span>
                  ${q.text}
                </div>
                <div class="flex items-center gap-3">
                  <button type="button" data-qid="${q.id}" data-val="true"
                    class="tf-btn flex-1 sm:flex-none sm:w-36 py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all ${val === true ? 'bg-pine-800 text-paper-50 border-pine-900' : 'bg-white text-ink-700 border-paper-300 hover:border-pine-800'}">
                    صحیح است
                  </button>
                  <button type="button" data-qid="${q.id}" data-val="false"
                    class="tf-btn flex-1 sm:flex-none sm:w-36 py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all ${val === false ? 'bg-terra-600 text-paper-50 border-terra-700' : 'bg-white text-ink-700 border-paper-300 hover:border-terra-600'}">
                    غلط است
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      container.querySelectorAll('.tf-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.answers.trueFalse[btn.dataset.qid] = btn.dataset.val === 'true';
          this.renderCurrentStage();
        });
      });
    },

    // --- مرحله ۲: جورچینی خط‌کشی واقعی با SVG (۱ نمره) ---
    renderMatching(container) {
      const m = this.exam.matching;
      const connectedOptToStemIdx = {};
      m.stems.forEach((s, idx) => {
        const k = this.answers.matching[s.id];
        if (k) connectedOptToStemIdx[k] = idx;
      });

      container.innerHTML = `
        <div class="mb-4 pb-3 border-b border-paper-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-base sm:text-lg font-extrabold text-ink-900">بخش دوم: جورچینی خط‌کشی</h3>
            <p class="text-xs text-ink-500 mt-0.5">${m.instruction}</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="btn-clear-matches" class="px-3 py-1 rounded-lg bg-terra-50 hover:bg-terra-100 text-terra-700 border border-terra-600/20 text-xs font-bold transition-all">
              پاک کردن خطوط
            </button>
            <span class="px-3 py-1 rounded-full text-xs font-bold bg-paper-100 text-pine-800 border border-paper-300">۱ نمره</span>
          </div>
        </div>

        <div class="mb-4 px-3.5 py-2.5 rounded-xl bg-paper-100 border border-paper-300 text-xs text-ink-700">
          <strong>راهنمای وصل کردن:</strong> ابتدا روی یکی از کارت‌های <strong>ستون راست</strong> کلیک کنید، سپس روی پاسخ متناظر آن در <strong>ستون چپ</strong> بزنید تا خط اتصال رسم شود. برای تغییر اتصال، مجدداً انتخاب کنید.
        </div>

        <!-- صفحه خط‌کشی دو ستونه با لایه SVG -->
        <div id="matching-board" class="relative grid grid-cols-2 gap-10 sm:gap-20 md:gap-28 items-center py-2 select-none">
          <svg class="match-svg-layer pointer-events-none absolute inset-0 w-full h-full z-10"></svg>

          <!-- ستون راست: پرسش‌ها -->
          <div class="space-y-3.5 relative z-20">
            <div class="text-xs font-extrabold text-pine-800 text-center pb-1">ستون پرسش‌ها</div>
            ${m.stems.map((stem, idx) => {
              const isSelected = this.selectedStemId === stem.id;
              const isConnected = !!this.answers.matching[stem.id];
              const color = MATCH_COLORS[idx % MATCH_COLORS.length];
              return `
                <button type="button" data-stem="${stem.id}"
                  class="match-node match-stem-btn w-full text-right p-3 sm:p-3.5 pl-6 rounded-xl border-2 bg-white hover:bg-paper-50 transition-all cursor-pointer ${isSelected ? 'is-selected' : ''}"
                  style="border-color: ${isSelected ? '#C85A32' : isConnected ? color : '#DBD4C6'}">
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 shrink-0 rounded-lg text-white text-xs font-extrabold flex items-center justify-center" style="background:${color}">
                      ${idx + 1}
                    </span>
                    <span class="text-xs sm:text-sm font-semibold text-ink-900 leading-snug">${stem.text}</span>
                  </div>
                  <span class="stem-anchor absolute left-[-8px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 bg-white"
                    data-stem="${stem.id}" style="border-color: ${isConnected || isSelected ? color : '#A8A29E'}"></span>
                </button>
              `;
            }).join('')}
          </div>

          <!-- ستون چپ: گزینه‌ها (همراه با یک گزینه اضافی) -->
          <div class="space-y-3 relative z-20">
            <div class="text-xs font-extrabold text-terra-700 text-center pb-1">ستون پاسخ‌ها (یک گزینه اضافی)</div>
            ${m.options.map((opt, idx) => {
              const linkedIdx = connectedOptToStemIdx[opt.key];
              const isLinked = typeof linkedIdx === 'number';
              const color = isLinked ? MATCH_COLORS[linkedIdx % MATCH_COLORS.length] : '#DBD4C6';
              return `
                <button type="button" data-opt="${opt.key}"
                  class="match-node match-opt-btn w-full text-right p-3 sm:p-3.5 pr-6 rounded-xl border-2 bg-white hover:bg-paper-50 transition-all cursor-pointer"
                  style="border-color: ${isLinked ? color : '#DBD4C6'}">
                  <span class="opt-anchor absolute right-[-8px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 bg-white"
                    data-opt="${opt.key}" style="border-color: ${isLinked ? color : '#A8A29E'}"></span>
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 shrink-0 rounded-lg bg-paper-200 text-ink-700 text-xs font-extrabold flex items-center justify-center">
                      ${PERSIAN_LETTERS[idx]}
                    </span>
                    <span class="text-xs sm:text-sm font-semibold text-ink-900 leading-snug">${opt.text}</span>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;

      container.querySelectorAll('.match-stem-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const sid = btn.dataset.stem;
          if (this.selectedStemId === sid) {
            // کلیک مجدد روی پرسش انتخاب‌شده، انتخاب را لغو می‌کند
            this.selectedStemId = null;
          } else {
            this.selectedStemId = sid;
          }
          this.renderCurrentStage();
        });
      });

      container.querySelectorAll('.match-opt-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const optKey = btn.dataset.opt;
          if (!this.selectedStemId) {
            // اگر گزینه‌ای قبلاً وصل بود و بدون انتخاب پرسش روی آن کلیک شد، اتصالش را پاک کن
            const existingStem = Object.keys(this.answers.matching).find(k => this.answers.matching[k] === optKey);
            if (existingStem) {
              delete this.answers.matching[existingStem];
              this.renderCurrentStage();
            } else {
              window.AppUI.showToast('ابتدا یکی از موارد ستون راست را انتخاب کنید.', 'info');
            }
            return;
          }

          // حفظ تناظر یک‌به‌یک: اگر این گزینه قبلاً به پرسش دیگری وصل بود، جدا شود
          Object.keys(this.answers.matching).forEach(sKey => {
            if (this.answers.matching[sKey] === optKey) {
              delete this.answers.matching[sKey];
            }
          });

          this.answers.matching[this.selectedStemId] = optKey;
          this.selectedStemId = null;
          this.renderCurrentStage();
        });
      });

      container.querySelector('#btn-clear-matches').addEventListener('click', () => {
        this.answers.matching = {};
        this.selectedStemId = null;
        this.renderCurrentStage();
      });
    },

    // --- مرحله ۳: چندگزینه‌ای (۱ نمره) ---
    renderMcq(container) {
      const items = this.exam.mcq;
      container.innerHTML = `
        <div class="mb-5 pb-3 border-b border-paper-200 flex items-center justify-between">
          <div>
            <h3 class="text-base sm:text-lg font-extrabold text-ink-900">بخش سوم: سوالات چندگزینه‌ای محاسباتی</h3>
            <p class="text-xs text-ink-500 mt-0.5">با دقت به اعداد اختصاصی برگه خود محاسبه کرده و گزینه صحیح را انتخاب کنید (هر مورد ۰.۵ نمره).</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-bold bg-paper-100 text-pine-800 border border-paper-300">۱ نمره</span>
        </div>

        <div class="space-y-5">
          ${items.map((q, i) => {
            const picked = this.answers.mcq[q.id];
            return `
              <div class="p-4 sm:p-5 rounded-2xl bg-paper-50 border border-paper-300 space-y-4">
                <div class="text-sm sm:text-base font-semibold text-ink-900 leading-relaxed">
                  <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-pine-800 text-paper-50 text-xs font-bold ml-2">${i + 1}</span>
                  ${q.text}
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  ${q.options.map((opt, oIdx) => {
                    const isSelected = picked === opt.id;
                    return `
                      <button type="button" data-qid="${q.id}" data-oid="${opt.id}"
                        class="mcq-opt-btn flex items-center gap-3 p-3.5 rounded-xl border text-right transition-all ${isSelected ? 'bg-pine-800 text-paper-50 border-pine-900 shadow-sm' : 'bg-white text-ink-900 border-paper-300 hover:border-pine-800'}">
                        <span class="w-6 h-6 rounded-full border flex items-center justify-center text-xs font-extrabold shrink-0 ${isSelected ? 'bg-paper-50 text-pine-900 border-paper-50' : 'bg-paper-100 text-ink-700 border-paper-300'}">
                          ${oIdx + 1}
                        </span>
                        <span class="text-sm font-bold">${opt.text}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      container.querySelectorAll('.mcq-opt-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.answers.mcq[btn.dataset.qid] = btn.dataset.oid;
          this.renderCurrentStage();
        });
      });
    },

    // --- مرحله ۴: جای خالی عددی (۱ نمره) ---
    renderFillBlank(container) {
      const items = this.exam.fillBlank;
      container.innerHTML = `
        <div class="mb-5 pb-3 border-b border-paper-200 flex items-center justify-between">
          <div>
            <h3 class="text-base sm:text-lg font-extrabold text-ink-900">بخش چهارم: سوالات جای خالی</h3>
            <p class="text-xs text-ink-500 mt-0.5">عدد نهایی را در کادر خالی وارد کنید (هر مورد ۰.۵ نمره).</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-bold bg-paper-100 text-pine-800 border border-paper-300">۱ نمره</span>
        </div>

        <div class="space-y-4">
          ${items.map((q, i) => {
            const val = this.answers.fillBlank[q.id] || '';
            return `
              <div class="p-4 sm:p-5 rounded-2xl bg-paper-50 border border-paper-300">
                <div class="text-sm sm:text-base font-semibold text-ink-900 leading-loose">
                  <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-pine-800 text-paper-50 text-xs font-bold ml-2">${i + 1}</span>
                  ${q.textBefore}
                  <input type="text" inputmode="decimal" data-qid="${q.id}" value="${escapeHtml(val)}" placeholder="عدد..." dir="ltr"
                    class="fb-input inline-block w-28 mx-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-pine-800/40 focus:border-pine-800 focus:outline-none text-center font-extrabold text-pine-900 text-sm" />
                  ${q.textAfter}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      container.querySelectorAll('.fb-input').forEach(inp => {
        inp.addEventListener('input', () => {
          this.answers.fillBlank[inp.dataset.qid] = inp.value;
          this.renderStepper();
        });
      });
    },

    // --- مرحله ۵: تشریحی با فرمول‌ساز خام شبیه Symbolab + بوم رسم شکل و بردار (۱.۵ نمره) ---
    renderDescriptive(container) {
      const desc = this.exam.descriptive;
      const formattedPrompt = desc.prompt.replace(/\n/g, '<br>');

      // فقط المان‌های ساختاری و ریاضی خام (بدون هیچ فرمول آماده‌ای)
      const structureKeys = [
        { display: '$\\frac{\\Box}{\\Box}$', latex: '\\frac{#@}{#?}', title: 'کسر' },
        { display: '$\\Box^2$', latex: '^{2}', title: 'توان ۲' },
        { display: '$\\Box^{\\Box}$', latex: '^{#?}', title: 'توان' },
        { display: '$\\Box_{\\Box}$', latex: '_{#?}', title: 'اندیس' },
        { display: '$\\sqrt{\\Box}$', latex: '\\sqrt{#@}', title: 'رادیکال' },
        { display: '$(\\Box)$', latex: '\\left(#@\\right)', title: 'پرانتز' },
        { display: '$+$', latex: '+', title: 'جمع' },
        { display: '$-$', latex: '-', title: 'تفریق' },
        { display: '$\\times$', latex: '\\times', title: 'ضرب' },
        { display: '$\\div$', latex: '\\div', title: 'تقسیم' },
        { display: '$=$', latex: '=', title: 'مساوی' },
        { display: '$\\Rightarrow$', latex: '\\Rightarrow', title: 'نتیجه' }
      ];

      const variableKeys = [
        { display: '$E$', latex: 'E' },
        { display: '$K$', latex: 'K' },
        { display: '$U$', latex: 'U' },
        { display: '$W$', latex: 'W' },
        { display: '$m$', latex: 'm' },
        { display: '$g$', latex: 'g' },
        { display: '$h$', latex: 'h' },
        { display: '$v$', latex: 'v' },
        { display: '$d$', latex: 'd' },
        { display: '$f$', latex: 'f' },
        { display: '$k$', latex: 'k' },
        { display: '$\\Delta$', latex: '\\Delta' }
      ];

      const unitKeys = [
        { display: 'J', latex: '\\text{ J}' },
        { display: 'm/s', latex: '\\text{ m/s}' },
        { display: 'm', latex: '\\text{ m}' },
        { display: 'kg', latex: '\\text{ kg}' },
        { display: 'N', latex: '\\text{ N}' }
      ];

      const lines = this.answers.descriptiveMathLines.length > 0 ? this.answers.descriptiveMathLines : [''];

      container.innerHTML = `
        <div class="mb-5 pb-3 border-b border-paper-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-[11px] font-bold text-terra-600">${desc.scenarioTitle}</span>
            <h3 class="text-base sm:text-lg font-extrabold text-ink-900">بخش پنجم: مسئله تشریحی و رسم شکل</h3>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-bold bg-terra-50 text-terra-700 border border-terra-600/25">۱.۵ نمره</span>
        </div>

        <!-- صورت مسئله -->
        <div class="p-4 sm:p-5 rounded-2xl bg-paper-100 border border-paper-300 text-sm sm:text-base font-semibold text-ink-900 leading-loose mb-5">
          ${formattedPrompt}
        </div>

        <!-- ۱. بوم رسم شکل و بردار -->
        <div class="p-4 sm:p-5 rounded-2xl bg-paper-50 border border-paper-300 space-y-3 mb-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="text-sm font-extrabold text-pine-800">الف) کادر رسم شکل و بردارها</h4>
              <p class="text-xs text-ink-500 mt-0.5">با ابزار «خط صاف» و «بردار» می‌توانید سطح شیب‌دار، مسیر و نیروهای وارد بر جسم را مرتب رسم کنید.</p>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" id="btn-draw-undo" class="px-3 py-1.5 rounded-lg bg-white hover:bg-paper-200 border border-paper-300 text-xs font-bold text-ink-700">بازگشت ↶</button>
              <button type="button" id="btn-draw-clear" class="px-3 py-1.5 rounded-lg bg-terra-50 hover:bg-terra-100 border border-terra-600/20 text-xs font-bold text-terra-700">پاک کردن بوم</button>
            </div>
          </div>

          <!-- نوار ابزار نقاشی -->
          <div class="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl bg-paper-100 border border-paper-200">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" class="draw-tool-btn ${DrawingPad.tool === 'arrow' ? 'active' : ''}" data-tool="arrow">↗ بردار (پیکان)</button>
              <button type="button" class="draw-tool-btn ${DrawingPad.tool === 'line' ? 'active' : ''}" data-tool="line">╱ خط صاف</button>
              <button type="button" class="draw-tool-btn ${DrawingPad.tool === 'pen' ? 'active' : ''}" data-tool="pen">✎ قلم آزاد</button>
              <button type="button" class="draw-tool-btn ${DrawingPad.tool === 'eraser' ? 'active' : ''}" data-tool="eraser">پاک‌کن</button>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-[11px] font-bold text-ink-500">رنگ:</span>
              <button type="button" class="draw-color-dot ${DrawingPad.color === '#1C1917' ? 'active' : ''}" data-color="#1C1917" style="background:#1C1917" title="مشکی"></button>
              <button type="button" class="draw-color-dot ${DrawingPad.color === '#1B4332' ? 'active' : ''}" data-color="#1B4332" style="background:#1B4332" title="سبز کاجی"></button>
              <button type="button" class="draw-color-dot ${DrawingPad.color === '#C85A32' ? 'active' : ''}" data-color="#C85A32" style="background:#C85A32" title="آجری"></button>
              <button type="button" class="draw-color-dot ${DrawingPad.color === '#0F766E' ? 'active' : ''}" data-color="#0F766E" style="background:#0F766E" title="سبزآبی"></button>
            </div>
          </div>

          <!-- بوم رسم -->
          <div class="w-full h-[230px] sm:h-[260px] rounded-xl overflow-hidden border border-paper-300 graph-paper-bg cursor-crosshair">
            <canvas id="desc-draw-canvas" class="w-full h-full block"></canvas>
          </div>
        </div>

        <!-- ۲. ویرایشگر ریاضی خام شبیه Symbolab -->
        <div class="p-4 sm:p-5 rounded-2xl bg-paper-50 border border-paper-300 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="text-sm font-extrabold text-pine-800">ب) ویرایشگر محاسبات و فرمول‌نویسی</h4>
              <p class="text-xs text-ink-500 mt-0.5">فرمول‌ها را خودتان با المان‌های ریاضی زیر یا کیبورد (<kbd class="px-1 rounded bg-paper-200 font-mono text-[11px]">/</kbd> برای کسر، <kbd class="px-1 rounded bg-paper-200 font-mono text-[11px]">^</kbd> برای توان و <kbd class="px-1 rounded bg-paper-200 font-mono text-[11px]">_</kbd> برای اندیس) بنویسید.</p>
            </div>
            <button type="button" id="btn-add-math-line" class="px-3.5 py-1.5 rounded-xl bg-pine-800 hover:bg-pine-700 text-paper-50 text-xs font-bold transition-all">
              + افزودن خط محاسبه
            </button>
          </div>

          <!-- صفحه‌کلید خام ساختارها، متغیرها و یکاها -->
          <div class="p-3 rounded-xl bg-paper-100 border border-paper-200 space-y-2.5">
            <div class="flex flex-wrap items-center gap-1.5" dir="ltr">
              ${structureKeys.map(k => `
                <button type="button" class="sym-key sym-insert-btn" data-latex="${k.latex}" title="${k.title || ''}">${k.display}</button>
              `).join('')}
            </div>
            <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-paper-200" dir="ltr">
              ${variableKeys.map(v => `
                <button type="button" class="sym-key sym-key-var sym-insert-btn" data-latex="${v.latex}">${v.display}</button>
              `).join('')}
              <span class="mx-1 text-paper-300">|</span>
              ${unitKeys.map(u => `
                <button type="button" class="sym-key sym-key-unit sym-insert-btn" data-latex="${u.latex}">${u.display}</button>
              `).join('')}
            </div>
          </div>

          <!-- ردیف‌های math-field -->
          <div id="math-lines-list" class="space-y-2.5">
            ${lines.map((_, idx) => `
              <div class="flex items-center gap-2">
                <span class="w-7 h-7 shrink-0 rounded-lg bg-paper-200 text-ink-700 flex items-center justify-center text-xs font-extrabold">${idx + 1}</span>
                <math-field class="physics-math-field flex-1" data-idx="${idx}"></math-field>
                ${lines.length > 1 ? `
                  <button type="button" class="btn-del-math-line w-8 h-8 shrink-0 rounded-lg bg-terra-50 hover:bg-terra-100 text-terra-700 border border-terra-600/20 text-xs font-bold" data-idx="${idx}" title="حذف خط">✕</button>
                ` : ''}
              </div>
            `).join('')}
          </div>

          <!-- توضیح متنی کوتاه فارسی -->
          <div class="pt-1">
            <label for="desc-text-note" class="block text-xs font-bold text-ink-700 mb-1.5">توضیح یا نتیجه‌گیری فارسی (در صورت نیاز):</label>
            <textarea id="desc-text-note" rows="2"
              placeholder="مثلاً: چون انرژی مکانیکی نهایی کمتر از اولیه است، مقاومت هوا وجود دارد..."
              class="w-full p-3 rounded-xl bg-white border border-paper-300 focus:border-pine-800 focus:outline-none text-xs sm:text-sm text-ink-900 leading-relaxed">${escapeHtml(this.answers.descriptiveText)}</textarea>
          </div>
        </div>
      `;

      // راه‌اندازی بوم نقاشی
      const drawCanvas = container.querySelector('#desc-draw-canvas');
      requestAnimationFrame(() => {
        DrawingPad.mount(drawCanvas, () => this.renderStepper());
      });

      container.querySelectorAll('.draw-tool-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          DrawingPad.tool = btn.dataset.tool;
          container.querySelectorAll('.draw-tool-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      container.querySelectorAll('.draw-color-dot').forEach(dot => {
        dot.addEventListener('click', () => {
          DrawingPad.color = dot.dataset.color;
          if (DrawingPad.tool === 'eraser') {
            DrawingPad.tool = 'arrow';
            container.querySelectorAll('.draw-tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === 'arrow'));
          }
          container.querySelectorAll('.draw-color-dot').forEach(d => d.classList.toggle('active', d === dot));
        });
      });

      container.querySelector('#btn-draw-undo').addEventListener('click', () => DrawingPad.undo());
      container.querySelector('#btn-draw-clear').addEventListener('click', () => DrawingPad.clear());

      // راه‌اندازی math-field ها
      const mathFields = container.querySelectorAll('math-field.physics-math-field');
      mathFields.forEach((mf, idx) => {
        mf.value = lines[idx] || '';
        mf.addEventListener('focus', () => {
          this.activeMathIndex = idx;
        });
        mf.addEventListener('input', () => {
          this.answers.descriptiveMathLines[idx] = mf.value;
          this.renderStepper();
        });
      });

      // درج المان‌های خام ریاضی بدون از دست رفتن فوکوس
      container.querySelectorAll('.sym-insert-btn').forEach(btn => {
        btn.addEventListener('mousedown', (e) => e.preventDefault());
        btn.addEventListener('click', () => {
          const allFields = container.querySelectorAll('math-field.physics-math-field');
          const target = allFields[this.activeMathIndex] || allFields[0];
          if (!target) return;
          const latex = btn.dataset.latex;
          if (typeof target.insert === 'function') {
            target.insert(latex, { focus: true });
          } else {
            target.value = (target.value || '') + latex;
          }
          this.answers.descriptiveMathLines[this.activeMathIndex] = target.value;
          this.renderStepper();
        });
      });

      container.querySelector('#btn-add-math-line').addEventListener('click', () => {
        this.syncDescriptiveState();
        this.answers.descriptiveMathLines.push('');
        this.activeMathIndex = this.answers.descriptiveMathLines.length - 1;
        this.renderCurrentStage();
        setTimeout(() => {
          const allFields = container.querySelectorAll('math-field.physics-math-field');
          if (allFields[this.activeMathIndex]) allFields[this.activeMathIndex].focus();
        }, 50);
      });

      container.querySelectorAll('.btn-del-math-line').forEach(btn => {
        btn.addEventListener('click', () => {
          this.syncDescriptiveState();
          const idx = Number(btn.dataset.idx);
          this.answers.descriptiveMathLines.splice(idx, 1);
          if (this.answers.descriptiveMathLines.length === 0) {
            this.answers.descriptiveMathLines.push('');
          }
          this.activeMathIndex = Math.max(0, idx - 1);
          this.renderCurrentStage();
        });
      });

      container.querySelector('#desc-text-note').addEventListener('input', (e) => {
        this.answers.descriptiveText = e.target.value;
        this.renderStepper();
      });
    },

    // --- تصحیح خودکار ۴ بخش عینی (از ۳.۵ نمره) ---
    computeGrades() {
      this.syncDescriptiveState();
      const ex = this.exam;
      const sc = window.ExamData.CONFIG.SCORING;
      let autoScore = 0;

      const tfResults = ex.trueFalse.map(q => {
        const userAns = this.answers.trueFalse[q.id];
        const isCorrect = userAns === q.answer;
        if (isCorrect) autoScore += sc.trueFalsePerItem;
        return {
          text: q.text,
          userAnswer: typeof userAns === 'boolean' ? (userAns ? 'صحیح' : 'غلط') : 'بی‌پاسخ',
          correctAnswer: q.answer ? 'صحیح' : 'غلط',
          isCorrect,
          points: isCorrect ? sc.trueFalsePerItem : 0,
          maxPoints: sc.trueFalsePerItem,
          explanation: q.explanation
        };
      });

      const matchResults = ex.matching.stems.map(stem => {
        const pickedKey = this.answers.matching[stem.id];
        const isCorrect = pickedKey === stem.correctKey;
        if (isCorrect) autoScore += sc.matchingPerItem;
        const pickedOpt = ex.matching.options.find(o => o.key === pickedKey);
        const correctOpt = ex.matching.options.find(o => o.key === stem.correctKey);
        return {
          text: stem.text,
          userAnswer: pickedOpt ? pickedOpt.text : 'بی‌پاسخ',
          correctAnswer: correctOpt ? correctOpt.text : '',
          isCorrect,
          points: isCorrect ? sc.matchingPerItem : 0,
          maxPoints: sc.matchingPerItem
        };
      });

      const mcqResults = ex.mcq.map(q => {
        const pickedId = this.answers.mcq[q.id];
        const isCorrect = pickedId === q.correctId;
        if (isCorrect) autoScore += sc.mcqPerItem;
        const pickedOpt = q.options.find(o => o.id === pickedId);
        return {
          text: q.text,
          userAnswer: pickedOpt ? pickedOpt.text : 'بی‌پاسخ',
          correctAnswer: q.correctText,
          isCorrect,
          points: isCorrect ? sc.mcqPerItem : 0,
          maxPoints: sc.mcqPerItem,
          explanation: q.explanation
        };
      });

      const fbResults = ex.fillBlank.map(q => {
        const raw = (this.answers.fillBlank[q.id] || '').trim();
        const normalized = window.AppUI.toEnglishDigits(raw).replace(/,/g, '.');
        const num = parseFloat(normalized);
        const isCorrect = raw !== '' && !isNaN(num) && Math.abs(num - q.answer) < 0.01;
        if (isCorrect) autoScore += sc.fillBlankPerItem;
        return {
          text: `${q.textBefore} [ ___ ] ${q.textAfter}`,
          userAnswer: raw !== '' ? `${raw} ${q.unit}` : 'بی‌پاسخ',
          correctAnswer: `${q.answer} ${q.unit}`,
          isCorrect,
          points: isCorrect ? sc.fillBlankPerItem : 0,
          maxPoints: sc.fillBlankPerItem,
          explanation: q.explanation
        };
      });

      autoScore = Math.round(autoScore * 100) / 100;
      const maxAutoScore = 3.5;

      return {
        autoScore,
        maxAutoScore,
        maxDescriptive: sc.descriptiveMax,
        tfResults,
        matchResults,
        mcqResults,
        fbResults
      };
    },

    // --- پایان آزمون: گام اول نمایش برگه رسمی A4 برای گرفتن PDF ---
    finishExam(forceByTimer = false) {
      if (this.currentStage === 4) this.syncDescriptiveState();

      if (!forceByTimer) {
        const unanswered = STAGES.filter((_, idx) => !this.isStageAnswered(idx)).length;
        const msg = unanswered > 0
          ? `هنوز ${unanswered} مرحله را کامل پاسخ نداده‌اید. آیا می‌خواهید آزمون را پایان داده و برگه امتحانی را صادر کنید؟`
          : 'آیا از پایان آزمون و صدور برگه امتحانی رسمی (PDF) مطمئن هستید؟';
        if (!window.confirm(msg)) return;
      }

      this.stopTimer();
      this.submittedAt = new Date().toLocaleString('fa-IR');
      this.gradedResult = this.computeGrades();
      this.renderOfficialExamSheet();
      this.openSheetScreen();
    },

    openSheetScreen() {
      this.el.activeScreen.classList.add('hidden');
      this.el.feedbackScreen.classList.add('hidden');
      this.el.sheetScreen.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      requestAnimationFrame(() => this.redrawSheetMatchingLines());
    },

    redrawSheetMatchingLines() {
      const wrap = this.el.paperSheet.querySelector('#sheet-matching-board');
      if (wrap && this.exam) {
        drawMatchingSvgLines(wrap, this.exam.matching.stems, this.answers.matching);
      }
    },

    // ساخت برگه امتحانی رسمی A4 (بدون لو دادن کلید، مناسب تحویل PDF به معلم)
    renderOfficialExamSheet() {
      const ex = this.exam;
      const st = this.student;
      const cleanMathLines = this.answers.descriptiveMathLines.map(l => l.trim()).filter(Boolean);

      // نقشه حروف گزینه‌های جورچینی برای نمایش برچسب کمکی کنار خط اتصال
      const optLetterByKey = {};
      ex.matching.options.forEach((o, i) => {
        optLetterByKey[o.key] = PERSIAN_LETTERS[i];
      });

      this.el.paperSheet.innerHTML = `
        <!-- سربرگ رسمی برگه امتحانی -->
        <div class="border-2 border-ink-900 rounded-xl p-4 mb-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-ink-900/20 pb-3 mb-3">
            <div>
              <div class="text-xs font-bold text-ink-500">آزمون ساختاریافته فیزیک پایه دهم — فصل سوم</div>
              <h2 class="text-lg sm:text-xl font-extrabold text-ink-900 mt-0.5">برگه پاسخ‌نامه مبحث پایستگی انرژی مکانیکی</h2>
            </div>
            <div class="border-2 border-ink-900 rounded-lg px-4 py-2 text-center min-w-[120px]">
              <div class="text-[11px] font-bold text-ink-500">نمره نهایی (از ۵)</div>
              <div class="text-base font-extrabold text-ink-900 mt-1">........ / ۵</div>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div><span class="text-ink-500">نام و نام خانوادگی:</span> <strong class="text-ink-900">${escapeHtml(st.name)}</strong></div>
            <div><span class="text-ink-500">کد ملی:</span> <strong class="font-mono text-ink-900" dir="ltr">${escapeHtml(st.nationalId)}</strong></div>
            <div><span class="text-ink-500">شماره تماس:</span> <strong class="font-mono text-ink-900" dir="ltr">${escapeHtml(st.phone)}</strong></div>
            <div><span class="text-ink-500">کد برگه / تاریخ:</span> <strong class="text-ink-900">${this.examCode} — ${this.submittedAt}</strong></div>
          </div>
        </div>

        <!-- بخش ۱: صحیح و غلط -->
        <div class="print-block mb-6">
          <div class="flex items-center justify-between border-b-2 border-pine-800 pb-1.5 mb-3">
            <h3 class="text-sm font-extrabold text-pine-900">۱. سوالات صحیح و غلط</h3>
            <span class="text-xs font-bold text-ink-500">۰.۵ نمره</span>
          </div>
          <div class="space-y-2.5 text-xs sm:text-sm">
            ${ex.trueFalse.map((q, i) => {
              const val = this.answers.trueFalse[q.id];
              return `
                <div class="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-paper-50 border border-paper-300">
                  <div class="leading-relaxed"><strong>${i + 1})</strong> ${q.text}</div>
                  <div class="shrink-0 flex items-center gap-2 text-xs font-bold">
                    <span class="px-2 py-0.5 rounded border ${val === true ? 'bg-pine-800 text-white border-pine-900' : 'bg-white text-ink-400 border-paper-300'}">صحیح</span>
                    <span class="px-2 py-0.5 rounded border ${val === false ? 'bg-terra-600 text-white border-terra-700' : 'bg-white text-ink-400 border-paper-300'}">غلط</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- بخش ۲: جورچینی خط‌کشی -->
        <div class="print-block mb-6">
          <div class="flex items-center justify-between border-b-2 border-pine-800 pb-1.5 mb-3">
            <h3 class="text-sm font-extrabold text-pine-900">۲. سوال جورچینی</h3>
            <span class="text-xs font-bold text-ink-500">۱ نمره</span>
          </div>

          <div id="sheet-matching-board" class="relative grid grid-cols-2 gap-14 sm:gap-20 items-center py-2">
            <svg class="match-svg-layer pointer-events-none absolute inset-0 w-full h-full z-10"></svg>

            <div class="space-y-2.5 relative z-20">
              ${ex.matching.stems.map((stem, idx) => {
                const optKey = this.answers.matching[stem.id];
                const letter = optKey ? optLetterByKey[optKey] : '—';
                const color = MATCH_COLORS[idx % MATCH_COLORS.length];
                return `
                  <div class="relative p-2.5 pl-5 rounded-lg border bg-paper-50 text-xs flex items-center justify-between gap-2" style="border-color:${optKey ? color : '#DBD4C6'}">
                    <div><strong>${idx + 1})</strong> ${stem.text}</div>
                    <span class="shrink-0 px-1.5 py-0.5 rounded bg-white border border-paper-300 text-[10px] font-extrabold text-ink-700">← ${letter}</span>
                    <span class="stem-anchor absolute left-[-6px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 bg-white" data-stem="${stem.id}" style="border-color:${optKey ? color : '#A8A29E'}"></span>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="space-y-2 relative z-20">
              ${ex.matching.options.map((opt, idx) => `
                <div class="relative p-2.5 pr-5 rounded-lg border border-paper-300 bg-white text-xs">
                  <span class="opt-anchor absolute right-[-6px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-ink-400 bg-white" data-opt="${opt.key}"></span>
                  <strong>${PERSIAN_LETTERS[idx]})</strong> ${opt.text}
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- بخش ۳: چندگزینه‌ای -->
        <div class="print-block mb-6">
          <div class="flex items-center justify-between border-b-2 border-pine-800 pb-1.5 mb-3">
            <h3 class="text-sm font-extrabold text-pine-900">۳. سوالات چندگزینه‌ای</h3>
            <span class="text-xs font-bold text-ink-500">۱ نمره</span>
          </div>
          <div class="space-y-3.5 text-xs sm:text-sm">
            ${ex.mcq.map((q, i) => {
              const picked = this.answers.mcq[q.id];
              return `
                <div class="p-3 rounded-lg bg-paper-50 border border-paper-300 space-y-2">
                  <div class="leading-relaxed"><strong>${i + 1})</strong> ${q.text}</div>
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    ${q.options.map((opt, oIdx) => {
                      const chosen = picked === opt.id;
                      return `
                        <div class="px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 ${chosen ? 'bg-pine-800 text-white border-pine-900 font-bold' : 'bg-white text-ink-700 border-paper-300'}">
                          <span>${oIdx + 1})</span>
                          <span>${opt.text}</span>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- بخش ۴: جای خالی -->
        <div class="print-block mb-6">
          <div class="flex items-center justify-between border-b-2 border-pine-800 pb-1.5 mb-3">
            <h3 class="text-sm font-extrabold text-pine-900">۴. سوالات جای خالی</h3>
            <span class="text-xs font-bold text-ink-500">۱ نمره</span>
          </div>
          <div class="space-y-2.5 text-xs sm:text-sm">
            ${ex.fillBlank.map((q, i) => {
              const val = (this.answers.fillBlank[q.id] || '').trim();
              return `
                <div class="p-3 rounded-lg bg-paper-50 border border-paper-300 leading-loose">
                  <strong>${i + 1})</strong> ${q.textBefore}
                  <span class="inline-block min-w-[64px] text-center mx-1 px-2.5 py-0.5 rounded border-b-2 border-pine-800 bg-white font-extrabold text-pine-900" dir="ltr">
                    ${val ? escapeHtml(val) : '........'}
                  </span>
                  ${q.textAfter}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- بخش ۵: تشریحی + شکل رسم‌شده + فرمول‌ها -->
        <div class="print-block">
          <div class="flex items-center justify-between border-b-2 border-terra-600 pb-1.5 mb-3">
            <h3 class="text-sm font-extrabold text-terra-700">۵. سوال تشریحی و رسم شکل (${ex.descriptive.scenarioTitle})</h3>
            <span class="text-xs font-bold text-ink-500">۱.۵ نمره</span>
          </div>

          <div class="p-3 rounded-lg bg-paper-100 border border-paper-300 text-xs sm:text-sm leading-loose mb-3">
            ${ex.descriptive.prompt.replace(/\n/g, '<br>')}
          </div>

          <div class="p-4 rounded-xl border border-ink-900/20 bg-white space-y-4">
            <!-- شکل نقاشی‌شده دانش‌آموز -->
            <div>
              <div class="text-xs font-extrabold text-pine-800 mb-1.5">شکل و بردارهای رسم‌شده توسط دانش‌آموز:</div>
              ${this.answers.drawingDataUrl
                ? `<div class="rounded-lg border border-paper-300 overflow-hidden bg-paper-50 p-1.5 text-center"><img src="${this.answers.drawingDataUrl}" alt="شکل رسم‌شده" class="max-h-56 mx-auto object-contain" /></div>`
                : `<div class="p-3 rounded-lg border border-dashed border-paper-300 text-xs text-ink-400 text-center">شکلی رسم نشده است.</div>`
              }
            </div>

            <!-- مراحل محاسباتی -->
            <div>
              <div class="text-xs font-extrabold text-pine-800 mb-1.5">مراحل حل و محاسبات:</div>
              ${cleanMathLines.length > 0
                ? `<div class="space-y-1.5">${cleanMathLines.map((line, i) => `
                    <div class="px-3 py-2 rounded-lg bg-paper-50 border border-paper-200 flex items-center justify-between gap-2">
                      <span class="text-[11px] font-bold text-ink-400">(${i + 1})</span>
                      <div dir="ltr" class="flex-1 text-left">$$${line}$$</div>
                    </div>
                  `).join('')}</div>`
                : `<div class="p-3 rounded-lg border border-dashed border-paper-300 text-xs text-ink-400 text-center">فرمولی ثبت نشده است.</div>`
              }
            </div>

            ${this.answers.descriptiveText.trim() ? `
              <div>
                <div class="text-xs font-extrabold text-pine-800 mb-1">توضیح و نتیجه‌گیری دانش‌آموز:</div>
                <div class="p-3 rounded-lg bg-paper-50 border border-paper-200 text-xs sm:text-sm text-ink-900 leading-relaxed">
                  ${escapeHtml(this.answers.descriptiveText).replace(/\n/g, '<br>')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;

      window.AppUI.renderMath(this.el.paperSheet);
    },

    // --- گام دوم پس از PDF: نمایش نتیجه تصحیح خودکار، بازخورد و روبریک تعاملی ---
    openFeedbackScreen() {
      const g = this.gradedResult;
      const ex = this.exam;
      const cleanMathLines = this.answers.descriptiveMathLines.map(l => l.trim()).filter(Boolean);

      this.el.sheetScreen.classList.add('hidden');
      this.el.feedbackScreen.classList.remove('hidden');
      this.el.fbAutoScore.textContent = `${formatFaNum(g.autoScore)} / ${g.maxAutoScore}`;

      const renderSection = (title, items) => `
        <div class="paper-card rounded-2xl p-5 space-y-3">
          <h3 class="text-sm font-extrabold text-ink-900 border-b border-paper-200 pb-2">${title}</h3>
          ${items.map((it, idx) => `
            <div class="p-3.5 rounded-xl border ${it.isCorrect ? 'bg-pine-50/60 border-pine-800/20' : 'bg-terra-50/60 border-terra-600/25'} space-y-1.5">
              <div class="flex items-start justify-between gap-2">
                <div class="text-xs sm:text-sm font-semibold text-ink-900">${idx + 1}. ${it.text}</div>
                <span class="shrink-0 text-[11px] font-extrabold px-2 py-0.5 rounded-md ${it.isCorrect ? 'bg-pine-800 text-paper-50' : 'bg-terra-600 text-paper-50'}" dir="ltr">
                  ${it.points} / ${it.maxPoints}
                </span>
              </div>
              <div class="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                <span class="text-ink-700">پاسخ شما: <strong class="${it.isCorrect ? 'text-pine-800' : 'text-terra-700'}">${it.userAnswer}</strong></span>
                ${!it.isCorrect ? `<span class="text-ink-700">پاسخ درست: <strong class="text-pine-800">${it.correctAnswer}</strong></span>` : ''}
              </div>
              ${it.explanation ? `<div class="text-xs text-ink-500 pt-1 leading-relaxed">${it.explanation}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `;

      const desc = ex.descriptive;
      const rubricCard = `
        <div class="paper-card rounded-2xl p-5 space-y-4 border-r-4 border-r-terra-600">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-paper-200 pb-2.5">
            <div>
              <span class="text-[11px] font-bold text-terra-600">${desc.scenarioTitle}</span>
              <h3 class="text-sm sm:text-base font-extrabold text-ink-900">۵. خودارزیابی بخش تشریحی با کلید و روبریک (۱.۵ نمره)</h3>
            </div>
            <div id="self-est-total-badge" class="px-3 py-1 rounded-full bg-pine-50 text-pine-800 border border-pine-800/20 text-xs font-extrabold">
              برآورد نمره کل: ${g.autoScore} از ۵
            </div>
          </div>

          <div class="p-3.5 rounded-xl bg-paper-100 text-xs sm:text-sm text-ink-900 leading-loose">
            ${desc.prompt.replace(/\n/g, '<br>')}
          </div>

          <!-- پاسخ ثبت‌شده دانش‌آموز -->
          <div class="p-4 rounded-xl bg-white border border-paper-300 space-y-3">
            <div class="text-xs font-extrabold text-pine-800">پاسخ و شکل ثبت‌شده شما:</div>
            ${this.answers.drawingDataUrl ? `<img src="${this.answers.drawingDataUrl}" class="max-h-48 rounded-lg border border-paper-200" alt="شکل شما" />` : ''}
            ${cleanMathLines.length > 0 ? cleanMathLines.map(l => `<div dir="ltr" class="p-2 rounded-lg bg-paper-50 border border-paper-200 text-left">$$${l}$$</div>`).join('') : ''}
            ${this.answers.descriptiveText.trim() ? `<div class="text-xs sm:text-sm text-ink-900 leading-relaxed">${escapeHtml(this.answers.descriptiveText).replace(/\n/g, '<br>')}</div>` : ''}
            ${(!this.answers.drawingDataUrl && cleanMathLines.length === 0 && !this.answers.descriptiveText.trim()) ? '<div class="text-xs text-ink-400">پاسخی ثبت نشده بود.</div>' : ''}
          </div>

          <!-- پاسخ‌نامه استاندارد -->
          <div class="p-4 rounded-xl bg-pine-50/70 border border-pine-800/20 space-y-2">
            <div class="text-xs font-extrabold text-pine-800">پاسخ‌نامه تشریحی استاندارد:</div>
            <div class="text-xs sm:text-sm text-ink-900 leading-loose">${desc.modelAnswer.replace(/\n/g, '<br>')}</div>
          </div>

          <!-- چک‌لیست تعاملی روبریک -->
          <div class="space-y-2">
            <div class="text-xs font-extrabold text-ink-700">جدول روبریک (هر معیاری را که درست انجام داده‌اید تیک بزنید تا برآورد نمره کل شما از ۵ محاسبه شود):</div>
            ${desc.rubric.map((r, idx) => `
              <label class="flex items-center justify-between gap-3 p-3 rounded-xl bg-paper-50 hover:bg-paper-100 border border-paper-300 cursor-pointer text-xs transition-colors">
                <div class="flex items-center gap-2.5">
                  <input type="checkbox" class="rubric-check w-4 h-4 accent-pine-800 rounded" data-idx="${idx}" data-pts="${r.points}" ${this.selfRubricChecks[idx] ? 'checked' : ''} />
                  <span class="text-ink-900 font-medium leading-relaxed">${r.step}</span>
                </div>
                <span class="shrink-0 font-extrabold text-terra-700">${r.points} نمره</span>
              </label>
            `).join('')}
          </div>
        </div>
      `;

      this.el.fbReviewContainer.innerHTML =
        renderSection('۱. صحیح و غلط (۰.۵ نمره)', g.tfResults) +
        renderSection('۲. جورچینی خط‌کشی (۱ نمره)', g.matchResults) +
        renderSection('۳. چندگزینه‌ای (۱ نمره)', g.mcqResults) +
        renderSection('۴. جای خالی (۱ نمره)', g.fbResults) +
        rubricCard;

      const updateSelfTotal = () => {
        let descEst = 0;
        this.el.fbReviewContainer.querySelectorAll('.rubric-check').forEach(chk => {
          this.selfRubricChecks[chk.dataset.idx] = chk.checked;
          if (chk.checked) descEst += parseFloat(chk.dataset.pts);
        });
        const estTotal = Math.round((g.autoScore + descEst) * 100) / 100;
        const badge = this.el.fbReviewContainer.querySelector('#self-est-total-badge');
        if (badge) badge.textContent = `برآورد نمره کل: ${estTotal} از ۵`;
      };

      this.el.fbReviewContainer.querySelectorAll('.rubric-check').forEach(chk => {
        chk.addEventListener('change', updateSelfTotal);
      });
      updateSelfTotal();

      window.AppUI.renderMath(this.el.feedbackScreen);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    resetToStart() {
      this.stopTimer();
      this.el.sheetScreen.classList.add('hidden');
      this.el.feedbackScreen.classList.add('hidden');
      this.el.activeScreen.classList.add('hidden');
      this.el.startScreen.classList.remove('hidden');
      this.el.authForm.reset();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  window.addEventListener('DOMContentLoaded', () => ExamEngine.init());
})();