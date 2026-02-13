import React, { useState, useMemo } from 'react';
import EvaluationResultView from './EvaluationResultView.jsx';
import EvaluationQuizReview from './EvaluationQuizReview.jsx';
import { SparklesIcon } from './Icons.jsx';

export default function EvaluationQuizView({ quizData, onComplete }) {
    const [answers, setAnswers] = useState({});
    const [result, setResult] = useState(null);
    const [showReview, setShowReview] = useState(false);

    const { subjectName, quiz, evaluatingForProficiency, originalProficiency } = quizData;

    // Calculate completion progress for the UI
    const progressPercent = useMemo(() => {
        const answeredCount = Object.keys(answers).length;
        return (answeredCount / quiz.questions.length) * 100;
    }, [answers, quiz.questions.length]);

    const handleSubmit = () => {
        let score = 0;
        quiz.questions.forEach((q, i) => { 
            if (answers[i] === q.correctOptionIndex) score++; 
        });
        const scorePercent = (score / quiz.questions.length) * 100;
        const passed = scorePercent >= 60;
        setResult({ scorePercent, passed, userAnswers: answers });
        setShowReview(true); 
    };

    if (showReview) {
        return <EvaluationQuizReview result={result} quiz={quiz} onProceed={() => setShowReview(false)} />;
    }

    if (result && !showReview) {
        return <EvaluationResultView result={result} originalProficiency={originalProficiency} evaluatingForProficiency={evaluatingForProficiency} onProceed={() => onComplete(result.passed)} />;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
            {/* Header Card */}
            <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl border border-gray-700 relative overflow-hidden">
                <div className="absolute top-0 left-0 h-1.5 bg-gray-700 w-full">
                    <div 
                        className="h-full bg-indigo-500 transition-all duration-500 ease-out" 
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>
                
                <div className="flex justify-between items-start">
                    <div>
                        <h2 className="text-3xl font-black text-white tracking-tight">
                            {subjectName}
                        </h2>
                        <p className="text-gray-400 mt-1 flex items-center gap-2">
                            Evaluating for <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded text-sm font-bold">{evaluatingForProficiency}</span> level
                        </p>
                    </div>
                    <div className="text-right">
                        <span className="text-xs font-black text-gray-500 uppercase tracking-widest">Progress</span>
                        <p className="text-xl font-mono font-bold text-white">
                            {Object.keys(answers).length} / {quiz.questions.length}
                        </p>
                    </div>
                </div>
            </div>

            {/* Questions List */}
            <div className="space-y-4">
                {quiz.questions.map((q, qIndex) => (
                    <div 
                        key={qIndex} 
                        className={`bg-gray-800 p-6 rounded-xl border transition-all duration-300 ${
                            answers[qIndex] !== undefined ? 'border-indigo-500/50 bg-gray-800' : 'border-gray-700'
                        }`}
                    >
                        <div className="flex gap-4">
                            <span className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${
                                answers[qIndex] !== undefined ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-400'
                            }`}>
                                {qIndex + 1}
                            </span>
                            <div className="flex-1">
                                <p className="text-lg font-semibold text-gray-100 mb-5 leading-relaxed">
                                    {q.questionText}
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {q.options.map((option, aIndex) => (
                                        <label 
                                            key={aIndex} 
                                            className={`group flex items-center space-x-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                                                answers[qIndex] === aIndex 
                                                    ? 'bg-indigo-600/10 border-indigo-600 text-white' 
                                                    : 'bg-gray-700/30 border-transparent text-gray-300 hover:bg-gray-700/60 hover:border-gray-600'
                                            }`}
                                        >
                                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                                answers[qIndex] === aIndex ? 'border-white bg-white' : 'border-gray-500'
                                            }`}>
                                                {answers[qIndex] === aIndex && <div className="w-2 h-2 rounded-full bg-indigo-600" />}
                                            </div>
                                            <input 
                                                type="radio" 
                                                name={`question-${qIndex}`} 
                                                checked={answers[qIndex] === aIndex} 
                                                onChange={() => setAnswers(p => ({ ...p, [qIndex]: aIndex }))} 
                                                className="hidden"
                                            />
                                            <span className="font-medium text-sm">{option}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Submit Section */}
            <div className="sticky bottom-6 pt-4">
                <button 
                    onClick={handleSubmit} 
                    disabled={Object.keys(answers).length !== quiz.questions.length} 
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-6 rounded-2xl shadow-2xl shadow-indigo-900/40 transition-all transform active:scale-[0.98] disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed flex items-center justify-center gap-3 border-b-4 border-indigo-800 disabled:border-gray-800"
                >
                    {Object.keys(answers).length !== quiz.questions.length ? (
                        `Answer ${quiz.questions.length - Object.keys(answers).length} more to finish`
                    ) : (
                        <><SparklesIcon className="h-5 w-5" /> Submit Assessment for Review</>
                    )}
                </button>
            </div>
        </div>
    );
}