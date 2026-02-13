import React, { useRef, useEffect } from 'react';

export default function ModulePreview({ content, x, y, visible }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (visible && canvasRef.current && content) {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            
            // Handle High DPI displays for crystal clear text
            const dpr = window.devicePixelRatio || 1;
            const logicalWidth = 320;
            const logicalHeight = 120;
            
            canvas.width = logicalWidth * dpr;
            canvas.height = logicalHeight * dpr;
            canvas.style.width = `${logicalWidth}px`;
            canvas.style.height = `${logicalHeight}px`;
            ctx.scale(dpr, dpr);

            // Background - Deep gray with slight transparency
            ctx.fillStyle = '#111827'; // gray-900
            ctx.fillRect(0, 0, logicalWidth, logicalHeight);
            
            // Accent "msi" border top line
            ctx.fillStyle = '#6366f1'; // indigo-500
            ctx.fillRect(0, 0, logicalWidth, 2);

            // Text Styles
            ctx.fillStyle = '#e5e7eb'; // gray-200
            ctx.font = '500 13px "Inter", ui-sans-serif, system-ui';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            const wrapText = (context, text, centerX, centerY, maxWidth, lineHeight) => {
                const words = text.split(' ');
                let line = '';
                const lines = [];
                
                for(let n = 0; n < words.length; n++) {
                    const testLine = line + words[n] + ' ';
                    if (context.measureText(testLine).width > maxWidth && n > 0) {
                        lines.push(line);
                        line = words[n] + ' ';
                    } else { 
                        line = testLine; 
                    }
                }
                lines.push(line);

                // Vertical centering logic
                let startY = centerY - ((lines.length - 1) * lineHeight) / 2;
                
                lines.forEach((l, i) => {
                    // Slight shadow for readability
                    context.fillStyle = 'rgba(0,0,0,0.5)';
                    context.fillText(l.trim(), centerX + 1, startY + 1);
                    
                    context.fillStyle = '#d1d5db'; // gray-300
                    context.fillText(l.trim(), centerX, startY);
                    startY += lineHeight;
                });
            };

            wrapText(ctx, content, logicalWidth / 2, logicalHeight / 2 + 2, logicalWidth - 40, 18);
        }
    }, [content, visible]);

    if (!visible) return null;

    return (
        <div 
            className="fixed pointer-events-none p-0.5 bg-indigo-500/30 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-[100] border border-white/10 backdrop-blur-sm animate-in fade-in zoom-in duration-150"
            style={{ 
                top: y, 
                left: x, 
                transform: 'translate(15px, 15px)' 
            }}
        >
            <div className="rounded-[10px] overflow-hidden">
                <canvas ref={canvasRef}></canvas>
            </div>
            <div className="absolute -bottom-2 -right-2 px-2 py-0.5 bg-indigo-600 rounded text-[9px] font-black text-white uppercase tracking-widest shadow-lg">
                Preview
            </div>
        </div>
    );
}