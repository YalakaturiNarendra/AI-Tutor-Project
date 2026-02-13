import React from 'react';

// Specialized icons for the result state
const TrophyIcon = () => (
    <div className="flex justify-center mb-6">
        <div className="bg-green-500/20 p-4 rounded-full border border-green-500/30">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-green-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-2.25c-.622 0-1.125.504-1.125 1.125v3.375m9 0h-9M15 12V4.875c0-.621-.503-1.125-1.125-1.125h-3.75c-.622 0-1.125.504-1.125 1.125V12M9 3.75h6m-12 4.875h3.75m12.75 0h-3.75" />
            </svg>
        </div>
    </div>
);

const RoadmapIcon = () => (
    <div className="flex justify-center mb-6">
        <div className="bg-amber-500/20 p-4 rounded-full border border-amber-500/30">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-amber-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z" />
            </svg>
        </div>
    </div>
);

export default function EvaluationResultView({ result, originalProficiency, evaluatingForProficiency, onProceed }) {
    let message = '';
    let subMessage = '';
    let buttonText = '';

    if (result.passed) {
        message = `Proficiency Confirmed!`;
        subMessage = `Great job! You've successfully passed the ${evaluatingForProficiency} evaluation. msi will now tailor the full ${originalProficiency} curriculum to your demonstrated skills.`;
        buttonText = `Build ${originalProficiency} Path`;
    } else {
        if (originalProficiency === 'Pro' && evaluatingForProficiency === 'Intermediate') {
            message = "Review Suggested";
            subMessage = "To ensure success at the Pro level, msi recommends validating your foundational Beginner concepts first.";
            buttonText = "Start Beginner Evaluation";
        } else {
             message = "Foundation Build Recommended";
             subMessage = "It looks like some core concepts need reinforcement. We'll start with a Beginner curriculum to ensure you have a rock-solid base.";
             buttonText = "Generate Beginner Curriculum";
        }
    }

    return (
        <div className="max-w-xl mx-auto bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 text-center">
                {result.passed ? <TrophyIcon /> : <RoadmapIcon />}
                
                <h2 className="text-3xl font-black text-white mb-2">{message}</h2>
                
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gray-900 border border-gray-700 mb-6">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Final Score:</span>
                    <span className={`text-lg font-black ${result.passed ? 'text-green-400' : 'text-amber-400'}`}>
                        {result.scorePercent.toFixed(0)}%
                    </span>
                </div>

                <div className="bg-gray-700/30 p-5 rounded-xl border border-gray-600 mb-8">
                    <p className="text-gray-300 leading-relaxed">
                        {subMessage}
                    </p>
                </div>

                <button 
                    onClick={onProceed} 
                    className={`w-full py-4 px-6 rounded-xl font-black text-lg transition-all transform active:scale-[0.98] shadow-xl flex items-center justify-center gap-2 group ${
                        result.passed 
                        ? 'bg-green-600 hover:bg-green-500 text-white shadow-green-900/20' 
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/20'
                    }`}
                >
                    {buttonText}
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 group-hover:translate-x-1 transition-transform">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                    </svg>
                </button>

                <p className="text-gray-500 text-xs mt-6 uppercase tracking-tighter font-bold italic">
                    Powered by msi Local AI
                </p>
            </div>
        </div>
    );
}