import React, { useState, useEffect } from 'react';
import { collection, doc, getDoc, query, where, onSnapshot } from 'firebase/firestore';
import { useFirebase } from '../hooks/useFirebase.jsx';
import { SparklesIcon, BookmarkIcon, ClockIcon, ArrowRightIcon } from './Icons.jsx';

export default function RevisionView({ onNavigateToModule }) {
    const { user, db, callOllamaAPI } = useFirebase();
    const [aiAdded, setAiAdded] = useState([]);
    const [userAdded, setUserAdded] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [summaries, setSummaries] = useState({});
    const [isLoadingSummary, setIsLoadingSummary] = useState(null);

    /**
     * Real-time sync with Firestore.
     * Listens for modules flagged as "manual" (bookmarks) or "auto_failure" (failed attempts).
     */
    useEffect(() => {
        if (!user) return;
        const revisionCollectionRef = collection(db, `users/${user.uid}/revisionList`);
        
        // Listener for auto-added (failures) and manual (bookmarks)
        // Note: 'auto' is kept for legacy support, 'auto_failure' is the new standard from QuizView
        const qAuto = query(revisionCollectionRef, where("reason", "in", ["auto", "auto_failure"]));
        const qManual = query(revisionCollectionRef, where("reason", "==", "manual"));
        
        const unsubAuto = onSnapshot(qAuto, (snapshot) => { 
            setAiAdded(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); 
            setIsLoading(false); 
        });
        const unsubManual = onSnapshot(qManual, (snapshot) => { 
            setUserAdded(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); 
            setIsLoading(false); 
        });
        
        return () => { unsubAuto(); unsubManual(); };
    }, [user, db]);

    /**
     * Bridge function to msi: Summarizes the module content.
     */
    const handleSummarize = async (item) => {
        setIsLoadingSummary(item.id);
        try {
            // Fetch the full content from the subject document on hp
            const subjectDoc = await getDoc(doc(db, `users/${user.uid}/subjects`, item.subjectId));
            if (!subjectDoc.exists()) throw new Error("Subject data unreachable");
            
            // Safe parsing of index from moduleId (format: subjectID_index)
            const moduleIndex = item.moduleIndex ?? parseInt(item.moduleId.split('_')[1]);
            const moduleData = subjectDoc.data().modules[moduleIndex];
            
            if (!moduleData) throw new Error("Module content missing");

            const prompt = `Act as a high-level tutor. Summarize the following technical content into 3-4 bullet points of high-impact key concepts. Be concise but deep. Content: ${moduleData.content}`;
            
            // Redirecting call to msi via Ollama bridge
            const summary = await callOllamaAPI(prompt, null);
            setSummaries(prev => ({ ...prev, [item.id]: summary }));
        } catch (error) {
            console.error("Revision Hub Sync Error:", error);
            setSummaries(prev => ({ ...prev, [item.id]: "Sync failed. msi engine reported an error or content was unreachable." }));
        } finally {
            setIsLoadingSummary(null);
        }
    };

    const renderList = (list, type) => (
        list.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {list.map(item => (
                    <div key={item.id} className="group bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden hover:border-indigo-500/50 transition-all duration-300 shadow-xl">
                        <div className="p-5 space-y-4">
                            <div className="flex justify-between items-start gap-4">
                                <div className="space-y-1">
                                    <h4 className="font-black text-white leading-tight group-hover:text-indigo-400 transition-colors">
                                        {item.moduleTitle}
                                    </h4>
                                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                                        {item.subjectName || "Uncategorized Subject"}
                                    </p>
                                </div>
                                <div className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-tighter ${
                                    type === 'ai' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                }`}>
                                    {type === 'ai' ? `${item.attempts || '3+'} Attempts` : 'Bookmarked'}
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <button 
                                    onClick={() => onNavigateToModule(item.subjectId, item.moduleIndex ?? parseInt(item.moduleId.split('_')[1]))}
                                    className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-2 transition-all"
                                >
                                    Review Content <ArrowRightIcon className="h-3 w-3" />
                                </button>
                                <button 
                                    onClick={() => handleSummarize(item)} 
                                    disabled={isLoadingSummary === item.id}
                                    className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 p-2 rounded-xl transition-all disabled:opacity-50"
                                >
                                    <SparklesIcon className={`h-5 w-5 ${isLoadingSummary === item.id ? 'animate-spin' : ''}`} />
                                </button>
                            </div>

                            {summaries[item.id] && (
                                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                    <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-xl">
                                        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                            <ClockIcon className="h-3 w-3" /> msi Briefing
                                        </p>
                                        <div className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap prose prose-invert max-w-none">
                                            {summaries[item.id]}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        ) : (
            <div className="bg-gray-900/50 border border-dashed border-gray-800 rounded-3xl p-12 text-center">
                <p className="text-gray-600 font-bold italic">No topics flagged for revision in this sector.</p>
            </div>
        )
    );

    return (
        <div className="max-w-6xl mx-auto space-y-12 pb-20 animate-in fade-in duration-700">
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                    <h2 className="text-5xl font-black text-white tracking-tighter">Revision Hub</h2>
                    <p className="text-gray-500 font-medium">Recalibrate your understanding of challenging modules via msi.</p>
                </div>
                <div className="flex items-center gap-6 bg-gray-900 p-4 rounded-2xl border border-gray-800">
                    <StatItem value={aiAdded.length} label="Alerts" color="text-indigo-500" />
                    <div className="w-px h-8 bg-gray-800" />
                    <StatItem value={userAdded.length} label="Saved" color="text-amber-500" />
                </div>
            </header>

            {isLoading ? <LoadingSpinner /> : (
                <div className="space-y-16">
                    <RevisionSection 
                        icon={<SparklesIcon />} 
                        title="AI-Suggested Review" 
                        color="indigo" 
                        list={aiAdded} 
                        type="ai" 
                        renderList={renderList} 
                    />
                    
                    <RevisionSection 
                        icon={<BookmarkIcon />} 
                        title="Manual Bookmarks" 
                        color="amber" 
                        list={userAdded} 
                        type="manual" 
                        renderList={renderList} 
                    />
                </div>
            )}
        </div>
    );
}

// --- Internal Sub-components ---

const StatItem = ({ value, label, color }) => (
    <div className="text-center">
        <span className={`block text-2xl font-black ${color}`}>{value}</span>
        <span className="text-[10px] font-black text-gray-500 uppercase">{label}</span>
    </div>
);

const RevisionSection = ({ icon, title, color, list, type, renderList }) => {
    // Dynamic color mapping for Tailwind
    const colorClasses = {
        indigo: "bg-indigo-500/10 text-indigo-500",
        amber: "bg-amber-500/10 text-amber-500"
    };

    return (
        <section className="space-y-6">
            <div className="flex items-center gap-4">
                <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
                    {React.cloneElement(icon, { className: "h-6 w-6" })}
                </div>
                <h3 className="text-xl font-black text-white uppercase tracking-tight">{title}</h3>
            </div>
            {renderList(list, type)}
        </section>
    );
};

const LoadingSpinner = () => (
    <div className="flex items-center justify-center p-20">
        <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
    </div>
);