import React, { useState, useEffect, useMemo } from 'react';
import { useFirebase } from '../hooks/useFirebase.jsx';
import { collection, onSnapshot } from 'firebase/firestore';
import CurriculumGenerator from './CurriculumGenerator.jsx';
import { ChevronDownIcon, SparklesIcon } from './Icons.jsx';

// --- Enhanced Icons for a better look ---
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>;

const RevisionIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>;

const CheckBadgeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-green-400"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z" /></svg>;

export default function Dashboard({ onSelectSubject, onStartEvaluation, generateAndStoreCurriculum, generationStatus, onDeleteSubject }) {
    const { user, db } = useFirebase();
    const [subjects, setSubjects] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [openGroups, setOpenGroups] = useState({});

    useEffect(() => {
        if (!user || !db) return;
        const subjectsCollectionRef = collection(db, `users/${user.uid}/subjects`);
        const unsubscribe = onSnapshot(subjectsCollectionRef, (snapshot) => {
            const subjectsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setSubjects(subjectsData);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching subjects:", error);
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [user, db]);

    const { inProgressSubjects, completedSubjects } = useMemo(() => {
        const inProgress = subjects.filter(s => s.progress?.status !== 'completed');
        const completed = subjects.filter(s => s.progress?.status === 'completed');
        
        const group = (list) => list.reduce((acc, subject) => {
            (acc[subject.subjectName] = acc[subject.subjectName] || []).push(subject);
            return acc;
        }, {});

        return { inProgressSubjects: group(inProgress), completedSubjects: group(completed) };
    }, [subjects]);

    const toggleGroup = (subjectName) => setOpenGroups(prev => ({ ...prev, [subjectName]: !prev[subjectName] }));

    const calculateProgress = (subject) => {
        const progressIndex = subject.progress?.currentModuleIndex || 0;
        const totalModules = subject.modules?.length || 1;
        if (progressIndex >= totalModules) return 100;
        return Math.floor((progressIndex / totalModules) * 100);
    };

    const welcomeMessage = useMemo(() => {
        if (!user || !user.displayName) return "Your Learning Dashboard";
        const creationTime = new Date(user.metadata.creationTime).getTime();
        const lastSignInTime = new Date(user.metadata.lastSignInTime).getTime();

        if (lastSignInTime - creationTime < 120000) {
            return `Welcome to your AI Tutor, ${user.displayName.split(' ')[0]}!`;
        } else {
            return `Glad to see you again, ${user.displayName.split(' ')[0]}!`;
        }
    }, [user]);
    
    const renderSubjectGroup = (subjectsObject, isCompleted = false) => {
        return (
            <div className="space-y-6">
                {Object.keys(subjectsObject).length > 0 ? Object.entries(subjectsObject).map(([name, subjectList]) => (
                    <div key={name} className="bg-gray-800 rounded-xl shadow-lg border border-gray-700 overflow-hidden">
                        <button onClick={() => toggleGroup(name)} className="w-full flex justify-between items-center p-5 text-left hover:bg-gray-750 transition-colors">
                            <div className="flex items-center gap-3">
                                {isCompleted ? <CheckBadgeIcon /> : <div className="h-3 w-3 rounded-full bg-indigo-500 animate-pulse" />}
                                <h4 className="text-xl font-bold text-white">{name}</h4>
                            </div>
                            <ChevronDownIcon className={`h-6 w-6 text-gray-400 transition-transform duration-300 ${openGroups[name] ? 'rotate-180' : ''}`} />
                        </button>
                        {openGroups[name] && (
                            <div className="p-5 border-t border-gray-700 bg-gray-800/50 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                {subjectList.map(subject => {
                                    const progress = calculateProgress(subject);
                                    return (
                                        <div key={subject.id} className="bg-gray-700/50 backdrop-blur-sm p-5 rounded-xl border border-gray-600 flex flex-col justify-between relative group hover:border-indigo-500 transition-all">
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); onDeleteSubject(subject.id); }}
                                                className="absolute top-3 right-3 p-1.5 text-gray-400 hover:text-red-400 transition-colors rounded-lg hover:bg-gray-800"
                                                title="Delete Subject"
                                            >
                                                <TrashIcon />
                                            </button>
                                            <div>
                                                <span className="px-2 py-1 rounded text-xs font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                                    {subject.proficiency}
                                                </span>
                                                {isCompleted ? (
                                                    <div className="mt-4 flex items-end gap-2">
                                                        <span className="text-sm font-medium text-gray-400 mb-1">Grade: </span>
                                                        <span className="text-3xl font-black text-green-400 leading-none">{subject.progress.finalGrade}</span>
                                                    </div>
                                                ) : (
                                                    <div className="mt-4">
                                                        <div className="flex justify-between items-center mb-2">
                                                            <span className="text-xs font-semibold text-gray-400 uppercase">Progress</span>
                                                            <span className="text-xs font-bold text-indigo-400">{progress}%</span>
                                                        </div>
                                                        <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                                                            <div className="bg-gradient-to-r from-indigo-600 to-violet-500 h-full rounded-full transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            <button onClick={() => onSelectSubject(subject)} className={`mt-6 w-full flex items-center justify-center font-bold py-2.5 px-4 rounded-lg transition-all transform active:scale-95 ${isCompleted ? 'bg-gray-600 hover:bg-gray-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20'}`}>
                                                {isCompleted ? <><RevisionIcon />Review</> : (progress > 0 ? 'Continue' : 'Get Started')}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )) : <div className="text-center py-10 bg-gray-800/30 rounded-xl border border-dashed border-gray-700 text-gray-500 italic">No courses created yet. Use the generator above to start.</div>}
            </div>
        );
    };

    return (
        <div className="max-w-7xl mx-auto">
            <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-4xl font-black text-white tracking-tight">{welcomeMessage}</h2>
                    <p className="text-gray-400 mt-1">What would you like to master today?</p>
                </div>
                {generationStatus.message && (
                    <div className={`px-6 py-3 rounded-xl flex items-center shadow-xl animate-in fade-in slide-in-from-top-4 duration-300 ${generationStatus.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : generationStatus.type === 'error' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'}`}>
                        {generationStatus.isLoading && <SparklesIcon className="h-5 w-5 animate-spin mr-3" />}
                        <span className="font-medium">{generationStatus.message}</span>
                    </div>
                )}
            </header>

            <CurriculumGenerator onStartEvaluation={onStartEvaluation} existingSubjects={subjects} generateAndStoreCurriculum={generateAndStoreCurriculum} />
            
            <div className="mt-16">
                <div className="flex items-center gap-3 mb-6">
                    <div className="h-8 w-1 bg-indigo-500 rounded-full"></div>
                    <h3 className="text-2xl font-bold text-white">Active Learning Paths</h3>
                </div>
                {isLoading ? (
                    <div className="flex items-center justify-center py-20">
                        <SparklesIcon className="h-10 w-10 animate-spin text-indigo-500" />
                    </div>
                ) : renderSubjectGroup(inProgressSubjects)}
            </div>

            {Object.keys(completedSubjects).length > 0 && (
                <div className="mt-20 pt-10 border-t border-gray-800">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-8 w-1 bg-green-500 rounded-full"></div>
                        <h3 className="text-2xl font-bold text-white">Mastered Topics</h3>
                    </div>
                    {isLoading ? <p className="text-gray-400">Loading...</p> : renderSubjectGroup(completedSubjects, true)}
                </div>
            )}
        </div>
    );
}