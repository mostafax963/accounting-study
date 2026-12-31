(() => {
  const mainContent = document.getElementById('mainContent');
  const navTabs = [...document.querySelectorAll('.nav-tab')];
  const themeToggle = document.getElementById('themeToggle');

  const state = {
    view: 'questions',
    questionsData: null,
    theoryData: null,
    lawsData: null,
    chapter: 'all',
    questionSearch: '',
    theorySearch: '',
    lawSearch: '',
    currentIndex: 0,
    answers: new Map(),
    revealed: new Set(),
  };

  const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const questionList = () => {
    const all = state.questionsData?.questions || [];
    const term = state.questionSearch.trim().toLowerCase();
    return all.filter((question) => {
      const byChapter = state.chapter === 'all' || String(question.chapter) === state.chapter;
      const text = `${question.question} ${question.chapterTitle} ${question.answerText || ''}`.toLowerCase();
      return byChapter && (!term || text.includes(term));
    });
  };

  const currentQuestion = () => questionList()[state.currentIndex] || null;

  const formulaCards = (question) => {
    const ids = question.formulaIds || [];
    if (!ids.length) return '';
    const found = ids.map((id) => state.lawsData.laws.find((law) => law.id === id)).filter(Boolean);
    if (!found.length) return '';
    return `<div class="formula-box"><h4>القانون المستخدم في الحل</h4>${found.map((law) => `
      <div class="formula-line"><div>${escapeHtml(law.title)}</div><div>${escapeHtml(law.formula)}</div></div>
    `).join('')}</div>`;
  };

  const renderQuestionFeedback = (question, selection) => {
    if (!selection) return '';
    const correct = selection === question.answer;
    const feedbackClass = correct ? 'success' : 'error';
    const feedbackTitle = correct ? 'إجابة صحيحة، أحسنت!' : 'الإجابة غير صحيحة';
    const correctOption = (question.options || []).find((option) => option.key === question.answer);
    const correctText = question.answerText || correctOption?.text || 'راجع الحل المرفق.';
    return `<div class="feedback ${feedbackClass}">
      <strong>${feedbackTitle}</strong>
      ${correct ? '<p>اختيارك هو الاختيار الصحيح.</p>' : `<p>الإجابة الصحيحة: <b>${escapeHtml(question.answer || '')}${question.answer ? ' — ' : ''}${escapeHtml(correctText)}</b></p>`}
      ${!correct && question.kind === 'calculation' ? formulaCards(question) : ''}
      ${question.explanation ? `<p class="note-text">${escapeHtml(question.explanation)}</p>` : ''}
      ${question.sourceDisagreement ? `<div class="source-warning">تنبيه من مقارنة الملفين: ${escapeHtml(question.sourceDisagreement.note)}</div>` : ''}
    </div>`;
  };

  const renderQuestions = () => {
    const questions = questionList();
    const total = questions.length;
    if (!total) {
      mainContent.innerHTML = `<div class="empty-state"><h2>ما لقينا أسئلة مطابقة</h2><p>جرّب كلمة بحث ثانية أو اختر محاضرة مختلفة.</p></div>`;
      return;
    }
    state.currentIndex = Math.max(0, Math.min(state.currentIndex, total - 1));
    const question = questions[state.currentIndex];
    const selection = state.answers.get(question.id);
    const isRevealed = state.revealed.has(question.id);
    const allCount = state.questionsData.questions.length;
    const solvedCount = state.answers.size + state.revealed.size;
    const pct = allCount ? Math.min(100, Math.round((solvedCount / allCount) * 100)) : 0;
    const options = question.options || [];

    mainContent.innerHTML = `
      <div class="page-heading">
        <div><h1>أسئلة المادة</h1><p>حلّ السؤال، وشوف التصحيح مباشرة بعد اختيارك.</p></div>
        <span class="count-pill">${allCount} سؤال تدريبي</span>
      </div>
      <div class="toolbar">
        <div class="field"><input id="questionSearch" type="search" placeholder="ابحث ضمن الأسئلة…" value="${escapeHtml(state.questionSearch)}"></div>
        <div class="field" style="max-width:260px"><select id="chapterFilter">
          <option value="all" ${state.chapter === 'all' ? 'selected' : ''}>كل المحاضرات</option>
          ${state.questionsData.chapters.map((chapter) => `<option value="${chapter.id}" ${state.chapter === String(chapter.id) ? 'selected' : ''}>${escapeHtml(chapter.title)}</option>`).join('')}
        </select></div>
      </div>
      <article class="question-card">
        <div class="question-meta">
          <div class="meta-left"><span class="tag">${escapeHtml(question.chapterTitle || '')}</span><span class="tag kind">${question.kind === 'calculation' ? 'مسألة حسابية' : question.type === 'recall' ? 'سؤال مع حل' : 'اختيار من متعدد'}</span></div>
          <span class="question-number">السؤال ${state.currentIndex + 1} من ${total}</span>
        </div>
        <h2 class="question-text">${escapeHtml(question.question)}</h2>
        ${options.length ? `<div class="answer-list">${options.map((option) => {
          const chosen = selection === option.key;
          const correctOption = selection && option.key === question.answer;
          const className = correctOption ? 'correct' : (chosen && selection !== question.answer ? 'wrong' : '');
          return `<button class="answer-option ${className}" type="button" data-option="${escapeHtml(option.key)}" ${selection ? 'disabled' : ''}>
            <span class="option-key">${escapeHtml(option.key)}</span><span class="option-text">${escapeHtml(option.text)}</span>
          </button>`;
        }).join('')}</div>` : `<div class="reveal-panel"><button class="answer-reveal" id="revealAnswer" type="button">${isRevealed ? 'إخفاء الحل' : 'إظهار الحل'}</button>
          ${isRevealed ? `<div class="feedback success"><strong>الحل</strong><p>${escapeHtml(question.answerText || 'لا يتوفر نص حل إضافي في الملف.')}</p>${question.explanation ? `<p>${escapeHtml(question.explanation)}</p>` : ''}${question.formulaIds?.length ? formulaCards(question) : ''}</div>` : ''}
        </div>`}
        ${options.length ? renderQuestionFeedback(question, selection) : ''}
        <div class="question-actions">
          <div class="action-group">
            <button class="btn" id="previousQuestion" type="button" ${state.currentIndex === 0 ? 'disabled' : ''}>السابق</button>
            <button class="btn primary" id="nextQuestion" type="button" ${state.currentIndex >= total - 1 ? 'disabled' : ''}>التالي</button>
          </div>
          <div class="action-group">${selection || isRevealed ? `<button class="btn" id="resetQuestion" type="button">إعادة السؤال</button>` : ''}</div>
        </div>
      </article>
      <div class="progress-wrap"><span>تقدم الحل</span><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><span>${solvedCount} / ${allCount}</span></div>
    `;
  };

  const renderDefinitions = () => {
    const term = state.theorySearch.trim().toLowerCase();
    const entries = state.theoryData.definitions.filter((item) => `${item.term} ${item.definition}`.toLowerCase().includes(term));
    return `
      <div class="content-card">
        <h2>التعاريف المحاسبية</h2>
        <p>51 تعريفاً مرتبة كما وردت في ملخص المادة، مع إمكانية البحث باسم المصطلح أو جزء من التعريف.</p>
        <div class="toolbar" style="margin:14px 0 0"><div class="field"><input id="theorySearch" type="search" value="${escapeHtml(state.theorySearch)}" placeholder="ابحث عن تعريف…"></div></div>
      </div>
      <div class="definition-grid">${entries.map((item) => `
        <article class="definition-card"><h3>${item.number}. ${escapeHtml(item.term)}</h3><p>${escapeHtml(item.definition)}</p></article>
      `).join('') || '<div class="empty-state">ما في نتائج مطابقة.</div>'}</div>
    `;
  };

  const renderTheory = () => {
    mainContent.innerHTML = `
      <div class="page-heading"><div><h1>نظري المادة</h1><p>تعاريف، فروض، مبادئ، وأهم الملاحظات المحاسبية.</p></div><span class="count-pill">51 تعريفاً</span></div>
      ${renderDefinitions()}
      <div class="page-heading" style="margin-top:30px"><div><h1 style="font-size:22px">موضوعات النظري</h1><p>افتح عنوان الموضوع لقراءة نقاطه الأساسية.</p></div></div>
      ${state.theoryData.sections.map((section) => `
        <details class="accordion">
          <summary>${escapeHtml(section.title)}</summary>
          <div class="accordion-body">
            ${section.intro ? `<p>${escapeHtml(section.intro)}</p>` : ''}
            <div class="section-grid">${(section.subsections || []).map((sub) => `
              <section class="theory-subsection"><h3>${escapeHtml(sub.title)}</h3><ul>${(sub.points || []).map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul></section>
            `).join('')}</div>
          </div>
        </details>
      `).join('')}
    `;
  };

  const renderLaws = () => {
    const term = state.lawSearch.trim().toLowerCase();
    const laws = state.lawsData.laws.filter((law) => `${law.title} ${law.category} ${law.formula} ${law.use}`.toLowerCase().includes(term));
    const categories = [...new Set(laws.map((law) => law.category))];
    mainContent.innerHTML = `
      <div class="page-heading"><div><h1>قوانين المحاسبة</h1><p>القوانين مجمعة حسب موضوعها لتسهيل مراجعتها أثناء حل المسائل.</p></div><span class="count-pill">${state.lawsData.laws.length} قانوناً</span></div>
      <div class="content-card"><p>${escapeHtml(state.lawsData.note)}</p><div class="toolbar" style="margin:14px 0 0"><div class="field"><input id="lawSearch" type="search" placeholder="ابحث عن قانون أو مصطلح…" value="${escapeHtml(state.lawSearch)}"></div></div></div>
      ${categories.map((category) => `
        <div class="page-heading" style="margin-top:25px;margin-bottom:12px"><h2 style="font-size:19px;margin:0">${escapeHtml(category)}</h2><span class="tag">${laws.filter((law) => law.category === category).length}</span></div>
        <div class="laws-grid">${laws.filter((law) => law.category === category).map((law) => `
          <article class="law-card"><span class="law-category">${escapeHtml(law.category)}</span><h3>${escapeHtml(law.title)}</h3><div class="law-formula">${escapeHtml(law.formula)}</div><p>${escapeHtml(law.use || '')}</p>${law.id === 'L17' ? `<div class="source-warning">${escapeHtml(law.use)}</div>` : ''}</article>
        `).join('')}</div>
      `).join('') || '<div class="empty-state">ما في قوانين مطابقة لبحثك.</div>'}
    `;
  };

  const setView = (view) => {
    state.view = view;
    navTabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.view === view));
    if (view === 'questions') renderQuestions();
    if (view === 'theory') renderTheory();
    if (view === 'laws') renderLaws();
  };

  navTabs.forEach((tab) => tab.addEventListener('click', () => setView(tab.dataset.view)));
  mainContent.addEventListener('click', (event) => {
    const option = event.target.closest('[data-option]');
    if (option) {
      const question = currentQuestion();
      if (question && !state.answers.has(question.id)) {
        state.answers.set(question.id, option.dataset.option);
        renderQuestions();
      }
      return;
    }
    if (event.target.closest('#previousQuestion')) { state.currentIndex = Math.max(0, state.currentIndex - 1); renderQuestions(); }
    if (event.target.closest('#nextQuestion')) { state.currentIndex = Math.min(questionList().length - 1, state.currentIndex + 1); renderQuestions(); }
    if (event.target.closest('#resetQuestion')) {
      const question = currentQuestion();
      if (question) { state.answers.delete(question.id); state.revealed.delete(question.id); renderQuestions(); }
    }
    if (event.target.closest('#revealAnswer')) {
      const question = currentQuestion();
      if (question) { state.revealed.has(question.id) ? state.revealed.delete(question.id) : state.revealed.add(question.id); renderQuestions(); }
    }
  });

  mainContent.addEventListener('input', (event) => {
    if (event.target.id === 'questionSearch') { state.questionSearch = event.target.value; state.currentIndex = 0; renderQuestions(); const el = document.getElementById('questionSearch'); el?.focus(); if (el) el.setSelectionRange(state.questionSearch.length, state.questionSearch.length); }
    if (event.target.id === 'theorySearch') { state.theorySearch = event.target.value; renderTheory(); const el = document.getElementById('theorySearch'); el?.focus(); if (el) el.setSelectionRange(state.theorySearch.length, state.theorySearch.length); }
    if (event.target.id === 'lawSearch') { state.lawSearch = event.target.value; renderLaws(); const el = document.getElementById('lawSearch'); el?.focus(); if (el) el.setSelectionRange(state.lawSearch.length, state.lawSearch.length); }
  });
  mainContent.addEventListener('change', (event) => {
    if (event.target.id === 'chapterFilter') { state.chapter = event.target.value; state.currentIndex = 0; renderQuestions(); }
  });

  themeToggle.addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = nextTheme;
    themeToggle.innerHTML = nextTheme === 'dark' ? '☀️ <span>المظهر الفاتح</span>' : '🌙 <span>المظهر الداكن</span>';
  });

  Promise.all([
    fetch('data/questions.json').then((response) => { if (!response.ok) throw new Error('questions'); return response.json(); }),
    fetch('data/theory.json').then((response) => { if (!response.ok) throw new Error('theory'); return response.json(); }),
    fetch('data/laws.json').then((response) => { if (!response.ok) throw new Error('laws'); return response.json(); }),
  ]).then(([questionsData, theoryData, lawsData]) => {
    state.questionsData = questionsData;
    state.theoryData = theoryData;
    state.lawsData = lawsData;
    setView('questions');
  }).catch(() => {
    mainContent.innerHTML = `<div class="empty-state"><h2>ما قدرنا نحمّل ملفات المادة</h2><p>شغّل الموقع من خادم محلي بدل فتح index.html مباشرة. افتح مجلد الموقع واكتب في الطرفية:</p><code dir="ltr">python -m http.server 8000</code><p>وبعدين افتح <b dir="ltr">http://localhost:8000</b></p></div>`;
  });
})();
