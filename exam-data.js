// ==========================================
// بانک سوالات هم‌تراز و تولید اعداد اختصاصی
// مبحث: پایستگی و اتلاف انرژی مکانیکی (فصل ۳ فیزیک دهم)
// بارم کل: ۵ نمره (۰.۵ + ۱ + ۱ + ۱ + ۱.۵)
// ==========================================

(function () {
  const EXAM_CONFIG = {
    DURATION_SECONDS: 720, // ۱۲ دقیقه
    SCORING: {
      trueFalsePerItem: 0.25, // ۲ × ۰.۲۵ = ۰.۵ نمره
      matchingPerItem: 0.25,  // ۴ × ۰.۲۵ = ۱ نمره
      mcqPerItem: 0.5,        // ۲ × ۰.۵ = ۱ نمره
      fillBlankPerItem: 0.5,  // ۲ × ۰.۵ = ۱ نمره
      descriptiveMax: 1.5     // ۱ سوال چندبخشی + رسم شکل = ۱.۵ نمره
    }
  };

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ---------------------------------------------------------
  // ۱. صحیح / غلط (انتخاب ۲ سوال هم‌تراز از ۶ گزاره — ۰.۵ نمره)
  // ---------------------------------------------------------
  const TRUE_FALSE_BANK = [
    {
      id: 'tf1',
      text: 'در نبود اصطکاک و مقاومت هوا، تندی جسمی که از بالای سطح شیب‌دار رها می‌شود در پایین سطح به جرم جسم بستگی ندارد.',
      answer: true,
      explanation: 'صحیح است؛ از تساوی $mgh = \\frac{1}{2}mv^2$ جرم $m$ از دو طرف ساده می‌شود و داریم $v = \\sqrt{2gh}$.'
    },
    {
      id: 'tf2',
      text: 'اگر هنگام لغزش جسم روی سطح شیب‌دار اصطکاک وجود داشته باشد، انرژی مکانیکی جسم در طول مسیر ثابت می‌ماند.',
      answer: false,
      explanation: 'غلط است؛ نیروی اصطکاک ناپایستار است و بخشی از انرژی مکانیکی را به انرژی درونی تبدیل می‌کند ($E_2 < E_1$).'
    },
    {
      id: 'tf3',
      text: 'در سقوط آزاد یک جسم بدون مقاومت هوا، کاهش انرژی پتانسیل گرانشی دقیقاً برابر با افزایش انرژی جنبشی است.',
      answer: true,
      explanation: 'صحیح است؛ طبق پایستگی انرژی مکانیکی $\\Delta K + \\Delta U = 0$ است، پس $\\Delta K = -\\Delta U$.'
    },
    {
      id: 'tf4',
      text: 'اگر دو جسم از یک ارتفاع یکسان روی دو سطح شیب‌دار بدون اصطکاک با زاویه‌های متفاوت رها شوند، جسمی که شیب تندتری دارد با تندی بیشتری به زمین می‌رسد.',
      answer: false,
      explanation: 'غلط است؛ در نبود اصطکاک، تندی پایین سطح تنها به ارتفاع اولیه بستگی دارد ($v = \\sqrt{2gh}$) و مستقل از زاویه شیب است.'
    },
    {
      id: 'tf5',
      text: 'کار نیروی وزن در جابه‌جایی بین دو نقطه به شکل مسیر حرکت بستگی ندارد و تنها به اختلاف ارتفاع آن‌ها وابسته است.',
      answer: true,
      explanation: 'صحیح است؛ نیروی وزن پایستار است و همواره $W_g = -\\Delta U = mg(h_1 - h_2)$ می‌باشد.'
    },
    {
      id: 'tf6',
      text: 'کار نیروی اصطکاک جنبشی هنگام سر خوردن جسم به سمت پایین سطح شیب‌دار، مقداری مثبت است.',
      answer: false,
      explanation: 'غلط است؛ جهت اصطکاک جنبشی همواره خلاف جهت حرکت است ($\\theta = 180^\\circ$)، پس کار آن منفی است ($W_f = -f_k d$).'
    }
  ];

  // ---------------------------------------------------------
  // ۲. جورچینی خط‌کشی (۲ مجموعه هم‌تراز: ۴ پرسش + ۵ گزینه — ۱ نمره)
  // ---------------------------------------------------------
  const MATCHING_SETS = [
    {
      id: 'match-a',
      instruction: 'هر عبارت در ستون راست را با کشیدن خط به رابطه یا نتیجه صحیح آن در ستون چپ وصل کنید (یک گزینه اضافی است):',
      stems: [
        { id: 'm1', text: 'تعریف انرژی مکانیکی در هر نقطه', correctKey: 'opt1' },
        { id: 'm2', text: 'پایستگی انرژی در نبود اصطکاک', correctKey: 'opt2' },
        { id: 'm3', text: 'تغییر انرژی مکانیکی در حضور اصطکاک', correctKey: 'opt3' },
        { id: 'm4', text: 'رابطه کار نیروی وزن و تغییر پتانسیل', correctKey: 'opt4' }
      ],
      options: [
        { key: 'opt1', text: '$E = K + U$' },
        { key: 'opt2', text: '$K_1 + U_1 = K_2 + U_2$' },
        { key: 'opt3', text: '$E_2 - E_1 = -f_k d$' },
        { key: 'opt4', text: '$W_g = -\\Delta U$' },
        { key: 'opt5', text: '$E_2 - E_1 = +f_k d$' } // گزینه انحرافی
      ]
    },
    {
      id: 'match-b',
      instruction: 'هر موقعیت فیزیکی در ستون راست را با کشیدن خط به تحلیل درست آن در ستون چپ وصل کنید (یک گزینه اضافی است):',
      stems: [
        { id: 'm1', text: 'نقطه اوج در پرتاب قائم رو به بالا', correctKey: 'opt1' },
        { id: 'm2', text: 'سقوط جسم در نبود مقاومت هوا', correctKey: 'opt2' },
        { id: 'm3', text: 'لغزش جسم روی سطح شیب‌دار زبر', correctKey: 'opt3' },
        { id: 'm4', text: 'رسیدن جسم به مبدأ پتانسیل ($h = 0$)', correctKey: 'opt4' }
      ],
      options: [
        { key: 'opt1', text: 'انرژی جنبشی صفر و پتانسیل بیشینه است' },
        { key: 'opt2', text: 'انرژی مکانیکی کل ثابت می‌ماند ($\\Delta E = 0$)' },
        { key: 'opt3', text: 'بخشی از انرژی مکانیکی به انرژی درونی تبدیل می‌شود' },
        { key: 'opt4', text: 'انرژی پتانسیل گرانشی صفر است ($U = 0$)' },
        { key: 'opt5', text: 'انرژی مکانیکی در طول مسیر افزایش می‌یابد' } // گزینه انحرافی
      ]
    }
  ];

  // ---------------------------------------------------------
  // ۳. چندگزینه‌ای محاسباتی (۲ سوال با اعداد اختصاصی — ۱ نمره)
  // ---------------------------------------------------------
  function buildMcq1() {
    const presets = [
      { m: 2, h1: 10, h2: 3 },
      { m: 3, h1: 12, h2: 4 },
      { m: 4, h1: 9, h2: 3 },
      { m: 2, h1: 14, h2: 5 },
      { m: 5, h1: 8, h2: 2 }
    ];
    const { m, h1, h2 } = pickRandom(presets);
    const correctVal = m * 10 * (h1 - h2);
    const distU2 = m * 10 * h2;
    const distE1 = m * 10 * h1;
    const distSum = m * 10 * (h1 + h2);

    const rawOptions = shuffle([
      { text: `$${correctVal}\\text{ J}$`, isCorrect: true },
      { text: `$${distU2}\\text{ J}$`, isCorrect: false },
      { text: `$${distE1}\\text{ J}$`, isCorrect: false },
      { text: `$${distSum}\\text{ J}$`, isCorrect: false }
    ]);

    return {
      id: 'mcq1',
      text: `گلوله‌ای به جرم $${m}\\text{ kg}$ از ارتفاع $${h1}\\text{ m}$ بالای سطح زمین از حال سکون رها می‌شود. با صرف‌نظر از مقاومت هوا، انرژی جنبشی گلوله هنگام عبور از ارتفاع $${h2}\\text{ m}$ از سطح زمین چند ژول است؟ ($g = 10\\text{ m/s}^2$)`,
      options: rawOptions.map((o, idx) => ({ id: `o${idx}`, text: o.text })),
      correctId: `o${rawOptions.findIndex(o => o.isCorrect)}`,
      correctText: `$${correctVal}\\text{ J}$`,
      explanation: `از پایستگی انرژی مکانیکی داریم $K_1 + U_1 = K_2 + U_2$. چون $K_1 = 0$ است، پس $K_2 = mg(h_1 - h_2) = ${m} \\times 10 \\times (${h1} - ${h2}) = ${correctVal}\\text{ J}$.`
    };
  }

  function buildMcq2() {
    const presets = [
      { m: 2, h: 5, d: 10, fk: 3 },
      { m: 3, h: 6, d: 10, fk: 4 },
      { m: 4, h: 5, d: 8, fk: 5 },
      { m: 2, h: 8, d: 10, fk: 6 },
      { m: 5, h: 4, d: 10, fk: 7 }
    ];
    const { m, h, d, fk } = pickRandom(presets);
    const e1 = m * 10 * h;
    const loss = fk * d;
    const correctVal = e1 - loss;
    const distPlus = e1 + loss;

    const rawOptions = shuffle([
      { text: `$${correctVal}\\text{ J}$`, isCorrect: true },
      { text: `$${distPlus}\\text{ J}$`, isCorrect: false },
      { text: `$${e1}\\text{ J}$`, isCorrect: false },
      { text: `$${loss}\\text{ J}$`, isCorrect: false }
    ]);

    return {
      id: 'mcq2',
      text: `جسمی به جرم $${m}\\text{ kg}$ از بالای سطح شیب‌داری به ارتفاع $${h}\\text{ m}$ و طول مسیر $${d}\\text{ m}$ از حال سکون رها می‌شود. اگر نیروی اصطکاک جنبشی ثابت و برابر $${fk}\\text{ N}$ باشد، انرژی جنبشی جسم در پایین سطح چند ژول است؟ ($g = 10\\text{ m/s}^2$)`,
      options: rawOptions.map((o, idx) => ({ id: `o${idx}`, text: o.text })),
      correctId: `o${rawOptions.findIndex(o => o.isCorrect)}`,
      correctText: `$${correctVal}\\text{ J}$`,
      explanation: `انرژی اولیه برابر $E_1 = mgh = ${e1}\\text{ J}$ و انرژی تلف‌شده برابر $|W_f| = f_k d = ${loss}\\text{ J}$ است. در نتیجه $K_2 = E_1 - |W_f| = ${e1} - ${loss} = ${correctVal}\\text{ J}$.`
    };
  }

  // ---------------------------------------------------------
  // ۴. جای خالی عددی (۲ سوال با اعداد اختصاصی — ۱ نمره)
  // ---------------------------------------------------------
  function buildFillBlank1() {
    const presets = [
      { m: 3, h: 1.8, v: 6 },
      { m: 4, h: 3.2, v: 8 },
      { m: 2, h: 5, v: 10 },
      { m: 5, h: 7.2, v: 12 },
      { m: 3, h: 12.8, v: 16 }
    ];
    const { m, h, v } = pickRandom(presets);

    return {
      id: 'fb1',
      textBefore: `جسمی به جرم $${m}\\text{ kg}$ از بالای یک سطح شیب‌دار بدون اصطکاک به ارتفاع $${h}\\text{ m}$ از حال سکون رها می‌شود. تندی این جسم هنگام رسیدن به پایین سطح ($g = 10\\text{ m/s}^2$) برابر`,
      textAfter: 'متر بر ثانیه است.',
      unit: 'm/s',
      answer: v,
      explanation: `در نبود اصطکاک $mgh = \\frac{1}{2}mv^2 \\Rightarrow v = \\sqrt{2gh} = \\sqrt{2 \\times 10 \\times ${h}} = ${v}\\text{ m/s}$ (مستقل از جرم جسم).`
    };
  }

  function buildFillBlank2() {
    const presets = [
      { fk: 4, d: 10, e2: 80 },
      { fk: 6, d: 5, e2: 90 },
      { fk: 5, d: 8, e2: 100 },
      { fk: 8, d: 5, e2: 60 },
      { fk: 10, d: 6, e2: 140 }
    ];
    const { fk, d, e2 } = pickRandom(presets);
    const e1 = e2 + fk * d;

    return {
      id: 'fb2',
      textBefore: `در لغزش یک جسم روی سطح شیب‌داری به طول $${d}\\text{ m}$، انرژی مکانیکی آن از $${e1}\\text{ J}$ به $${e2}\\text{ J}$ کاهش می‌یابد. اندازه نیروی اصطکاک جنبشی ($f_k$) برابر`,
      textAfter: 'نیوتن است.',
      unit: 'N',
      answer: fk,
      explanation: `از رابطه $E_2 - E_1 = -f_k d$ داریم: $${e2} - ${e1} = -f_k(${d}) \\Rightarrow f_k = \\frac{${e1 - e2}}{${d}} = ${fk}\\text{ N}$.`
    };
  }

  // ---------------------------------------------------------
  // ۵. سوال تشریحی همراه با رسم شکل (۳ سناریوی هم‌تراز — ۱.۵ نمره)
  // ---------------------------------------------------------
  function buildDescriptive() {
    const scenarioType = pickRandom(['A', 'B', 'C']);

    if (scenarioType === 'A') {
      const p = pickRandom([
        { m: 2, h: 5, d: 9, fk: 4, v: 8 },
        { m: 2, h: 6, d: 10, fk: 2, v: 10 },
        { m: 4, h: 5, d: 8, fk: 16, v: 6 }
      ]);
      const e1 = p.m * 10 * p.h;
      const wfk = -p.fk * p.d;
      const k2 = e1 + wfk;

      return {
        id: 'desc-A',
        scenarioTitle: 'سناریو الف: لغزش روی سطح شیب‌دار با اصطکاک',
        prompt: `جسمی به جرم $${p.m}\\text{ kg}$ از بالای یک سطح شیب‌دار به ارتفاع $${p.h}\\text{ m}$ و طول مسیر $${p.d}\\text{ m}$ از حال سکون رها می‌شود. اگر نیروی اصطکاک جنبشی در طول سطح ثابت و برابر $${p.fk}\\text{ N}$ باشد ($g = 10\\text{ m/s}^2$):
الف) در کادر رسم شکل، طرحواره سطح شیب‌دار، ارتفاع $h$ و جهت بردارهای نیروی وزن ($mg$) و اصطکاک جنبشی ($f_k$) را رسم کنید.
ب) انرژی مکانیکی اولیه جسم ($E_1$) و کار نیروی اصطکاک ($W_f$) را محاسبه کنید.
پ) تندی جسم را هنگام رسیدن به پایین سطح شیب‌دار به دست آورید.`,
        rubric: [
          { step: 'رسم درست طرحواره سطح شیب‌دار، ارتفاع و جهت بردارهای وزن و اصطکاک', points: 0.25 },
          { step: `محاسبه انرژی مکانیکی اولیه ($E_1 = U_1 = mgh = ${e1}\\text{ J}$)`, points: 0.25 },
          { step: `محاسبه کار نیروی اصطکاک با علامت منفی ($W_f = -f_k d = ${wfk}\\text{ J}$)`, points: 0.25 },
          { step: `استفاده از رابطه $E_2 - E_1 = W_f$ و یافتن انرژی جنبشی نهایی ($K_2 = ${k2}\\text{ J}$)`, points: 0.5 },
          { step: `محاسبه دقیق تندی نهایی همراه با یکا ($v_2 = ${p.v}\\text{ m/s}$)`, points: 0.25 }
        ],
        modelAnswer: `الف) روی سطح شیب‌دار، بردار $mg$ قائم به سمت پایین و بردار $f_k$ موازی سطح و رو به بالا (خلاف جهت حرکت) رسم می‌شود.
ب) با انتخاب پایین سطح به عنوان مبدأ پتانسیل: $E_1 = mgh = ${p.m} \\times 10 \\times ${p.h} = ${e1}\\text{ J}$ و $W_f = -f_k d = -${p.fk} \\times ${p.d} = ${wfk}\\text{ J}$.
پ) در پایین سطح $U_2 = 0$ است، پس $K_2 = E_1 + W_f = ${e1} + (${wfk}) = ${k2}\\text{ J}$. در نتیجه $\\frac{1}{2}(${p.m})v_2^2 = ${k2} \\Rightarrow v_2 = ${p.v}\\text{ m/s}$.`
      };
    }

    if (scenarioType === 'B') {
      const p = pickRandom([
        { m: 2, v1: 10, h: 4, fAir: 5 },
        { m: 2, v1: 12, h: 6, fAir: 4 },
        { m: 4, v1: 10, h: 4, fAir: 10 }
      ]);
      const k1 = 0.5 * p.m * p.v1 * p.v1;
      const u2 = p.m * 10 * p.h;
      const loss = k1 - u2;

      return {
        id: 'desc-B',
        scenarioTitle: 'سناریو ب: پرتاب قائم رو به بالا در حضور مقاومت هوا',
        prompt: `توپی به جرم $${p.m}\\text{ kg}$ با تندی اولیه $${p.v1}\\text{ m/s}$ به صورت قائم رو به بالا پرتاب می‌شود و تا حداکثر ارتفاع $${p.h}\\text{ m}$ بالا می‌رود ($g = 10\\text{ m/s}^2$):
الف) در کادر رسم شکل، مسیر بالا رفتن توپ و جهت بردارهای نیروی وزن ($mg$) و مقاومت هوا ($f$) را در حین صعود رسم کنید.
ب) انرژی جنبشی اولیه ($K_1$) و انرژی پتانسیل گرانشی در نقطه اوج ($U_2$) را محاسبه کنید.
پ) با مقایسه $E_1$ و $E_2$ نشان دهید مقاومت هوا وجود داشته است و اندازه نیروی متوسط مقاومت هوا را به دست آورید.`,
        rubric: [
          { step: 'رسم درست مسیر صعود و جهت هر دو بردار وزن و مقاومت هوا (هر دو رو به پایین)', points: 0.25 },
          { step: `محاسبه انرژی جنبشی اولیه ($K_1 = \\frac{1}{2}mv_1^2 = ${k1}\\text{ J}$)`, points: 0.25 },
          { step: `محاسبه انرژی پتانسیل گرانشی در نقطه اوج ($U_2 = mgh = ${u2}\\text{ J}$)`, points: 0.25 },
          { step: `مقایسه $E_1$ و $E_2$ و محاسبه انرژی تلف‌شده ($${loss}\\text{ J}$)`, points: 0.25 },
          { step: `نوشتن رابطه $|W_f| = f \\cdot h$ و محاسبه نیروی مقاومت هوا ($f = ${p.fAir}\\text{ N}$)`, points: 0.5 }
        ],
        modelAnswer: `الف) هنگام بالا رفتن توپ، هر دو نیروی وزن ($mg$) و مقاومت هوا ($f$) به سمت پایین (خلاف جهت حرکت) وارد می‌شوند.
ب) در نقطه پرتاب $E_1 = K_1 = \\frac{1}{2}(${p.m})(${p.v1})^2 = ${k1}\\text{ J}$ و در نقطه اوج ($v_2 = 0$) داریم $E_2 = U_2 = ${p.m} \\times 10 \\times ${p.h} = ${u2}\\text{ J}$.
پ) چون $E_2 < E_1$ است، مقاومت هوا وجود دارد و اتلاف انرژی برابر $${k1} - ${u2} = ${loss}\\text{ J}$ است. پس $f = \\frac{${loss}}{${p.h}} = ${p.fAir}\\text{ N}$.`
      };
    }

    // سناریو C: سطح شیب‌دار بدون اصطکاک + مسیر افقی زبر تا توقف
    const p = pickRandom([
      { m: 2, h: 5, d: 10, fk: 10, vBot: 10 },
      { m: 4, h: 5, d: 20, fk: 10, vBot: 10 },
      { m: 2, h: 3.2, d: 8, fk: 8, vBot: 8 }
    ]);
    const e1 = p.m * 10 * p.h;

    return {
      id: 'desc-C',
      scenarioTitle: 'سناریو ج: ترکیب سطح شیب‌دار بدون اصطکاک و مسیر افقی زبر',
      prompt: `جسمی به جرم $${p.m}\\text{ kg}$ از بالای سطح شیب‌دار <strong>بدون اصطکاک</strong> به ارتفاع $${p.h}\\text{ m}$ از حال سکون رها می‌شود. جسم پس از رسیدن به پایین شیب، وارد یک مسیر افقی زبر می‌شود و پس از طی مسافت $${p.d}\\text{ m}$ متوقف می‌گردد ($g = 10\\text{ m/s}^2$):
الف) در کادر رسم شکل، کل مسیر حرکت (شیب + سطح افقی) و جهت بردار نیروی اصطکاک جنبشی ($f_k$) را روی مسیر افقی رسم کنید.
ب) با استفاده از پایستگی انرژی مکانیکی، تندی جسم را در پایین سطح شیب‌دار محاسبه کنید.
پ) اندازه نیروی اصطکاک جنبشی ($f_k$) را در مسیر افقی به دست آورید.`,
      rubric: [
        { step: 'رسم درست طرحواره مسیر شیب‌دار و افقی همراه با بردار اصطکاک خلاف جهت حرکت', points: 0.25 },
        { step: `نوشتن رابطه پایستگی روی شیب ($mgh = \\frac{1}{2}mv^2$) و یافتن تندی پایین شیب ($v = ${p.vBot}\\text{ m/s}$)`, points: 0.5 },
        { step: `تشخیص تبدیل کل انرژی مکانیکی اولیه ($${e1}\\text{ J}$) به اتلاف در مسیر افقی تا توقف ($E_3 = 0$)`, points: 0.25 },
        { step: `جای‌گذاری در رابطه $E_3 - E_1 = -f_k d$ و محاسبه نیروی اصطکاک ($f_k = ${p.fk}\\text{ N}$)`, points: 0.5 }
      ],
      modelAnswer: `الف) مسیر شامل یک سطح شیب‌دار صاف منتهی به سطح افقی است که روی بخش افقی بردار $f_k$ خلاف جهت حرکت جسم رسم می‌شود.
ب) چون سطح شیب‌دار بدون اصطکاک است: $mgh = \\frac{1}{2}mv^2 \\Rightarrow v = \\sqrt{2gh} = \\sqrt{2 \\times 10 \\times ${p.h}} = ${p.vBot}\\text{ m/s}$.
پ) کل انرژی اولیه $E_1 = mgh = ${e1}\\text{ J}$ در مسیر افقی صرف غلبه بر اصطکاک می‌شود ($E_3 = 0$). پس $0 - ${e1} = -f_k(${p.d}) \\Rightarrow f_k = ${p.fk}\\text{ N}$.`
    };
  }

  window.ExamData = {
    CONFIG: EXAM_CONFIG,
    generateExam() {
      const selectedTF = shuffle(TRUE_FALSE_BANK).slice(0, 2);
      const selectedMatch = pickRandom(MATCHING_SETS);

      return {
        trueFalse: selectedTF,
        matching: {
          id: selectedMatch.id,
          instruction: selectedMatch.instruction,
          stems: selectedMatch.stems,
          options: shuffle(selectedMatch.options)
        },
        mcq: [buildMcq1(), buildMcq2()],
        fillBlank: [buildFillBlank1(), buildFillBlank2()],
        descriptive: buildDescriptive()
      };
    }
  };
})();