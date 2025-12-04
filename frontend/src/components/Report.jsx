import React, { useState } from 'react';
import { Camera, Upload, AlertTriangle } from 'lucide-react';

export default function Report() {
    const [image, setImage] = useState(null);
    const [file, setFile] = useState(null);
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleImageUpload = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImage(reader.result);
            };
            reader.readAsDataURL(selectedFile);

            // Auto analyze
            analyzeImage(selectedFile);
        }
    };

    const analyzeImage = async (imageFile) => {
        setLoading(true);
        setAnalysis(null);

        const formData = new FormData();
        formData.append('file', imageFile);

        try {
            const response = await fetch('http://localhost:8000/api/detect', {
                method: 'POST',
                body: formData,
            });
            const data = await response.json();
            setAnalysis(data);
        } catch (error) {
            console.error("Error analyzing image:", error);
            alert("Failed to connect to AI server.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4 space-y-6">
            <h1 className="text-2xl font-bold">Report Disaster</h1>
            <p className="text-gray-600">Upload a photo to detect disaster type and get safety instructions.</p>

            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors relative">
                <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {image ? (
                    <img src={image} alt="Uploaded" className="max-h-64 rounded-lg object-contain" />
                ) : (
                    <>
                        <Camera size={48} className="text-gray-400 mb-2" />
                        <p className="text-gray-500 font-medium">Tap to take photo or upload</p>
                    </>
                )}
            </div>

            {loading && (
                <div className="text-center p-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                    <p className="text-gray-600">Analyzing image with AI...</p>
                </div>
            )}

            {analysis && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 animate-fade-in">
                    <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="text-red-600" />
                        <h2 className="text-lg font-bold text-red-700">Disaster Detected: {analysis.type}</h2>
                    </div>
                    <p className="text-sm text-gray-700 mb-2">Confidence: {analysis.confidence}</p>
                    <p className="text-xs text-gray-500 mb-2">Raw: {analysis.raw_detection}</p>
                    <div className="bg-white p-3 rounded border border-red-100">
                        <p className="font-semibold text-gray-800">Safety Recommendation:</p>
                        <p className="text-gray-600">{analysis.recommendation}</p>
                    </div>
                </div>
            )}
        </div>
    );
}
