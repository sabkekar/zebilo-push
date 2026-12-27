import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2, FileText } from 'lucide-react';
import { GeneratedFile } from '../types/pluginConfig';

interface CodeExplorerProps {
  files: GeneratedFile[];
  onDownloadZip: () => void;
  isZipping: boolean;
}

export const CodeExplorer: React.FC<CodeExplorerProps> = ({
  files,
  onDownloadZip,
  isZipping,
}) => {
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? '');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = async (file: GeneratedFile) => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedPath(file.path);
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const lines = activeFile ? activeFile.content.split('\n') : [];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            ساختار فایل‌ها و کد منبع افزونه وردپرس
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {files.length} فایل آماده نصب روی وردپرس ۵.۸ به بالا و PHP 7.4+ (بدون نیاز به Composer)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeFile && (
            <button
              type="button"
              onClick={() => handleCopy(activeFile)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedPath === activeFile.path ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی این فایل</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isZipping}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isZipping ? 'در حال بسته‌بندی...' : 'دانلود پکیج ZIP'}</span>
          </button>
        </div>
      </div>

      {/* Split Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* File List Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-l border-slate-200 bg-slate-50/70 p-3 space-y-1">
          {files.map((file) => {
            const isSelected = activeFile?.path === file.path;
            const lineCount = file.content.split('\n').length;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-right px-3 py-2.5 rounded-lg transition-colors cursor-pointer flex items-start gap-2.5 ${
                  isSelected
                    ? 'bg-white border border-slate-200 text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
                }`}
              >
                {file.language === 'php' ? (
                  <FileCode2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isSelected ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                ) : (
                  <FileText
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isSelected ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono font-medium truncate" dir="ltr">
                    {file.label}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                    {file.summary}
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                    {lineCount} خط
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Code Canvas */}
        <div className="lg:col-span-8 xl:col-span-9 bg-slate-950 text-slate-100 flex flex-col min-w-0">
          {activeFile && (
            <>
              <div
                className="flex items-center justify-between gap-4 px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs text-slate-400"
                dir="ltr"
              >
                <span className="font-mono text-slate-200 truncate">{activeFile.path}</span>
                <span className="tabular-nums shrink-0">
                  {lines.length} lines · UTF-8
                </span>
              </div>
              <div
                className="code-scroll overflow-auto max-h-[580px] p-4 text-xs leading-6 font-mono"
                dir="ltr"
              >
                <table className="w-full border-collapse">
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/60">
                        <td className="select-none text-right pr-4 text-slate-600 tabular-nums w-10 align-top">
                          {idx + 1}
                        </td>
                        <td className="whitespace-pre text-slate-200">{line || ' '}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
