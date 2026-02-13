import React from 'react';
import { XCircleIcon, CheckCircleIcon } from './Icons.jsx';

// New visual elements for a better look
const AcademicCapIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 mb-2 text-indigo-400"><path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147L12 14.24l7.74-4.093m-15.48 0L12 6.054l7.74 4.093m-15.48 0v6m15.48-6v6M12 14.24v6" /></svg>;

export default function EvaluationQuizReview({ result, quiz, onProceed }) {
    return (
        <div className="max-w-4xl mx-auto bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 overflow-hidden animate-in fade-in zoom-in duration-300">
            {/* Header Section */}
            <div className="p-8 border-b border-gray-700 bg-gray-800/50 flex flex-col items-center text-center">
                <AcademicCapIcon />
                <h2 className="text-3xl font-black text-white tracking-tight">Evaluation Results</h2>
                <p className="text-gray-400 mt-1">msi has analyzed your performance</p>
            </div>

            <div className="p-8">
                {/* Score Banner */}
                <div className={`relative overflow-hidden p-6 rounded-xl mb-8 flex items-center justify-between ${result.passed ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                    <div>
                        <h3 className={`text-sm font-bold uppercase tracking-widest ${result.passed ? 'text-green-400' : 'text-red-400'}`}>
                            {result.passed ? 'Proficiency Validated' : 'Path Adjusted'}
                        </h3>
                        <p className="text-gray-300 text-sm mt-1">
                            {result.passed 
                                ? "You've demonstrated the required knowledge for this level." 
                                : "We'll start with the fundamentals to build a stronger foundation."}
                        </p>
                    </div>
                    <div className="text-right">
                        <span className={`text-5xl font-black leading-none ${result.passed ? 'text-green-400' : 'text-red-400'}`}>
                            {result.scorePercent.toFixed(0)}%
                        </span>
                    </div>
                </div>

                {/* Question List */}
                <div className="space-y-6">
                    <h4 className="text-lg font-bold text-white flex items-center gap-2">
                        <div className="h-4 w-1 bg-indigo-500 rounded-full"></div>
                        Detailed Breakdown
                    </h4>
                    
                    {quiz.questions.map((q, index) => {
                        const userAnswerIndex = result.userAnswers[index];
                        const isCorrect = userAnswerIndex === q.correctOptionIndex;
                        
                        return (
                            <div key={index} className={`group bg-gray-700/30 rounded-xl border-l-4 transition-all ${isCorrect ? 'border-green-500 bg-green-500/5' : 'border-red-500 bg-red-500/5'}`}>
                                <div className="p-5">
                                    <div className="flex justify-between items-start mb-4">
                                        <p className="font-bold text-white text-lg leading-snug">
                                            <span className="text-gray-500 mr-2">{index + 1}.</span> {q.questionText}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
                                        {q.options.map((option, optIndex) => {
                                            const isUserAnswer = optIndex === userAnswerIndex;
                                            const isCorrectAnswer = optIndex === q.correctOptionIndex;
                                            
                                            return (
                                                <div key={optIndex} className={`flex items-center gap-3 p-3 rounded-lg text-sm border transition-all ${
                                                    isCorrectAnswer 
                                                        ? 'bg-green-500/20 border-green-500/30 text-green-100' 
                                                        : isUserAnswer 
                                                            ? 'bg-red-500/20 border-red-500/30 text-red-100' 
                                                            : 'bg-gray-800/50 border-gray-700 text-gray-400'
                                                }`}>
                                                    {isCorrectAnswer && <CheckCircleIcon className="h-5 w-5 text-green-400 flex-shrink-0"/>}
                                                    {isUserAnswer && !isCorrectAnswer && <XCircleIcon className="h-5 w-5 text-red-400 flex-shrink-0"/>}
                                                    {!isCorrectAnswer && !isUserAnswer && <div className="h-5 w-5 rounded-full border border-gray-600 flex-shrink-0" />}
                                                    <span className="font-medium">{option}</span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* AI Explanation Box */}
                                    <div className="bg-gray-900/60 p-4 rounded-lg border border-gray-700/50">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                                            <p className="text-xs font-black text-indigo-400 uppercase tracking-tighter">AI Tutor Insight</p>
                                        </div>
                                        <p className="text-gray-300 text-sm leading-relaxed italic">"{q.explanation}"</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Footer Action */}
                <div className="mt-10 pt-6 border-t border-gray-700">
                    <button 
                        onClick={onProceed} 
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-6 rounded-xl shadow-lg shadow-indigo-900/20 transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 group"
                    >
                        Proceed to Customized Curriculum
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 group-hover:translate-x-1 transition-transform"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" /></svg>
                    </button>
                    <p className="text-center text-gray-500 text-xs mt-4">Generating your unique learning path based on these results...</p>
                </div>
            </div>
        </div>
    );
}