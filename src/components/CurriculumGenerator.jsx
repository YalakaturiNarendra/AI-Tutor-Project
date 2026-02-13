import React, { useState, useCallback } from 'react';
import { useFirebase } from '../hooks/useFirebase.jsx';
import { SparklesIcon } from './Icons.jsx';

export default function CurriculumGenerator({ onStartEvaluation, existingSubjects, generateAndStoreCurriculum }) {
    const { callOllamaAPI } = useFirebase();
    const [subject, setSubject] = useState('');
    const [proficiency, setProficiency] = useState('Beginner');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedSubject = subject.trim();
        if (!trimmedSubject) { setError('Please enter a subject.'); return; }
        setIsLoading(true);
        setError('');

        try {
            // Step 1: Local duplicate check on hp
            if (existingSubjects.some(s => s.subjectName.toLowerCase() === trimmedSubject.toLowerCase() && s.proficiency === proficiency)) {
                setError(`You already have a course for "${trimmedSubject}" at the "${proficiency}" level.`);
                setIsLoading(false);
                return;
            }

            // Step 2: Semantic duplicate check via msi
            const otherSubjectNames = [...new Set(existingSubjects.map(s => s.subjectName).filter(name => name.toLowerCase() !== trimmedSubject.toLowerCase()))];
            
            if (otherSubjectNames.length > 0) {
                const semanticCheckPrompt = `Is the new subject "${trimmedSubject}" a semantic duplicate of any of these: [${otherSubjectNames.join(", ")}]? Respond in JSON with "isDuplicate" (boolean) and "reason" (string).`;
                const semanticSchema = { type: "OBJECT", properties: { isDuplicate: { type: "BOOLEAN" }, reason: { type: "STRING" } } };
                
                const semanticResult = await callOllamaAPI(semanticCheckPrompt, semanticSchema);
                if (semanticResult.isDuplicate) {
                    setError(`Duplicate topic: ${semanticResult.reason}`);
                    setIsLoading(false);
                    return;
                }
            }

            // Step 3: Relevance check via msi
            const relevancePrompt = `Is "${trimmedSubject}" a valid academic or technical topic? Respond in JSON with "isValid" (boolean) and "reason" (string).`;
            const relevanceSchema = { type: "OBJECT", properties: { isValid: { type: "BOOLEAN" }, reason: { type: "STRING" } } };
            
            const relevanceResult = await callOllamaAPI(relevancePrompt, relevanceSchema);
            if (!relevanceResult.isValid) {
                setError(`Invalid topic: ${relevanceResult.reason}`);
                setIsLoading(false);
                return;
            }
            
            // Step 4: Curriculum Generation with "Progressive Unlock" logic
            if (proficiency === 'Beginner') {
                /**
                 * NEW LOGIC: We pass a specific instruction to generateAndStoreCurriculum 
                 * to tell msi: "Give me titles for all, but content ONLY for Module 1".
                 */
                await generateAndStoreCurriculum(trimmedSubject, proficiency, true); // Added 'true' for progressive flag
                setSubject('');
            } else {
                const evalLevel = proficiency === 'Pro' ? 'Beginner and Intermediate' : 'Beginner';
                const quizPrompt = `Generate a 10-question MCQs evaluation quiz for "${trimmedSubject}" at ${evalLevel} level. Return JSON with "questionText", "options" (4), "correctOptionIndex", and "explanation".`;
                
                const quiz = await callOllamaAPI(quizPrompt, quizSchema);
                onStartEvaluation(trimmedSubject, proficiency, quiz);
            }
        } catch (err) {
            console.error("msi Bridge Failure:", err);
            setError("Connection to msi failed. Ensure the laptop is awake and Ollama is active.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-gray-900 border border-gray-800 p-8 rounded-3xl shadow-2xl">
            <header className="mb-6">
                <h3 className="text-2xl font-black text-white tracking-tighter uppercase">Create a New earning Path</h3>
                <p className="text-gray-500 text-sm font-medium">Adaptive Unlocking System</p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                    <label htmlFor="subject" className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Subject Matter</label>
                    <input 
                        id="subject" 
                        type="text" 
                        value={subject} 
                        onChange={(e) => setSubject(e.target.value)} 
                        className="w-full bg-gray-800 border border-gray-700 rounded-2xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-gray-600" 
                        placeholder="e.g., Advanced React Patterns" 
                    />
                </div>

                <div className="space-y-2">
                    <label htmlFor="proficiency" className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Target Depth</label>
                    <select 
                        id="proficiency" 
                        value={proficiency} 
                        onChange={(e) => setProficiency(e.target.value)} 
                        className="w-full bg-gray-800 border border-gray-700 rounded-2xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer"
                    >
                        <option>Beginner</option>
                        <option>Intermediate</option>
                        <option>Pro</option>
                    </select>
                </div>

                <button 
                    type="submit" 
                    disabled={isLoading} 
                    className="w-full group relative overflow-hidden bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase text-xs tracking-widest py-4 rounded-2xl transition-all disabled:bg-gray-800 disabled:text-gray-600"
                >
                    <div className="flex justify-center items-center gap-2">
                        {isLoading ? (
                            <SparklesIcon className="h-5 w-5 animate-spin text-indigo-300" />
                        ) : (
                            <SparklesIcon className="h-5 w-5 group-hover:rotate-12 transition-transform" />
                        )}
                        <span>{isLoading ? 'Syncing with AI Engine...' : 'Generate Curriculum'}</span>
                    </div>
                </button>

                {error && (
                    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                        <p className="text-red-400 text-xs font-bold text-center">{error}</p>
                    </div>
                )}
            </form>
        </div>
    );
}