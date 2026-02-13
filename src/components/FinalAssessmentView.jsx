import React, { useState, useEffect, useMemo } from 'react';
import { doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { useFirebase } from '../hooks/useFirebase.jsx';
import WebcamProctor from './WebcamProctor.jsx';
import { SparklesIcon, XCircleIcon, CheckCircleIcon } from './Icons.jsx';

// New UI Icons
const ShieldIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-indigo-400 mb-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.744c0 5.848 4.414 10.742 10 11.242 5.586-.5 10-5.394 10-11.242c0-1.297-.21-2.545-.602-3.712A11.959 11.959 0 0 1 12 2.714Z" /></svg>;

export default function FinalAssessmentView({ subject, onComplete, onRecap }) {
    const { user, db, callGeminiAPI } = useFirebase();
    const [step, setStep] = useState('warning');
    const [quiz, setQuiz] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [webcamError, setWebcamError] = useState(false);
    const [answers, setAnswers] = useState({});

    const quizSchema = { 
        type: "OBJECT", 
        properties: { 
            questions: { 
                type: "ARRAY", 
                items: { 
                    type: "OBJECT", 
                    properties: { 
                        questionText: { type: "STRING" }, 
                        options: { type: "ARRAY", items: { type: "STRING" } }, 
                        correctOptionIndex: { type: "NUMBER" }, 
                        explanation: { type: "STRING" } 
                    }, 
                    required: ["questionText", "options", "correctOptionIndex", "explanation"] 
                } 
            } 
        } 
    };

    useEffect(() => {
        const generateFinalQuiz = async () => {
            setIsLoading(true); setError('');
            try {
                const moduleTitles = subject.modules.map(m => m.title).join(', ');
                const prompt = `Generate a 20-question cumulative final exam for "${subject.subjectName}" (${subject.proficiency}) covering these modules: ${moduleTitles}. Ensure questions range from conceptual to applied.`;
                const finalQuiz = await callGeminiAPI(prompt, quizSchema);
                setQuiz(finalQuiz);
            } catch(err) {
                setError("Failed to generate the final assessment. Check your connection to msi.");
            } finally {
                setIsLoading(false);
            }
        };
        if (subject) generateFinalQuiz();
    }, [subject, callGeminiAPI]);

    const calculateFinalGrade = async (finalExamScore) => {
        let totalAttempts = 0;
        const modulesCount = subject.modules.length;
        
        for (let i = 0; i < modulesCount; i++) {
            const moduleId = `${subject.id}_${i}`;
            const attemptDocRef = doc(db, `users/${user.uid}/quizAttempts`, moduleId);
            const docSnap = await getDoc(attemptDocRef);
            totalAttempts += docSnap.exists() ? docSnap.data().attempts : 1;
        }

        const extraAttempts = totalAttempts - modulesCount;
        const penalty = extraAttempts > 0 ? Math.min(25, Math.pow(extraAttempts, 1.5)) : 0;
        const finalScore = (finalExamScore * 0.8) + ((100 - penalty) * 0.2);

        if (finalScore >= 90) return 'A';
        if (finalScore >= 80) return 'B';
        return 'C';
    };

    const handleSubmit = async () => {
        let score = 0;
        quiz.questions.forEach((q, i) => { if (answers[i] === q.correctOptionIndex) score++; });
        const scorePercent = (score / quiz.questions.length) * 100;
        const passed = scorePercent >= 70;
        
        const subjectDocRef = doc(db, `users/${user.uid}/subjects`, subject.id);
        
        if (passed) {
            const finalGrade = await calculateFinalGrade(scorePercent);
            await updateDoc(subjectDocRef, { 'progress.status': 'completed', 'progress.finalGrade': finalGrade });
            onComplete(finalGrade);
        } else {
            const lockoutUntil = Timestamp.fromMillis(Date.now() + 72 * 60 * 60 * 1000);
            await updateDoc(subjectDocRef, { 'progress.status': 'failed_final', 'progress.finalAssessmentLockoutUntil': lockoutUntil });
            setStep('result');
        }
    };

    if (isLoading) return (
        <div className="flex flex-col items-center justify-center p-20 bg-gray-900/50 rounded-2xl border border-gray-800">
            <SparklesIcon className="h-12 w-12 animate-spin text-indigo-500 mb-4" />
            <h2 className="text-xl font-bold text-white">msi is compiling your Final Exam...</h2>
            <p className="text-gray-500">Retrieving comprehensive data from all modules.</p>
        </div>
    );

    if (error) return <div className="text-center p-8 text-red-400 bg-red-900/10 rounded-xl border border-red-900/20">{error}</div>;

    if (step === 'warning') {
        return (
            <div className="bg-gray-800 p-10 rounded-2xl shadow-2xl border border-gray-700 text-center max-w-2xl mx-auto animate-in fade-in zoom-in duration-300">
                <ShieldIcon />
                <h2 className="text-3xl font-black text-white mb-2">Final Certification</h2>
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl mb-6">
                    <p className="text-amber-400 font-bold uppercase tracking-widest text-xs">High-Stakes Environment</p>
                    <p className="text-gray-300 mt-2">This exam is proctored. Passing grants your certificate, but failure results in a <span className="text-white font-bold underline">72-hour lockout</span>.</p>
                </div>
                <div className="space-y-4 text-left text-sm text-gray-400 mb-8 px-4">
                    <li className="list-none flex items-center gap-2"><CheckCircleIcon className="h-4 w-4 text-indigo-500"/> 20 Cumulative Questions</li>
                    <li className="list-none flex items-center gap-2"><CheckCircleIcon className="h-4 w-4 text-indigo-500"/> 70% Minimum Passing Score</li>
                    <li className="list-none flex items-center gap-2"><CheckCircleIcon className="h-4 w-4 text-indigo-500"/> Webcam Verification Required</li>
                </div>
                <button onClick={() => setStep('proctoring')} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-6 rounded-xl transition-all transform active:scale-95 shadow-xl shadow-indigo-900/40">
                    Enter Examination Hall
                </button>
            </div>
        );
    }

    if (step === 'proctoring') {
         return (
            <div className="bg-gray-800 p-10 rounded-2xl shadow-2xl border border-gray-700 text-center max-w-2xl mx-auto animate-in slide-in-from-bottom-4">
                 <h2 className="text-2xl font-black text-white mb-6">Security Check</h2>
                 <div className="relative group rounded-2xl overflow-hidden bg-black aspect-video mb-6 border-4 border-gray-700 shadow-inner">
                    <WebcamProctor onError={() => setWebcamError(true)} />
                    {webcamError && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 p-6">
                            <XCircleIcon className="h-12 w-12 text-red-500 mb-2"/>
                            <p className="text-red-400 font-bold">Webcam Access Denied</p>
                            <p className="text-xs text-gray-500 mt-1">Check browser permissions to proceed.</p>
                        </div>
                    )}
                 </div>
                 <button 
                    onClick={() => setStep('taking')} 
                    disabled={webcamError} 
                    className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-4 px-6 rounded-xl disabled:opacity-30 disabled:grayscale transition-all"
                >
                    Confirm & Start Exam
                </button>
            </div>
        );
    }
    
    if (step === 'result') {
         return (
             <div className="bg-gray-800 p-10 rounded-2xl shadow-2xl border border-red-900/30 text-center max-w-2xl mx-auto">
                <XCircleIcon className="h-16 w-16 text-red-500 mx-auto mb-4"/>
                <h2 className="text-3xl font-black text-white mb-4">Certification Failed</h2>
                <div className="bg-red-500/10 p-6 rounded-xl border border-red-500/20 mb-8 text-gray-300">
                    <p>Your score did not meet the 70% threshold. To ensure mastery, the system has initiated a <strong>72-hour cooling period</strong>.</p>
                </div>
                <button onClick={onRecap} className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-4 px-6 rounded-xl transition-all">
                    Review Full Course Recap
                </button>
            </div>
         );
    }

    return (
        <div className="max-w-5xl mx-auto relative animate-in fade-in duration-700">
            {/* Floating Proctor View */}
            <div className="fixed top-6 right-6 w-56 z-50 rounded-xl overflow-hidden border-2 border-indigo-500 shadow-2xl group transition-all hover:w-72">
                <div className="bg-indigo-600 px-3 py-1 flex justify-between items-center">
                    <span className="text-[10px] font-black text-white uppercase tracking-tighter">Live Proctor</span>
                    <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    </div>
                </div>
                <WebcamProctor />
            </div>

            <header className="mb-8">
                <h2 className="text-4xl font-black text-white tracking-tight">Final Assessment</h2>
                <div className="flex items-center gap-2 mt-2">
                    <span className="text-indigo-400 font-bold">{subject.subjectName}</span>
                    <span className="text-gray-600">•</span>
                    <span className="text-gray-400">20 Questions</span>
                </div>
            </header>

            <div className="space-y-6 pb-24">
                {quiz.questions.map((q, qIndex) => (
                    <div key={qIndex} className="bg-gray-800 p-8 rounded-2xl border border-gray-700 hover:border-indigo-500/50 transition-all shadow-lg">
                        <div className="flex gap-6">
                            <span className="text-3xl font-black text-gray-700 tabular-nums">{(qIndex + 1).toString().padStart(2, '0')}</span>
                            <div className="flex-1">
                                <p className="text-xl font-bold text-white mb-6 leading-relaxed italic">"{q.questionText}"</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {q.options.map((option, aIndex) => (
                                        <label key={aIndex} className={`flex items-center space-x-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${answers[qIndex] === aIndex ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-lg shadow-indigo-900/20' : 'bg-gray-900/40 border-transparent text-gray-400 hover:bg-gray-700 hover:text-gray-200'}`}>
                                            <input type="radio" name={`question-${qIndex}`} checked={answers[qIndex] === aIndex} onChange={() => setAnswers(p => ({ ...p, [qIndex]: aIndex }))} className="hidden" />
                                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${answers[qIndex] === aIndex ? 'border-white' : 'border-gray-600'}`}>
                                                {answers[qIndex] === aIndex && <div className="w-2.5 h-2.5 rounded-full bg-white" />}
                                            </div>
                                            <span className="font-semibold">{option}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Sticky Submission Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-gray-900/80 backdrop-blur-md border-t border-gray-800 p-6 z-40">
                <div className="max-w-5xl mx-auto flex items-center justify-between">
                    <div className="hidden md:block">
                        <p className="text-xs font-black text-gray-500 uppercase tracking-widest">Completion Status</p>
                        <p className="text-lg font-bold text-white">{Math.round((Object.keys(answers).length / 20) * 100)}% Answered</p>
                    </div>
                    <button 
                        onClick={handleSubmit} 
                        disabled={Object.keys(answers).length !== quiz.questions.length} 
                        className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-black py-4 px-12 rounded-xl transition-all transform active:scale-95 flex items-center justify-center gap-3 shadow-2xl"
                    >
                        Submit Examination to msi
                    </button>
                </div>
            </div>
        </div>
    );
}