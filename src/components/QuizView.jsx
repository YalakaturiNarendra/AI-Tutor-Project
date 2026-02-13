import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { doc, setDoc, updateDoc, getDoc, increment, serverTimestamp } from 'firebase/firestore';
import { useFirebase } from '../hooks/useFirebase.jsx';
import QuizReview from './QuizReview.jsx';
import { SparklesIcon } from './Icons.jsx';

export default function QuizView({ subject, moduleIndex, onNavigateNext, onRetry, callAIEngine, onQuizStart, onQuizEnd }) {
    const { user, db } = useFirebase();
    const [rawQuizData, setRawQuizData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [genProgress, setGenProgress] = useState(0); 
    const [error, setError] = useState('');
    const [answers, setAnswers] = useState({});
    const [result, setResult] = useState(null);
    
    const generationLock = useRef(false);
    const isSubmitting = useRef(false); 
    
    const module = subject?.modules?.[moduleIndex];
    const moduleId = subject ? `${subject.id}_${moduleIndex}` : null;

    const stableQuiz = useMemo(() => rawQuizData, [rawQuizData]);

    const getSafeOptionText = (option) => {
        if (typeof option === 'string') return option;
        if (typeof option === 'number') return option.toString();
        return "Syncing...";
    };

    
    const fetchQuizFromMSI = useCallback(async (content) => {
    if (!content || generationLock.current) return;

    setIsLoading(true);
    setError('');
    setGenProgress(0);
    generationLock.current = true;

    const generatedQuestions = [];
    const totalQuestions = 2; // Change this number easily here

    try {
        for (let i = 0; i < totalQuestions; i++) {
            setGenProgress(i + 1);

            const prompt = `
                SOURCE CONTENT: "${content}"
                
                TASK: Generate Question #${i + 1} of ${totalQuestions}.
                
                INSTRUCTION:
                - Do not just copy text. Generate a question SIMILAR to the themes in the content.
                - Use the content as a conceptual base to create an original application-based question.
                - Ensure the options are plausible but only one is correct based on the logic of the source.
                - Return ONLY valid JSON.

                {
                  "questionText": "string",
                  "options": ["string", "string", "string", "string"],
                  "correctOptionIndex": number,
                  "explanation": "string"
                }`;

            const schema = {
                type: "object",
                properties: {
                    questionText: { type: "string" },
                    options: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 4 },
                    correctOptionIndex: { type: "number" },
                    explanation: { type: "string" }
                },
                required: ["questionText", "options", "correctOptionIndex", "explanation"]
            };

            // Direct call without duplicate filters for maximum speed
            try {
                const questionData = await callAIEngine(prompt, schema);
                if (questionData && questionData.questionText) {
                    generatedQuestions.push(questionData);
                }
            } catch (e) {
                console.warn("MSI missed one question, skipping to stay fast.");
            }
        }

        setRawQuizData({ questions: generatedQuestions });
    } catch (err) {
        setError("Generation Error: " + err.message);
    } finally {
        setIsLoading(false);
        generationLock.current = false;
    }
}, [callAIEngine]);

    useEffect(() => {
        onQuizStart?.();
        if (module?.content) {
            setRawQuizData(null);
            setAnswers({});
            setResult(null);
            isSubmitting.current = false; 
            fetchQuizFromMSI(module.content);
        }
        return () => onQuizEnd?.();
    }, [moduleId, fetchQuizFromMSI, module?.content, onQuizStart, onQuizEnd]);

    const handleSubmit = async () => {
        if (isSubmitting.current || !stableQuiz?.questions) return;
        isSubmitting.current = true;

        let score = 0;
        stableQuiz.questions.forEach((q, i) => { 
            if (answers[i] === q.correctOptionIndex) score++;
        });
        
        const scorePercent = (score / stableQuiz.questions.length) * 100;
        const isPassed = scorePercent >= 70;

        try {
            const attemptDocRef = doc(db, `users/${user.uid}/quizAttempts`, moduleId);
            const existingDoc = await getDoc(attemptDocRef);
            
            const currentData = existingDoc.exists() ? existingDoc.data() : { bestScore: 0, attempts: 0 };
            const newBestScore = Math.max(currentData.bestScore || 0, scorePercent);
            const totalAttempts = (currentData.attempts || 0) + 1;

            await setDoc(attemptDocRef, { 
                subjectId: subject.id,
                moduleId: moduleId,
                lastScore: scorePercent, 
                bestScore: newBestScore,
                attempts: increment(1),
                updatedAt: serverTimestamp() 
            }, { merge: true });

            if (totalAttempts >= 3 && !isPassed) {
                const revisionDocRef = doc(db, `users/${user.uid}/revisionList`, moduleId);
                await setDoc(revisionDocRef, {
                    subjectId: subject.id,
                    subjectName: subject.subjectName || subject.title, 
                    moduleId: moduleId,
                    moduleTitle: module.title,
                    moduleIndex: moduleIndex,
                    attempts: totalAttempts,
                    lastScore: scorePercent,
                    reason: "auto_failure",
                    addedAt: serverTimestamp()
                }, { merge: true });
            }

            if (isPassed && subject) {
                const subjectRef = doc(db, `users/${user.uid}/subjects`, subject.id);
                if (moduleIndex === (subject.progress?.currentModuleIndex || 0)) {
                    await updateDoc(subjectRef, {
                        'progress.currentModuleIndex': moduleIndex + 1
                    });
                }
            }

            setResult({ scorePercent, passed: isPassed, userAnswers: answers });
        } catch (error) {
            console.error("Submission error:", error);
            isSubmitting.current = false; 
        }
    };

    if (isLoading) return (
        <div className="flex flex-col items-center p-20 text-gray-500">
            <SparklesIcon className="animate-spin h-10 w-10 mb-4 text-indigo-500" />
            <p className="font-black uppercase text-[10px] tracking-[0.2em] mb-2">Sequential Verification</p>
            <p className="text-xs text-white font-bold">Syncing Questions</p>
            <div className="w-48 h-1.5 bg-gray-800 rounded-full mt-6 overflow-hidden border border-gray-700">
                <div 
                    className="h-full bg-indigo-500 transition-all duration-700" 
                    style={{ width: `${(genProgress / 5) * 100}%` }}
                />
            </div>
        </div>
    );

    if (error) return (
        <div className="p-10 text-center bg-red-950/10 rounded-[40px] border border-red-500/30">
            <p className="text-red-400 mb-6 font-bold text-sm tracking-tight uppercase">{error}</p>
            <button 
                onClick={() => fetchQuizFromMSI(module.content)} 
                className="bg-red-500 text-white px-10 py-4 rounded-3xl font-black uppercase text-[10px]"
            >
                Retry Context Sync
            </button>
        </div>
    );

    if (result) return (
        <QuizReview 
            result={result} 
            quiz={stableQuiz} 
            // FIXED: Using result.scorePercent to avoid ReferenceError
            onNext={() => onNavigateNext(result.scorePercent)} 
            onRetry={onRetry} 
        />
    );

    return (
        <div className="max-w-3xl mx-auto space-y-8 pb-40 px-4">
            <div className="flex justify-between items-end">
                <div>
                    <p className="text-indigo-400 font-black uppercase text-[10px] tracking-widest mb-2">Module {moduleIndex + 1}</p>
                    <h2 className="text-4xl font-black text-white leading-tight">{module?.title}</h2>
                </div>
            </div>
            
            <div className="space-y-6">
                {stableQuiz?.questions?.map((q, qIndex) => (
                    <div key={qIndex} className="p-8 rounded-[40px] bg-gray-900/40 border border-gray-800/50 backdrop-blur-xl shadow-2xl transition-all hover:border-gray-700">
                        <div className="flex gap-4 mb-6">
                            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center text-xs font-black text-gray-400">
                                {qIndex + 1}
                            </span>
                            <p className="text-lg font-bold text-gray-100">{q.questionText}</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {q.options.map((option, aIndex) => (
                                <button 
                                    key={aIndex} 
                                    onClick={() => setAnswers(p => ({...p, [qIndex]: aIndex}))}
                                    className={`p-5 rounded-3xl border-2 text-left transition-all font-bold text-sm ${
                                        answers[qIndex] === aIndex 
                                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)]' 
                                        : 'bg-gray-800/20 border-gray-700/50 text-gray-400 hover:border-gray-600'
                                    }`}
                                >
                                    {getSafeOptionText(option)}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-xl px-4 z-50">
                <button 
                    onClick={handleSubmit} 
                    disabled={Object.keys(answers).length < (stableQuiz?.questions?.length || 0)} 
                    className="w-full bg-white text-black py-6 rounded-[35px] font-black text-xl active:scale-95 disabled:opacity-20 transition-all uppercase shadow-2xl hover:bg-gray-100"
                >
                    Finish Assessment
                </button>
            </div>
        </div>
    );
}