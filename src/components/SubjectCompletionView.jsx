import React, { useState, useEffect } from 'react';
import { useFirebase } from '../hooks/useFirebase.jsx';
import { SparklesIcon, AcademicCapIcon, ArrowRightIcon, TrophyIcon } from './Icons.jsx';

export default function SubjectCompletionView({ subject, finalGrade, onFinish, generateAndStoreCurriculum }) {
    const { callGeminiAPI } = useFirebase();
    const [recommendations, setRecommendations] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const nextProficiency = { Beginner: 'Intermediate', Intermediate: 'Pro' };
    const nextLevel = nextProficiency[subject?.proficiency];

    useEffect(() => {
        const fetchRecommendations = async () => {
            if (!subject) return;
            setIsLoading(true);
            try {
                const prompt = `A user has just mastered "${subject.subjectName}" at a ${subject.proficiency} level. 
                Suggest 3 related, more advanced subjects that would complement this knowledge. 
                Provide a "title" and a brief, 1-sentence "description" for each.`;
                
                const schema = {
                    type: "OBJECT",
                    properties: {
                        suggestions: {
                            type: "ARRAY",
                            items: {
                                type: "OBJECT",
                                properties: {
                                    title: { type: "STRING" },
                                    description: { type: "STRING" }
                                },
                                required: ["title", "description"]
                            }
                        }
                    }
                };

                const result = await callGeminiAPI(prompt, schema);
                setRecommendations(result.suggestions || []);
            } catch (error) {
                console.error("msi failed to generate recommendations:", error);
                setRecommendations([]);
            } finally {
                setIsLoading(false);
            }
        };
        fetchRecommendations();
    }, [subject, callGeminiAPI]);

    if (!subject) return (
        <div className="flex items-center justify-center h-64 text-gray-500 font-black uppercase tracking-widest animate-pulse">
            Finalizing Records...
        </div>
    );

    const handleGenerateNext = (subjectName, prof) => {
        generateAndStoreCurriculum(subjectName, prof);
        onFinish();
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 py-12 animate-in fade-in zoom-in duration-500">
            {/* Hero Section */}
            <div className="text-center space-y-4">
                <div className="inline-flex p-4 bg-yellow-500/10 rounded-3xl mb-4 border border-yellow-500/20">
                    <TrophyIcon className="h-16 w-16 text-yellow-500 drop-shadow-[0_0_15px_rgba(234,179,8,0.4)]" />
                </div>
                <h1 className="text-6xl font-black text-white tracking-tighter">Course Mastered</h1>
                <p className="text-xl text-gray-400 font-medium max-w-lg mx-auto leading-relaxed">
                    Data sync complete. You have successfully processed all modules for 
                    <span className="text-indigo-400 font-black"> {subject.subjectName}</span>.
                </p>
            </div>

            {/* Score Card */}
            <div className="bg-gray-900 border border-gray-800 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                    <AcademicCapIcon className="h-32 w-32" />
                </div>
                
                <div className="flex flex-col md:flex-row items-center justify-around gap-8 text-center md:text-left">
                    <div>
                        <span className="text-xs font-black text-gray-500 uppercase tracking-widest block mb-1">Proficiency Attained</span>
                        <div className="text-3xl font-black text-white">{subject.proficiency}</div>
                    </div>
                    <div className="w-px h-16 bg-gray-800 hidden md:block" />
                    <div>
                        <span className="text-xs font-black text-gray-500 uppercase tracking-widest block mb-1">msi Evaluated Grade</span>
                        <div className="text-6xl font-black text-yellow-500 tabular-nums tracking-tighter">{finalGrade}</div>
                    </div>
                </div>
            </div>

            {/* Next Steps Grid */}
            <div className="space-y-6 pt-8">
                <h2 className="text-2xl font-black text-white flex items-center gap-3">
                    <SparklesIcon className="h-6 w-6 text-indigo-400" />
                    Next Evolutionary Steps
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Primary Progression */}
                    {nextLevel && (
                        <div className="bg-green-500/5 border-2 border-green-500/30 p-6 rounded-[2rem] flex flex-col justify-between group hover:border-green-500/60 transition-all">
                            <div>
                                <div className="px-3 py-1 bg-green-500 text-black text-[10px] font-black uppercase tracking-widest rounded-full inline-block mb-4">
                                    Next Logical Level
                                </div>
                                <h3 className="text-2xl font-black text-white mb-2">{subject.subjectName}</h3>
                                <p className="text-sm text-gray-400 mb-6">Continue your journey into the {nextLevel} concepts of this domain.</p>
                            </div>
                            <button 
                                onClick={() => handleGenerateNext(subject.subjectName, nextLevel)}
                                className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 group transition-all"
                            >
                                Initialize {nextLevel} Path
                                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                            </button>
                        </div>
                    )}

                    {/* Secondary Recommendations */}
                    {isLoading ? (
                        <div className="flex items-center justify-center h-48 bg-gray-900 rounded-[2rem] border border-gray-800">
                            <SparklesIcon className="h-8 w-8 text-indigo-500 animate-spin" />
                        </div>
                    ) : (
                        recommendations.map((rec, index) => (
                            <div key={index} className="bg-gray-900 border border-gray-800 p-6 rounded-[2rem] flex flex-col justify-between hover:border-gray-700 transition-all">
                                <div>
                                    <div className="px-3 py-1 bg-gray-800 text-gray-400 text-[10px] font-black uppercase tracking-widest rounded-full inline-block mb-4">
                                        Related Discipline
                                    </div>
                                    <h3 className="text-xl font-black text-white mb-2">{rec.title}</h3>
                                    <p className="text-sm text-gray-500 mb-6 leading-relaxed">{rec.description}</p>
                                </div>
                                <button 
                                    onClick={() => handleGenerateNext(rec.title, 'Beginner')}
                                    className="w-full bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white font-bold py-3 rounded-2xl border border-indigo-600/30 transition-all"
                                >
                                    Branch to {rec.title}
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="pt-12 text-center">
                <button onClick={onFinish} className="text-gray-500 hover:text-white font-black uppercase tracking-widest text-xs transition-colors">
                    Return to Mission Dashboard
                </button>
            </div>
        </div>
    );
}