import { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Download } from 'lucide-react';
import { DEFAULT_PLUGIN_CONFIG, PluginConfig } from './types/pluginConfig';
import { generateWordPressPluginFiles } from './generators/wpPluginGenerator';
import { PluginConfigurator } from './components/PluginConfigurator';
import { CodeExplorer } from './components/CodeExplorer';
import { AndroidSimulator } from './components/AndroidSimulator';
import { KotlinGuide } from './components/KotlinGuide';

type StudioTab = 'configurator' | 'code' | 'preview' | 'kotlin';

export default function App() {
  const [config, setConfig] = useState<PluginConfig>(DEFAULT_PLUGIN_CONFIG);
  const [activeTab, setActiveTab] = useState<StudioTab>('configurator');
  const [isZipping, setIsZipping] = useState(false);
  const [downloadState, setDownloadState] = useState<{
    filename: string;
    dataUrl: string;
    error?: string;
  } | null>(null);

  const generatedFiles = useMemo(() => generateWordPressPluginFiles(config), [config]);

  const totalLines = useMemo(
    () =>
      generatedFiles.reduce(
        (sum, file) => sum + file.content.split('\n').length,
        0
      ),
    [generatedFiles]
  );

  const handleDownloadZip = async () => {
    setIsZipping(true);
    setDownloadState(null);
    try {
      const zip = new JSZip();
      for (const file of generatedFiles) {
        zip.file(file.path, file.content);
      }

      const cleanSlug =
        config.pluginSlug
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'zabilo-push-notifications';
      const filename = `${cleanSlug}.zip`;

      const [blob, base64] = await Promise.all([
        zip.generateAsync({ type: 'blob' }),
        zip.generateAsync({ type: 'base64' }),
      ]);
      const dataUrl = `data:application/zip;base64,${base64}`;

      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = filename;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

      setDownloadState({ filename, dataUrl });
    } catch {
      setDownloadState({
        filename: '',
        dataUrl: '',
        error: 'خطا در ساخت فایل ZIP. می‌توانید فایل‌ها را از تب «کدهای PHP افزونه» کپی کنید.',
      });
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('configurator');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Zabilo Push Studio
          </a>

          {/* Zone 2: 4 Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('configurator')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'configurator'
                  ? 'border-emerald-600 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              پیکربندی افزونه
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'code'
                  ? 'border-emerald-600 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              کدهای PHP افزونه
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'preview'
                  ? 'border-emerald-600 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              پیش‌نمایش اندروید
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('kotlin')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'kotlin'
                  ? 'border-emerald-600 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              اتصال اپ زبیلو
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isZipping}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isZipping ? 'در حال ساخت ZIP...' : 'دانلود پکیج ZIP'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {(
            [
              ['configurator', 'پیکربندی'],
              ['code', 'کدهای PHP'],
              ['preview', 'پیش‌نمایش'],
              ['kotlin', 'اتصال زبیلو'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Clean Contextual Intro & Factual Output Summary */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight [text-wrap:balance]">
              افزونه پوش نوتیفیکیشن وردپرس برای اپلیکیشن زبیلو
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              پکیج وردپرس منطبق با پروژه <span className="font-mono text-slate-800" dir="ltr">ir.zabilo.shop</span> و پل <span className="font-mono text-slate-800" dir="ltr">zabilo-wp-bridge</span>؛ شامل ارسال FCM HTTP v1 بدون Composer، شناسایی شماره موبایل از توکن نشست و اطلاع‌رسانی سفارش‌های ووکامرس.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums shrink-0">
            <span>{generatedFiles.length} فایل آماده نصب</span>
            <span aria-hidden="true">·</span>
            <span>{totalLines} خط کد</span>
            <span aria-hidden="true">·</span>
            <span>FCM HTTP v1 + RS256</span>
            <span aria-hidden="true">·</span>
            <span>PHP 7.4+ / WP 5.8+</span>
          </div>
        </section>

        {downloadState && (
          <div
            role="status"
            className={`px-4 py-3 rounded-lg text-sm border flex flex-wrap items-center justify-between gap-3 ${
              downloadState.error
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {downloadState.error ? (
              <span>{downloadState.error}</span>
            ) : (
              <>
                <span>
                  فایل <span className="font-mono font-semibold" dir="ltr">{downloadState.filename}</span> تولید شد. اگر دانلود خودکار در مرورگر مسدود شده، از لینک مستقیم کنار کلیک کنید یا کدها را از تب «کدهای PHP افزونه» بردارید.
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  <a
                    href={downloadState.dataUrl}
                    download={downloadState.filename}
                    className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-md hover:bg-emerald-800 transition-colors"
                  >
                    دانلود مستقیم {downloadState.filename}
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveTab('code')}
                    className="px-3 py-1.5 text-xs font-medium border border-emerald-300 text-emerald-900 rounded-md hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    مشاهده کدهای PHP
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Active View */}
        {activeTab === 'configurator' && (
          <PluginConfigurator config={config} onChange={setConfig} />
        )}

        {activeTab === 'code' && (
          <CodeExplorer
            files={generatedFiles}
            onDownloadZip={handleDownloadZip}
            isZipping={isZipping}
          />
        )}

        {activeTab === 'preview' && <AndroidSimulator config={config} />}

        {activeTab === 'kotlin' && <KotlinGuide config={config} />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            خروجی افزونه شامل تمام استانداردهای امنیتی وردپرس (Nonce، Sanitization و Prepared SQL) است.
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              مشاهده کدهای PHP
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              دریافت فایل ZIP
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
