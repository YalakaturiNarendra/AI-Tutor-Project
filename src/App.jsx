import React, { useState, useEffect, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFirestore, doc, updateDoc, collection, addDoc, deleteDoc, getDoc, setDoc } from 'firebase/firestore';

// Contexts and Hooks
import { FirebaseContext } from './context/FirebaseContext.jsx';
import { useFirebase } from './hooks/useFirebase.jsx';

// Component Imports
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './components/Dashboard.jsx';
import EvaluationQuizView from './components/EvaluationQuizView.jsx';
import SubjectDetailView from './components/SubjectDetailView.jsx';
import ModuleView from './components/ModuleView.jsx';
import QuizView from './components/QuizView.jsx';
import FinalAssessmentView from './components/FinalAssessmentView.jsx';
import RevisionView from './components/RevisionView.jsx';
import SubjectCompletionView from './components/SubjectCompletionView.jsx';
import ChatAssistant from './components/ChatAssistant.jsx';
import { SparklesIcon } from './components/Icons.jsx';
import LoginPage from './components/LoginPage.jsx';

// --- CONFIGURATION FOR hp TO TALK TO msi ---
const MSI_IP = '192.168.1.4';

export default function AppWrapper({ firebaseConfigString }) {
    const [firebase, setFirebase] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    /**
     * Core AI Bridge: Redirects all requests to the llama3.2 instance on msi.
     * STABILITY: Recursive cleaner and exponential backoff for hp-msi sync.
     */
    const callOllamaAPI = useCallback(async (prompt, schema, attempt = 1) => {
    const url = `http://${MSI_IP}:11434/api/chat`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000);

    const systemInstruction = schema 
        ? `You are a dedicated JSON API. Return ONLY a valid JSON object matching the requested schema. No preamble, no markdown backticks.`
        : `You are a professional tutor. Use clean Markdown.`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Connection': 'keep-alive' 
            },
            body: JSON.stringify({
                model: "llama3.2",
                messages: [
                    { role: "system", content: systemInstruction },
                    { role: "user", content: prompt }
                ],
                stream: false,
                format: schema ? "json" : undefined,
                options: {
                    num_ctx: 4096,
                    // If we are retrying, we increase temperature to break the repetition loop
                    temperature: attempt === 1 ? 0.1 : 0.7,
                    // Random seed ensures msi doesn't give the same answer every time
                    seed: Math.floor(Math.random() * 1000000)
                }
            }),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            if (response.status === 404) throw new Error("Model llama3.2 not found on msi.");
            throw new Error(`msi status error: ${response.status}`);
        }

        const result = await response.json();
        let textResponse = result.message.content.trim();
        
        if (schema) {
            const firstBrace = textResponse.indexOf('{');
            const lastBrace = textResponse.lastIndexOf('}');
            
            if (firstBrace !== -1 && lastBrace !== -1) {
                textResponse = textResponse.substring(firstBrace, lastBrace + 1);
            }

            try {
                return JSON.parse(textResponse);
            } catch (parseError) {
                console.error("Malformed data from msi:", textResponse);
                throw new Error("unparseable");
            }
        }
        
        return textResponse;

    } catch (err) {
        clearTimeout(timeoutId);
        // Retry logic for connection issues or malformed JSON
        if (attempt < 3 && (err.name === 'AbortError' || err.message.includes('failed') || err.message === 'unparseable')) {
            const waitTime = attempt * 2000;
            console.warn(`Bridge unstable (Attempt ${attempt}). Retrying...`);
            await new Promise(res => setTimeout(res, waitTime));
            return callOllamaAPI(prompt, schema, attempt + 1);
        }
        throw new Error(`Sync with msi failed. Ensure Ollama is running.`);
    }
}, [MSI_IP]);

    useEffect(() => {
        const firebaseConfig = JSON.parse(firebaseConfigString || '{}');
        if (!firebaseConfig.apiKey) {
            setIsLoading(false);
            return;
        }
        try {
            const app = initializeApp(firebaseConfig);
            const auth = getAuth(app);
            const db = getFirestore(app);

            const unsubscribe = onAuthStateChanged(auth, (user) => {
                setFirebase({ app, auth, db, user, callOllamaAPI });
                setIsLoading(false);
            });
            return () => unsubscribe();
        } catch (e) {
            console.error("Firebase Init Error", e);
            setIsLoading(false);
        }
    }, [firebaseConfigString, callOllamaAPI]);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-gray-950 text-white">
                <div className="relative">
                    <div className="absolute inset-0 blur-xl bg-indigo-500/20 animate-pulse"></div>
                    <SparklesIcon className="h-10 w-10 animate-spin mb-4 text-indigo-500 relative z-10" />
                </div>
                <span className="font-black uppercase tracking-[0.3em] text-[10px]">Establishing Bridge: hp ↔ msi</span>
            </div>
        );
    }

    if (!firebase) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-950 text-white p-4 text-center">
                <div className="p-10 border border-red-500/30 bg-red-500/5 rounded-[40px]">
                    <h2 className="text-2xl font-black text-red-500 uppercase tracking-tighter">Bridge Link Severed</h2>
                    <p className="mt-2 text-gray-500 text-sm">Check the config strings on the hp terminal.</p>
                </div>
            </div>
        );
    }

    return (
        <FirebaseContext.Provider value={firebase}>
            {firebase.user ? <TutorApp /> : <LoginPage />}
        </FirebaseContext.Provider>
    );
}

function TutorApp() {
    const { user, db, auth, callOllamaAPI } = useFirebase();
    const userName = user?.displayName || 'Student';

    const callAIEngine = useCallback(async (prompt, schema) => {
        return await callOllamaAPI(prompt, schema);
    }, [callOllamaAPI]);

    const [view, setView] = useState('dashboard');
    const [currentSubject, setCurrentSubject] = useState(null);
    const [currentModuleIndex, setCurrentModuleIndex] = useState(0);
    const [evaluationData, setEvaluationData] = useState(null);
    const [isQuizActive, setIsQuizActive] = useState(false);
    const [finalGrade, setFinalGrade] = useState(null);
    const [generationStatus, setGenerationStatus] = useState({ isLoading: false, message: '', type: '' });
    const [chatQuery, setChatQuery] = useState(null);

    /**
     * REFRESH HELPER: Re-syncs local subject state with hp's Firestore.
     * Crucial for Progressive Unlock to reflect generated content immediately.
     */
    const refreshSubjectData = useCallback(async () => {
        if (!currentSubject?.id) return;
        try {
            const subjectRef = doc(db, `users/${user.uid}/subjects`, currentSubject.id);
            const snap = await getDoc(subjectRef);
            if (snap.exists()) {
                setCurrentSubject({ id: snap.id, ...snap.data() });
            }
        } catch (err) {
            console.error("msi Refresh Error:", err);
        }
    }, [db, user, currentSubject]);

    /**
     * UPDATED GENERATION LOGIC:
     * Generates a "Skeleton" Curriculum.
     * Content is only generated for Module 1. Modules 2-8 stay empty ("") to be forged later.
     */
    const generateAndStoreCurriculum = useCallback(async (subjectName, prof) => {
        setGenerationStatus({ isLoading: true, message: `AI Engine is crafting your curriculum...`, type: 'info' });
        try {
            const prompt = `
                Generate a minimum of 8 module curriculum for ${userName} on "${subjectName}" at ${prof} level.
                
                CRITICAL INSTRUCTIONS:
                1. Create titles for all the modules.
                2. Provide DETAILED markdown content for ONLY the FIRST module (Module 1).
                3. For Module 1 content: Use ### for headers, immediately followed by *italics* for a 1-sentence explanation, then bullet points.
                4. For modules 2 to till the last, leave the 'content' field as an empty string "".
                
                Return JSON with "modules" array. Each module: 'title', 'content', and 'completed' (false).
            `;
            
            const schema = { 
                type: "object", 
                properties: { 
                    modules: { 
                        type: "array", 
                        items: { 
                            type: "object", 
                            properties: { 
                                title: { type: "string" }, 
                                content: { type: "string" },
                                completed: { type: "boolean" }
                            }, 
                            required: ["title", "content"] 
                        } 
                    } 
                } 
            };
            
            const curriculumData = await callAIEngine(prompt, schema);
            
            const subjectsCollectionRef = collection(db, `users/${user.uid}/subjects`);
            await addDoc(subjectsCollectionRef, { 
                subjectName, 
                proficiency: prof, 
                modules: curriculumData.modules, 
                createdAt: new Date(), 
                progress: { currentModuleIndex: 0 } 
            });
            setGenerationStatus({ isLoading: false, message: `Curriculum Generated Successfully!!`, type: 'success' });
        } catch (err) {
            setGenerationStatus({ isLoading: false, message: err.message, type: 'error' });
        } finally {
            setTimeout(() => setGenerationStatus({ isLoading: false, message: '', type: '' }), 5000);
        }
    }, [user, db, callAIEngine, userName]);

    const navigateToDashboard = () => { setCurrentSubject(null); setView('dashboard'); setIsQuizActive(false); };

    const handleNavigateFromRevision = useCallback(async (subjectId, moduleIdx) => {
        try {
            const subjectDoc = await getDoc(doc(db, `users/${user.uid}/subjects`, subjectId));
            if (subjectDoc.exists()) {
                setCurrentSubject({ id: subjectDoc.id, ...subjectDoc.data() });
                setCurrentModuleIndex(moduleIdx);
                setView('module');
            }
        } catch (err) {
            console.error("msi Navigation Error:", err);
        }
    }, [db, user]);

    const handleAdvanceToNextModule = async (quizScore = null) => {
        const nextIndex = currentModuleIndex + 1;
        const moduleId = `${currentSubject.id}_${currentModuleIndex}`;
        
        if (currentSubject) {
            try {
                const subjectDocRef = doc(db, `users/${user.uid}/subjects`, currentSubject.id);
                
                // Mark current module as completed in the array
                const updatedModules = [...currentSubject.modules];
                updatedModules[currentModuleIndex].completed = true;

                await updateDoc(subjectDocRef, {
                    'progress.currentModuleIndex': nextIndex,
                    'modules': updatedModules
                });

                if (quizScore !== null) {
                    const statsRef = doc(db, `users/${user.uid}/quizAttempts`, moduleId);
                    const statsSnap = await getDoc(statsRef);
                    
                    if (statsSnap.exists()) {
                        const data = statsSnap.data();
                        await updateDoc(statsRef, {
                            attempts: (data.attempts || 0) + 1,
                            bestScore: Math.max(data.bestScore || 0, quizScore),
                            lastUpdated: new Date()
                        });
                    } else {
                        await setDoc(statsRef, {
                            subjectId: currentSubject.id,
                            moduleId: moduleId,
                            attempts: 1,
                            bestScore: quizScore,
                            lastUpdated: new Date()
                        });
                    }
                }

                // Update local state
                setCurrentSubject(prev => ({
                    ...prev,
                    modules: updatedModules,
                    progress: {
                        ...prev.progress,
                        currentModuleIndex: nextIndex
                    }
                }));

            } catch (err) {
                console.error("msi sync error during progression:", err);
            }

            if (nextIndex < currentSubject.modules.length) {
                setCurrentModuleIndex(nextIndex);
                setView('module'); 
            } else {
                setView('subject'); 
            }
        }
    };

    const renderView = () => {
        if (!user || !db) return null;
        switch (view) {
            case 'subject': 
                return <SubjectDetailView subject={currentSubject} onStartModule={(idx) => { setCurrentModuleIndex(idx); setView('module'); }} onBack={navigateToDashboard} onStartFinalAssessment={() => setView('finalAssessment')} />;
            case 'module': 
                return <ModuleView subject={currentSubject} moduleIndex={currentModuleIndex} onComplete={() => { setIsQuizActive(true); setView('quiz'); }} onBack={() => setView('subject')} onAskChatbot={(t) => setChatQuery(t)} refreshSubjectData={refreshSubjectData} />;
            case 'quiz': 
                return <QuizView subject={currentSubject} moduleIndex={currentModuleIndex} callAIEngine={callAIEngine} onNavigateNext={(score) => handleAdvanceToNextModule(score)} onRetry={() => setView('module')} onQuizStart={() => setIsQuizActive(true)} onQuizEnd={() => setIsQuizActive(false)} />;
            case 'finalAssessment': 
                return <FinalAssessmentView subject={currentSubject} callAIEngine={callAIEngine} onComplete={(g) => { setFinalGrade(g); setView('subjectComplete'); }} onRecap={() => setView('subject')} />;
            case 'subjectComplete': 
                return <SubjectCompletionView subject={currentSubject} finalGrade={finalGrade} onFinish={navigateToDashboard} generateAndStoreCurriculum={generateAndStoreCurriculum} />;
            case 'revision': 
                return <RevisionView onNavigateToModule={handleNavigateFromRevision} />;
            case 'evaluationQuiz':
                return <EvaluationQuizView subjectName={evaluationData?.subjectName} proficiency={evaluationData?.originalProficiency} quizData={evaluationData?.quiz} onComplete={navigateToDashboard} />;
            default: 
                return <Dashboard onSelectSubject={(s) => { setCurrentSubject(s); setView('subject'); }} onStartEvaluation={(s, p, q) => { setEvaluationData({ subjectName: s, originalProficiency: p, quiz: q }); setView('evaluationQuiz'); }} generationStatus={generationStatus} generateAndStoreCurriculum={generateAndStoreCurriculum} callAIEngine={callAIEngine} onDeleteSubject={(id) => deleteDoc(doc(db, `users/${user.uid}/subjects`, id))} />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-950 text-white flex overflow-hidden font-sans">
            <Sidebar activeView={view} navigateToDashboard={navigateToDashboard} setView={setView} onLogout={() => signOut(auth)} />
            <main className="flex-1 relative overflow-y-auto bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-950/20 via-gray-950 to-gray-950">
                <div className="p-8 max-w-7xl mx-auto">{renderView()}</div>
            </main>
            {!isQuizActive && (
                <ChatAssistant 
                    currentSubject={currentSubject} 
                    initialQuery={chatQuery} 
                    onQueryHandled={() => setChatQuery(null)} 
                    callAIEngine={callAIEngine} 
                />
            )}
        </div>
    );
}