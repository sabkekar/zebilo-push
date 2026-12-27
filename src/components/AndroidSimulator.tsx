import React, { useState } from 'react';
import { Bell, ChevronDown, ChevronUp, Copy, Check, Smartphone } from 'lucide-react';
import { PluginConfig, PreviewNotification } from '../types/pluginConfig';
import { buildFcmPayloadPreview } from '../generators/wpPluginGenerator';

interface AndroidSimulatorProps {
  config: PluginConfig;
}

export const AndroidSimulator: React.FC<AndroidSimulatorProps> = ({ config }) => {
  const [preview, setPreview] = useState<PreviewNotification>({
    title: 'بروزرسانی وضعیت سفارش #4092',
    body: 'سفارش شما با پیک سریع زبیلو ارسال شد و تا ۳۰ دقیقه آینده تحویل داده می‌شود.',
    imageUrl: '',
    type: 'order',
    postId: '4092',
    url: 'https://zebilo.ir/my-account/view-order/4092',
    expanded: true,
  });

  const [imgError, setImgError] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const payload = buildFcmPayloadPreview(config, preview);
  const payloadJson = JSON.stringify(payload, null, 2);

  const applySample = (kind: 'order' | 'product' | 'wallet') => {
    setImgError(false);
    if (kind === 'order') {
      setPreview({
        title: 'بروزرسانی وضعیت سفارش #4092',
        body: 'سفارش شما با پیک سریع زبیلو ارسال شد و تا ۳۰ دقیقه آینده تحویل داده می‌شود.',
        imageUrl: '',
        type: 'order',
        postId: '4092',
        url: 'https://zebilo.ir/my-account/view-order/4092',
        expanded: true,
      });
    } else if (kind === 'product') {
      setPreview({
        title: 'تخفیف تازه میوه و لبنیات امروز در زبیلو',
        body: 'تا ۲۵٪ تخفیف ویژه برای خریدهای امروز با ارسال فوری یخچالی در اپلیکیشن زبیلو.',
        imageUrl: '',
        type: 'product',
        postId: '1842',
        url: 'https://zebilo.ir/product/fresh-basket',
        expanded: true,
      });
    } else {
      setPreview({
        title: 'پاداش دعوت از دوستان به کیف پول شما واریز شد',
        body: 'مبلغ ۵۰٬۰۰۰ تومان بابت اولین خرید دوست شما به موجودی کیف پول زبیلو اضافه گردید.',
        imageUrl: '',
        type: 'wallet',
        postId: 'wallet',
        url: 'https://zebilo.ir',
        expanded: true,
      });
    }
  };

  const copyPayload = async () => {
    try {
      await navigator.clipboard.writeText(payloadJson);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Notification Editor + Live Android Phone Mockup */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                شبیه‌ساز اعلان در اپلیکیشن {config.androidAppName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                بررسی نحوه نمایش BigText / BigPicture و کلیدهای Deep Link
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => applySample('order')}
                className="px-2.5 py-1 text-xs font-medium rounded-md text-slate-700 hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                سفارش
              </button>
              <button
                type="button"
                onClick={() => applySample('product')}
                className="px-2.5 py-1 text-xs font-medium rounded-md text-slate-700 hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                محصول
              </button>
              <button
                type="button"
                onClick={() => applySample('wallet')}
                className="px-2.5 py-1 text-xs font-medium rounded-md text-slate-700 hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                کیف پول
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <label className="block sm:col-span-2">
              <span className="block text-xs font-medium text-slate-700 mb-1">عنوان اعلان</span>
              <input
                type="text"
                value={preview.title}
                onChange={(e) => setPreview({ ...preview, title: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="block text-xs font-medium text-slate-700 mb-1">متن پیام</span>
              <textarea
                rows={2}
                value={preview.body}
                onChange={(e) => setPreview({ ...preview, body: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">نوع رویداد ({config.dataKeyType})</span>
              <select
                value={preview.type}
                onChange={(e) =>
                  setPreview({
                    ...preview,
                    type: e.target.value as PreviewNotification['type'],
                  })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="order">order</option>
                <option value="product">product</option>
                <option value="category">category</option>
                <option value="wallet">wallet</option>
                <option value="post">post</option>
                <option value="custom">custom</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">شناسه ({config.dataKeyPostId})</span>
              <input
                type="text"
                dir="ltr"
                value={preview.postId}
                onChange={(e) => setPreview({ ...preview, postId: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="block text-xs font-medium text-slate-700 mb-1">آدرس تصویر اعلان (اختیاری)</span>
              <input
                type="url"
                dir="ltr"
                placeholder="https://zebilo.ir/wp-content/uploads/banner.jpg"
                value={preview.imageUrl}
                onChange={(e) => {
                  setImgError(false);
                  setPreview({ ...preview, imageUrl: e.target.value });
                }}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </label>
          </div>
        </div>

        {/* Realistic Android Notification Card inside Device Frame */}
        <div className="bg-slate-900 rounded-2xl p-4 sm:p-5 text-slate-100">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-4 px-1 tabular-nums" dir="ltr">
            <span>14:32</span>
            <span className="flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              <span>{config.packageName} · {config.channelId}</span>
            </span>
          </div>

          <div className="bg-slate-800/95 border border-slate-700/80 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center shrink-0">
                  <Bell className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-300 truncate">
                  <span className="font-medium text-slate-100 truncate">{config.androidAppName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-400 tabular-nums">اکنون</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreview({ ...preview, expanded: !preview.expanded })}
                className="w-7 h-7 rounded-full bg-slate-700/70 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors shrink-0 cursor-pointer"
                aria-label="تغییر حالت باز یا بسته اعلان"
              >
                {preview.expanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="space-y-1">
              <div className="text-sm font-semibold text-white leading-snug">
                {preview.title || 'عنوان اعلان'}
              </div>
              <p
                className={`text-xs text-slate-300 leading-relaxed ${
                  preview.expanded ? '' : 'line-clamp-1'
                }`}
              >
                {preview.body || 'متن پیام اعلان در اینجا نمایش داده می‌شود.'}
              </p>
            </div>

            {preview.expanded && preview.imageUrl && !imgError && (
              <div className="rounded-xl overflow-hidden border border-slate-700/80 bg-slate-900">
                <img
                  src={preview.imageUrl}
                  alt={preview.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-36 object-cover"
                />
              </div>
            )}

            {preview.expanded && preview.imageUrl && imgError && (
              <div className="rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-4 text-center text-xs text-slate-400">
                پیش‌نمایش تصویر از این آدرس بارگذاری نشد (آدرس باید در دسترس اینترنت باشد).
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Exact FCM HTTP v1 JSON Payload */}
      <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-slate-900 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-white">
              خروجی دقیق FCM HTTP v1 Payload
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 font-mono" dir="ltr">
              POST https://fcm.googleapis.com/v1/projects/&lt;project_id&gt;/messages:send
            </p>
          </div>

          <button
            type="button"
            onClick={copyPayload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedJson ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>کپی JSON</span>
              </>
            )}
          </button>
        </div>

        <pre
          dir="ltr"
          className="code-scroll flex-1 overflow-auto p-5 text-xs leading-6 font-mono text-emerald-300/95"
        >
          {payloadJson}
        </pre>

        <div className="border-t border-slate-800 bg-slate-900/60 px-5 py-3.5 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>کلیدهای data دقیقاً مطابق تنظیمات فرم پیکربندی تولید می‌شوند.</span>
          <span className="font-mono text-slate-300 tabular-nums" dir="ltr">
            Channel: {config.channelId}
          </span>
        </div>
      </div>
    </div>
  );
};
