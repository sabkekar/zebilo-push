export interface PluginConfig {
  pluginName: string;
  pluginSlug: string;
  pluginPrefix: string;
  version: string;
  authorName: string;
  description: string;

  // Android & FCM Settings
  androidAppName: string;
  packageName: string;
  channelId: string;
  defaultTopic: string;
  sendStrategy: 'tokens_and_topic' | 'tokens_only' | 'topic_only';

  // REST API Configuration
  restNamespace: string;
  registerEndpoint: string;
  unregisterEndpoint: string;
  inboxEndpoint: string;
  trackOpenEndpoint: string;
  requireApiSecret: boolean;
  apiSecretHeader: string;
  defaultApiSecret: string;
  enableZabiloTokenBridge: boolean;
  enableCapacitorCors: boolean;

  // Request Payload Field Mapping
  fieldToken: string;
  fieldDeviceId: string;
  fieldUserId: string;
  fieldPhone: string;
  fieldPlatform: string;
  fieldAppVersion: string;

  // Notification Data Payload Keys
  dataKeyType: string;
  dataKeyPostId: string;
  dataKeyUrl: string;
  dataKeyImage: string;
  clickAction: string;

  // WordPress Triggers
  autoSendOnNewPost: boolean;
  includeFeaturedImage: boolean;
  enablePostMetabox: boolean;
  enableWooCommerceProduct: boolean;
  enableWooCommerceOrderStatus: boolean;
  enableRtlAdmin: boolean;
}

export interface GeneratedFile {
  path: string;
  label: string;
  language: 'php' | 'txt' | 'ts' | 'json';
  content: string;
  summary: string;
}

export interface PreviewNotification {
  title: string;
  body: string;
  imageUrl: string;
  type: 'post' | 'product' | 'order' | 'category' | 'wallet' | 'custom';
  postId: string;
  url: string;
  expanded: boolean;
}

export const DEFAULT_PLUGIN_CONFIG: PluginConfig = {
  pluginName: 'Zabilo Push Notifications',
  pluginSlug: 'zabilo-push-notifications',
  pluginPrefix: 'zabilo_push',
  version: '1.0.0',
  authorName: 'Zabilo',
  description:
    'سیستم پوش نوتیفیکیشن FCM HTTP v1 اختصاصی اپلیکیشن اندروید زبیلو (Capacitor) با اتصال مستقیم به zabilo-wp-bridge، احراز هویت شماره موبایل و اطلاع‌رسانی سفارش‌های ووکامرس.',

  androidAppName: 'زبیلو',
  packageName: 'ir.zabilo.shop',
  channelId: 'zabilo_general_notifications',
  defaultTopic: 'zabilo_all_users',
  sendStrategy: 'tokens_and_topic',

  restNamespace: 'zabilo/v1',
  registerEndpoint: 'push/register',
  unregisterEndpoint: 'push/unregister',
  inboxEndpoint: 'push/notifications',
  trackOpenEndpoint: 'push/track-open',
  requireApiSecret: false,
  apiSecretHeader: 'X-App-Secret',
  defaultApiSecret: 'zabilo_push_secret_84f2c9a1',
  enableZabiloTokenBridge: true,
  enableCapacitorCors: true,

  fieldToken: 'fcm_token',
  fieldDeviceId: 'device_id',
  fieldUserId: 'user_id',
  fieldPhone: 'phone',
  fieldPlatform: 'platform',
  fieldAppVersion: 'app_version',

  dataKeyType: 'type',
  dataKeyPostId: 'target_id',
  dataKeyUrl: 'url',
  dataKeyImage: 'image',
  clickAction: 'ZABILO_OPEN_CONTENT',

  autoSendOnNewPost: false,
  includeFeaturedImage: true,
  enablePostMetabox: true,
  enableWooCommerceProduct: true,
  enableWooCommerceOrderStatus: true,
  enableRtlAdmin: true,
};
