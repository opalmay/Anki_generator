import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileText, X } from 'lucide-react';
import { copyText, downloadText } from '../lib/download';

interface Props {
  filename: string;
  content: string;
  count: number;
  onClose: () => void;
}

export function ExportModal({ filename, content, count, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copy = async () => {
    if (await copyText(content)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-stone-900/50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Export ${filename}`}
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-stone-600" />
            <span className="font-mono text-sm">{filename}</span>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1 hover:bg-stone-100 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
          <strong>How to use:</strong> download the file, then in Anki choose File → Import and pick
          it. The header lines set the note type and tags column for you.
        </div>

        <textarea
          readOnly
          value={content}
          className="flex-1 p-4 font-mono text-xs resize-none focus:outline-none min-h-[300px]"
          onClick={(e) => e.currentTarget.select()}
        />

        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-stone-200 bg-stone-50">
          <div className="text-xs text-stone-500">
            {count} card{count !== 1 ? 's' : ''}
          </div>
          <div className="flex gap-2">
            <button
              onClick={copy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-stone-300 rounded-md hover:bg-stone-50"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy
                </>
              )}
            </button>
            <button
              onClick={() => downloadText(filename, content)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-stone-900 text-white rounded-md hover:bg-stone-800"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
