import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { PluginConfig } from '../types/pluginConfig';
import { generateZabiloCapacitorSnippets } from '../generators/wpPluginGenerator';

interface KotlinGuideProps {
  config: PluginConfig;
}

export const KotlinGuide: React.FC<KotlinGuideProps> = ({ config }) => {
  const { tsPushBridgeCode, androidScriptPatch } = generateZabiloCapacitorSnippets(config);
  const [copiedKey, setCopiedKey] = useState<'ts' | 'patch' | null>(null);

  const handleCopy = async (key: 'ts' | 'patch', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div className="space-y-6">
      {/* Step-by-step Setup Checklist tailored to sabkekar/zebilo-app */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900">
          راهنمای اتصال پروژه <span className="font-mono" dir="ltr">sabkekar/zebilo-app</span> به این افزونه
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          اپلیکیشن شما با Capacitor v7 ساخته شده و از طریق <span className="font-mono text-slate-700" dir="ltr">zabilo/v1</span> با سایت <span className="font-mono text-slate-700" dir="ltr">zebilo.ir</span> ارتباط دارد؛ کدهای زیر دقیقاً برای همین ساختار آماده شده‌اند.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5 pt-5 border-t border-slate-100">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-emerald-700">۰۱. نصب افزونه و کلید Firebase</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              پکیج ZIP را در وردپرس کنار <span className="font-mono text-slate-800" dir="ltr">zabilo-wp-bridge</span> نصب کنید. سپس در Firebase Console فایل Service Account JSON را ساخته و در منوی «پوش اندروید &gt; تنظیمات Firebase» ذخیره کنید.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-emerald-700">۰۲. اتصال نشست مشتری و شماره موبایل</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              افزونه به‌صورت خودکار هدرهای <span className="font-mono text-slate-800" dir="ltr">X-Zabilo-Token</span> و <span className="font-mono text-slate-800" dir="ltr">Bearer</span> را از افزونه زبیلو می‌خواند تا هنگام تغییر وضعیت سفارش ووکامرس، پوش دقیقاً به گوشی همان مشتری برود.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-emerald-700">۰۳. خروجی APK با GitHub Actions</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              فایل <span className="font-mono text-slate-800" dir="ltr">google-services.json</span> مخصوص پکیج <span className="font-mono text-slate-800" dir="ltr">{config.packageName}</span> را از Firebase بگیرید و پلاگین <span className="font-mono text-slate-800" dir="ltr">@capacitor/push-notifications</span> را در Workflow اضافه کنید.
            </p>
          </div>
        </div>
      </section>

      {/* Two-Column Capacitor & Android Snippets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-slate-900 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-white">src/lib/zabiloPush.ts (Capacitor v7)</h3>
              <p className="text-xs text-slate-400 mt-0.5">ثبت خودکار توکن FCM و مدیریت کلیک روی نوتیفیکیشن</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('ts', tsPushBridgeCode)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'ts' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی کد</span>
                </>
              )}
            </button>
          </div>
          <pre
            dir="ltr"
            className="code-scroll overflow-auto max-h-[480px] p-4 text-xs leading-6 font-mono text-slate-200"
          >
            {tsPushBridgeCode}
          </pre>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-slate-900 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-white">تنظیمات بیلد اندروید (configure-android.mjs)</h3>
              <p className="text-xs text-slate-400 mt-0.5">مجوز اندروید ۱۳+ و پلاگین Firebase در GitHub Actions</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('patch', androidScriptPatch)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'patch' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی راهنما</span>
                </>
              )}
            </button>
          </div>
          <pre
            dir="ltr"
            className="code-scroll overflow-auto max-h-[480px] p-4 text-xs leading-6 font-mono text-slate-200"
          >
            {androidScriptPatch}
          </pre>
        </div>
      </div>
    </div>
  );
};
