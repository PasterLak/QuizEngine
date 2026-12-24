import { store, storage } from './store.js';
import { setupCategories, updateQuestionCountDisplay, updateResumeButtonVisibility, getQuestionsByCategory } from './menu.js';
import { startQuizFlow, resumeQuizFlow, showQuestion, submitAnswer, undoAnswer, startRepeatIncorrectFlow } from './quiz.js';

const themeBtn = document.getElementById('theme-toggle-btn');
const savedTheme = localStorage.getItem('theme') || 'light';
if (savedTheme === 'dark') {
    themeBtn.textContent = '☀️';
} else {
    themeBtn.textContent = '🌙';
}

themeBtn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('theme', 'light');
        themeBtn.textContent = '🌙';
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        themeBtn.textContent = '☀️';
    }
});

document.getElementById('study-mode')?.addEventListener('change', (e) => {
    const target = e.target;
    const infoStudy = document.getElementById('study-mode-info');
    const examMode = document.getElementById('exam-mode');
    const examModeInfo = document.getElementById('exam-mode-info');
    const categorySelect = document.getElementById('category-select');
    const shuffleQuestions = document.getElementById('shuffle-questions');
    const shuffleOptions = document.getElementById('shuffle-options');
    const startBtn = document.getElementById('start-btn');
    const questionCountDisplay = document.getElementById('question-count-display');
    
    if (target.checked) {
        examMode.checked = false;
        examModeInfo.style.display = 'none';
        infoStudy.style.display = 'block';
        
        categorySelect.disabled = store.allQuestions.length === 0;
        shuffleQuestions.disabled = false;
        shuffleOptions.disabled = false;
        startBtn.textContent = 'Start New Quiz';
        questionCountDisplay.style.display = 'block';
        
        updateResumeButtonVisibility();
        const subject = document.getElementById('subject-select').value;
        const practiceIncorrectBtn = document.getElementById('practice-incorrect-btn');
        if (subject && store.incorrectIdsBySubject[subject] && store.incorrectIdsBySubject[subject].length > 0) {
            practiceIncorrectBtn.style.display = 'inline-block';
        }
    } else {
        infoStudy.style.display = 'none';
    }
});

document.getElementById('exam-mode')?.addEventListener('change', (e) => {
    const target = e.target;
    const info = document.getElementById('exam-mode-info');
    const infoStudy = document.getElementById('study-mode-info');
    const studyMode = document.getElementById('study-mode');
    const categorySelect = document.getElementById('category-select');
    const shuffleQs = document.getElementById('shuffle-questions');
    const shuffleOpts = document.getElementById('shuffle-options');
    const startBtn = document.getElementById('start-btn');
    const countDisplay = document.getElementById('question-count-display');
    const resumeBtn = document.getElementById('resume-progress-btn');
    const clearBtn = document.getElementById('clear-stats-btn');
    const practiceBtn = document.getElementById('practice-incorrect-btn');
    const subject = document.getElementById('subject-select').value;
    
    if (target.checked) {
        studyMode.checked = false;
        infoStudy.style.display = 'none';
        
        info.style.display = 'block';
        categorySelect.disabled = true;
        shuffleQs.disabled = true;
        shuffleOpts.disabled = true;
        startBtn.textContent = 'Start Exam 🎓';
        countDisplay.style.display = 'none';
        
        resumeBtn.style.display = 'none';
        clearBtn.style.display = 'none';
        practiceBtn.style.display = 'none';
    } else {
        info.style.display = 'none';
        categorySelect.disabled = store.allQuestions.length === 0;
        shuffleQs.disabled = false;
        shuffleOpts.disabled = false;
        startBtn.textContent = 'Start New Quiz';
        countDisplay.style.display = 'block';
        
        updateResumeButtonVisibility();
        if (subject && store.incorrectIdsBySubject[subject] && store.incorrectIdsBySubject[subject].length > 0) {
            practiceBtn.style.display = 'inline-block';
        }
    }
});

async function init() {
    storage.load();
    try {
        const res = await fetch('questions/subjects.json');
        if (!res.ok) throw new Error('questions/subjects.json not found');
        const subjects = await res.json();
        store.subjects = subjects;
        
        const select = document.getElementById('subject-select');
        select.innerHTML = '<option value="">Select subject...</option>';
        subjects.forEach((sub) => {
            const opt = document.createElement('option');
            opt.value = sub.folder;
            opt.textContent = sub.icon ? `${sub.icon} ${sub.name}` : sub.name;
            select.appendChild(opt);
        });
        
        select.disabled = false;
        const lastSubject = localStorage.getItem('last_subject');
        if (lastSubject && subjects.some((s) => s.folder === lastSubject)) {
            select.value = lastSubject;
            select.dispatchEvent(new Event('change'));
        }

        updateResumeButtonVisibility();
        
        if (document.getElementById('study-mode').checked) {
            document.getElementById('study-mode')?.dispatchEvent(new Event('change'));
        }
        if (document.getElementById('exam-mode').checked) {
            document.getElementById('exam-mode')?.dispatchEvent(new Event('change'));
        }
    } catch (error) {
        const errEl = document.getElementById('setup-error');
        if (errEl) errEl.textContent = 'Error: Create subjects.json file with subject folder names.';
    }
}

document.getElementById('category-select')?.addEventListener('change', (event) => {
    const target = event.target;
    localStorage.setItem('last_category', target.value);
    updateQuestionCountDisplay();
});

const LANGUAGE_NAMES = { en: 'English', de: 'Deutsch', pl: 'Polski', pt: 'Português', 'pt-BR': 'Português (Brasil)', es: 'Español', fr: 'Français', it: 'Italiano', gr: 'Ελληνικά', bg: 'Български', ru: 'Русский', uk: 'Українська' };

// Flags as inline SVG (30x20): Windows renders flag emoji as plain letters.
const h3 = (a, b, c) => `<rect width="30" height="20" fill="${a}"/><rect y="6.67" width="30" height="6.67" fill="${b}"/><rect y="13.33" width="30" height="6.67" fill="${c}"/>`;
const v3 = (a, b, c) => `<rect width="10" height="20" fill="${a}"/><rect x="10" width="10" height="20" fill="${b}"/><rect x="20" width="10" height="20" fill="${c}"/>`;
const FLAG_SVGS = {
    en: '<clipPath id="fc"><rect width="30" height="20"/></clipPath><g clip-path="url(#fc)"><rect width="30" height="20" fill="#012169"/><path d="M0,0 30,20M30,0 0,20" stroke="#fff" stroke-width="4"/><path d="M0,0 30,20M30,0 0,20" stroke="#C8102E" stroke-width="1.5"/><path d="M15,0V20M0,10H30" stroke="#fff" stroke-width="6"/><path d="M15,0V20M0,10H30" stroke="#C8102E" stroke-width="3.5"/></g>',
    de: h3('#000', '#DD0000', '#FFCE00'),
    bg: h3('#fff', '#00966E', '#D62612'),
    ru: h3('#fff', '#0039A6', '#D52B1E'),
    uk: '<rect width="30" height="20" fill="#0057B7"/><rect y="10" width="30" height="10" fill="#FFD700"/>',
    pl: '<rect width="30" height="20" fill="#fff"/><rect y="10" width="30" height="10" fill="#DC143C"/>',
    es: '<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>',
    pt: '<rect width="30" height="20" fill="#FF0000"/><rect width="12" height="20" fill="#006600"/><circle cx="12" cy="10" r="4" fill="#FFCC00"/><circle cx="12" cy="10" r="2.4" fill="#FF0000"/>',
    'pt-BR': '<rect width="30" height="20" fill="#009C3B"/><path d="M15,2 28,10 15,18 2,10Z" fill="#FFDF00"/><circle cx="15" cy="10" r="4.2" fill="#002776"/>',
    fr: v3('#0055A4', '#fff', '#EF4135'),
    it: v3('#009246', '#fff', '#CE2B37'),
    gr: '<rect width="30" height="20" fill="#0D5EAF"/><path d="M0,3.33H30M0,10H30M0,16.67H30" stroke="#fff" stroke-width="2.22"/><rect width="11.1" height="11.1" fill="#0D5EAF"/><path d="M5.55,0V11.1M0,5.55H11.1" stroke="#fff" stroke-width="2.22"/>'
};

function flagSvg(lang) {
    const inner = FLAG_SVGS[lang] || `<rect width="30" height="20" fill="#888"/><text x="15" y="14" font-size="10" text-anchor="middle" fill="#fff" font-family="sans-serif">${lang.toUpperCase()}</text>`;
    return `<svg viewBox="0 0 30 20" width="30" height="20" aria-hidden="true">${inner}</svg>`;
}

let selectedLanguage = '';

function getSubjectLanguages(subject) {
    const sub = (store.subjects || []).find((s) => s.folder === subject);
    return sub && Array.isArray(sub.languages) && sub.languages.length > 0 ? sub.languages : [];
}

// The first listed language lives in questions.json, every other one in questions.<lang>.json.
export function getQuestionsPath(subject, lang) {
    const langs = getSubjectLanguages(subject);
    if (!lang || langs.length === 0 || lang === langs[0]) return `questions/${subject}/questions.json`;
    return `questions/${subject}/questions.${lang}.json`;
}

function renderLanguageFlags(subject) {
    const row = document.getElementById('language-row');
    const box = document.getElementById('language-flags');
    const langs = getSubjectLanguages(subject);
    box.innerHTML = '';
    if (langs.length < 2) {
        row.style.display = 'none';
        selectedLanguage = langs[0] || '';
        return selectedLanguage;
    }
    const saved = localStorage.getItem(`last_language_${subject}`) || localStorage.getItem('last_language');
    selectedLanguage = langs.includes(saved) ? saved : langs[0];
    langs.forEach((lang) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flag-btn' + (lang === selectedLanguage ? ' selected' : '');
        btn.dataset.lang = lang;
        btn.title = LANGUAGE_NAMES[lang] || lang;
        btn.setAttribute('aria-label', btn.title);
        btn.setAttribute('aria-pressed', String(lang === selectedLanguage));
        btn.innerHTML = flagSvg(lang);
        btn.addEventListener('click', () => selectLanguage(subject, lang));
        box.appendChild(btn);
    });
    row.style.display = '';
    // Bring the selected flag into view once the row has its layout.
    requestAnimationFrame(() => {
        const selectedBtn = box.querySelector('.flag-btn.selected');
        if (selectedBtn) {
            const left = selectedBtn.offsetLeft - box.offsetLeft - (box.clientWidth - selectedBtn.offsetWidth) / 2;
            box.scrollTo({ left: Math.max(0, left), behavior: 'instant' });
        }
        updateFlagScrollHints();
    });
    return selectedLanguage;
}

// Show fades and arrow buttons on the sides of the flag row that still have flags to scroll to.
function updateFlagScrollHints() {
    const row = document.getElementById('language-row');
    const box = document.getElementById('language-flags');
    const max = box.scrollWidth - box.clientWidth;
    row.classList.toggle('more-left', box.scrollLeft > 2);
    row.classList.toggle('more-right', box.scrollLeft < max - 2);
}

document.getElementById('language-flags')?.addEventListener('scroll', updateFlagScrollHints, { passive: true });
window.addEventListener('resize', updateFlagScrollHints);
document.querySelectorAll('.flag-scroll-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        const box = document.getElementById('language-flags');
        const step = Math.max(120, box.clientWidth * 0.6);
        box.scrollBy({ left: btn.classList.contains('left') ? -step : step, behavior: 'smooth' });
    });
});
// Vertical mouse wheel scrolls the flag row sideways.
document.getElementById('language-flags')?.addEventListener('wheel', (e) => {
    const box = e.currentTarget;
    if (box.scrollWidth <= box.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    box.scrollLeft += e.deltaY;
}, { passive: false });

function selectLanguage(subject, lang) {
    if (lang === selectedLanguage) return;
    selectedLanguage = lang;
    document.querySelectorAll('#language-flags .flag-btn').forEach((b) => {
        const on = b.dataset.lang === lang;
        b.classList.toggle('selected', on);
        b.setAttribute('aria-pressed', String(on));
    });
    localStorage.setItem(`last_language_${subject}`, lang);
    localStorage.setItem('last_language', lang);
    loadSubject(subject, lang);
}

function getSelectedLanguage() {
    return document.getElementById('language-row').style.display === 'none' ? '' : selectedLanguage;
}

document.getElementById('subject-select')?.addEventListener('change', (event) => {
    const subject = event.target.value;
    const lang = subject ? renderLanguageFlags(subject) : '';
    if (!subject) document.getElementById('language-row').style.display = 'none';
    loadSubject(subject, lang);
});

let loadRequestId = 0;

async function loadSubject(subject, lang) {
    const requestId = ++loadRequestId;
    const practiceBtn = document.getElementById('practice-incorrect-btn');
    const categorySelect = document.getElementById('category-select');
    const startBtn = document.getElementById('start-btn');
    const openEditorBtn = document.getElementById('open-editor-btn');
    const countDisplay = document.getElementById('question-count-display');
    const setupError = document.getElementById('setup-error');
    
    practiceBtn.style.display = 'none';
    store.allQuestions = [];
    store.currentQuestionsJson = null;

    if (!subject) {
        setupError.textContent = '';
        categorySelect.disabled = true;
        startBtn.disabled = true;
        openEditorBtn.disabled = true;
        countDisplay.textContent = '';
        updateResumeButtonVisibility();
        return;
    }

    localStorage.setItem('last_subject', subject);
    setupError.textContent = 'Loading...';
    categorySelect.disabled = true;
    startBtn.disabled = true;
    openEditorBtn.disabled = true;
    countDisplay.textContent = '';
    
    try {
        const path = getQuestionsPath(subject, lang);
        const res = await fetch(path);
        const data = res.ok ? await res.json() : null;
        // Another subject or language was picked while this one was loading.
        if (requestId !== loadRequestId) return;
        if (data) {
            store.currentQuestionsJson = JSON.stringify(data, null, 2);
            store.allQuestions = data.questions || [];
        }
    } catch (e) {
        if (requestId !== loadRequestId) return;
    }

    if (store.allQuestions.length === 0) {
        setupError.textContent = `No questions found in ${getQuestionsPath(subject, lang)}`;
        updateResumeButtonVisibility();
        return;
    }

    if (store.incorrectIdsBySubject[subject] && store.incorrectIdsBySubject[subject].length > 0) {
        store.incorrectIdsBySubject[subject] = store.incorrectIdsBySubject[subject].filter((id) => store.allQuestions.some((q) => q.id === id));
        storage.saveIncorrect();
        
        if (store.incorrectIdsBySubject[subject].length > 0) {
            practiceBtn.style.display = 'inline-block';
            practiceBtn.textContent = `Practice Incorrect [${store.incorrectIdsBySubject[subject].length}]`;
        }
    }

    if (store.starredIdsBySubject[subject] && store.starredIdsBySubject[subject].length > 0) {
        store.starredIdsBySubject[subject] = store.starredIdsBySubject[subject].filter((id) => store.allQuestions.some((q) => q.id === id));
        storage.saveStarred();
    }

    setupError.textContent = '';
    setupCategories();
    
    if (!document.getElementById('exam-mode').checked) {
        categorySelect.disabled = false;
    }
    
    startBtn.disabled = false;
    openEditorBtn.disabled = false;
    updateQuestionCountDisplay();
    updateResumeButtonVisibility();
    
    if (document.getElementById('exam-mode').checked) {
        const resumeBtn = document.getElementById('resume-progress-btn');
        const clearBtn = document.getElementById('clear-stats-btn');
        if (resumeBtn) resumeBtn.style.display = 'none';
        if (clearBtn) clearBtn.style.display = 'none';
        practiceBtn.style.display = 'none';
    }
}

document.getElementById('open-editor-btn')?.addEventListener('click', () => {
    const subject = document.getElementById('subject-select').value;
    if (!subject) return;
    const lang = getSelectedLanguage();
    window.open(`editor.html?subject=${encodeURIComponent(subject)}${lang ? `&lang=${encodeURIComponent(lang)}` : ''}`, '_blank');
});

document.getElementById('quiz-open-editor-btn')?.addEventListener('click', () => {
    const subject = document.getElementById('subject-select').value;
    if (!subject) return;
    
    const lang = getSelectedLanguage();
    let url = `editor.html?subject=${encodeURIComponent(subject)}${lang ? `&lang=${encodeURIComponent(lang)}` : ''}`;
    
    if (store.filteredQuestions && store.filteredQuestions.length > 0 && store.currentQuestionIndex < store.filteredQuestions.length) {
        const currentQ = store.filteredQuestions[store.currentQuestionIndex];
        if (currentQ && currentQ.id) {
            url += `&scrollId=${encodeURIComponent(currentQ.id)}`;
        }
    }
    
    window.open(url, '_blank');
});

document.getElementById('star-container')?.addEventListener('click', () => {
    const subject = document.getElementById('subject-select').value;
    if (store.currentQuestionIndex >= store.filteredQuestions.length) return;
    
    const q = store.filteredQuestions[store.currentQuestionIndex];
    if (!q) return;

    if (!store.starredIdsBySubject[subject]) {
        store.starredIdsBySubject[subject] = [];
    }

    const starBtn = document.getElementById('star-btn');
    const idx = store.starredIdsBySubject[subject].indexOf(q.id);
    
    if (idx === -1) {
        store.starredIdsBySubject[subject].push(q.id);
        starBtn.textContent = '★';
        starBtn.classList.add('starred');
    } else {
        store.starredIdsBySubject[subject].splice(idx, 1);
        starBtn.textContent = '☆';
        starBtn.classList.remove('starred');
    }
    
    storage.saveStarred();
});

document.getElementById('start-btn')?.addEventListener('click', () => {
    if (!document.getElementById('exam-mode').checked) {
        const selectedCategory = document.getElementById('category-select').value;
        store.filteredQuestions = getQuestionsByCategory(selectedCategory);
    }
    
    store.answeredQuestions = {};
    startQuizFlow();
});

document.getElementById('repeat-incorrect-btn')?.addEventListener('click', () => {
    startRepeatIncorrectFlow();
});

document.getElementById('resume-progress-btn')?.addEventListener('click', () => {
    if (!store.quizProgress) return;
    resumeQuizFlow(store.quizProgress);
});

document.getElementById('clear-stats-btn')?.addEventListener('click', () => {
    const subject = document.getElementById('subject-select').value;
    delete store.incorrectIdsBySubject[subject];
    storage.saveIncorrect();
    if (store.quizProgress && store.quizProgress.subject === subject) storage.clearProgress();
    const practiceBtn = document.getElementById('practice-incorrect-btn');
    practiceBtn.style.display = 'none';
    practiceBtn.textContent = 'Practice Incorrect [0]';
    updateResumeButtonVisibility();
    
    if (document.getElementById('exam-mode').checked) {
        document.getElementById('resume-progress-btn').style.display = 'none';
        document.getElementById('clear-stats-btn').style.display = 'none';
    }
});

document.getElementById('practice-incorrect-btn')?.addEventListener('click', () => {
    const subject = document.getElementById('subject-select').value;
    if (!subject || !store.incorrectIdsBySubject[subject]) return;
    
    store.filteredQuestions = store.allQuestions.filter((q) => store.incorrectIdsBySubject[subject].includes(q.id));
    storage.clearProgress();
    store.answeredQuestions = {};
    
    document.getElementById('exam-mode').checked = false;
    document.getElementById('exam-mode-info').style.display = 'none';
    document.getElementById('category-select').disabled = false;
    document.getElementById('shuffle-questions').disabled = false;
    document.getElementById('shuffle-options').disabled = false;
    document.getElementById('start-btn').textContent = 'Start New Quiz';
    document.getElementById('question-count-display').style.display = 'block';
    
    startQuizFlow();
});

document.getElementById('submit-btn')?.addEventListener('click', () => {
    if (store.studyMode) return;
    submitAnswer();
});

document.getElementById('next-btn')?.addEventListener('click', () => {
    store.currentQuestionIndex++;
    storage.saveProgress({ pendingAdvance: false });
    showQuestion();
});

document.getElementById('prev-btn')?.addEventListener('click', () => {
    if (store.currentQuestionIndex > 0) {
        store.currentQuestionIndex--;
        storage.saveProgress({ pendingAdvance: false });
        showQuestion();
    }
});

// In study mode the submit button is always hidden, so it says nothing about the question being answered.
function isAdvancePending() {
    return !store.studyMode && document.getElementById('submit-btn').style.display === 'none';
}

document.getElementById('exit-btn')?.addEventListener('click', () => {
    document.getElementById('quiz-container').style.display = 'none';
    document.getElementById('setup-container').style.display = 'block';
    
    const subject = document.getElementById('subject-select').value;
    const practiceBtn = document.getElementById('practice-incorrect-btn');
    
    if (store.incorrectIdsBySubject[subject] && store.incorrectIdsBySubject[subject].length > 0) {
        practiceBtn.style.display = 'inline-block';
        practiceBtn.textContent = `Practice Incorrect [${store.incorrectIdsBySubject[subject].length}]`;
    } else {
        practiceBtn.style.display = 'none';
    }

    storage.saveProgress({ pendingAdvance: isAdvancePending() });
    setupCategories();
    updateQuestionCountDisplay();
    updateResumeButtonVisibility();
    
    if (document.getElementById('exam-mode').checked) {
        document.getElementById('resume-progress-btn').style.display = 'none';
        document.getElementById('clear-stats-btn').style.display = 'none';
        practiceBtn.style.display = 'none';
    }
});

// The editor stays open while another subject or language can be picked here.
function isCurrentFile(subject, lang) {
    return document.getElementById('subject-select').value === subject && getSelectedLanguage() === lang;
}

// Returns whether the data was applied.
window.updateQuizData = function(jsonString, subject, lang) {
    if (!isCurrentFile(subject, lang)) return false;
    try {
        const data = JSON.parse(jsonString);
        store.currentQuestionsJson = jsonString;
        store.allQuestions = data.questions || [];
        
        if (document.getElementById('setup-container').style.display !== 'none') {
            setupCategories();
            updateQuestionCountDisplay();
        } else {
            for (let i = 0; i < store.filteredQuestions.length; i++) {
                const updatedQ = store.allQuestions.find((q) => q.id === store.filteredQuestions[i].id);
                if (updatedQ) {
                    store.filteredQuestions[i] = updatedQ;
                }
            }
            
            for (let i = 0; i < store.incorrectQuestions.length; i++) {
                const updatedQ = store.allQuestions.find((q) => q.id === store.incorrectQuestions[i].id);
                if (updatedQ) {
                    store.incorrectQuestions[i] = updatedQ;
                }
            }
            
            if (store.currentQuestionIndex < store.filteredQuestions.length) {
                const q = store.filteredQuestions[store.currentQuestionIndex];
                
                // The answer may have changed, so an already answered question is asked again.
                undoAnswer(q);
                showQuestion();
            }
        }
        return true;
    } catch (e) {
        return false;
    }
};

window.getCurrentQuestionsJson = function (subject, lang) {
    return isCurrentFile(subject, lang) ? store.currentQuestionsJson : null;
};

window.addEventListener('beforeunload', () => {
    if (document.getElementById('quiz-container').style.display !== 'none') {
        storage.saveProgress({ pendingAdvance: isAdvancePending() });
    }
});

window.addEventListener('keydown', (e) => {
    const quizContainer = document.getElementById('quiz-container');
    if (quizContainer.style.display === 'none') return;

    if (document.activeElement && document.activeElement.tagName === 'TEXTAREA') {
        if (e.key === 'Escape') {
            document.activeElement.blur();
            return;
        }
        
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            const submitBtn = document.getElementById('submit-btn');
            const nextBtn = document.getElementById('next-btn');
            
            if (submitBtn.style.display !== 'none' && !submitBtn.disabled) {
                document.activeElement.blur();
                submitBtn.click();
            } else if (nextBtn.style.display !== 'none' && !nextBtn.disabled) {
                nextBtn.click();
            }
        }
        return;
    }

    if (e.key === 'Escape') {
        document.getElementById('exit-btn')?.click();
        return;
    }
    
    if (e.key === 'Backspace') {
        e.preventDefault();
        const prevBtn = document.getElementById('prev-btn');
        if (prevBtn.style.display !== 'none' && !prevBtn.disabled) {
            prevBtn.click();
        }
        return;
    }

    if (e.key === 'Enter') {
        e.preventDefault();
        const submitBtn = document.getElementById('submit-btn');
        const nextBtn = document.getElementById('next-btn');
        
        if (submitBtn.style.display !== 'none' && !submitBtn.disabled) {
            submitBtn.click();
        } else if (nextBtn.style.display !== 'none' && !nextBtn.disabled) {
            nextBtn.click();
        }
        return;
    }

    const num = parseInt(e.key);
    if (num >= 1 && num <= 4) {
        const inputs = document.querySelectorAll('.option-label input');
        if (inputs.length >= num) {
            const targetInput = inputs[num - 1];
            if (!targetInput.disabled) {
                if (targetInput.type === 'radio') {
                    targetInput.checked = true;
                } else if (targetInput.type === 'checkbox') {
                    targetInput.checked = !targetInput.checked;
                }
            }
        }
    }
});

window.onload = init;