import React from 'react';
import { Copy, Download, FileText, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TranscriptionDisplayProps {
    transcript: string;
    title?: string;
    className?: string;
}

export default function TranscriptionDisplay({
    transcript,
    title = "Transcription",
    className
}: TranscriptionDisplayProps) {
    const [copied, setCopied] = React.useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(transcript);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    const handleDownload = () => {
        const blob = new Blob([transcript], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transcript_${new Date().getTime()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className={cn("space-y-4", className)}>
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold">{title}</h3>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleCopy}
                        className={cn(
                            "flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-all",
                            "border border-gray-300 dark:border-gray-600",
                            "hover:bg-gray-100 dark:hover:bg-gray-800",
                            copied && "bg-green-50 dark:bg-green-900/20 border-green-500"
                        )}
                    >
                        {copied ? (
                            <>
                                <Check className="w-4 h-4 text-green-600" />
                                <span className="text-green-600">Copied!</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-4 h-4" />
                                <span>Copy</span>
                            </>
                        )}
                    </button>

                    <button
                        onClick={handleDownload}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                        <Download className="w-4 h-4" />
                        <span>Download</span>
                    </button>
                </div>
            </div>

            {/* Transcript Content */}
            <div className="relative p-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="prose dark:prose-invert max-w-none">
                    <p className="text-base leading-relaxed whitespace-pre-wrap">
                        {transcript}
                    </p>
                </div>

                {/* Word Count */}
                <div className="mt-4 pt-4 border-t border-gray-300 dark:border-gray-600">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {transcript.split(/\s+/).filter(Boolean).length} words • {transcript.length} characters
                    </p>
                </div>
            </div>
        </div>
    );
}
