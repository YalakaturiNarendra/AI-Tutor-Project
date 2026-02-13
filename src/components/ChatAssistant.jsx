import React, { useState, useEffect, useCallback, useRef } from 'react';
import { doc, onSnapshot, setDoc, arrayUnion, Timestamp, updateDoc } from 'firebase/firestore';
import { marked } from 'marked';
import { useFirebase } from '../hooks/useFirebase.jsx';
import { ChatBubbleLeftRightIcon, MinusIcon, XMarkIcon, SparklesIcon } from './Icons.jsx';

export default function ChatAssistant({ currentSubject, initialQuery, onQueryHandled }) {
    const { user, db, callOllamaAPI } = useFirebase();
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const [position, setPosition] = useState({ x: window.innerWidth - 424, y: 50 });
    const [size, setSize] = useState({ width: 400, height: 600 });
    
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    
    const dragStartRef = useRef(null);
    const chatWindowRef = useRef(null);
    const chatContentRef = useRef(null);
    const lastHandledQuery = useRef(null);
    
    const subjectId = currentSubject?.id;

    useEffect(() => {
        if (initialQuery && subjectId && initialQuery !== lastHandledQuery.current) {
            lastHandledQuery.current = initialQuery;
            setIsOpen(true);
            setIsMinimized(false);
            const timer = setTimeout(() => {
                handleSend(initialQuery);
                onQueryHandled(); 
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [initialQuery, subjectId, onQueryHandled]);

    useEffect(() => {
        if (!isOpen || !subjectId || !user) { 
            if (!isOpen) setMessages([]); 
            return; 
        }
        
        const chatDocRef = doc(db, `users/${user.uid}/chats`, subjectId);
        const unsub = onSnapshot(chatDocRef, (snapshot) => {
            if (snapshot.exists()) {
                setMessages(snapshot.data().messages || []);
            } else {
                setMessages([]);
            }
        });
        
        return () => unsub();
    }, [isOpen, subjectId, user, db]);

    useEffect(() => {
        if (chatContentRef.current) { 
            chatContentRef.current.scrollTop = chatContentRef.current.scrollHeight; 
        }
    }, [messages, isLoading]);

    const handleSend = async (textToSend) => {
        const queryText = typeof textToSend === 'string' ? textToSend : input;
        if (!queryText.trim() || isLoading || !subjectId) return;

        const userMessage = { 
            role: 'user', 
            text: queryText, 
            timestamp: Timestamp.now() 
        };

        setIsLoading(true);
        if (typeof textToSend !== 'string') setInput(''); 
        
        const chatDocRef = doc(db, `users/${user.uid}/chats`, subjectId);

        try {
            await setDoc(chatDocRef, { 
                messages: arrayUnion(userMessage),
                lastActive: Timestamp.now()
            }, { merge: true });

            const subjectName = currentSubject?.subjectName || currentSubject?.title || "this specific subject";
            
            // STRICT RELEVANCE PROMPT FOR msi
            const prompt = `
            SYSTEM ROLE: Professional AI Tutor on msi.
            CURRENT SUBJECT: "${subjectName}".
            
            USER QUESTION: "${queryText}"
            
            TASK:
            1. Determine if the question is relevant to the subject of "${subjectName}".
            2. If it is relevant: Provide a detailed, helpful academic response in Markdown.
            3. IF IT IS IRRELEVANT (e.g., asking about food, unrelated movies, or different academic fields): 
               Do NOT answer the question. Instead, respond exactly with: 
               "I'm sorry, but this is not the place to learn about that. I am here to assist you specifically with **${subjectName}**."
            
            Maintain a professional and focused tone.
            `;
            
            const aiResponse = await callOllamaAPI(prompt, null);
            
            const aiMessage = { 
                role: 'ai', 
                text: aiResponse, 
                timestamp: Timestamp.now() 
            };
            await updateDoc(chatDocRef, { messages: arrayUnion(aiMessage) });

        } catch (error) {
            console.error("msi Communication Error:", error);
            const errorMessage = { 
                role: 'ai', 
                text: "⚠️ **Bridge Error**: Connection to the msi engine failed.", 
                timestamp: Timestamp.now() 
            };
            await updateDoc(chatDocRef, { messages: arrayUnion(errorMessage) });
        } finally {
            setIsLoading(false);
        }
    };

    const onMouseDownDrag = (e) => { 
        if (e.target.closest('.no-drag')) return; 
        setIsDragging(true); 
        dragStartRef.current = { 
            startX: e.clientX, startY: e.clientY, 
            startLeft: position.x, startTop: position.y 
        }; 
    };

    const onMouseDownResize = (e) => { 
        setIsResizing(true); 
        dragStartRef.current = { 
            startX: e.clientX, startY: e.clientY, 
            startWidth: size.width, startHeight: size.height 
        }; 
    };
    
    const onMouseMove = useCallback((e) => {
        if (isDragging && dragStartRef.current) {
            let nextX = dragStartRef.current.startLeft + e.clientX - dragStartRef.current.startX;
            let nextY = dragStartRef.current.startTop + e.clientY - dragStartRef.current.startY;
            setPosition({ 
                x: Math.max(0, Math.min(nextX, window.innerWidth - size.width)), 
                y: Math.max(0, Math.min(nextY, window.innerHeight - (isMinimized ? 60 : size.height))) 
            });
        }
        if (isResizing && dragStartRef.current) {
            setSize({ 
                width: Math.max(320, dragStartRef.current.startWidth + e.clientX - dragStartRef.current.startX), 
                height: Math.max(300, dragStartRef.current.startHeight + e.clientY - dragStartRef.current.startY) 
            });
        }
    }, [isDragging, isResizing, size.width, size.height, isMinimized]);

    const onMouseUp = useCallback(() => { 
        setIsDragging(false); 
        setIsResizing(false); 
        dragStartRef.current = null; 
    }, []);
    
    useEffect(() => {
        if (isDragging || isResizing) {
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
        }
        return () => { 
            window.removeEventListener('mousemove', onMouseMove); 
            window.removeEventListener('mouseup', onMouseUp); 
        };
    }, [isDragging, isResizing, onMouseMove, onMouseUp]);

    return (
        <>
            <div className={`fixed bottom-6 right-6 transition-all duration-300 z-40 ${isOpen ? 'opacity-0 scale-90 pointer-events-none' : 'opacity-100 scale-100'}`}>
                <button onClick={() => setIsOpen(true)} className="bg-indigo-600 text-white rounded-full p-4 shadow-2xl hover:bg-indigo-500 hover:scale-110 transition-all active:scale-95">
                    <ChatBubbleLeftRightIcon className="h-6 w-6" />
                </button>
            </div>

            <div 
                ref={chatWindowRef} 
                style={{ 
                    top: `${position.y}px`, 
                    left: `${position.x}px`, 
                    width: `${size.width}px`, 
                    height: isMinimized ? 'auto' : `${size.height}px`,
                    zIndex: 50
                }} 
                className={`fixed bg-gray-900 border border-gray-700/50 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col backdrop-blur-xl transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            >
                <div onMouseDown={onMouseDownDrag} className="p-4 border-b border-gray-800 flex items-center justify-between flex-shrink-0 cursor-move bg-gray-800/50 rounded-t-2xl">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <h2 className="text-sm font-black uppercase tracking-widest text-gray-300">AI Assistant</h2>
                    </div>
                    <div className="flex items-center gap-1 no-drag">
                        <button onClick={() => setIsMinimized(!isMinimized)} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-gray-700 transition-colors">
                            <MinusIcon className="h-5 w-5"/>
                        </button>
                        <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-400/10 transition-colors">
                            <XMarkIcon className="h-5 w-5"/>
                        </button>
                    </div>
                </div>

                {!isMinimized && <>
                    <div ref={chatContentRef} className="flex-1 p-4 overflow-y-auto space-y-4 custom-scrollbar">
                        {!subjectId ? (
                            <div className="flex flex-col items-center justify-center h-full text-center space-y-2 opacity-50">
                                <ChatBubbleLeftRightIcon className="h-8 w-8 text-gray-600" />
                                <p className="text-xs font-bold uppercase tracking-tighter">Initialize a subject to chat</p>
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="text-center py-10">
                                <p className="text-xs text-gray-500 font-bold italic">Ask a question about {currentSubject?.subjectName || "this subject"}.</p>
                            </div>
                        ) : messages.map((msg, index) => (
                            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
                                <div className={`max-w-[85%] px-4 py-3 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-gray-800 text-gray-200 border border-gray-700 rounded-tl-none'}`}>
                                    <div 
                                        className="prose prose-invert prose-sm max-w-none text-sm leading-relaxed" 
                                        dangerouslySetInnerHTML={{ __html: marked.parse(msg.text) }} 
                                    />
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start animate-pulse">
                                <div className="bg-gray-800 border border-gray-700 px-4 py-3 rounded-2xl rounded-tl-none">
                                    <SparklesIcon className="h-4 w-4 text-indigo-400 animate-spin"/>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="p-4 bg-gray-900/50 border-t border-gray-800 rounded-b-2xl">
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                value={input} 
                                onChange={(e) => setInput(e.target.value)} 
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
                                placeholder={subjectId ? "Ask a manual question..." : "Select subject..."} 
                                disabled={!subjectId || isLoading} 
                                className="flex-1 bg-gray-800 border border-gray-700 rounded-xl py-2 px-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 transition-all" 
                            />
                            <button 
                                onClick={() => handleSend()} 
                                disabled={!subjectId || isLoading || !input.trim()} 
                                className="bg-white text-black font-black uppercase text-[10px] px-4 rounded-xl disabled:bg-gray-700 disabled:text-gray-500 transition-all hover:bg-indigo-400 hover:text-white"
                            >
                                Send
                            </button>
                        </div>
                    </div>
                    
                    <div onMouseDown={onMouseDownResize} className="absolute bottom-1 right-1 w-4 h-4 cursor-nwse-resize group">
                        <div className="absolute bottom-1 right-1 w-1.5 h-1.5 bg-gray-700 rounded-full group-hover:bg-indigo-500 transition-colors" />
                    </div>
                </>}
            </div>
        </>
    );
}