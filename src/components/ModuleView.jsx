import React, { useState, useRef, useEffect } from 'react';
import { marked } from 'marked';
import { doc, updateDoc } from 'firebase/firestore';
import { useFirebase } from '../hooks/useFirebase.jsx';
import { 
    SparklesIcon, 
    LightBulbIcon, 
    ChatBubbleLeftRightIcon, 
    ChevronDownIcon, 
    LockClosedIcon,
} from './Icons.jsx';

function SelectionPopup({ text, position, onAskChatbot }) {
    if (!text || !position) return null;

    return (
        <div 
            className="absolute z-[100] animate-in fade-in slide-in-from-bottom-2 duration-200"
            onMouseDown={(e) => e.stopPropagation()} 
            style={{ top: `${position.y}px`, left: `${position.x}px` }}
        >
            <button 
                onClick={() => onAskChatbot(text)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-widest rounded-full shadow-[0_10px_20px_rgba(79,70,229,0.4)] border border-indigo-400/50 transition-all transform hover:scale-105 active:scale-95"
            >
                <ChatBubbleLeftRightIcon className="h-4 w-4" />
                AI Assistance 
            </button>
            <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-indigo-600 mx-auto mt-[-1px]" />
        </div>
    );
}

export default function ModuleView({ subject, moduleIndex, onComplete, onBack, onAskChatbot, refreshSubjectData }) {
    const { user, db, callOllamaAPI } = useFirebase();
    const [simplifiedContent, setSimplifiedContent] = useState('');
    const [isSimplifying, setIsSimplifying] = useState(false);
    const [isForging, setIsForging] = useState(false);
    const [error, setError] = useState('');
    const [selectionPopup, setSelectionPopup] = useState({ visible: false, text: '', position: null });
    const contentRef = useRef(null);
    
    useEffect(() => {
        const handleMouseUp = () => {
            const selection = window.getSelection();
            const selectedText = selection.toString().trim();

            if (selectedText.length > 5 && contentRef.current) {
                const range = selection.getRangeAt(0);
                const rect = range.getBoundingClientRect();
                const containerRect = contentRef.current.getBoundingClientRect();
                
                setSelectionPopup({
                    visible: true,
                    text: selectedText,
                    position: {
                        x: rect.left - containerRect.left + (rect.width / 2) - 60,
                        y: rect.top - containerRect.top - 45
                    }
                });
            }
        };

        const handleMouseDown = () => {
            setSelectionPopup(prev => ({ ...prev, visible: false }));
        };

        document.addEventListener('mouseup', handleMouseUp);
        document.addEventListener('mousedown', handleMouseDown);

        return () => {
            document.removeEventListener('mouseup', handleMouseUp);
            document.removeEventListener('mousedown', handleMouseDown);
        };
    }, []);

    if (!subject || !subject.modules || !subject.modules[moduleIndex]) {
        return (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500 font-bold uppercase tracking-widest text-sm">
                <SparklesIcon className="h-10 w-10 animate-spin text-indigo-500 mb-4" />
                Syncing with AI Engine...
            </div>
        );
    }
    
    const module = subject.modules[moduleIndex];
    const isLocked = !module.content || module.content.trim() === "";
    const canForge = moduleIndex === 0 || subject.modules[moduleIndex - 1]?.completed;

    const handleForgeModule = async () => {
        setIsForging(true);
        setError('');
        try {
            // STRICT FORMATTING PROMPT
            const prompt = `
                Generate study content for: "${module.title}" in course "${subject.subjectName}".
                STRICT FORMATTING RULES:
                1. Use ### for Main Topic Headers.
                2. Immediately follow every ### header with a single sentence in *italics* that defines or explains it simply.
                3. Use bullet points (-) for details.
                4. DO NOT use H1 (#) or H2 (##). 
                5. DO NOT use bold (**) inside headers.
                6. No extra symbols.
            `;
            
            const result = await callOllamaAPI(prompt, null);
            const subjectRef = doc(db, `users/${user.uid}/subjects`, subject.id);
            const updatedModules = [...subject.modules];
            updatedModules[moduleIndex] = { ...updatedModules[moduleIndex], content: result };
            
            await updateDoc(subjectRef, { modules: updatedModules });
            if (refreshSubjectData) await refreshSubjectData();
            
        } catch (err) {
            setError("Forging failed. Ensure msi engine is online.");
        } finally {
            setIsForging(false);
        }
    };

    const handleEli5 = async () => {
        setIsSimplifying(true);
        setSimplifiedContent('');
        setError('');
        try {
            const prompt = `Summarize this module in one simple sentence: ${module.content}`;
            const result = await callOllamaAPI(prompt, null);
            setSimplifiedContent(result);
        } catch (err) {
            setError("The engine is busy.");
        } finally {
            setIsSimplifying(false);
        }
    };
    
    if (isLocked) {
        return (
            <div className="max-w-4xl mx-auto py-12 px-6">
                <button onClick={onBack} className="mb-8 text-sm font-bold text-gray-500 hover:text-indigo-400 flex items-center gap-2 transition-all">
                    ← Return to Path
                </button>
                <div className="bg-gray-900 border-2 border-dashed border-gray-800 rounded-[3rem] p-16 text-center space-y-8 animate-in fade-in zoom-in-95 duration-500">
                    <div className="inline-flex p-6 bg-gray-800 rounded-3xl border border-gray-700">
                        {isForging ? <SparklesIcon className="h-12 w-12 text-indigo-400 animate-spin" /> : <LockClosedIcon className="h-12 w-12 text-gray-600" />}
                    </div>
                    <div className="space-y-3">
                        <h2 className="text-4xl font-black text-white tracking-tighter uppercase">{module.title}</h2>
                        <p className="text-gray-500 max-w-sm mx-auto font-medium">
                            {canForge ? "Ready to be forged by the AI engine." : "Complete previous sectors to unlock."}
                        </p>
                    </div>
                    {canForge && (
                        <button 
                            onClick={handleForgeModule}
                            disabled={isForging}
                            className="bg-white text-black hover:bg-indigo-600 hover:text-white font-black py-4 px-10 rounded-2xl transition-all flex items-center gap-3 mx-auto disabled:opacity-50 shadow-xl"
                        >
                            {isForging ? "Forging..." : "Forge Module Content"}
                            <SparklesIcon className="h-5 w-5" />
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex items-center justify-between px-2">
                <button onClick={onBack} className="text-sm font-bold text-gray-500 hover:text-indigo-400 flex items-center gap-2 transition-colors group">
                    <span className="group-hover:-translate-x-1 transition-transform">←</span> Return to Course Path
                </button>
                <span className="text-[10px] font-black text-gray-700 uppercase tracking-[0.2em] bg-gray-900 px-3 py-1 rounded-full border border-gray-800">
                    {subject.proficiency} Level
                </span>
            </div>

            <div className="bg-gray-900/50 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-gray-800/50 overflow-hidden relative" ref={contentRef}>
                {selectionPopup.visible && (
                    <SelectionPopup 
                        text={selectionPopup.text}
                        position={selectionPopup.position}
                        onAskChatbot={(text) => {
                            onAskChatbot(text);
                            setSelectionPopup({ visible: false, text: '', position: null });
                        }}
                    />
                )}

                <div className="p-8 md:p-14">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12 pb-10 border-b border-gray-800">
                        <div className="space-y-2">
                            <p className="text-indigo-500 text-[10px] font-black uppercase tracking-[0.3em]">Module {moduleIndex + 1} of {subject.modules.length}</p>
                            <h2 className="text-5xl font-black text-white tracking-tighter leading-none">{module.title}</h2>
                        </div>
                        
                        <button 
                            onClick={handleEli5} 
                            disabled={isSimplifying} 
                            className="group flex items-center gap-3 bg-amber-500/5 text-amber-500 border border-amber-500/10 px-6 py-3 rounded-2xl hover:bg-amber-500/10 transition-all disabled:opacity-50 shrink-0"
                        >
                            <SparklesIcon className={`h-5 w-5 ${isSimplifying ? 'animate-spin' : 'group-hover:rotate-12 transition-transform'}`} />
                            <span className="font-black text-[10px] uppercase tracking-widest">Simplify</span>
                        </button>
                    </div>

                    {simplifiedContent && (
                        <div className="mb-12 p-8 bg-indigo-500/5 border-l-2 border-indigo-500 rounded-r-3xl animate-in slide-in-from-left-4">
                            <h3 className="font-black text-[10px] uppercase tracking-[0.2em] text-indigo-400 mb-4 flex items-center gap-2">
                                <LightBulbIcon className="h-4 w-4" /> The Core Concept
                            </h3>
                            <p className="text-indigo-100/70 text-lg leading-relaxed font-medium italic">
                                "{simplifiedContent}"
                            </p>
                        </div>
                    )}

                    {/* CUSTOMIZED ARTICLE STYLING TO MATCH IMAGE */}
                    <article className="prose prose-invert max-w-none 
                        prose-headings:text-white prose-headings:font-black prose-headings:tracking-tighter
                        prose-h3:text-2xl prose-h3:mt-10 prose-h3:mb-2
                        prose-p:text-gray-400 prose-p:text-lg prose-p:leading-relaxed
                        prose-em:block prose-em:text-gray-500 prose-em:text-base prose-em:not-italic prose-em:mb-6 prose-em:font-medium
                        prose-li:text-gray-300 prose-li:my-1
                        prose-strong:text-indigo-400
                        selection:bg-indigo-500/30"
                    >
                        <div 
                            className="space-y-2"
                            dangerouslySetInnerHTML={{ __html: marked.parse(module.content || '') }} 
                        />
                    </article>

                    <div className="mt-16 pt-10 border-t border-gray-800">
                        <button 
                            onClick={onComplete} 
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-6 px-8 rounded-3xl shadow-2xl shadow-indigo-900/20 transition-all transform active:scale-[0.98] flex items-center justify-center gap-3 group"
                        >
                            Proceed to Assessment
                            <ChevronDownIcon className="h-5 w-5 -rotate-90 group-hover:translate-x-2 transition-transform" />
                        </button>
                    </div>
                </div>
            </div>
            
            {error && (
                <div className="text-center p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 font-bold text-xs uppercase tracking-widest">
                    {error}
                </div>
            )}
        </div>
    );
}