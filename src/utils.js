export function getWordCount(text) {
    return (text || '').trim().split(/\s+/).filter(w => w.length > 0).length;
}

export function editDistance(s1, s2) {
    s1 = s1.toLowerCase();
    s2 = s2.toLowerCase();
    let costs = [];
    for (let i = 0; i <= s1.length; i++) {
        let lastValue = i;
        for (let j = 0; j <= s2.length; j++) {
            if (i === 0) {
                costs[j] = j;
            } else {
                if (j > 0) {
                    let newValue = costs[j - 1];
                    if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
                        newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
                    }
                    costs[j - 1] = lastValue;
                    lastValue = newValue;
                }
            }
        }
        if (i > 0) costs[s2.length] = lastValue;
    }
    return costs[s2.length];
}

export function calculateSimilarity(s1, s2) {
    let longer = s1;
    let shorter = s2;
    if (s1.length < s2.length) {
        longer = s2;
        shorter = s1;
    }
    let longerLength = longer.length;
    if (longerLength === 0) return 100;
    return ((longerLength - editDistance(longer, shorter)) / parseFloat(longerLength)) * 100;
}

// "Term (translation)": the bracket is another name for the term, not a remark like "(any two)".
function getBracketTerm(part) {
    const match = part.match(/^([^()]+)\(([^()]+)\)\.?$/);
    if (!match) return null;
    const term = match[1].trim();
    const other = match[2].trim();
    const ratio = other.length / term.length;
    return ratio >= 0.4 && ratio <= 2.5 ? other : null;
}

// All texts accepted for a stored answer: "//" separates alternatives, brackets are optional,
// and in "Term (translation)", also as a list, the translations alone are enough.
export function getAcceptedAnswers(answer) {
    const accepted = [answer];
    answer.split('//').map(a => a.trim()).filter(Boolean).forEach(alternative => {
        accepted.push(alternative);
        const plain = alternative.replace(/\s*\([^()]*\)/g, '').trim();
        if (plain) accepted.push(plain);

        const terms = alternative.split(/[,|]/).map(part => getBracketTerm(part.trim()));
        if (terms.every(Boolean)) accepted.push(terms.join(alternative.includes('|') ? ' | ' : ', '));
    });
    return [...new Set(accepted)];
}

export function getAnswerSimilarity(text, answer) {
    return Math.max(...getAcceptedAnswers(answer).map(accepted => calculateSimilarity(text, accepted)));
}
