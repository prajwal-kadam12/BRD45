import React from 'react';
import { Copy, Download, Sparkles, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SummaryDisplayProps {
    summary: string;
    title?: string;
    className?: string;
}

export default function SummaryDisplay({
    summary,
    title = "AI-Generated Summary",
    className
}: SummaryDisplayProps) {
    const [copied, setCopied] = React.useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(summary);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    const handleDownload = () => {
        const blob = new Blob([summary], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `summary_${new Date().getTime()}.txt`;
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
                    <div className="p-1.5 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                        <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                        {title}
                    </h3>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleCopy}
                        className={cn(
                            "flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-all",
                            "border border-purple-300 dark:border-purple-600",
                            "hover:bg-purple-50 dark:hover:bg-purple-900/20",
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
                                <Copy className="w-4 h-4 text-purple-600" />
                                <span className="text-purple-600">Copy</span>
                            </>
                        )}
                    </button>

                    <button
                        onClick={handleDownload}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors border border-purple-300 dark:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 text-purple-600"
                    >
                        <Download className="w-4 h-4" />
                        <span>Download</span>
                    </button>
                </div>
            </div>

            {/* Summary Content */}
            <div className="relative p-6 bg-gradient-to-br from-purple-50 via-pink-50 to-purple-50 dark:from-purple-900/20 dark:via-pink-900/20 dark:to-purple-900/20 rounded-lg border-2 border-purple-200 dark:border-purple-700 shadow-lg">
                {/* Decorative gradient overlay */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-400/10 to-transparent rounded-full blur-2xl" />
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-pink-400/10 to-transparent rounded-full blur-2xl" />

                <div className="relative prose dark:prose-invert max-w-none">
                    <p className="text-base leading-relaxed font-medium text-gray-800 dark:text-gray-200">
                        {summary}
                    </p>
                </div>

                {/* Badge */}
                <div className="mt-4 flex items-center gap-2">
                    <span className="px-2 py-1 text-xs font-semibold bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full">
                        AI Powered
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        {summary.split(/\s+/).filter(Boolean).length} words
                    </span>
                </div>
            </div>
        </div>
    );
}
