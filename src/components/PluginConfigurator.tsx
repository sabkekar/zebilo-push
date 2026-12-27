import React from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { DEFAULT_PLUGIN_CONFIG, PluginConfig } from '../types/pluginConfig';

interface PluginConfiguratorProps {
  config: PluginConfig;
  onChange: (next: PluginConfig) => void;
}

export const PluginConfigurator: React.FC<PluginConfiguratorProps> = ({
  config,
  onChange,
}) => {
  const update = <K extends keyof PluginConfig>(key: K, value: PluginConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const applyPreset = (preset: 'zabilo' | 'blog' | 'shop') => {
    if (preset === 'zabilo') {
      onChange({ ...DEFAULT_PLUGIN_CONFIG });
    } else if (preset === 'blog') {
      onChange({
        ...DEFAULT_PLUGIN_CONFIG,
        pluginName: 'AndroidWP News Push',
        pluginSlug: 'androidwp-news-push',
        pluginPrefix: 'awpn_news',
        androidAppName: 'اپلیکیشن خبری',
        channelId: 'news_breaking_alerts',
        defaultTopic: 'all_readers',
        restNamespace: 'android-push/v1',
        registerEndpoint: 'register-token',
        unregisterEndpoint: 'unregister-token',
        inboxEndpoint: 'notifications',
        trackOpenEndpoint: 'track-open',
        enableZabiloTokenBridge: false,
        autoSendOnNewPost: true,
        includeFeaturedImage: true,
        enableWooCommerceProduct: false,
        enableWooCommerceOrderStatus: false,
      });
    } else {
      onChange({
        ...DEFAULT_PLUGIN_CONFIG,
        pluginName: 'WooAndroid Push Notifier',
        pluginSlug: 'wooandroid-push-notifier',
        pluginPrefix: 'wapn',
        channelId: 'shop_orders_and_offers',
        defaultTopic: 'shop_customers',
        enableZabiloTokenBridge: false,
        autoSendOnNewPost: true,
        includeFeaturedImage: true,
        enableWooCommerceProduct: true,
        enableWooCommerceOrderStatus: true,
      });
    }
  };

  const regenerateSecret = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let token = 'zbl_push_';
    for (let i = 0; i < 16; i += 1) {
      token += chars[Math.floor(Math.random() * chars.length)];
    }
    update('defaultApiSecret', token);
  };

  return (
    <div className="space-y-6">
      {/* Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            پیکربندی افزونه بر اساس ساختار پروژه زبیلو
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            تنظیمات پیش‌فرض با <span className="font-mono text-slate-700" dir="ltr">ir.zabilo.shop</span> و پل <span className="font-mono text-slate-700" dir="ltr">zabilo/v1</span> هماهنگ شده است. در صورت نیاز هر بخش را تغییر دهید.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => applyPreset('zabilo')}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-slate-700 hover:bg-white hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              زبیلو (Capacitor)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('shop')}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-slate-700 hover:bg-white hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ووکامرس عمومی
            </button>
            <button
              type="button"
              onClick={() => applyPreset('blog')}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-slate-700 hover:bg-white hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              سایت خبری
            </button>
          </div>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_PLUGIN_CONFIG })}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="بازگردانی تنظیمات زبیلو"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>بازنشانی</span>
          </button>
        </div>
      </div>

      {/* Main Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 1: Plugin Identity & Android Channel */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              ۰۱. هویت افزونه و تنظیمات Firebase
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              مشخصات افزونه در وردپرس و شناسه کانال اپ اندروید (FCM HTTP v1)
            </p>
          </div>

          <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">نام افزونه</span>
              <input
                type="text"
                value={config.pluginName}
                onChange={(e) => update('pluginName', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">نامک پوشه (Slug)</span>
              <input
                type="text"
                dir="ltr"
                value={config.pluginSlug}
                onChange={(e) => update('pluginSlug', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">پیشوند توابع و جداول (Prefix)</span>
              <input
                type="text"
                dir="ltr"
                value={config.pluginPrefix}
                onChange={(e) => update('pluginPrefix', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">نسخه افزونه</span>
              <input
                type="text"
                dir="ltr"
                value={config.version}
                onChange={(e) => update('version', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">نام اپلیکیشن اندروید</span>
              <input
                type="text"
                value={config.androidAppName}
                onChange={(e) => update('androidAppName', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Application ID اندروید</span>
              <input
                type="text"
                dir="ltr"
                value={config.packageName}
                onChange={(e) => update('packageName', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">شناسه کانال اندروید (Channel ID)</span>
              <input
                type="text"
                dir="ltr"
                value={config.channelId}
                onChange={(e) => update('channelId', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">تاپیک پیش‌فرض (Topic)</span>
              <input
                type="text"
                dir="ltr"
                value={config.defaultTopic}
                onChange={(e) => update('defaultTopic', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1.5">استراتژی ارسال همگانی پیش‌فرض</span>
            <select
              value={config.sendStrategy}
              onChange={(e) => update('sendStrategy', e.target.value as PluginConfig['sendStrategy'])}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            >
              <option value="tokens_and_topic">ارسال به توکن‌ها (و تاپیک در صورت نبود توکن)</option>
              <option value="tokens_only">فقط ارسال به توکن‌های ثبت‌شده در دیتابیس وردپرس</option>
              <option value="topic_only">ارسال مستقیم به Topic عمومی (سریع برای تعداد بالای کاربر)</option>
            </select>
          </label>
        </section>

        {/* Section 2: REST API Endpoints & Security */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              ۰۲. مسیرهای REST API، اتصال زبیلو و CORS
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              هماهنگ با هدرهای <span className="font-mono" dir="ltr">X-Zabilo-Token</span> و WebView کپاسیتور
            </p>
          </div>

          <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block sm:col-span-2">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Namespace مسیر REST</span>
              <div className="flex items-center" dir="ltr">
                <span className="px-3 py-2 text-xs font-mono bg-slate-100 border border-r-0 border-slate-200 rounded-l-lg text-slate-500">
                  /wp-json/
                </span>
                <input
                  type="text"
                  value={config.restNamespace}
                  onChange={(e) => update('restNamespace', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-r-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">مسیر ثبت توکن (POST)</span>
              <input
                type="text"
                dir="ltr"
                value={config.registerEndpoint}
                onChange={(e) => update('registerEndpoint', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">مسیر حذف توکن (POST)</span>
              <input
                type="text"
                dir="ltr"
                value={config.unregisterEndpoint}
                onChange={(e) => update('unregisterEndpoint', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">صندوق اعلان‌های اپ (GET)</span>
              <input
                type="text"
                dir="ltr"
                value={config.inboxEndpoint}
                onChange={(e) => update('inboxEndpoint', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">ثبت بازشدن اعلان (POST)</span>
              <input
                type="text"
                dir="ltr"
                value={config.trackOpenEndpoint}
                onChange={(e) => update('trackOpenEndpoint', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </label>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableZabiloTokenBridge}
                onChange={(e) => update('enableZabiloTokenBridge', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span className="text-sm font-medium text-slate-800">
                شناخت خودکار مشتری با توکن نشست Zabilo Bridge (<span className="font-mono text-xs">X-Zabilo-Token</span>)
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableCapacitorCors}
                onChange={(e) => update('enableCapacitorCors', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span className="text-sm font-medium text-slate-800">
                ارسال هدرهای CORS مجاز برای Capacitor Android (<span className="font-mono text-xs">capacitor://localhost</span>)
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.requireApiSecret}
                onChange={(e) => update('requireApiSecret', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span className="text-sm font-medium text-slate-800">
                الزام هدر امنیتی اضافی در درخواست ثبت توکن
              </span>
            </label>

            {config.requireApiSecret && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">نام هدر HTTP</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={config.apiSecretHeader}
                    onChange={(e) => update('apiSecretHeader', e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">مقدار کلید پیش‌فرض</span>
                  <div className="flex gap-2" dir="ltr">
                    <input
                      type="text"
                      value={config.defaultApiSecret}
                      onChange={(e) => update('defaultApiSecret', e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={regenerateSecret}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors shrink-0 cursor-pointer"
                      title="تولید کلید تصادفی"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </label>
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Payload Field Mapping */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              ۰۳. کلیدهای JSON ورودی و خروجی Deep Link
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              فیلدهای ارسالی از اپ هنگام ثبت توکن و کلیدهای داخل پیام پوش برای بازکردن صفحه مقصد
            </p>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div className="text-xs font-medium text-slate-500">
              فیلدهای درخواست ثبت توکن (Request Body)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">کلید توکن FCM</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.fieldToken}
                  onChange={(e) => update('fieldToken', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">کلید شماره موبایل</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.fieldPhone}
                  onChange={(e) => update('fieldPhone', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">کلید Device ID</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.fieldDeviceId}
                  onChange={(e) => update('fieldDeviceId', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">کلید User ID</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.fieldUserId}
                  onChange={(e) => update('fieldUserId', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">کلید Platform</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.fieldPlatform}
                  onChange={(e) => update('fieldPlatform', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">کلید App Version</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.fieldAppVersion}
                  onChange={(e) => update('fieldAppVersion', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
            </div>

            <div className="border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
              کلیدهای بخش data در پوش نوتیفیکیشن (Deep Linking)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">نوع اعلان</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.dataKeyType}
                  onChange={(e) => update('dataKeyType', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">شناسه مقصد</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.dataKeyPostId}
                  onChange={(e) => update('dataKeyPostId', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">آدرس لینک</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.dataKeyUrl}
                  onChange={(e) => update('dataKeyUrl', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-600 mb-1">آدرس تصویر</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.dataKeyImage}
                  onChange={(e) => update('dataKeyImage', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="block text-xs text-slate-600 mb-1">Intent Click Action</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.clickAction}
                  onChange={(e) => update('clickAction', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </label>
            </div>
          </div>
        </section>

        {/* Section 4: WordPress & WooCommerce Triggers */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              ۰۴. رویدادهای خودکار وردپرس و ووکامرس
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              ارسال هوشمند نوتیفیکیشن هنگام تغییر وضعیت سفارش، محصول جدید یا انتشار مطلب
            </p>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3.5">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableWooCommerceOrderStatus}
                onChange={(e) => update('enableWooCommerceOrderStatus', e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">اعلان تغییر وضعیت سفارش به مشتری</div>
                <div className="text-xs text-slate-500">به محض تغییر وضعیت سفارش در ووکامرس، فقط به دستگاه‌های متصل به همان شماره موبایل یا کاربر ارسال می‌شود.</div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableWooCommerceProduct}
                onChange={(e) => update('enableWooCommerceProduct', e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">اطلاع‌رسانی محصول جدید ووکامرس</div>
                <div className="text-xs text-slate-500">هنگام انتشار محصول تازه، اعلان با نوع product و شناسه محصول ارسال می‌شود.</div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.autoSendOnNewPost}
                onChange={(e) => update('autoSendOnNewPost', e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">ارسال خودکار هنگام انتشار نوشته وبلاگ</div>
                <div className="text-xs text-slate-500">با انتشار پست جدید، عنوان و خلاصه به اپ اندروید ارسال می‌شود.</div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeFeaturedImage}
                onChange={(e) => update('includeFeaturedImage', e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">ارسال تصویر شاخص محصول/نوشته (BigPicture)</div>
                <div className="text-xs text-slate-500">در صورت وجود تصویر شاخص، لینک آن در بخش notification.image قرار می‌گیرد.</div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enablePostMetabox}
                onChange={(e) => update('enablePostMetabox', e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">متاباکس کنترل ارسال در ویرایشگر محصول و نوشته</div>
                <div className="text-xs text-slate-500">جلوگیری از ارسال تکراری در ویرایش‌ها و امکان ارسال دستی مجدد.</div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableRtlAdmin}
                onChange={(e) => update('enableRtlAdmin', e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">رابط کاربری راست‌به‌چپ در پیشخوان وردپرس</div>
                <div className="text-xs text-slate-500">منوی افزونه را در وردپرس به صورت RTL و فارسی نمایش می‌دهد.</div>
              </div>
            </label>
          </div>
        </section>
      </div>
    </div>
  );
};
