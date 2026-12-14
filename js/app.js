(() => {
  'use strict';
  const translations = window.QADAM_TRANSLATIONS;
  const catalog = document.querySelector('#opportunities');
  const status = document.querySelector('#catalog-status');
  const count = document.querySelector('#catalog-count');
  const dialog = document.querySelector('#opportunity-dialog');
  const dialogContent = document.querySelector('#dialog-content');
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-nav');
  const year = document.querySelector('#year');
  const filters = {
    search:document.querySelector('#opportunity-search'), category:document.querySelector('#filter-category'),
    format:document.querySelector('#filter-format'), cost:document.querySelector('#filter-cost'),
    city:document.querySelector('#filter-city'), deadline:document.querySelector('#filter-deadline'),
    sort:document.querySelector('#sort-opportunities')
  };
  const quizView = document.querySelector('#quiz-view');
  const preferencesForm = document.querySelector('#preferences-form');
  const quizStep = document.querySelector('#quiz-step');
  const quizProgress = document.querySelector('#quiz-progress');
  const quizProgressValue = document.querySelector('#quiz-progress-value');
  const quizError = document.querySelector('#quiz-error');
  const preferenceStatus = document.querySelector('#preference-status');
  const resultView = document.querySelector('#recommendation-results');
  const resultCount = document.querySelector('#recommendation-count');
  const resultSummary = document.querySelector('#recommendation-summary');
  const verifiedResults = document.querySelector('#verified-recommendations');
  const reviewGroup = document.querySelector('#review-group');
  const reviewResults = document.querySelector('#review-recommendations');
  const preferenceStorageKey = 'qadam-preferences-v1';
  const actionStorageKey = 'qadam-actions-v1';
  let activeOpportunity = null;

  let language = getSaved('qadam-language', 'kk', ['kk','ru']);
  let theme = getSaved('qadam-theme', 'light', ['light','dark']);
  let opportunities = [];
  let preferences = blankPreferences();
  let stepIndex = 0;
  let submitted = false;
  let catalogReady = false;
  let storageAvailable = true;

  const steps = [
    { field:'interests', type:'checkbox', title:'questionInterests', hint:'questionOptional', options:[['programming','interestProgramming'],['ai','interestAI'],['mathematics','interestMath'],['physics','interestPhysics'],['engineering','interestEngineering'],['science','interestScience'],['competitions','interestCompetitions'],['design','interestDesign'],['culture','interestCulture'],['crafts','interestCrafts'],['music','interestMusic'],['sports','interestSports'],['health','interestHealth'],['languages','interestLanguages'],['business','interestBusiness'],['leadership','interestLeadership'],['teamwork','interestTeamwork'],['volunteering','interestVolunteering'],['career','interestCareer']]},
    { field:'goals', type:'checkbox', title:'questionGoals', hint:'questionOptional', options:[['learn','goalLearn'],['olympiad','goalOlympiad'],['contest','goalContest'],['project','goalProject'],['mentor','goalMentor'],['certificate','goalCertificate'],['program_or_grant','goalProgram'],['career_trial','goalCareerTrial'],['internship','goalInternship'],['leadership','goalLeadership']]},
    { field:'format', type:'radio', title:'questionFormat', hint:'questionFormatHint', options:[['online','formatOnlineChoice'],['offline','formatOfflineChoice'],['hybrid','formatHybridChoice'],['any','formatAnyChoice']]},
    { field:'budget', type:'radio', title:'questionBudget', hint:'questionBudgetHint', options:[['free','budgetFreeChoice'],['affordable','budgetAffordableChoice'],['any','budgetAnyChoice']]},
    { field:'time', type:'radio', title:'questionTime', hint:'questionTimeHint', options:[['hours','timeHours'],['days','timeDays'],['weeks','timeWeeks'],['months','timeMonths'],['any','preferenceAny']]},
    { field:'level', type:'radio', title:'questionLevel', hint:'questionLevelHint', options:[['beginner','levelBeginner'],['intermediate','levelIntermediate'],['advanced','levelAdvanced'],['any','preferenceAny']]}
  ];
  const interestLabels = Object.fromEntries(steps[0].options.map(([value,key]) => [value,key]));
  const goalLabels = Object.fromEntries(steps[1].options.map(([value,key]) => [value,key]));

  function blankPreferences() {
    return { interests:[], goals:[], format:'any', city:'', budget:'any', maxCostKzt:'', time:'any', level:'any' };
  }
  function getSaved(key, fallback, allowed) {
    try { const value = localStorage.getItem(key); return allowed.includes(value) ? value : fallback; }
    catch { return fallback; }
  }
  function t(key) { return translations[language][key] ?? key; }
  function localized(value) {
    if (value && typeof value === 'object') return value[language] ?? value.ru ?? value.kk ?? '';
    return typeof value === 'string' ? value : '';
  }
  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = String(text);
    return element;
  }
  function setTheme(nextTheme) {
    theme = nextTheme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#101713' : '#f5f7f2';
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
      const label = theme === 'dark' ? t('themeLight') : t('themeDark');
      button.setAttribute('aria-label', label);
      button.title = label;
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      const icon = button.querySelector('span');
      if (icon) icon.textContent = theme === 'dark' ? '☼' : '☾';
    });
    try { localStorage.setItem('qadam-theme', theme); } catch { /* Storage is optional. */ }
  }
  function setLanguage(nextLanguage) {
    if (!translations[nextLanguage]) return;
    language = nextLanguage;
    document.documentElement.lang = nextLanguage;
    document.title = t('pageTitle');
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const value = translations[nextLanguage][element.dataset.i18n];
      if (value !== undefined) element.textContent = value;
    });
    document.querySelectorAll('[data-i18n-html]').forEach((element) => {
      const value = translations[nextLanguage][element.dataset.i18nHtml];
      if (value !== undefined) element.innerHTML = value;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
      const value = translations[nextLanguage][element.dataset.i18nPlaceholder];
      if (value !== undefined) element.setAttribute('placeholder', value);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((element) => {
      const value = translations[nextLanguage][element.dataset.i18nAria];
      if (value !== undefined) element.setAttribute('aria-label', value);
    });
    document.querySelectorAll('[data-lang]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.lang === nextLanguage)));
    try { localStorage.setItem('qadam-language', nextLanguage); } catch { /* Storage is optional. */ }
    setTheme(theme);
    renderFilterCities();
    renderCatalog();
    renderQuiz();
    if (submitted) renderRecommendations();
    if (dialog.open && activeOpportunity) showDetails(activeOpportunity);
  }
  function categoryLabel(category) {
    const keys = {it:'catIT',education:'catEducation',career:'catCareer',competition:'catCompetition',science:'catScience',volunteering:'catVolunteering',sports:'catSports',arts:'catArts'};
    return keys[category] ? t(keys[category]) : (category || t('unknownValue'));
  }
  function cityLabel(city) {
    const keys = {Astana:'cityAstana',Kokshetau:'cityKokshetau','Akmola region':'cityAkmola',Kazakhstan:'onlineCity',Akkol:'cityAkkol',Koyandy:'cityKoyandy',Akmol:'cityAkmol'};
    return keys[city] ? t(keys[city]) : (city || t('unknownValue'));
  }
  function regionLabel(region) {
    return t(({ 'Akmola region':'regionAkmola','Astana city':'regionAstana','Nationwide':'regionNationwide' })[region] || 'unknownValue');
  }
  function formatLabel(format) {
    return t(({online:'formatOnline',offline:'formatOffline',hybrid:'formatHybrid'})[format] || 'unknownValue');
  }
  function costLabel(item) {
    return item.costDetails ? localized(item.costDetails) : t(({free:'costFree',paid:'costPaid',unknown:'costUnknown'})[item.cost] || 'costUnknown');
  }
  function todayIso() {
    const now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  }
  function formatDate(value) {
    const date = new Date(value + 'T00:00:00');
    if (Number.isNaN(date.getTime())) return t('deadlineUnknown');
    if (language === 'kk') {
      const months = ['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'];
      return date.getDate() + ' ' + months[date.getMonth()] + ' ' + date.getFullYear() + ' ж.';
    }
    return new Intl.DateTimeFormat('ru-RU', {day:'numeric',month:'short',year:'numeric'}).format(date);
  }
  function deadlineInfo(item) {
    if (!item.deadline || !/^\d{4}-\d{2}-\d{2}$/.test(item.deadline)) return {state:'unknown',label:t('deadlineUnknown')};
    const remaining = Math.ceil((new Date(item.deadline + 'T00:00:00') - new Date(todayIso() + 'T00:00:00')) / 86400000);
    if (Number.isNaN(remaining)) return {state:'unknown',label:t('deadlineUnknown')};
    if (remaining < 0) return {state:'expired',label:t('deadlinePassed') + ' · ' + formatDate(item.deadline)};
    if (remaining <= 7) return {state:'upcoming',label:t('deadlineSoon') + ' · ' + formatDate(item.deadline)};
    return {state:'upcoming',label:formatDate(item.deadline)};
  }
  function registrationState(item) {
    if (deadlineInfo(item).state === 'expired' || item.verificationStatus === 'expired' || item.applicationStatus === 'closed') return 'closed';
    if (item.applicationStatus === 'accepting' && item.verificationStatus === 'verified') return 'accepting';
    return 'unknown';
  }
  function registrationLabel(item) {
    return t(({accepting:'registrationAccepting',closed:'registrationClosed',unknown:'registrationUnknown'})[registrationState(item)]);
  }
  function verificationLabel(value) {
    return t(({verified:'verifyVerified',needs_review:'verifyNeedsReview',expired:'verifyExpired',unconfirmed:'verifyUnconfirmed'})[value] || 'verifyUnconfirmed');
  }
  function appendDetail(parent,label,value) {
    const row = make('div','detail-row');
    row.append(make('dt','',label),make('dd','',value || t('unknownValue')));
    parent.append(row);
  }
  function safeExternalLink(url,label,className) {
    if (typeof url !== 'string') return null;
    const safeUrl = window.QADAM_RECOMMENDER.safeHttpsUrl(url);
    if (!safeUrl) return null;
    const link = make('a',className || '',label);
    link.href = safeUrl; link.target = '_blank'; link.rel = 'noopener noreferrer';
    return link;
  }
  function readActionStates() {
    try {
      const raw = localStorage.getItem(actionStorageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  }
  function writeActionState(item, state, channel) {
    const states = readActionStates();
    states[item.id] = {state, channel};
    try { localStorage.setItem(actionStorageKey, JSON.stringify(states)); return true; }
    catch { return false; }
  }
  function appendActionTracking(parent,item) {
    const state = readActionStates()[item.id];
    const box = make('section','action-tracking');
    box.setAttribute('aria-labelledby','action-tracking-title');
    const title = make('h3','action-tracking-title',t('actionTrackingTitle')); title.id = 'action-tracking-title';
    box.append(title);
    const statusText = state?.state === 'completed' ? t('actionCompleted') : state?.state === 'opened' ? t('actionOpened') : t('actionNotStarted');
    box.append(make('p','action-state',statusText));
    if (state?.state === 'opened') {
      box.append(make('p','action-confirm-hint',t('actionSelfReported')));
      const confirm = make('button','button button-primary',t('actionConfirm'));
      confirm.type = 'button'; confirm.dataset.confirmAction = item.id;
      box.append(confirm);
    }
    const clear = make('button','action-clear',t('actionClearAll'));
    clear.type = 'button'; clear.dataset.clearActions = 'true';
    box.append(clear);
    parent.append(box);
  }
  function appendMessageTools(parent,item) {
    const section = make('section','message-tools');
    const title = make('h3','',t('messageTitle'));
    const hint = make('p','message-hint',t('messagePrivacy'));
    const textarea = make('textarea','message-draft');
    textarea.rows = 5; textarea.maxLength = 600; textarea.setAttribute('aria-label',t('messageTitle'));
    textarea.value = t('messageTemplate').replaceAll('{title}',localized(item.title));
    const feedback = make('p','message-feedback',''); feedback.className = 'message-feedback'; feedback.setAttribute('role','status'); feedback.setAttribute('aria-live','polite');
    const copy = make('button','button button-quiet',t('copyMessage')); copy.type = 'button'; copy.dataset.copyMessage = 'true';
    section.append(title,hint,textarea,copy,feedback);
    parent.append(section);
  }
  function showDetails(item) {
    activeOpportunity = item;
    dialogContent.replaceChildren();
    const heading = make('h2','',localized(item.title)); heading.id = 'dialog-title';
    const subtitle = make('p','dialog-summary',localized(item.description));
    const flags = make('div','dialog-flags');
    flags.append(make('span','tag',categoryLabel(item.category)),make('span','status-badge status-' + registrationState(item),registrationLabel(item)));
    const list = make('dl','detail-list');
    appendDetail(list,t('organizationLabel'),item.organization);
    appendDetail(list,t('countryLabel'),item.country === 'Kazakhstan' ? t('countryKazakhstan') : item.country);
    appendDetail(list,t('regionLabel'),regionLabel(item.region));
    appendDetail(list,t('cityLabel'),cityLabel(item.city));
    appendDetail(list,t('formatLabel'),formatLabel(item.format));
    appendDetail(list,t('audienceLabel'),localized(item.targetAudience));
    appendDetail(list,t('requirementsLabel'),localized(item.requirements));
    appendDetail(list,t('interestsLabel'),Array.isArray(item.interests) ? item.interests.map(interestText).join(', ') : '');
    appendDetail(list,t('costLabel'),costLabel(item));
    appendDetail(list,t('deadlineLabel'),item.deadline ? formatDate(item.deadline) : t('deadlineUnknown'));
    appendDetail(list,t('startDateLabel'),item.startDate ? formatDate(item.startDate) : t('unknownValue'));
    appendDetail(list,t('registrationLabel'),registrationLabel(item));
    appendDetail(list,t('verificationLabel'),verificationLabel(item.verificationStatus));
    appendDetail(list,t('verifiedAtLabel'),item.lastVerifiedAt ? formatDate(item.lastVerifiedAt) : t('unknownValue'));
    appendDetail(list,t('languagesLabel'),Array.isArray(item.languages) ? item.languages.map((code) => t(({kk:'languageKk',ru:'languageRu',en:'languageEn'}[code] || 'unknownValue'))).join(', ') : '');
    const sourceText = safeExternalLink(item.sourceUrl,t('sourceLabel') + ' ↗','source-link');
    const note = make('p','editorial-note',t('editorialNote'));
    const actions = make('div','dialog-actions');
    const closed = registrationState(item) === 'closed';
    const registrationText = item.id === 'freelance-school' ? t('openFreelanceCourse') : item.id.startsWith('tumo-') ? t('openTumoHubRegistration') : t('openRegistration');
    const registration = !closed ? safeExternalLink(item.registrationUrl,registrationText,'button button-primary') : null;
    const contact = safeExternalLink(item.contactUrl,t('goToOrganizer') + ' ↗','button button-quiet');
    if (registration) { registration.dataset.actionLink = 'registration'; registration.dataset.opportunityId = item.id; actions.append(registration); }
    if (contact) { contact.dataset.actionLink = 'contact'; contact.dataset.opportunityId = item.id; actions.append(contact); }
    if (!registration && !contact) actions.append(make('p','contact-missing',t('noActionLink')));
    if (closed) actions.append(make('p','contact-missing',t('registrationDisabled')));
    if (sourceText) { sourceText.dataset.actionLink = 'source'; sourceText.dataset.opportunityId = item.id; actions.append(sourceText); }
    if (registration) {
      const noteKey = item.id === 'freelance-school' ? 'freelanceCourseNote' : item.id.startsWith('tumo-') ? 'tumoHubRegistrationNote' : 'externalRegistrationNote';
      actions.append(make('p','external-action-note',t(noteKey)));
    }
    dialogContent.append(flags,heading,subtitle,list,note,actions);
    if (contact) appendMessageTools(dialogContent,item);
    appendActionTracking(dialogContent,item);
    if (!dialog.open) dialog.showModal();
  }
  function createCard(item) {
    const article = make('article','opportunity-card' + (registrationState(item) === 'closed' ? ' is-expired' : ''));
    const meta = make('div','card-meta');
    meta.append(make('span','tag',categoryLabel(item.category)),make('span','status-badge status-' + registrationState(item),registrationLabel(item)));
    const heading = make('h3','',localized(item.title));
    const organization = make('p','card-organization',item.organization || t('unknownValue'));
    const description = make('p','card-description',localized(item.description));
    const details = make('div','card-details');
    details.append(make('span','','⌖ ' + cityLabel(item.city) + ' · ' + formatLabel(item.format)));
    details.append(make('span','','₸ ' + costLabel(item)));
    const deadline = deadlineInfo(item);
    details.append(make('span','deadline-text' + (deadline.state === 'expired' ? ' deadline-expired' : ''),'◷ ' + deadline.label));
    const verification = make('span','verification-text',verificationLabel(item.verificationStatus));
    const more = make('button','card-link',t('detail') + ' ↗'); more.type = 'button'; more.dataset.opportunityId = item.id;
    article.append(meta,heading,organization,description,details,verification,more);
    return article;
  }
  function matchesFilters(item) {
    const locale = language === 'kk' ? 'kk-KZ' : 'ru-RU';
    const query = filters.search.value.trim().toLocaleLowerCase(locale);
    const searchText = [localized(item.title),item.organization,localized(item.description)].join(' ').toLocaleLowerCase(locale);
    if (query && !searchText.includes(query)) return false;
    if (filters.category.value !== 'all' && item.category !== filters.category.value) return false;
    if (filters.format.value !== 'all' && item.format !== filters.format.value) return false;
    if (filters.cost.value !== 'all' && item.cost !== filters.cost.value) return false;
    if (filters.city.value !== 'all' && item.city !== filters.city.value) return false;
    if (filters.deadline.value !== 'all' && deadlineInfo(item).state !== filters.deadline.value) return false;
    return true;
  }
  function sortItems(items) {
    const sorted = [...items];
    const mode = filters.sort.value;
    if (mode === 'name') sorted.sort((a,b) => localized(a.title).localeCompare(localized(b.title),language));
    else if (mode === 'deadline') sorted.sort((a,b) => (a.deadline || '9999-12-31').localeCompare(b.deadline || '9999-12-31'));
    else sorted.sort((a,b) => {
      const rank = (item) => registrationState(item) === 'accepting' ? 0 : registrationState(item) === 'unknown' ? 1 : 2;
      return rank(a)-rank(b) || (a.deadline || '9999-12-31').localeCompare(b.deadline || '9999-12-31');
    });
    return sorted;
  }
  function renderFilterCities() {
    if (!filters.city) return;
    const selected = filters.city.value || 'all';
    filters.city.replaceChildren(new Option(t('filterAny'),'all'));
    [...new Set(opportunities.map((item) => item.city).filter(Boolean))].sort().forEach((city) => filters.city.add(new Option(cityLabel(city),city)));
    filters.city.value = [...filters.city.options].some((option) => option.value === selected) ? selected : 'all';
  }
  function renderCatalog() {
    if (!catalog) return;
    catalog.replaceChildren();
    const visible = sortItems(opportunities.filter(matchesFilters));
    if (count) count.textContent = t('resultsText') + ': ' + visible.length + ' / ' + opportunities.length;
    if (!visible.length) {
      catalog.append(make('div','empty-state',opportunities.length ? t('noResults') : t('empty')));
      status.textContent = opportunities.length ? t('noResults') : t('empty');
    } else {
      visible.forEach((item) => catalog.append(createCard(item)));
      status.textContent = String(visible.length);
    }
    catalog.setAttribute('aria-busy','false');
  }
  function resetFilters() {
    filters.search.value = ''; filters.category.value = 'all'; filters.format.value = 'all';
    filters.cost.value = 'all'; filters.city.value = 'all'; filters.deadline.value = 'all';
    filters.sort.value = 'available'; renderCatalog();
  }

  function renderQuiz() {
    if (!quizStep) return;
    const step = steps[stepIndex]; quizStep.replaceChildren();
    const fieldset = make('fieldset','quiz-fieldset');
    fieldset.append(make('legend','',t(step.title)),make('p','quiz-hint',t(step.hint)));
    const choices = make('div',step.type === 'checkbox' ? 'quiz-options checkbox-options' : 'quiz-options');
    step.options.forEach(([value,labelKey]) => {
      const label = make('label','quiz-choice');
      const input = document.createElement('input');
      input.type = step.type; input.name = step.field; input.value = value;
      input.checked = step.type === 'checkbox' ? preferences[step.field].includes(value) : preferences[step.field] === value;
      label.append(input,make('span','',t(labelKey))); choices.append(label);
    });
    fieldset.append(choices);
    if (step.field === 'format' && ['offline','hybrid','any'].includes(preferences.format)) {
      const label = make('label','quiz-dependent-field'); label.append(make('span','',t('cityPrompt')));
      const select = document.createElement('select'); select.name = 'city'; select.required = true;
      select.append(new Option(t('cityPrompt'),''));
      const places = [...new Set(opportunities.filter((item) => item.format === 'offline' || item.format === 'hybrid').flatMap((item) => Array.isArray(item.participationLocations) ? item.participationLocations : []))].sort();
      places.forEach((place) => select.add(new Option(cityLabel(place),place)));
      select.value = preferences.city; label.append(select); fieldset.append(label);
    }
    if (step.field === 'budget' && preferences.budget === 'affordable') {
      const label = make('label','quiz-dependent-field'); label.append(make('span','',t('budgetLimitLabel')));
      const input = document.createElement('input'); input.type = 'number'; input.name = 'maxCostKzt'; input.min = '0'; input.step = '500'; input.inputMode = 'numeric'; input.placeholder = t('budgetLimitPlaceholder'); input.value = preferences.maxCostKzt; input.required = true;
      label.append(input); fieldset.append(label);
    }
    quizStep.append(fieldset);
    quizProgress.value = String(stepIndex+1); quizProgressValue.textContent = (stepIndex+1) + ' / ' + steps.length;
    document.querySelector('#quiz-back').hidden = stepIndex === 0;
    document.querySelector('#quiz-next').hidden = stepIndex === steps.length-1;
    document.querySelector('#quiz-submit').hidden = stepIndex !== steps.length-1;
    quizError.hidden = true;
  }
  function collectCurrentStep() {
    const step = steps[stepIndex];
    if (step.type === 'checkbox') preferences[step.field] = [...preferencesForm.querySelectorAll('input[name="' + step.field + '"]:checked')].map((input) => input.value);
    else {
      const selected = preferencesForm.querySelector('input[name="' + step.field + '"]:checked');
      if (selected) preferences[step.field] = selected.value;
    }
    const city = preferencesForm.querySelector('select[name="city"]'); if (city) preferences.city = city.value;
    const limit = preferencesForm.querySelector('input[name="maxCostKzt"]'); if (limit) preferences.maxCostKzt = limit.value.trim();
  }
  function validateCurrentStep() {
    const step = steps[stepIndex];
    if (step.field === 'format' && ['offline','hybrid','any'].includes(preferences.format) && !preferences.city) return t('needCity');
    if (step.field === 'budget' && preferences.budget === 'affordable') {
      const value = Number(preferences.maxCostKzt);
      if (preferences.maxCostKzt === '' || !Number.isFinite(value)) return t('needBudgetLimit');
      if (value < 0) return t('invalidBudgetLimit');
    }
    return '';
  }
  function showQuizError(message) { quizError.textContent = message; quizError.hidden = !message; }
  function persistPreferences() {
    storageAvailable = window.QADAM_RECOMMENDER.storageWrite(preferenceStorageKey,JSON.stringify(preferences));

  }
  function restorePreferences() {
    try {
      const stored = window.QADAM_RECOMMENDER.storageRead(preferenceStorageKey); storageAvailable = stored.ok; const saved = stored.value; if (!saved) return;
      const value = JSON.parse(saved);
      if (!value || !Array.isArray(value.interests) || !Array.isArray(value.goals)) return;
      preferences = {...blankPreferences(),...value}; submitted = true; quizView.hidden = true; resultView.hidden = false; renderRecommendations();
    } catch { storageAvailable = false; }
  }
  function interestText(value) { return interestLabels[value] ? t(interestLabels[value]) : value; }
  function goalText(value) { return goalLabels[value] ? t(goalLabels[value]) : value; }
  function reasonText(reason) {
    let value = reason.value || '';
    if (reason.key === 'reasonInterest') value = interestText(value);
    if (reason.key === 'reasonGoal') value = goalText(value);
    if (reason.key === 'reasonLocation') value = cityLabel(value);
    if (reason.key === 'reasonFormat') value = formatLabel(value);
    if (reason.key === 'reasonWithinBudget') value = new Intl.NumberFormat(language === 'kk' ? 'kk-KZ' : 'ru-RU').format(Number(value));
    return t(reason.key).replace('{value}',value);
  }
  function recommendationCard(entry) {
    const item = entry.item; const card = make('article','opportunity-card recommendation-card');
    const meta = make('div','card-meta');
    meta.append(make('span','tag',categoryLabel(item.category)));
    meta.append(make('span','status-badge ' + (entry.confidence === 'verified' ? 'status-accepting' : 'status-unknown'),entry.confidence === 'verified' ? t('verifyVerified') : verificationLabel(item.verificationStatus)));
    const matchKey = entry.matchLevel === 'excellent' ? 'matchExcellent' : entry.matchLevel === 'good' ? 'matchGood' : 'matchPossible';
    card.append(meta,make('span','match-label',t(matchKey)),make('h4','',localized(item.title)),make('p','card-organization',item.organization || t('unknownValue')),make('p','card-description',localized(item.description)));
    const details = make('div','card-details'); const deadline = deadlineInfo(item);
    details.append(make('span','','⌖ ' + cityLabel(item.city) + ' · ' + formatLabel(item.format)),make('span','','₸ ' + costLabel(item)),make('span','deadline-text','◷ ' + deadline.label));
    card.append(details,make('h5','why-title',t('whyRecommend')));
    const reasons = make('ul','reason-list');
    entry.reasons.forEach((reason) => reasons.append(make('li','',reasonText(reason))));
    card.append(reasons);
    const more = make('button','card-link',t('detail') + ' ↗'); more.type = 'button'; more.dataset.opportunityId = item.id; card.append(more);
    return card;
  }
  function renderRecommendations() {
    if (!submitted || !catalogReady) return;
    const ranked = window.QADAM_RECOMMENDER.rankOpportunities(opportunities,preferences);
    const verified = ranked.filter((entry) => entry.confidence === 'verified');
    const needsReview = ranked.filter((entry) => entry.confidence !== 'verified');
    resultCount.textContent = verified.length + ' ' + t('recommendCount') + (needsReview.length ? ' · ' + needsReview.length + ' ' + t('reviewGroupTitle').toLocaleLowerCase(language) : '');
    resultSummary.replaceChildren(make('span','',t('recommendDisclosure')),make('span','storage-note',storageAvailable ? t('savedLocally') : t('sessionOnly')));
    verifiedResults.replaceChildren();
    if (!verified.length) {
      const empty = make('div','empty-state recommendation-empty');
      empty.append(make('p','',t('recommendNone')),make('p','empty-tips',t('recommendNoResultsTips')));
      verifiedResults.append(empty);
    } else verified.forEach((entry) => verifiedResults.append(recommendationCard(entry)));
    reviewResults.replaceChildren(); needsReview.forEach((entry) => reviewResults.append(recommendationCard(entry)));
    reviewGroup.hidden = !needsReview.length;
  }
  function submitPreferences(event) {
    if (event) event.preventDefault();
    if (stepIndex < 0 || stepIndex >= steps.length) {
      stepIndex = steps.length - 1;
      renderQuiz();
      document.querySelector('#quiz-submit').focus({preventScroll:true});
      return;
    }
    collectCurrentStep();
    const error = validateCurrentStep();
    if (error) { showQuizError(error); return; }
    if (!catalogReady) { showQuizError(t('loading')); return; }
    submitted = true; persistPreferences(); quizView.hidden = true; resultView.hidden = false; renderRecommendations();
    document.querySelector('#recommendations-title').focus({preventScroll:true});
  }
  function handleRecommendationClick(event) {
    const button = event.target.closest('[data-opportunity-id]'); if (!button) return;
    const item = opportunities.find((entry) => entry.id === button.dataset.opportunityId);
    if (item) showDetails(item);
  }
  function resetPreferences() {
    storageAvailable = window.QADAM_RECOMMENDER.storageRemove(preferenceStorageKey);

    preferences = blankPreferences(); submitted = false; stepIndex = 0; resultView.hidden = true; quizView.hidden = false;
    if (preferenceStatus) preferenceStatus.textContent = storageAvailable ? '' : t('sessionOnly');
    renderQuiz(); document.querySelector('#recommendations-title').focus();
  }

  document.querySelectorAll('[data-lang]').forEach((button) => button.addEventListener('click',() => setLanguage(button.dataset.lang)));
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => button.addEventListener('click',() => setTheme(theme === 'dark' ? 'light' : 'dark')));
  Object.values(filters).forEach((control) => control.addEventListener(control === filters.search ? 'input' : 'change',renderCatalog));
  document.querySelector('#reset-filters').addEventListener('click',resetFilters);
  preferencesForm.addEventListener('change',(event) => {
    const changedControl = event.target;
    const changedName = changedControl.name;
    const changedValue = changedControl.value;
    collectCurrentStep();
    if (['format','budget'].includes(changedName)) {
      renderQuiz();
      const replacement = [...preferencesForm.elements].find((control) => control.name === changedName && control.value === changedValue);
      replacement?.focus({preventScroll:true});
    }
  });
  document.querySelector('#quiz-next').addEventListener('click',() => {
    if (stepIndex >= steps.length-1) {
      document.querySelector('#quiz-submit').focus({preventScroll:true});
      return;
    }
    collectCurrentStep(); const error = validateCurrentStep(); if (error) { showQuizError(error); return; }
    stepIndex += 1; renderQuiz();
    const nextControl = stepIndex === steps.length-1 ? document.querySelector('#quiz-submit') : document.querySelector('#quiz-next');
    nextControl.focus({preventScroll:true});
  });
  document.querySelector('#quiz-back').addEventListener('click',() => {
    collectCurrentStep(); stepIndex = Math.max(0,stepIndex-1); renderQuiz();
  });
  document.querySelector('#quiz-skip').addEventListener('click',() => {
    const field = steps[stepIndex].field;
    if (field === 'interests' || field === 'goals') preferences[field] = [];
    else if (field === 'format') { preferences.format = 'online'; preferences.city = ''; }
    else if (field === 'budget') { preferences.budget = 'any'; preferences.maxCostKzt = ''; }
    else preferences[field] = 'any';
    if (stepIndex === steps.length-1) submitPreferences();
    else { stepIndex += 1; renderQuiz(); }
  });
  preferencesForm.addEventListener('submit',submitPreferences);
  document.querySelector('#edit-preferences').addEventListener('click',() => {
    submitted = false; stepIndex = 0; resultView.hidden = true; quizView.hidden = false; renderQuiz();
    document.querySelector('#recommendations-title').focus();
  });
  document.querySelector('#reset-preferences').addEventListener('click',resetPreferences);
  verifiedResults.addEventListener('click',handleRecommendationClick);
  reviewResults.addEventListener('click',handleRecommendationClick);
  catalog.addEventListener('click',(event) => {
    const button = event.target.closest('[data-opportunity-id]'); if (!button) return;
    const item = opportunities.find((entry) => entry.id === button.dataset.opportunityId);
    if (item) showDetails(item);
  });
  dialog.querySelector('.dialog-close').addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',(event) => { if (event.target === dialog) dialog.close(); });
  dialogContent.addEventListener('click',async (event) => {
    const link = event.target.closest('[data-action-link]');
    if (link && link.dataset.actionLink !== 'source') {
      const item = opportunities.find((entry) => entry.id === link.dataset.opportunityId);
      if (item) {
        const saved = writeActionState(item,'opened',link.dataset.actionLink);
        window.setTimeout(() => {
          if (dialog.open && activeOpportunity?.id === item.id) {
            showDetails(item);
            const state = dialogContent.querySelector('.action-state');
            if (state && !saved) state.textContent += ' ' + t('actionNotSaved');
          }
        },0);
      }
      return;
    }
    const confirm = event.target.closest('[data-confirm-action]');
    if (confirm) {
      const item = opportunities.find((entry) => entry.id === confirm.dataset.confirmAction);
      if (item) {
        const saved = writeActionState(item,'completed',readActionStates()[item.id]?.channel || 'contact');
        showDetails(item);
        if (!saved) { const state = dialogContent.querySelector('.action-state'); if (state) state.textContent += ' ' + t('actionNotSaved'); }
      }
      return;
    }
    if (event.target.closest('[data-clear-actions]')) {
      try { localStorage.removeItem(actionStorageKey); showDetails(activeOpportunity); }
      catch {
        const state = dialogContent.querySelector('.action-state');
        if (state) state.textContent = t('actionClearError');
      }
      return;
    }
    if (event.target.closest('[data-copy-message]')) {
      const section = event.target.closest('.message-tools');
      const textArea = section?.querySelector('.message-draft');
      const feedback = section?.querySelector('.message-feedback');
      const copied = await window.QADAM_RECOMMENDER.copyText(textArea.value,navigator.clipboard);
      feedback.textContent = copied ? t('copySuccess') : t('copyError');
      if (!copied) { textArea.focus(); textArea.select(); }
    }
  });
  menuButton.addEventListener('click',() => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded',String(!open)); nav.classList.toggle('is-open',!open);
    menuButton.querySelector('.sr-only').textContent = open ? t('menuLabel') : (language === 'kk' ? 'Мәзірді жабу' : 'Закрыть меню');
  });
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click',() => {
    nav.classList.remove('is-open'); menuButton.setAttribute('aria-expanded','false');
  }));
  year.textContent = new Date().getFullYear();
  setTheme(theme); renderQuiz(); setLanguage(language);

  async function loadCatalog() {
    try {
      const response = await fetch(new URL('data/opportunities.json?v=9',document.baseURI));
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (!data || !Array.isArray(data.opportunities)) throw new Error('Invalid catalog format');
      opportunities = data.opportunities.filter((item) => item && typeof item === 'object' && item.isTestData !== true);
      renderFilterCities(); renderCatalog(); catalogReady = true; renderQuiz(); restorePreferences();
    } catch (error) {
      catalog.replaceChildren(make('div','error-state',t('loadError')));
      status.textContent = t('loadError'); catalog.setAttribute('aria-busy','false');
      console.error('QADAM catalog could not be loaded:',error);
    }
  }
  loadCatalog();
})();





