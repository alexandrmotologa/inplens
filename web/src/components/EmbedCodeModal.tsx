import React, { useState } from 'react';
import { X, Copy, Check, Terminal, Globe, Code2 } from 'lucide-react';

interface EmbedCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EmbedCodeModal: React.FC<EmbedCodeModalProps> = ({ isOpen, onClose }) => {
  const [tab, setTab] = useState<'npm' | 'script' | 'nextjs'>('npm');
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const snippets = {
    npm: `// 1. Install
npm install inplens

// 2. Initialize in your app root (e.g. main.ts or App.tsx)
import { INPLens } from 'inplens';

const lens = new INPLens({
  autoInjectHud: true,      // Injects floating bottom-right diagnostic pill
  enableLoaf: true,         // Attaches Chrome 123+ Long Animation Frames API
  enableReflowDetector: true // Intercepts forced layout thrashing
});

lens.start();`,

    script: `<!-- Drop into <head> or before </body> on any HTML webpage -->
<script src="https://unpkg.com/inplens/dist/inplens.iife.js"></script>
<script>
  window.__INPLENS_AUTO_INIT__ = true;
</script>`,

    nextjs: `// app/layout.tsx
'use client';
import { useEffect } from 'react';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      import('inplens').then(({ INPLens }) => {
        const lens = new INPLens({ autoInjectHud: true });
        lens.start();
      });
    }
  }, []);

  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}`,
  };

  const currentSnippet = snippets[tab];

  const handleCopy = () => {
    navigator.clipboard.writeText(currentSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white">Embed INPLens Diagnostic HUD</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Drop the in-page profiler into your site to track INP during development.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 p-2 gap-2 text-xs">
          <button
            onClick={() => setTab('npm')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'npm'
                ? 'bg-slate-800 text-cyan-400 border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            npm / Vite
          </button>
          <button
            onClick={() => setTab('script')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'script'
                ? 'bg-slate-800 text-cyan-400 border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            CDN Script Tag
          </button>
          <button
            onClick={() => setTab('nextjs')}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'nextjs'
                ? 'bg-slate-800 text-cyan-400 border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Next.js App Router
          </button>
        </div>

        {/* Code Snippet */}
        <div className="p-5 flex flex-col gap-3">
          <div className="relative">
            <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-300 overflow-x-auto leading-relaxed max-h-72">
              <code>{currentSnippet}</code>
            </pre>
            <button
              onClick={handleCopy}
              className="absolute top-3 right-3 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
