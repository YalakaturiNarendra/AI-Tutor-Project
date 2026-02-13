import React from 'react';
import { XCircleIcon, CheckCircleIcon, ArrowPathIcon, AcademicCapIcon, BookOpenIcon } from './Icons.jsx';

export default function QuizReview({ result, quiz, onNext, onRetry, isLastModule, onRecap }) {
    const passed = result.passed;

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Score Header */}
            <div className={`relative overflow-hidden p-8 rounded-3xl border-2 transition-all ${
                passed 
                ? 'bg-green-500/5 border-green-500/30 shadow-lg shadow-green-900/10' 
                : 'bg-red-500/5 border-red-500/30 shadow-lg shadow-red-900/10'
            }`}>
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="text-center md:text-left">
                        <h2 className="text-sm font-black uppercase tracking-[0.2em] opacity-60 mb-1">Performance Summary</h2>
                        <h3 className={`text-4xl font-black ${passed ? 'text-green-400' : 'text-red-400'}`}>
                            {passed ? 'Module Mastered' : 'Review Required'}
                        </h3>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <span className="block text-3xl font-black text-white">{result.scorePercent.toFixed(0)}%</span>
                            <span className="text-xs font-bold text-gray-500 uppercase">Final Score</span>
                        </div>
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${passed ? 'bg-green-500 text-black' : 'bg-red-500 text-white'}`}>
                            {passed ? <CheckCircleIcon className="h-10 w-10" /> : <XCircleIcon className="h-10 w-10" />}
                        </div>
                    </div>
                </div>
            </div>

            {/* Questions List */}
            <div className="space-y-4">
                <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest ml-2">Detailed Breakdown</h3>
                {quiz.questions.map((q, index) => {
                    const userAnswerIndex = result.userAnswers[index];
                    const isCorrect = userAnswerIndex === q.correctOptionIndex;
                    
                    return (
                        <div key={index} className="group bg-gray-900/40 border border-gray-800 rounded-2xl overflow-hidden transition-all hover:border-gray-700">
                            <div className="p-6">
                                <div className="flex gap-4">
                                    <span className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black ${
                                        isCorrect ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                                    }`}>
                                        {index + 1}
                                    </span>
                                    <div className="flex-1 space-y-4">
                                        <p className="text-lg font-bold text-gray-200 leading-snug">{q.questionText}</p>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {q.options.map((option, optIndex) => {
                                                const isUserAnswer = optIndex === userAnswerIndex;
                                                const isCorrectAnswer = optIndex === q.correctOptionIndex;
                                                
                                                let stateClasses = "bg-gray-800/30 border-gray-700/50 text-gray-500";
                                                if (isCorrectAnswer) stateClasses = "bg-green-500/10 border-green-500/40 text-green-400";
                                                if (isUserAnswer && !isCorrectAnswer) stateClasses = "bg-red-500/10 border-red-500/40 text-red-400";

                                                return (
                                                    <div key={optIndex} className={`flex items-center gap-3 p-3 rounded-xl border-2 text-sm font-semibold transition-all ${stateClasses}`}>
                                                        {isCorrectAnswer ? <CheckCircleIcon className="h-4 w-4 shrink-0" /> : isUserAnswer ? <XCircleIcon className="h-4 w-4 shrink-0" /> : <div className="w-4" />}
                                                        {option}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="bg-indigo-500/5 border border-indigo-500/10 p-4 rounded-xl">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-tighter">Logic Byte</span>
                                            </div>
                                            <p className="text-sm text-gray-400 italic">"{q.explanation}"</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Navigation Footer */}
            <div className="sticky bottom-8 left-0 right-0 py-4 bg-gray-950/80 backdrop-blur-md border border-gray-800 rounded-2xl px-6 shadow-2xl z-20">
                <div className="flex flex-col md:flex-row gap-4 items-center">
                    {!passed ? (
                        <button 
                            onClick={onRetry} 
                            className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-4 px-8 rounded-xl transition-all flex items-center justify-center gap-3 group"
                        >
                            <ArrowPathIcon className="h-5 w-5 group-hover:rotate-180 transition-transform duration-500" />
                            Re-initialize Module
                        </button>
                    ) : isLastModule ? (
                        <>
                            <button 
                                onClick={onRecap} 
                                className="w-full md:w-1/3 bg-gray-800 hover:bg-gray-700 text-white font-black py-4 px-8 rounded-xl transition-all flex items-center justify-center gap-3"
                            >
                                <BookOpenIcon className="h-5 w-5" />
                                Review Path
                            </button>
                            <button 
                                onClick={onNext} 
                                className="w-full md:w-2/3 bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-8 rounded-xl transition-all shadow-xl shadow-indigo-900/40 flex items-center justify-center gap-3 group"
                            >
                                <AcademicCapIcon className="h-6 w-6" />
                                Final Certification Hall
                            </button>
                        </>
                    ) : (
                        <button 
                            onClick={onNext} 
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-8 rounded-xl transition-all flex items-center justify-center gap-3 group"
                        >
                            Advance to Next Module
                            <span className="group-hover:translate-x-1 transition-transform">→</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}