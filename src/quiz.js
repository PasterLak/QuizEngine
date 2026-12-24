import { store, storage } from './store.js';
import { getAnswerSimilarity, getWordCount } from './utils.js';

function getQuestionPoints(q) {
    if (q.points !== undefined && q.points !== null) return Number(q.points);
    if (q.questionType === 1) return 1;
    if (q.questionType === 2) return 2;
    if (q.questionType === 3) return 5;
    return 1;
}

function renderTextFeedback(q) {
    const resultArea = document.getElementById('result-area');
    const ansState = store.answeredQuestions[q.id];
    const isCorrect = ansState.isCorrect;
    const textVal = ansState.selected || '';
    const correctAnswer = q.answers[0].text;
    const sim = getAnswerSimilarity(textVal, correctAnswer);
    
    let btnClass = isCorrect ? 'correct-override' : 'incorrect-override';
    let btnText = isCorrect ? 'Correct ✓' : 'Incorrect ✗';
    
    let html = `
        <div class="override-container">
            <button id="override-correctness-btn" class="override-btn ${btnClass}">
                ${btnText}
            </button>
            <span class="override-hint">Self-check: Click to override if auto-grading is wrong</span>
        </div>
        <div>Similarity: <strong>${sim.toFixed(1)}%</strong></div><br>
        <div><u>The correct answer is:</u><br><span id="correct-answer-text"></span></div>
    `;
    
    resultArea.innerHTML = html;
    document.getElementById('correct-answer-text').textContent = correctAnswer;
    
    const overrideBtn = document.getElementById('override-correctness-btn');
    overrideBtn.addEventListener('click', () => {
        const subjectSelect = document.getElementById('subject-select');
        const subject = subjectSelect.value;
        const wasCorrect = store.answeredQuestions[q.id].isCorrect;
        const isNowCorrect = !wasCorrect;
        
        store.answeredQuestions[q.id].isCorrect = isNowCorrect;
        store.answeredQuestions[q.id].earnedPoints = store.examMode && isNowCorrect ? getQuestionPoints(q) : 0;
        
        if (isNowCorrect) {
            store.correctCount++;
            store.incorrectCount = Math.max(0, store.incorrectCount - 1);
            if (store.examMode) store.examEarnedPoints += getQuestionPoints(q);
            
            store.incorrectQuestions = store.incorrectQuestions.filter(iq => iq.id !== q.id);
            if (store.incorrectIdsBySubject[subject]) {
                store.incorrectIdsBySubject[subject] = store.incorrectIdsBySubject[subject].filter(id => id !== q.id);
            }
        } else {
            store.correctCount = Math.max(0, store.correctCount - 1);
            store.incorrectCount++;
            if (store.examMode) {
                store.examEarnedPoints = Math.max(0, store.examEarnedPoints - getQuestionPoints(q));
            }
            
            if (!store.incorrectQuestions.some(iq => iq.id === q.id)) {
                store.incorrectQuestions.push(q);
            }
            if (!store.incorrectIdsBySubject[subject]) store.incorrectIdsBySubject[subject] = [];
            if (!store.incorrectIdsBySubject[subject].includes(q.id)) {
                store.incorrectIdsBySubject[subject].push(q.id);
            }
        }
        
        storage.saveIncorrect();
        
        const submitBtn = document.getElementById('submit-btn');
        storage.saveProgress({ pendingAdvance: submitBtn.style.display === 'none' });
        
        updateProgressDisplay();
        renderTextFeedback(q);
    });
}

export function updateProgressDisplay() {
    if (store.currentQuestionIndex >= store.filteredQuestions.length) return;
    const total = store.filteredQuestions.length;
    const progressText = `${store.currentQuestionIndex + 1} / ${total}`;

    const progressPercent = (store.currentQuestionIndex / total) * 100;
    const fill = document.getElementById('progress-bar-fill');
    if (fill) fill.style.width = `${progressPercent}%`;

    const progressTextEl = document.getElementById('progress-text');
    if (store.examMode) {
        progressTextEl.innerHTML = `Exam: <span class="score-green">${store.examEarnedPoints}</span> / ${store.examTotalPoints} <span class="score-divider">|</span> ${progressText}`;
        return;
    }

    if (store.studyMode) {
        progressTextEl.innerHTML = `Study Mode 📖 <span class="score-divider">|</span> ${progressText}`;
        return;
    }

    progressTextEl.innerHTML = `
        <span class="score-green">${store.correctCount}</span> / <span class="score-red">${store.incorrectCount}</span>
        <span class="score-divider">|</span>
        ${progressText}
    `;
}

export function showQuestion() {
    const resultArea = document.getElementById('result-area');
    const submitBtn = document.getElementById('submit-btn');
    const nextBtn = document.getElementById('next-btn');
    const prevBtn = document.getElementById('prev-btn');
    const headerEl = document.getElementById('header');
    
    resultArea.innerHTML = '';
    submitBtn.style.display = store.studyMode ? 'none' : 'inline-block';
    nextBtn.style.display = store.studyMode ? 'inline-block' : 'none';
    prevBtn.style.display = store.currentQuestionIndex > 0 ? 'inline-block' : 'none';
    
    headerEl.style.display = 'flex';
    
    const barContainer = document.getElementById('progress-bar-container');
    if (barContainer) barContainer.style.display = 'block';

    if (store.currentQuestionIndex >= store.filteredQuestions.length) {
        headerEl.style.display = 'none';
        
        const fill = document.getElementById('progress-bar-fill');
        if (fill) fill.style.width = `100%`;
        if (barContainer) barContainer.style.display = 'none';

        let html = '';
        
        if (store.examMode) {
            const percent = store.examTotalPoints > 0 ? (store.examEarnedPoints / store.examTotalPoints) * 100 : 0;
            const passed = percent >= 50;
            
            let grade = 5.0;
            if (passed) {
                grade = 4.0 - 3.0 * ((percent - 50) / 50);
            }
            
            const gradeStr = grade.toFixed(1);
            const resultColor = passed ? '#4CAF50' : '#f44336';
            const resultText = passed ? 'Passed! 🎉' : 'Failed 😢';
            
            html = `
                <div style="text-align:center; margin-top:40px;">
                    <h2 style="font-size:32px; margin-bottom:20px;">Exam Finished!</h2>
                    <div style="font-size:48px; font-weight:bold; margin-bottom:10px; color: ${resultColor};">
                        ${resultText}
                    </div>
                    <div style="font-size:36px; font-weight:bold; margin-bottom:10px; color: ${resultColor};">
                        Mark: ${gradeStr}
                    </div>
                    <div style="font-size:24px; margin-bottom:20px;">
                        Score: <strong>${store.examEarnedPoints} / ${store.examTotalPoints}</strong>
                    </div>
                    <div style="font-size:18px; margin-top:20px; color: var(--text-muted);">
                        ${passed ? 'Great job, you have enough points to pass the exam!' : 'You need at least 50% to pass. Keep practicing!'}
                    </div>
                </div>
            `;
        } else {
            const percent = store.filteredQuestions.length === 0 
                ? 0 
                : Math.round((store.correctCount / store.filteredQuestions.length) * 100);

            html = `
                <div style="text-align:center; margin-top:40px;">
                    <h2 style="font-size:32px; margin-bottom:20px;">
                        ${store.studyMode ? 'Study Mode Finished 📖' : 'Quiz Finished!'}
                    </h2>
            `;

            if (!store.studyMode) {
                html += `
                    <div style="font-size:48px; font-weight:bold; margin-bottom:20px;">
                        ${percent}%
                    </div>
                `;
                if (percent === 100) html += `<div style="font-size:22px; margin-top:20px;">Congratulations, all answers are correct! 🚀</div>`;
                else if (percent >= 80) html += `<div style="font-size:22px; margin-top:20px;">Great job, you got almost everything right! 🔥</div>`;
                else if (percent >= 60) html += `<div style="font-size:22px; margin-top:20px;">Good work, keep pushing and you'll master it! 💪</div>`;
                else if (percent >= 40) html += `<div style="font-size:22px; margin-top:20px;">Not bad, but there’s room for improvement. Keep practicing! 📘</div>`;
                else if (percent >= 20) html += `<div style="font-size:22px; margin-top:20px;">You’re getting started — keep going, you can do better! 🌱</div>`;
                else html += `<div style="font-size:22px; margin-top:20px;">Don’t give up — you can improve with practice! ⭐</div>`;
            }

            html += `</div>`;
        }

        const questionTextEl = document.getElementById('question-text');
        const inputContainer = document.getElementById('input-container');
        const categoryLetterEl = document.getElementById('category-letter');
        const categoryTopicEl = document.getElementById('category-topic');
        const questionFilenameEl = document.getElementById('question-filename');
        const desktopFilenameEl = document.getElementById('question-filename-desktop');
        const starContainerEl = document.getElementById('star-container');

        questionTextEl.innerHTML = html;
        inputContainer.innerHTML = '';
        submitBtn.style.display = 'none';
        nextBtn.style.display = 'none';
        prevBtn.style.display = 'none';
        categoryLetterEl.textContent = '';
        categoryTopicEl.textContent = '';
        questionFilenameEl.textContent = '';
        if (desktopFilenameEl) desktopFilenameEl.textContent = '';
        starContainerEl.style.display = 'none';
        
        const pointsEl = document.getElementById('question-points');
        if (pointsEl) pointsEl.style.display = 'none';

        const progressTextEl = document.getElementById('progress-text');
        if (store.examMode) {
            progressTextEl.innerHTML = `Exam: <span class="score-green">${store.examEarnedPoints}</span> / ${store.examTotalPoints}`;
        } else {
            progressTextEl.innerHTML = store.studyMode
                ? `Study Mode 📖`
                : `<span class="score-green">${store.correctCount}</span> / <span class="score-red">${store.incorrectCount}</span>`;
        }

        const quizOpenEditorBtn = document.getElementById('quiz-open-editor-btn');
        const repeatIncorrectBtn = document.getElementById('repeat-incorrect-btn');

        if (!store.studyMode && store.incorrectQuestions.length > 0) {
            quizOpenEditorBtn.style.display = 'none';
            repeatIncorrectBtn.style.display = 'inline-block';
            repeatIncorrectBtn.textContent = `🔁 Repeat Incorrect [${store.incorrectQuestions.length}]`;
        } else {
            quizOpenEditorBtn.style.display = 'inline-block';
            repeatIncorrectBtn.style.display = 'none';
        }

        storage.clearProgress();
        return;
    }

    const quizOpenEditorBtn = document.getElementById('quiz-open-editor-btn');
    const repeatIncorrectBtn = document.getElementById('repeat-incorrect-btn');
    
    quizOpenEditorBtn.style.display = 'inline-block';
    repeatIncorrectBtn.style.display = 'none';

    const q = store.filteredQuestions[store.currentQuestionIndex];
    store.currentQuestionType = q.questionType;
    const subjectSelect = document.getElementById('subject-select');
    const subject = subjectSelect.value;
    const starBtn = document.getElementById('star-btn');
    const starContainer = document.getElementById('star-container');

    starContainer.style.display = 'flex';
    if (store.starredIdsBySubject[subject] && store.starredIdsBySubject[subject].includes(q.id)) {
        starBtn.textContent = '★';
        starBtn.classList.add('starred');
    } else {
        starBtn.textContent = '☆';
        starBtn.classList.remove('starred');
    }

    updateProgressDisplay();
    
    const categoryLetterEl = document.getElementById('category-letter');
    const categoryTopicEl = document.getElementById('category-topic');
    const questionFilenameEl = document.getElementById('question-filename');
    const desktopFilenameEl = document.getElementById('question-filename-desktop');
    const questionTextEl = document.getElementById('question-text');
    const inputContainer = document.getElementById('input-container');
    
    let rawId = q.id || '';
    let formattedId = rawId.replace(/-0+(\d+)/g, '-$1');
    let desktopId = formattedId;
    if (formattedId.includes('-')) {
        desktopId = formattedId.split('-').pop();
    }
    
    categoryLetterEl.textContent = q.section || '';
    categoryTopicEl.textContent = q.topic || '';
    questionFilenameEl.textContent = formattedId;
    if (desktopFilenameEl) desktopFilenameEl.textContent = desktopId;
    
    questionTextEl.textContent = q.question;
    
    const pointsEl = document.getElementById('question-points');
    if (pointsEl) {
        const pts = getQuestionPoints(q);
        pointsEl.textContent = `${pts} pts`;
        pointsEl.style.display = 'inline-block';
    }

    inputContainer.innerHTML = '';

    const wasAnswered = store.answeredQuestions[q.id];

    if (store.studyMode) {
        resultArea.innerHTML = '<span class="study-mode-note">Study Mode active 📖: Only the correct answers are shown.</span>';
        storage.saveProgress({ pendingAdvance: false });
    } else if (wasAnswered) {
        submitBtn.style.display = 'none';
        nextBtn.style.display = 'inline-block';

        if (store.currentQuestionType === 3) {
            renderTextFeedback(q);
        }
    }

    if (store.currentQuestionType === 1 || store.currentQuestionType === 2) {
        const inputType = store.currentQuestionType === 1 ? 'radio' : 'checkbox';
        
        let displayOptions = [...q.answers];
        const shuffleOptionsCb = document.getElementById('shuffle-options');
        if (shuffleOptionsCb.checked && !wasAnswered) {
            displayOptions.sort(() => Math.random() - 0.5);
        }
        
        displayOptions.forEach((opt) => {
            const label = document.createElement('label');
            label.className = 'option-label';
            const input = document.createElement('input');
            input.type = inputType;
            input.name = 'quiz-option';
            input.value = opt.text;

            if (store.studyMode) {
                input.disabled = true;
                if (opt.correct) {
                    label.classList.add('correct-choice');
                    input.checked = true;
                }
            } else if (wasAnswered) {
                input.disabled = true;
                if (opt.correct) {
                    label.classList.add('correct-choice');
                }
                if (!opt.correct && wasAnswered.selected.includes(opt.text)) {
                    label.classList.add('incorrect-choice');
                }
                if (wasAnswered.selected.includes(opt.text)) {
                    input.checked = true;
                }
            }

            label.appendChild(input);
            label.appendChild(document.createTextNode(opt.text));
            inputContainer.appendChild(label);
        });
    } else {
        const textarea = document.createElement('textarea');
        textarea.id = 'text-answer';

        if (store.studyMode) {
            textarea.value = q.answers[0] ? q.answers[0].text : '';
            textarea.disabled = true;
        } else if (wasAnswered) {
            textarea.value = wasAnswered.selected || '';
            textarea.disabled = true;
        }

        inputContainer.appendChild(textarea);

        if (!textarea.disabled) {
            setTimeout(() => {
                const ta = document.getElementById('text-answer');
                if (ta) ta.focus();
            }, 50);
        }
    }
}

export function submitAnswer() {
    const q = store.filteredQuestions[store.currentQuestionIndex];
    const resultArea = document.getElementById('result-area');
    const subjectSelect = document.getElementById('subject-select');
    const subject = subjectSelect.value;
    let isCorrect = false;
    let earnedPoints = 0;

    if (store.currentQuestionType === 1) {
        const selected = document.querySelector('input[name="quiz-option"]:checked');
        const correctAnswerObj = q.answers.find(a => a.correct);
        const correctAnswer = correctAnswerObj ? correctAnswerObj.text : '';
        
        document.querySelectorAll('input[name="quiz-option"]').forEach((input) => {
            if (input.value === correctAnswer) {
                input.parentElement.classList.add('correct-choice');
            }
        });

        if (selected) {
            isCorrect = selected.value === correctAnswer;
            if (!isCorrect) {
                selected.parentElement.classList.add('incorrect-choice');
            }
        }
    } else if (store.currentQuestionType === 2) {
        const selectedElements = Array.from(document.querySelectorAll('input[name="quiz-option"]:checked'));
        const selected = selectedElements.map(el => el.value);
        const correctAnswers = q.answers.filter(a => a.correct).map(a => a.text);
        
        document.querySelectorAll('input[name="quiz-option"]').forEach((input) => {
            if (correctAnswers.includes(input.value)) {
                input.parentElement.classList.add('correct-choice');
            } else if (input.checked) {
                input.parentElement.classList.add('incorrect-choice');
            }
        });

        isCorrect = selected.length === correctAnswers.length && selected.every(val => correctAnswers.includes(val));
    } else {
        const textAnswerEl = document.getElementById('text-answer');
        const textVal = textAnswerEl.value.trim();
        const correctAnswer = q.answers[0].text;
        const sim = getAnswerSimilarity(textVal, correctAnswer);
        
        isCorrect = sim >= 80;
    }

    if (isCorrect) {
        store.correctCount++;
        if (store.examMode) {
            earnedPoints = getQuestionPoints(q);
        }
        if (store.incorrectIdsBySubject[subject]) {
            store.incorrectIdsBySubject[subject] = store.incorrectIdsBySubject[subject].filter(id => id !== q.id);
            storage.saveIncorrect();
        }
    } else {
        if (store.examMode && store.currentQuestionType === 2) {
            const selectedElements = Array.from(document.querySelectorAll('input[name="quiz-option"]:checked'));
            const selected = selectedElements.map(el => el.value);
            const correctAnswers = q.answers.filter(a => a.correct).map(a => a.text);
            const correctSelected = selected.filter(val => correctAnswers.includes(val)).length;
            const incorrectSelected = selected.filter(val => !correctAnswers.includes(val)).length;
            earnedPoints = Math.min(getQuestionPoints(q), Math.max(0, correctSelected - incorrectSelected));
        }

        store.incorrectCount++;
        if (!store.incorrectQuestions.includes(q)) {
            store.incorrectQuestions.push(q);
        }
        if (!store.incorrectIdsBySubject[subject]) {
            store.incorrectIdsBySubject[subject] = [];
        }
        if (!store.incorrectIdsBySubject[subject].includes(q.id)) {
            store.incorrectIdsBySubject[subject].push(q.id);
            storage.saveIncorrect();
        }
    }

    store.examEarnedPoints += earnedPoints;

    const selectedValues = store.currentQuestionType === 3
        ? document.getElementById('text-answer').value.trim()
        : Array.from(document.querySelectorAll('input[name="quiz-option"]:checked')).map(el => el.value);

    store.answeredQuestions[q.id] = {
        isCorrect,
        earnedPoints,
        selected: selectedValues
    };

    updateProgressDisplay();
    
    if (store.currentQuestionType === 3) {
        renderTextFeedback(q);
    } else {
        resultArea.innerHTML = '';
    }
    
    const submitBtn = document.getElementById('submit-btn');
    const nextBtn = document.getElementById('next-btn');
    submitBtn.style.display = 'none';
    nextBtn.style.display = 'inline-block';
    
    document.querySelectorAll('input[name="quiz-option"]').forEach(input => {
        input.disabled = true;
    });
    const textAnswer = document.getElementById('text-answer');
    if (textAnswer) textAnswer.disabled = true;

    storage.saveProgress({ pendingAdvance: true });
}

// Takes back a given answer, so the question can be answered again.
export function undoAnswer(q) {
    const answer = store.answeredQuestions[q.id];
    if (!answer) return;

    if (answer.isCorrect) {
        store.correctCount = Math.max(0, store.correctCount - 1);
    } else {
        store.incorrectCount = Math.max(0, store.incorrectCount - 1);
        store.incorrectQuestions = store.incorrectQuestions.filter(iq => iq.id !== q.id);

        const subject = document.getElementById('subject-select').value;
        if (store.incorrectIdsBySubject[subject]) {
            store.incorrectIdsBySubject[subject] = store.incorrectIdsBySubject[subject].filter(id => id !== q.id);
            storage.saveIncorrect();
        }
    }
    store.examEarnedPoints = Math.max(0, store.examEarnedPoints - (answer.earnedPoints || 0));
    delete store.answeredQuestions[q.id];
}

export function startQuizFlow() {
    storage.clearProgress();
    const studyModeCb = document.getElementById('study-mode');
    const examModeCb = document.getElementById('exam-mode');
    store.studyMode = studyModeCb.checked;
    store.examMode = examModeCb.checked;
    
    store.examEarnedPoints = 0;
    store.examTotalPoints = 0;

    if (store.examMode) {
        let choiceQs = store.allQuestions.filter(q => q.questionType === 1 || q.questionType === 2).sort(() => Math.random() - 0.5);
        
        let shortTextQs = store.allQuestions.filter(q => q.questionType === 3 && getWordCount(q.answers && q.answers.length > 0 ? q.answers[0].text : '') <= 4).sort(() => Math.random() - 0.5);
        let longTextQs = store.allQuestions.filter(q => q.questionType === 3 && getWordCount(q.answers && q.answers.length > 0 ? q.answers[0].text : '') > 4).sort(() => Math.random() - 0.5);
        
        let textQs = [];
        let shortIdx = 0;
        let longIdx = 0;
        while(shortIdx < shortTextQs.length || longIdx < longTextQs.length) {
            if (shortIdx < shortTextQs.length) textQs.push(shortTextQs[shortIdx++]);
            if (longIdx < longTextQs.length) textQs.push(longTextQs[longIdx++]);
        }
        
        let selectedForExam = [];
        let totalPoints = 0;
        let choicePoints = 0;
        
        for (let q of choiceQs) {
            let pts = getQuestionPoints(q);
            if (choicePoints + pts <= 45 && totalPoints + pts <= 100) {
                selectedForExam.push(q);
                choicePoints += pts;
                totalPoints += pts;
            }
        }
        
        for (let q of textQs) {
            let pts = getQuestionPoints(q);
            if (totalPoints + pts <= 100) {
                selectedForExam.push(q);
                totalPoints += pts;
            }
        }
        
        let remainingQs = store.allQuestions.filter(q => !selectedForExam.includes(q)).sort(() => Math.random() - 0.5);
        for (let q of remainingQs) {
            let pts = getQuestionPoints(q);
            if (totalPoints + pts <= 100) {
                selectedForExam.push(q);
                totalPoints += pts;
            }
            if (totalPoints === 100) break;
        }

        store.filteredQuestions = selectedForExam.sort(() => Math.random() - 0.5);
        store.examTotalPoints = totalPoints;
    } else {
        const shuffleQsCb = document.getElementById('shuffle-questions');
        if (shuffleQsCb.checked) {
            store.filteredQuestions.sort(() => Math.random() - 0.5);
        }
    }
    
    store.currentQuestionIndex = 0;
    store.correctCount = 0;
    store.incorrectCount = 0;
    store.incorrectQuestions = [];
    
    const setupContainer = document.getElementById('setup-container');
    const quizContainer = document.getElementById('quiz-container');
    setupContainer.style.display = 'none';
    quizContainer.style.display = 'block';
    
    storage.saveProgress();
    showQuestion();
}

export function startRepeatIncorrectFlow() {
    if (!store.incorrectQuestions || store.incorrectQuestions.length === 0) return;
    
    storage.clearProgress();
    store.filteredQuestions = [...store.incorrectQuestions];
    
    const studyModeCb = document.getElementById('study-mode');
    store.studyMode = studyModeCb.checked;
    
    store.examMode = false;
    const examModeCb = document.getElementById('exam-mode');
    if (examModeCb.checked) {
        examModeCb.checked = false;
        // Let the menu leave exam mode too (info box, disabled controls, button text).
        examModeCb.dispatchEvent(new Event('change'));
    }
    
    const shuffleQsCb = document.getElementById('shuffle-questions');
    if (shuffleQsCb.checked) {
        store.filteredQuestions.sort(() => Math.random() - 0.5);
    }
    
    store.currentQuestionIndex = 0;
    store.correctCount = 0;
    store.incorrectCount = 0;
    store.incorrectQuestions = [];
    store.answeredQuestions = {};
    
    const setupContainer = document.getElementById('setup-container');
    const quizContainer = document.getElementById('quiz-container');
    setupContainer.style.display = 'none';
    quizContainer.style.display = 'block';
    
    storage.saveProgress();
    showQuestion();
}

export function resumeQuizFlow(progress) {
    const subjectSelect = document.getElementById('subject-select');
    const subject = subjectSelect.value;
    if (!subject || progress.subject !== subject) return;

    const categorySelect = document.getElementById('category-select');
    categorySelect.value = progress.category || 'All';
    
    document.getElementById('shuffle-questions').checked = !!progress.shuffleQuestions;
    document.getElementById('shuffle-options').checked = !!progress.shuffleOptions;
    
    store.studyMode = !!progress.studyMode;
    document.getElementById('study-mode').checked = store.studyMode;
    
    store.examMode = !!progress.examMode;
    document.getElementById('exam-mode').checked = store.examMode;
    
    const info = document.getElementById('exam-mode-info');
    const infoStudy = document.getElementById('study-mode-info');
    const countDisplay = document.getElementById('question-count-display');
    const startBtn = document.getElementById('start-btn');
    
    const catSelectEl = document.getElementById('category-select');
    const shuffleQsEl = document.getElementById('shuffle-questions');
    const shuffleOptsEl = document.getElementById('shuffle-options');
    
    if (store.examMode) {
        info.style.display = 'block';
        infoStudy.style.display = 'none';
        catSelectEl.disabled = true;
        shuffleQsEl.disabled = true;
        shuffleOptsEl.disabled = true;
        startBtn.textContent = 'Start Exam 🎓';
        countDisplay.style.display = 'none';
    } else if (store.studyMode) {
        info.style.display = 'none';
        infoStudy.style.display = 'block';
        catSelectEl.disabled = false;
        shuffleQsEl.disabled = false;
        shuffleOptsEl.disabled = false;
        startBtn.textContent = 'Start New Quiz';
        countDisplay.style.display = 'block';
    } else {
        info.style.display = 'none';
        infoStudy.style.display = 'none';
        catSelectEl.disabled = false;
        shuffleQsEl.disabled = false;
        shuffleOptsEl.disabled = false;
        startBtn.textContent = 'Start New Quiz';
        countDisplay.style.display = 'block';
    }
    
    store.examEarnedPoints = progress.examEarnedPoints || 0;
    store.examTotalPoints = progress.examTotalPoints || 0;

    const questionIds = Array.isArray(progress.questionIds) ? progress.questionIds : [];
    store.filteredQuestions = questionIds
        .map(questionId => store.allQuestions.find(q => q.id === questionId))
        .filter(Boolean);

    if (store.filteredQuestions.length === 0) return;

    store.answeredQuestions = progress.answeredQuestions || {};

    const resumeOffset = progress.pendingAdvance ? 1 : 0;
    store.currentQuestionIndex = Math.min((progress.currentQuestionIndex || 0) + resumeOffset, store.filteredQuestions.length - 1);
    store.correctCount = progress.correctCount || 0;
    store.incorrectCount = progress.incorrectCount || 0;
    store.incorrectQuestions = store.filteredQuestions.filter(q => store.answeredQuestions[q.id] && !store.answeredQuestions[q.id].isCorrect);

    const setupContainer = document.getElementById('setup-container');
    const quizContainer = document.getElementById('quiz-container');
    setupContainer.style.display = 'none';
    quizContainer.style.display = 'block';

    storage.saveProgress();
    showQuestion();
}