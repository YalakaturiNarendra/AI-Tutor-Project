import React, { useRef, useEffect } from 'react';

export default function WebcamProctor({ onStream, onError }) {
    const videoRef = useRef(null);

    useEffect(() => {
        let stream;
        const startCamera = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                if (onStream) onStream(stream);
            } catch (err) {
                console.error("Error accessing webcam:", err);
                if (onError) onError(err);
            }
        };

        startCamera();

        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, [onStream, onError]);

    return (
        <div className="bg-black rounded-lg overflow-hidden shadow-lg">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-auto" />
        </div>
    );
}