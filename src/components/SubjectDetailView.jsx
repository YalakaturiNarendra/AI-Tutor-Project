import React, { useState, useCallback, useRef, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, onSnapshot } from 'firebase/firestore';
import { useFirebase } from '../hooks/useFirebase.jsx';
import ModulePreview from './ModulePreview.jsx';
import { 
    CheckCircleIcon, 
    LockClosedIcon, 
    BookmarkSquarePlusIcon, 
    ArrowLeftIcon, 
    PlayIcon, 
    TrophyIcon,
    SparklesIcon // Added for the "Forge" status icon
} from './Icons.jsx';

export default function SubjectDetailView({ subject, onStartModule, onBack, onStartFinalAssessment }) {
    const { user, db, callOllamaAPI } = useFirebase(); 
    const [feedback, setFeedback] = useState({});
    const [previewData, setPreviewData] = useState({ visible: false, content: '', x: 0, y: 0 });
    const [summaries, setSummaries] = useState({});
    const hoverTimeoutRef = useRef(null);
    const [quizAttempts, setQuizAttempts] = useState({});

    // Sync stats from msi database
    useEffect(() => {
        if (!user || !subject) return;

        const attemptsCollectionRef = collection(db, `users/${user.uid}/quizAttempts`);
        const q = query(attemptsCollectionRef, where("subjectId", "==", subject.id));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const attemptsData = {};
            snapshot.forEach(doc => {
                attemptsData[doc.id] = doc.data();
            });
            setQuizAttempts(attemptsData);
        }, (err) => {
            console.error("Stats sync failed on hp:", err);
        });

        return () => unsubscribe();
    }, [user, db, subject]);

    const handleAddToRevision = async (e, moduleIndex) => {
        e.stopPropagation();
        const module = subject.modules[moduleIndex];
        const moduleId = `${subject.id}_${moduleIndex}`;
        const revisionCollectionRef = collection(db, `users/${user.uid}/revisionList`);
        const q = query(revisionCollectionRef, where("moduleId", "==", moduleId));
        const existingDoc = await getDocs(q);
        
        if (existingDoc.empty) {
            await addDoc(revisionCollectionRef, { 
                moduleId, 
                subjectId: subject.id, 
                subjectName: subject.subjectName, 
                moduleTitle: module.title, 
                reason: 'manual', 
                addedAt: new Date() 
            });
            setFeedback({ id: moduleId, type: 'success' });
        } else {
            setFeedback({ id: moduleId, type: 'exists' });
        }
        setTimeout(() => setFeedback({}), 2000);
    };

    const handleShowPreview = (e, moduleIndex) => {
        clearTimeout(hoverTimeoutRef.current);
        
        // --- JIT LOGIC CHECK ---
        // If content is empty, msi hasn't forged it yet, so we can't summarize.
        if (!subject.modules[moduleIndex].content) {
            setPreviewData({ visible: true, content: 'Module not yet forged by msi engine.', x: e.clientX, y: e.clientY });
            return;
        }

        hoverTimeoutRef.current = setTimeout(async () => {
            const moduleId = `${subject.id}_${moduleIndex}`;
            if (summaries[moduleId]) { 
                setPreviewData({ visible: true, content: summaries[moduleId], x: e.clientX, y: e.clientY }); 
                return; 
            }
            
            setPreviewData({ visible: true, content: 'msi analyzing module...', x: e.clientX, y: e.clientY });
            try {
                const summary = await callOllamaAPI(`Summarize this module content into one short sentence for a student: ${subject.modules[moduleIndex].content}`, null);
                setSummaries(prev => ({ ...prev, [moduleId]: summary }));
                setPreviewData({ visible: true, content: summary, x: e.clientX, y: e.clientY });
            } catch (error) {
                setPreviewData({ visible: false, content: '', x: 0, y: 0 });
            }
        }, 600);
    };

    const handleHidePreview = () => { 
        clearTimeout(hoverTimeoutRef.current); 
        setPreviewData({ visible: false, content: '', x: 0, y: 0 }); 
    };

    if (!subject) return (
        <div className="flex items-center justify-center p-20">
            <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
        </div>
    );
    
    const progressIndex = subject.progress?.currentModuleIndex || 0;
    const allModulesCompleted = progressIndex >= subject.modules.length;

    return (
        <div className="max-w-5xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="mb-10 space-y-4">
                <button onClick={onBack} className="group flex items-center gap-2 text-gray-500 hover:text-indigo-400 font-bold transition-colors">
                    <ArrowLeftIcon className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                    Back to Dashboard
                </button>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h2 className="text-4xl font-black text-white tracking-tighter">{subject.subjectName}</h2>
                        <span className="inline-block mt-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-xs font-black text-indigo-400 uppercase tracking-widest">
                            {subject.proficiency} Level
                        </span>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] mb-1">Overall Progress</p>
                        <div className="text-2xl font-black text-white">
                            {Math.round((progressIndex / subject.modules.length) * 100)}%
                        </div>
                    </div>
                </div>
            </div>

            <div className="relative space-y-6">
                <div className="absolute left-[27px] top-6 bottom-6 w-0.5 bg-gray-800 hidden md:block" />

                {subject.modules.map((module, index) => {
                    const moduleId = `${subject.id}_${index}`;
                    const isLocked = index > progressIndex;
                    const isCompleted = index < progressIndex;
                    const isCurrent = index === progressIndex;
                    // --- NEW STATE: Check if it's unlocked but content is missing ---
                    const needsForging = !isLocked && (!module.content || module.content.trim() === "");
                    
                    const attemptData = quizAttempts[moduleId];
                    const feedbackType = feedback.id === moduleId ? feedback.type : '';

                    return (
                        <div key={index} className="flex items-center gap-4 group">
                            <div className={`relative z-10 w-14 h-14 rounded-2xl flex items-center justify-center border-4 transition-all duration-500 hidden md:flex ${
                                isCompleted ? 'bg-green-500 border-green-500/20' : 
                                isCurrent ? 'bg-indigo-600 border-indigo-500/20 animate-pulse' : 
                                'bg-gray-900 border-gray-800'
                            }`}>
                                {isCompleted ? <CheckCircleIcon className="h-6 w-6 text-white" /> : 
                                 isCurrent ? (needsForging ? <SparklesIcon className="h-6 w-6 text-white animate-spin-slow" /> : <PlayIcon className="h-6 w-6 text-white ml-1" />) : 
                                 <LockClosedIcon className="h-5 w-5 text-gray-700" />}
                            </div>

                            <div className="flex-1 flex gap-2">
                                <button 
                                    onMouseEnter={(e) => handleShowPreview(e, index)} 
                                    onMouseLeave={handleHidePreview} 
                                    onClick={() => !isLocked && onStartModule(index)} 
                                    disabled={isLocked}
                                    className={`flex-1 text-left p-6 rounded-3xl border-2 transition-all duration-300 flex items-center justify-between ${
                                        isLocked 
                                        ? 'bg-gray-900/50 border-transparent opacity-40 cursor-not-allowed' 
                                        : 'bg-gray-900 border-gray-800 hover:border-indigo-500 shadow-xl cursor-pointer active:scale-[0.99]'
                                    }`}
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <p className={`text-[10px] font-black uppercase tracking-widest ${isCurrent ? 'text-indigo-400' : 'text-gray-600'}`}>
                                                Module {index + 1}
                                            </p>
                                            {needsForging && (
                                                <span className="text-[9px] bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded font-black tracking-tighter uppercase">Ready to Forge</span>
                                            )}
                                        </div>
                                        <h3 className="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors">{module.title}</h3>
                                        
                                        {attemptData && (
                                            <div className="flex items-center gap-4 pt-2">
                                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 bg-gray-800/50 px-2 py-1 rounded-lg">
                                                    <span>ATTEMPTS: {attemptData.attempts}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5 text-[10px] font-bold bg-gray-800/50 px-2 py-1 rounded-lg">
                                                    <span className="text-gray-500 uppercase">BEST:</span>
                                                    <span className={attemptData.bestScore >= 70 ? 'text-green-400' : 'text-yellow-500'}>
                                                        {Math.round(attemptData.bestScore || 0)}%
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="hidden sm:block">
                                        {!isLocked && <div className={`p-3 rounded-xl transition-all ${needsForging ? 'bg-amber-500/20 text-amber-500' : 'bg-gray-800 group-hover:bg-indigo-600 group-hover:text-white text-gray-500'}`}>
                                            {needsForging ? <SparklesIcon className="h-5 w-5" /> : <ArrowLeftIcon className="h-5 w-5 rotate-180" />}
                                        </div>}
                                    </div>
                                </button>

                                <div className="flex flex-col justify-center">
                                    <button 
                                        onClick={(e) => handleAddToRevision(e, index)} 
                                        className="p-3 rounded-2xl hover:bg-indigo-600/10 transition-all active:scale-90"
                                    >
                                        <BookmarkSquarePlusIcon className={`h-6 w-6 transition-colors ${
                                            feedbackType === 'success' ? 'text-green-400' : 
                                            feedbackType === 'exists' ? 'text-yellow-400' : 
                                            'text-gray-700 hover:text-gray-400'
                                        }`} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            
            <div className="mt-12 pt-8 border-t border-gray-800">
                <button 
                    onClick={onStartFinalAssessment}
                    disabled={!allModulesCompleted}
                    className={`w-full font-black py-5 px-8 rounded-[2rem] transition-all transform active:scale-[0.99] flex items-center justify-center gap-3 shadow-2xl ${
                        allModulesCompleted 
                        ? 'bg-green-600 hover:bg-green-500 text-white shadow-green-900/20' 
                        : 'bg-gray-900 text-gray-600 border border-gray-800 cursor-not-allowed'
                    }`}
                >
                    {allModulesCompleted ? (
                        <>
                            <TrophyIcon className="h-6 w-6" />
                            Launch Final Assessment
                        </>
                    ) : (
                        `Lock Status: Complete ${subject.modules.length - progressIndex} More Modules`
                    )}
                </button>
            </div>

            <ModulePreview visible={previewData.visible} content={previewData.content} x={previewData.x} y={previewData.y} />
        </div>
    );
}