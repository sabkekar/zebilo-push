import { GeneratedFile, PluginConfig, PreviewNotification } from '../types/pluginConfig';

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'zabilo-push-notifications';
}

function sanitizePrefix(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned || /^[0-9]/.test(cleaned)) {
    return 'zabilo_push';
  }
  return cleaned;
}

function sanitizePathSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-zA-Z0-9/_-]+/g, '');
  return cleaned || fallback;
}

function phpString(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function generateWordPressPluginFiles(config: PluginConfig): GeneratedFile[] {
  const slug = sanitizeSlug(config.pluginSlug);
  const prefix = sanitizePrefix(config.pluginPrefix);
  const constPrefix = prefix.toUpperCase();
  const classPrefix = prefix
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('_');

  const restNs = sanitizePathSegment(config.restNamespace, 'zabilo/v1');
  const regRoute = sanitizePathSegment(config.registerEndpoint, 'push/register');
  const unregRoute = sanitizePathSegment(config.unregisterEndpoint, 'push/unregister');
  const inboxRoute = sanitizePathSegment(config.inboxEndpoint, 'push/notifications');
  const trackRoute = sanitizePathSegment(config.trackOpenEndpoint, 'push/track-open');

  const mainFile = `<?php
/**
 * Plugin Name:       ${config.pluginName.replace(/\*\//g, '')}
 * Description:       ${config.description.replace(/\*\//g, '')}
 * Version:           ${phpString(config.version)}
 * Author:            ${config.authorName.replace(/\*\//g, '')}
 * Requires at least: 5.8
 * Requires PHP:      7.4
 * Text Domain:       ${slug}
 */

defined( 'ABSPATH' ) || exit;

define( '${constPrefix}_VERSION', '${phpString(config.version)}' );
define( '${constPrefix}_PLUGIN_FILE', __FILE__ );
define( '${constPrefix}_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( '${constPrefix}_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( '${constPrefix}_TEXT_DOMAIN', '${slug}' );

require_once ${constPrefix}_PLUGIN_DIR . 'includes/class-${slug}-fcm.php';
require_once ${constPrefix}_PLUGIN_DIR . 'includes/class-${slug}-rest.php';
require_once ${constPrefix}_PLUGIN_DIR . 'includes/class-${slug}-admin.php';
require_once ${constPrefix}_PLUGIN_DIR . 'includes/class-${slug}-triggers.php';

final class ${classPrefix}_Plugin {

	/** @var ${classPrefix}_Plugin|null */
	private static $instance = null;

	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		add_action( 'plugins_loaded', array( __CLASS__, 'maybe_install_tables' ) );
		add_action( 'init', array( $this, 'init' ) );
		${classPrefix}_REST::instance();
		${classPrefix}_Admin::instance();
		${classPrefix}_Triggers::instance();
	}

	public static function maybe_install_tables(): void {
		$installed_ver = get_option( '${prefix}_db_version', '' );
		if ( '1.1.0' !== $installed_ver ) {
			self::activate();
			update_option( '${prefix}_db_version', '1.1.0', false );
		}
	}

	public function init(): void {
		load_plugin_textdomain(
			${constPrefix}_TEXT_DOMAIN,
			false,
			dirname( plugin_basename( __FILE__ ) ) . '/languages'
		);
	}

	public static function normalize_phone( string $raw ): string {
		if ( function_exists( 'zabilo_normalize_iran_phone' ) ) {
			return (string) zabilo_normalize_iran_phone( $raw );
		}
		$persian = array( '۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹', '٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩' );
		$english = array( '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9' );
		$digits  = preg_replace( '/\\D+/', '', str_replace( $persian, $english, $raw ) );
		if ( 0 === strpos( $digits, '98' ) && 12 === strlen( $digits ) ) {
			return '0' . substr( $digits, 2 );
		}
		if ( 0 === strpos( $digits, '9' ) && 10 === strlen( $digits ) ) {
			return '0' . $digits;
		}
		return (string) $digits;
	}

	public static function activate(): void {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset_collate = $wpdb->get_charset_collate();
		$devices_table   = $wpdb->prefix . '${prefix}_devices';
		$logs_table      = $wpdb->prefix . '${prefix}_logs';

		$sql_devices = "CREATE TABLE {$devices_table} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			user_id bigint(20) unsigned DEFAULT 0 NOT NULL,
			phone varchar(24) NOT NULL DEFAULT '',
			device_id varchar(191) NOT NULL DEFAULT '',
			fcm_token text NOT NULL,
			token_hash char(64) NOT NULL,
			platform varchar(32) NOT NULL DEFAULT 'android',
			app_version varchar(32) NOT NULL DEFAULT '',
			topic varchar(128) NOT NULL DEFAULT '${phpString(config.defaultTopic)}',
			is_active tinyint(1) NOT NULL DEFAULT 1,
			created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
			PRIMARY KEY  (id),
			UNIQUE KEY token_hash (token_hash),
			KEY user_id (user_id),
			KEY phone (phone),
			KEY device_id (device_id),
			KEY is_active (is_active)
		) {$charset_collate};";

		$sql_logs = "CREATE TABLE {$logs_table} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			title varchar(255) NOT NULL,
			body text NOT NULL,
			image_url text NULL,
			target_type varchar(32) NOT NULL DEFAULT 'all',
			target_value varchar(255) NOT NULL DEFAULT '',
			payload_data longtext NULL,
			sent_count int(11) NOT NULL DEFAULT 0,
			failed_count int(11) NOT NULL DEFAULT 0,
			open_count int(11) NOT NULL DEFAULT 0,
			status varchar(32) NOT NULL DEFAULT 'sent',
			response_summary text NULL,
			created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY  (id),
			KEY status (status),
			KEY created_at (created_at)
		) {$charset_collate};";

		dbDelta( $sql_devices );
		dbDelta( $sql_logs );

		$defaults = array(
			'channel_id'            => '${phpString(config.channelId)}',
			'default_topic'         => '${phpString(config.defaultTopic)}',
			'send_strategy'         => '${phpString(config.sendStrategy)}',
			'require_api_secret'    => ${config.requireApiSecret ? 1 : 0},
			'api_secret'            => '${phpString(config.defaultApiSecret)}',
			'auto_send_post'        => ${config.autoSendOnNewPost ? 1 : 0},
			'include_featured_img'  => ${config.includeFeaturedImage ? 1 : 0},
			'enable_woo_product'    => ${config.enableWooCommerceProduct ? 1 : 0},
			'enable_woo_order'      => ${config.enableWooCommerceOrderStatus ? 1 : 0},
		);

		if ( false === get_option( '${prefix}_settings' ) ) {
			add_option( '${prefix}_settings', $defaults );
		}
	}

	public static function get_settings(): array {
		$saved = get_option( '${prefix}_settings', array() );
		if ( ! is_array( $saved ) ) {
			$saved = array();
		}
		return wp_parse_args(
			$saved,
			array(
				'service_account_json' => '',
				'channel_id'           => '${phpString(config.channelId)}',
				'default_topic'        => '${phpString(config.defaultTopic)}',
				'send_strategy'        => '${phpString(config.sendStrategy)}',
				'require_api_secret'   => ${config.requireApiSecret ? 1 : 0},
				'api_secret'           => '${phpString(config.defaultApiSecret)}',
				'auto_send_post'       => ${config.autoSendOnNewPost ? 1 : 0},
				'include_featured_img' => ${config.includeFeaturedImage ? 1 : 0},
				'enable_woo_product'   => ${config.enableWooCommerceProduct ? 1 : 0},
				'enable_woo_order'     => ${config.enableWooCommerceOrderStatus ? 1 : 0},
			)
		);
	}
}

/**
 * Helper function for Zabilo WP Bridge or custom hooks to push by phone number.
 */
function ${prefix}_send_to_phone( string $phone, string $title, string $body, array $data = array(), string $image = '' ): array {
	return ${classPrefix}_FCM::send(
		array(
			'title'        => $title,
			'body'         => $body,
			'image'        => $image,
			'target_type'  => 'phone',
			'target_value' => ${classPrefix}_Plugin::normalize_phone( $phone ),
			'data'         => $data,
		)
	);
}

register_activation_hook( __FILE__, array( '${classPrefix}_Plugin', 'activate' ) );
${classPrefix}_Plugin::instance();
`;

  const fcmClassFile = `<?php
defined( 'ABSPATH' ) || exit;

/**
 * Firebase Cloud Messaging HTTP v1 Client (Zero-Dependency Pure PHP + OpenSSL)
 */
class ${classPrefix}_FCM {

	private const TOKEN_URI = 'https://oauth2.googleapis.com/token';
	private const SCOPE     = 'https://www.googleapis.com/auth/firebase.messaging';

	/**
	 * Parse stored Service Account JSON safely.
	 *
	 * @return array|WP_Error
	 */
	public static function get_service_account() {
		$settings = ${classPrefix}_Plugin::get_settings();
		$raw_json = isset( $settings['service_account_json'] ) ? trim( (string) $settings['service_account_json'] ) : '';

		if ( '' === $raw_json ) {
			return new WP_Error( 'missing_credentials', 'فایل Service Account JSON در تنظیمات افزونه وارد نشده است.' );
		}

		$decoded = json_decode( $raw_json, true );
		if ( ! is_array( $decoded ) || empty( $decoded['client_email'] ) || empty( $decoded['private_key'] ) || empty( $decoded['project_id'] ) ) {
			return new WP_Error( 'invalid_credentials', 'ساختار Service Account JSON معتبر نیست.' );
		}

		return $decoded;
	}

	/**
	 * Generate & cache Google OAuth2 Access Token using RS256 JWT.
	 *
	 * @return string|WP_Error
	 */
	public static function get_access_token() {
		$cached = get_transient( '${prefix}_fcm_access_token' );
		if ( is_string( $cached ) && '' !== $cached ) {
			return $cached;
		}

		$sa = self::get_service_account();
		if ( is_wp_error( $sa ) ) {
			return $sa;
		}

		if ( ! function_exists( 'openssl_sign' ) ) {
			return new WP_Error( 'openssl_missing', 'افزونه PHP OpenSSL روی سرور فعال نیست.' );
		}

		$now    = time();
		$header = self::base64url_encode( wp_json_encode( array( 'alg' => 'RS256', 'typ' => 'JWT' ) ) );
		$claims = self::base64url_encode(
			wp_json_encode(
				array(
					'iss'   => $sa['client_email'],
					'scope' => self::SCOPE,
					'aud'   => self::TOKEN_URI,
					'iat'   => $now,
					'exp'   => $now + 3600,
				)
			)
		);

		$unsigned  = $header . '.' . $claims;
		$signature = '';
		$ok        = openssl_sign( $unsigned, $signature, $sa['private_key'], OPENSSL_ALGO_SHA256 );

		if ( ! $ok ) {
			return new WP_Error( 'jwt_sign_failed', 'خطا در امضای توکن JWT با کلید خصوصی Firebase.' );
		}

		$jwt = $unsigned . '.' . self::base64url_encode( $signature );

		$response = wp_remote_post(
			self::TOKEN_URI,
			array(
				'timeout' => 15,
				'body'    => array(
					'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
					'assertion'  => $jwt,
				),
			)
		);

		if ( is_wp_error( $response ) ) {
			return $response;
		}

		$code = wp_remote_retrieve_response_code( $response );
		$body = json_decode( wp_remote_retrieve_body( $response ), true );

		if ( 200 !== $code || empty( $body['access_token'] ) ) {
			$msg = isset( $body['error_description'] ) ? $body['error_description'] : 'خطا در دریافت Access Token از گوگل';
			return new WP_Error( 'oauth_failed', $msg );
		}

		$ttl = isset( $body['expires_in'] ) ? max( 300, (int) $body['expires_in'] - 300 ) : 3000;
		set_transient( '${prefix}_fcm_access_token', $body['access_token'], $ttl );

		return $body['access_token'];
	}

	/**
	 * Send push notification to topic, all active tokens, phone, user_id, or single token.
	 *
	 * @param array $args {
	 *   @type string $title
	 *   @type string $body
	 *   @type string $image
	 *   @type string $target_type  'all' | 'topic' | 'phone' | 'user' | 'token'
	 *   @type string $target_value
	 *   @type array  $data
	 * }
	 * @return array
	 */
	public static function send( array $args ): array {
		global $wpdb;

		$settings = ${classPrefix}_Plugin::get_settings();
		$sa       = self::get_service_account();
		if ( is_wp_error( $sa ) ) {
			return array(
				'success' => false,
				'sent'    => 0,
				'failed'  => 0,
				'message' => $sa->get_error_message(),
			);
		}

		$access_token = self::get_access_token();
		if ( is_wp_error( $access_token ) ) {
			return array(
				'success' => false,
				'sent'    => 0,
				'failed'  => 0,
				'message' => $access_token->get_error_message(),
			);
		}

		$title        = sanitize_text_field( $args['title'] ?? '' );
		$body         = sanitize_textarea_field( $args['body'] ?? '' );
		$image        = esc_url_raw( $args['image'] ?? '' );
		$target_type  = sanitize_key( $args['target_type'] ?? 'all' );
		$target_value = sanitize_text_field( $args['target_value'] ?? '' );
		$extra_data   = isset( $args['data'] ) && is_array( $args['data'] ) ? $args['data'] : array();

		$data_payload = array(
			'title'                      => $title,
			'body'                       => $body,
			'${phpString(config.dataKeyType)}'   => (string) ( $extra_data['${phpString(config.dataKeyType)}'] ?? 'general' ),
			'${phpString(config.dataKeyPostId)}' => (string) ( $extra_data['${phpString(config.dataKeyPostId)}'] ?? '' ),
			'${phpString(config.dataKeyUrl)}'    => (string) ( $extra_data['${phpString(config.dataKeyUrl)}'] ?? '' ),
			'${phpString(config.dataKeyImage)}'  => $image,
		);

		$logs_table    = $wpdb->prefix . '${prefix}_logs';
		$devices_table = $wpdb->prefix . '${prefix}_devices';

		$wpdb->insert(
			$logs_table,
			array(
				'title'        => $title,
				'body'         => $body,
				'image_url'    => $image,
				'target_type'  => $target_type,
				'target_value' => $target_value,
				'payload_data' => wp_json_encode( $data_payload ),
				'status'       => 'sending',
			),
			array( '%s', '%s', '%s', '%s', '%s', '%s', '%s' )
		);
		$log_id = (int) $wpdb->insert_id;
		$data_payload['notification_id'] = (string) $log_id;

		$sent_count   = 0;
		$failed_count = 0;
		$errors       = array();

		$endpoint = sprintf(
			'https://fcm.googleapis.com/v1/projects/%s/messages:send',
			rawurlencode( $sa['project_id'] )
		);

		$strategy = $settings['send_strategy'] ?? 'tokens_and_topic';

		if ( 'topic' === $target_type || ( 'all' === $target_type && 'topic_only' === $strategy ) ) {
			$topic_name = '' !== $target_value ? $target_value : ( $settings['default_topic'] ?? '${phpString(config.defaultTopic)}' );
			$res        = self::dispatch_single_message(
				$endpoint,
				$access_token,
				array( 'topic' => $topic_name ),
				$title,
				$body,
				$image,
				$settings['channel_id'],
				$data_payload
			);
			if ( true === $res ) {
				$sent_count = 1;
			} else {
				$failed_count = 1;
				$errors[]     = $res;
			}
		} else {
			$tokens = array();

			if ( 'token' === $target_type && '' !== $target_value ) {
				$tokens = array( $target_value );
			} elseif ( 'phone' === $target_type && '' !== $target_value ) {
				$normalized = ${classPrefix}_Plugin::normalize_phone( $target_value );
				$tokens     = $wpdb->get_col(
					$wpdb->prepare(
						"SELECT fcm_token FROM {$devices_table} WHERE phone = %s AND is_active = 1",
						$normalized
					)
				);
			} elseif ( 'user' === $target_type && absint( $target_value ) > 0 ) {
				$uid    = absint( $target_value );
				$phone  = ${classPrefix}_Plugin::normalize_phone( (string) get_user_meta( $uid, 'billing_phone', true ) );
				if ( '' !== $phone ) {
					$tokens = $wpdb->get_col(
						$wpdb->prepare(
							"SELECT fcm_token FROM {$devices_table} WHERE (user_id = %d OR phone = %s) AND is_active = 1",
							$uid,
							$phone
						)
					);
				} else {
					$tokens = $wpdb->get_col(
						$wpdb->prepare(
							"SELECT fcm_token FROM {$devices_table} WHERE user_id = %d AND is_active = 1",
							$uid
						)
					);
				}
			} else {
				$tokens = $wpdb->get_col(
					"SELECT fcm_token FROM {$devices_table} WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1000"
				);
			}

			if ( empty( $tokens ) && 'all' === $target_type && 'tokens_and_topic' === $strategy ) {
				$topic_name = $settings['default_topic'] ?? '${phpString(config.defaultTopic)}';
				$res        = self::dispatch_single_message(
					$endpoint,
					$access_token,
					array( 'topic' => $topic_name ),
					$title,
					$body,
					$image,
					$settings['channel_id'],
					$data_payload
				);
				if ( true === $res ) {
					$sent_count = 1;
				} else {
					$failed_count = 1;
					$errors[]     = $res;
				}
			} else {
				foreach ( array_unique( $tokens ) as $token ) {
					$res = self::dispatch_single_message(
						$endpoint,
						$access_token,
						array( 'token' => $token ),
						$title,
						$body,
						$image,
						$settings['channel_id'],
						$data_payload
					);
					if ( true === $res ) {
						$sent_count++;
					} else {
						$failed_count++;
						$errors[] = $res;
						if ( false !== strpos( $res, 'UNREGISTERED' ) || false !== strpos( $res, 'INVALID_ARGUMENT' ) ) {
							$wpdb->update(
								$devices_table,
								array( 'is_active' => 0 ),
								array( 'token_hash' => hash( 'sha256', $token ) ),
								array( '%d' ),
								array( '%s' )
							);
						}
					}
				}
			}
		}

		$status  = $sent_count > 0 ? ( $failed_count > 0 ? 'partial' : 'sent' ) : 'failed';
		$summary = empty( $errors ) ? 'ارسال با موفقیت انجام شد.' : implode( ' | ', array_slice( $errors, 0, 3 ) );

		$wpdb->update(
			$logs_table,
			array(
				'sent_count'       => $sent_count,
				'failed_count'     => $failed_count,
				'status'           => $status,
				'response_summary' => $summary,
			),
			array( 'id' => $log_id ),
			array( '%d', '%d', '%s', '%s' ),
			array( '%d' )
		);

		return array(
			'success' => $sent_count > 0,
			'sent'    => $sent_count,
			'failed'  => $failed_count,
			'log_id'  => $log_id,
			'message' => $summary,
		);
	}

	/**
	 * Dispatch single FCM v1 message payload.
	 *
	 * @return true|string
	 */
	private static function dispatch_single_message(
		string $endpoint,
		string $access_token,
		array $target,
		string $title,
		string $body,
		string $image,
		string $channel_id,
		array $data_payload
	) {
		$notification = array(
			'title' => $title,
			'body'  => $body,
		);

		$android_notification = array(
			'channel_id'   => $channel_id,
			'sound'        => 'default',
			'click_action' => '${phpString(config.clickAction)}',
		);

		if ( '' !== $image ) {
			$notification['image']         = $image;
			$android_notification['image'] = $image;
		}

		$message = array_merge(
			$target,
			array(
				'notification' => $notification,
				'data'         => $data_payload,
				'android'      => array(
					'priority'     => 'HIGH',
					'notification' => $android_notification,
				),
			)
		);

		$response = wp_remote_post(
			$endpoint,
			array(
				'timeout' => 15,
				'headers' => array(
					'Authorization' => 'Bearer ' . $access_token,
					'Content-Type'  => 'application/json; charset=utf-8',
				),
				'body'    => wp_json_encode( array( 'message' => $message ) ),
			)
		);

		if ( is_wp_error( $response ) ) {
			return $response->get_error_message();
		}

		$code = wp_remote_retrieve_response_code( $response );
		if ( $code >= 200 && $code < 300 ) {
			return true;
		}

		$decoded = json_decode( wp_remote_retrieve_body( $response ), true );
		$err_msg = $decoded['error']['message'] ?? ( 'HTTP ' . $code );
		$err_det = $decoded['error']['details'][0]['errorCode'] ?? '';
		return trim( $err_det . ' ' . $err_msg );
	}

	private static function base64url_encode( string $data ): string {
		return rtrim( strtr( base64_encode( $data ), '+/', '-_' ), '=' );
	}
}
`;

  const restClassFile = `<?php
defined( 'ABSPATH' ) || exit;

/**
 * REST API Endpoints for Android & Zabilo Capacitor Integration
 */
class ${classPrefix}_REST {

	/** @var ${classPrefix}_REST|null */
	private static $instance = null;

	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		${config.enableCapacitorCors ? `add_action( 'rest_api_init', array( $this, 'configure_capacitor_cors' ), 16 );` : '// Capacitor CORS helper disabled.'}
	}

	public function configure_capacitor_cors(): void {
		add_filter(
			'rest_pre_serve_request',
			static function ( $value ) {
				$origin = isset( $_SERVER['HTTP_ORIGIN'] ) ? trim( (string) wp_unslash( $_SERVER['HTTP_ORIGIN'] ) ) : '';
				if ( '' !== $origin ) {
					$site_host   = wp_parse_url( home_url(), PHP_URL_HOST );
					$origin_host = wp_parse_url( $origin, PHP_URL_HOST );
					$allowed     = ( $site_host && $origin_host && 0 === strcasecmp( $site_host, $origin_host ) )
						|| 0 === strcasecmp( $origin, 'capacitor://localhost' )
						|| 0 === strcasecmp( $origin, 'ionic://localhost' )
						|| 1 === preg_match( '#^https?://(localhost|127\\.0\\.0\\.1)(:\\d+)?$#i', $origin )
						|| 1 === preg_match( '#^https://[a-z0-9-]+\\.[a-z0-9-]+\\.run\\.app$#i', $origin );

					if ( $allowed ) {
						header( 'Access-Control-Allow-Origin: ' . $origin );
						header( 'Vary: Origin' );
						header( 'Access-Control-Allow-Credentials: true' );
					}
				}
				header( 'Access-Control-Allow-Methods: GET, POST, OPTIONS' );
				header( 'Access-Control-Allow-Headers: Authorization, X-Zabilo-Token, ${phpString(config.apiSecretHeader)}, Content-Type, X-WP-Nonce, X-Requested-With' );
				return $value;
			},
			20
		);
	}

	public function register_routes(): void {
		$namespace = '${phpString(restNs)}';

		register_rest_route(
			$namespace,
			'/${phpString(regRoute)}',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'register_token' ),
				'permission_callback' => array( $this, 'verify_app_secret' ),
			)
		);

		register_rest_route(
			$namespace,
			'/${phpString(unregRoute)}',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'unregister_token' ),
				'permission_callback' => array( $this, 'verify_app_secret' ),
			)
		);

		register_rest_route(
			$namespace,
			'/${phpString(inboxRoute)}',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( $this, 'get_notifications' ),
				'permission_callback' => array( $this, 'verify_app_secret' ),
			)
		);

		register_rest_route(
			$namespace,
			'/${phpString(trackRoute)}',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'track_open' ),
				'permission_callback' => array( $this, 'verify_app_secret' ),
			)
		);
	}

	/**
	 * Verify optional X-App-Secret header using timing-safe comparison.
	 */
	public function verify_app_secret( WP_REST_Request $request ) {
		$settings = ${classPrefix}_Plugin::get_settings();
		if ( empty( $settings['require_api_secret'] ) ) {
			return true;
		}

		$expected = (string) ( $settings['api_secret'] ?? '' );
		if ( '' === $expected ) {
			return true;
		}

		$provided = (string) $request->get_header( '${phpString(config.apiSecretHeader)}' );
		if ( '' === $provided || ! hash_equals( $expected, $provided ) ) {
			return new WP_Error(
				'forbidden_app_secret',
				'کلید امنیتی اپلیکیشن نامعتبر است.',
				array( 'status' => 403 )
			);
		}

		return true;
	}

	public function register_token( WP_REST_Request $request ): WP_REST_Response {
		global $wpdb;

		// Ensure database tables exist even if plugin files were updated without reactivation
		${classPrefix}_Plugin::maybe_install_tables();

		$params = $request->get_json_params();
		if ( ! is_array( $params ) ) {
			$params = $request->get_params();
		}

		$token       = sanitize_text_field( $params['${phpString(config.fieldToken)}'] ?? ( $params['token'] ?? '' ) );
		$device_id   = sanitize_text_field( $params['${phpString(config.fieldDeviceId)}'] ?? ( $params['deviceId'] ?? '' ) );
		$user_id     = absint( $params['${phpString(config.fieldUserId)}'] ?? get_current_user_id() );
		$phone       = ${classPrefix}_Plugin::normalize_phone( (string) ( $params['${phpString(config.fieldPhone)}'] ?? '' ) );
		$platform    = sanitize_key( $params['${phpString(config.fieldPlatform)}'] ?? 'android' );
		$app_version = sanitize_text_field( $params['${phpString(config.fieldAppVersion)}'] ?? '' );
		$topic       = sanitize_text_field( $params['topic'] ?? '${phpString(config.defaultTopic)}' );

		${config.enableZabiloTokenBridge ? `// Resolve authenticated customer phone & WP user_id from Zabilo WP Bridge token if present
		if ( function_exists( 'zabilo_verify_customer_token_from_request' ) ) {
			$verified_phone = zabilo_verify_customer_token_from_request( $request );
			if ( is_string( $verified_phone ) && '' !== $verified_phone ) {
				$phone = $verified_phone;
				if ( 0 === $user_id && function_exists( 'zabilo_find_user_by_phone' ) ) {
					$wp_user = zabilo_find_user_by_phone( $verified_phone );
					if ( $wp_user instanceof WP_User ) {
						$user_id = (int) $wp_user->ID;
					}
				}
			}
		}` : '// Zabilo token bridge disabled.'}

		if ( '' === $token ) {
			update_option(
				'${prefix}_last_reg_debug',
				array(
					'time'    => current_time( 'mysql' ),
					'status'  => 'missing_token',
					'message' => 'درخواست به /register رسید ولی فیلد ${phpString(config.fieldToken)} خالی بود.',
				),
				false
			);
			return new WP_REST_Response(
				array(
					'success' => false,
					'message' => 'فیلد ${phpString(config.fieldToken)} الزامی است.',
				),
				400
			);
		}

		$table      = $wpdb->prefix . '${prefix}_devices';
		$token_hash = hash( 'sha256', $token );
		$existing   = $wpdb->get_var(
			$wpdb->prepare( "SELECT id FROM {$table} WHERE token_hash = %s LIMIT 1", $token_hash )
		);

		if ( $existing ) {
			$db_ok = $wpdb->update(
				$table,
				array(
					'user_id'     => $user_id,
					'phone'       => $phone,
					'device_id'   => $device_id,
					'platform'    => $platform ?: 'android',
					'app_version' => $app_version,
					'topic'       => $topic,
					'is_active'   => 1,
				),
				array( 'id' => (int) $existing ),
				array( '%d', '%s', '%s', '%s', '%s', '%s', '%d' ),
				array( '%d' )
			);
		} else {
			$db_ok = $wpdb->insert(
				$table,
				array(
					'user_id'     => $user_id,
					'phone'       => $phone,
					'device_id'   => $device_id,
					'fcm_token'   => $token,
					'token_hash'  => $token_hash,
					'platform'    => $platform ?: 'android',
					'app_version' => $app_version,
					'topic'       => $topic,
					'is_active'   => 1,
				),
				array( '%d', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%d' )
			);
		}

		if ( false === $db_ok ) {
			update_option(
				'${prefix}_last_reg_debug',
				array(
					'time'    => current_time( 'mysql' ),
					'status'  => 'db_error',
					'message' => (string) $wpdb->last_error,
				),
				false
			);
			return new WP_REST_Response(
				array(
					'success' => false,
					'message' => 'خطا در ذخیره دستگاه در دیتابیس: ' . $wpdb->last_error,
				),
				500
			);
		}

		update_option(
			'${prefix}_last_reg_debug',
			array(
				'time'    => current_time( 'mysql' ),
				'status'  => 'ok',
				'message' => 'ثبت موفق (موبایل: ' . ( $phone ?: 'مهمان' ) . ')',
			),
			false
		);

		return new WP_REST_Response(
			array(
				'success' => true,
				'phone'   => $phone,
				'user_id' => $user_id,
				'message' => 'توکن دستگاه با موفقیت ثبت شد.',
			),
			200
		);
	}

	public function unregister_token( WP_REST_Request $request ): WP_REST_Response {
		global $wpdb;

		$params = $request->get_json_params();
		if ( ! is_array( $params ) ) {
			$params = $request->get_params();
		}

		$token = sanitize_text_field( $params['${phpString(config.fieldToken)}'] ?? '' );
		if ( '' === $token ) {
			return new WP_REST_Response(
				array(
					'success' => false,
					'message' => 'فیلد ${phpString(config.fieldToken)} الزامی است.',
				),
				400
			);
		}

		$table = $wpdb->prefix . '${prefix}_devices';
		$wpdb->update(
			$table,
			array( 'is_active' => 0 ),
			array( 'token_hash' => hash( 'sha256', $token ) ),
			array( '%d' ),
			array( '%s' )
		);

		return new WP_REST_Response(
			array(
				'success' => true,
				'message' => 'دستگاه با موفقیت غیرفعال شد.',
			),
			200
		);
	}

	public function get_notifications( WP_REST_Request $request ): WP_REST_Response {
		global $wpdb;

		$limit = min( 50, max( 1, absint( $request->get_param( 'per_page' ) ?? 20 ) ) );
		$table = $wpdb->prefix . '${prefix}_logs';

		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT id, title, body, image_url, payload_data, created_at FROM {$table} WHERE status IN ('sent', 'partial') AND target_type IN ('all', 'topic') ORDER BY id DESC LIMIT %d",
				$limit
			),
			ARRAY_A
		);

		$items = array_map(
			static function ( $row ) {
				return array(
					'id'         => (int) $row['id'],
					'title'      => $row['title'],
					'body'       => $row['body'],
					'image'      => $row['image_url'],
					'data'       => json_decode( (string) $row['payload_data'], true ) ?: new stdClass(),
					'created_at' => $row['created_at'],
				);
			},
			$rows ?: array()
		);

		return new WP_REST_Response(
			array(
				'success' => true,
				'items'   => $items,
			),
			200
		);
	}

	public function track_open( WP_REST_Request $request ): WP_REST_Response {
		global $wpdb;

		$params          = $request->get_json_params() ?: $request->get_params();
		$notification_id = absint( $params['notification_id'] ?? 0 );

		if ( $notification_id <= 0 ) {
			return new WP_REST_Response( array( 'success' => false ), 400 );
		}

		$table = $wpdb->prefix . '${prefix}_logs';
		$wpdb->query(
			$wpdb->prepare(
				"UPDATE {$table} SET open_count = open_count + 1 WHERE id = %d",
				$notification_id
			)
		);

		return new WP_REST_Response( array( 'success' => true ), 200 );
	}
}
`;

  const adminClassFile = `<?php
defined( 'ABSPATH' ) || exit;

/**
 * WordPress Admin Dashboard for Sending Push Notifications & Managing Devices
 */
class ${classPrefix}_Admin {

	/** @var ${classPrefix}_Admin|null */
	private static $instance = null;

	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		add_action( 'admin_menu', array( $this, 'register_menu' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
	}

	public function register_menu(): void {
		add_menu_page(
			'پوش نوتیفیکیشن اندروید',
			'پوش اندروید',
			'manage_options',
			'${slug}',
			array( $this, 'render_page' ),
			'dashicons-smartphone',
			58
		);
	}

	public function enqueue_assets( string $hook ): void {
		if ( false === strpos( $hook, '${slug}' ) ) {
			return;
		}
		wp_enqueue_media();
	}

	public function render_page(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'شما دسترسی لازم برای مشاهده این بخش را ندارید.' );
		}

		$active_tab = isset( $_GET['tab'] ) ? sanitize_key( wp_unslash( $_GET['tab'] ) ) : 'send';
		$notice     = $this->handle_post_actions();
		?>
		<div class="wrap" <?php echo ${config.enableRtlAdmin ? "'dir=\"rtl\"'" : "''"}; ?>>
			<h1><?php echo esc_html( '${phpString(config.pluginName)}' ); ?></h1>

			<?php if ( ! empty( $notice ) ) : ?>
				<div class="notice notice-<?php echo esc_attr( $notice['type'] ); ?> is-dismissible">
					<p><?php echo esc_html( $notice['message'] ); ?></p>
				</div>
			<?php endif; ?>

			<nav class="nav-tab-wrapper">
				<a href="<?php echo esc_url( admin_url( 'admin.php?page=${slug}&tab=send' ) ); ?>" class="nav-tab <?php echo 'send' === $active_tab ? 'nav-tab-active' : ''; ?>">ارسال اعلان</a>
				<a href="<?php echo esc_url( admin_url( 'admin.php?page=${slug}&tab=devices' ) ); ?>" class="nav-tab <?php echo 'devices' === $active_tab ? 'nav-tab-active' : ''; ?>">دستگاه‌های متصل</a>
				<a href="<?php echo esc_url( admin_url( 'admin.php?page=${slug}&tab=logs' ) ); ?>" class="nav-tab <?php echo 'logs' === $active_tab ? 'nav-tab-active' : ''; ?>">تاریخچه ارسال</a>
				<a href="<?php echo esc_url( admin_url( 'admin.php?page=${slug}&tab=settings' ) ); ?>" class="nav-tab <?php echo 'settings' === $active_tab ? 'nav-tab-active' : ''; ?>">تنظیمات Firebase</a>
			</nav>

			<div style="margin-top: 20px; max-width: 980px;">
				<?php
				if ( 'devices' === $active_tab ) {
					$this->render_devices_tab();
				} elseif ( 'logs' === $active_tab ) {
					$this->render_logs_tab();
				} elseif ( 'settings' === $active_tab ) {
					$this->render_settings_tab();
				} else {
					$this->render_send_tab();
				}
				?>
			</div>
		</div>
		<?php
	}

	private function handle_post_actions(): array {
		if ( empty( $_POST['${prefix}_action'] ) ) {
			return array();
		}

		$action = sanitize_key( wp_unslash( $_POST['${prefix}_action'] ) );

		if ( 'send_push' === $action ) {
			check_admin_referer( '${prefix}_send_push_nonce' );

			$title        = sanitize_text_field( wp_unslash( $_POST['push_title'] ?? '' ) );
			$body         = sanitize_textarea_field( wp_unslash( $_POST['push_body'] ?? '' ) );
			$image        = esc_url_raw( wp_unslash( $_POST['push_image'] ?? '' ) );
			$target_type  = sanitize_key( wp_unslash( $_POST['target_type'] ?? 'all' ) );
			$target_value = sanitize_text_field( wp_unslash( $_POST['target_value'] ?? '' ) );
			$link_type    = sanitize_key( wp_unslash( $_POST['link_type'] ?? 'general' ) );
			$post_id      = sanitize_text_field( wp_unslash( $_POST['post_id'] ?? '' ) );
			$custom_url   = esc_url_raw( wp_unslash( $_POST['custom_url'] ?? '' ) );

			if ( '' === $title || '' === $body ) {
				return array( 'type' => 'error', 'message' => 'عنوان و متن اعلان نمی‌تواند خالی باشد.' );
			}

			$result = ${classPrefix}_FCM::send(
				array(
					'title'        => $title,
					'body'         => $body,
					'image'        => $image,
					'target_type'  => $target_type,
					'target_value' => $target_value,
					'data'         => array(
						'${phpString(config.dataKeyType)}'   => $link_type,
						'${phpString(config.dataKeyPostId)}' => $post_id,
						'${phpString(config.dataKeyUrl)}'    => $custom_url,
					),
				)
			);

			return array(
				'type'    => $result['success'] ? 'success' : 'error',
				'message' => sprintf(
					'%s (موفق: %d | ناموفق: %d)',
					$result['message'],
					(int) $result['sent'],
					(int) $result['failed']
				),
			);
		}

		if ( 'save_settings' === $action ) {
			check_admin_referer( '${prefix}_save_settings_nonce' );

			$current = ${classPrefix}_Plugin::get_settings();
			$new_sa  = trim( wp_unslash( $_POST['service_account_json'] ?? '' ) );

			if ( '' !== $new_sa ) {
				$decoded = json_decode( $new_sa, true );
				if ( ! is_array( $decoded ) || empty( $decoded['private_key'] ) || empty( $decoded['project_id'] ) ) {
					return array( 'type' => 'error', 'message' => 'محتوای JSON وارد شده برای Service Account معتبر نیست.' );
				}
				$current['service_account_json'] = wp_json_encode( $decoded );
				delete_transient( '${prefix}_fcm_access_token' );
			}

			$current['channel_id']           = sanitize_text_field( wp_unslash( $_POST['channel_id'] ?? '${phpString(config.channelId)}' ) );
			$current['default_topic']        = sanitize_text_field( wp_unslash( $_POST['default_topic'] ?? '${phpString(config.defaultTopic)}' ) );
			$current['send_strategy']        = sanitize_key( wp_unslash( $_POST['send_strategy'] ?? 'tokens_and_topic' ) );
			$current['require_api_secret']   = isset( $_POST['require_api_secret'] ) ? 1 : 0;
			$current['api_secret']           = sanitize_text_field( wp_unslash( $_POST['api_secret'] ?? '' ) );
			$current['auto_send_post']       = isset( $_POST['auto_send_post'] ) ? 1 : 0;
			$current['include_featured_img'] = isset( $_POST['include_featured_img'] ) ? 1 : 0;
			$current['enable_woo_product']   = isset( $_POST['enable_woo_product'] ) ? 1 : 0;
			$current['enable_woo_order']     = isset( $_POST['enable_woo_order'] ) ? 1 : 0;

			update_option( '${prefix}_settings', $current, false );

			return array( 'type' => 'success', 'message' => 'تنظیمات با موفقیت ذخیره شد.' );
		}

		if ( 'delete_device' === $action ) {
			check_admin_referer( '${prefix}_delete_device_nonce' );
			global $wpdb;
			$id    = absint( $_POST['device_row_id'] ?? 0 );
			$table = $wpdb->prefix . '${prefix}_devices';
			if ( $id > 0 ) {
				$wpdb->delete( $table, array( 'id' => $id ), array( '%d' ) );
			}
			return array( 'type' => 'success', 'message' => 'دستگاه حذف شد.' );
		}

		if ( 'repair_tables' === $action ) {
			check_admin_referer( '${prefix}_repair_tables_nonce' );
			${classPrefix}_Plugin::activate();
			update_option( '${prefix}_db_version', '1.1.0', false );
			return array( 'type' => 'success', 'message' => 'جدول‌های دیتابیس افزونه بررسی و بازسازی شدند.' );
		}

		return array();
	}

	private function render_send_tab(): void {
		?>
		<form method="post" class="card" style="padding: 20px; max-width: 760px;">
			<?php wp_nonce_field( '${prefix}_send_push_nonce' ); ?>
			<input type="hidden" name="${prefix}_action" value="send_push" />

			<table class="form-table">
				<tr>
					<th><label for="push_title">عنوان اعلان</label></th>
					<td>
						<input type="text" id="push_title" name="push_title" class="regular-text" required placeholder="مثلاً: تخفیف ویژه امروز زبیلو" />
						<p class="description">متن ساده (۱ خط کوتاه).</p>
					</td>
				</tr>
				<tr>
					<th><label for="push_body">متن اعلان</label></th>
					<td>
						<textarea id="push_body" name="push_body" rows="3" class="large-text" required placeholder="متن کامل نوتیفیکیشن را بنویسید..."></textarea>
						<p class="description">پیشنهاد می‌شود ۱ تا ۳ جمله کوتاه بنویسید.</p>
					</td>
				</tr>
				<tr>
					<th><label for="push_image">تصویر اعلان (اختیاری)</label></th>
					<td>
						<input type="url" id="push_image" name="push_image" class="regular-text" dir="ltr" placeholder="https://..." />
						<button type="button" class="button" id="${prefix}_pick_image">انتخاب از رسانه</button>
						<p class="description">لینک مستقیم عکس با https (یا خالی بگذارید).</p>
					</td>
				</tr>
				<tr>
					<th><label for="target_type">مخاطب هدف</label></th>
					<td>
						<select name="target_type" id="target_type">
							<option value="all">همه دستگاه‌های فعال</option>
							<option value="topic">تاپیک مشخص (Topic)</option>
							<option value="phone">شماره موبایل مشتری (09...)</option>
							<option value="user">شناسه کاربر وردپرس (User ID)</option>
							<option value="token">توکن تکی (تست)</option>
						</select>
					</td>
				</tr>
				<tr>
					<th><label for="target_value">مقدار هدف (در صورت نیاز)</label></th>
					<td>
						<input type="text" id="target_value" name="target_value" class="regular-text" dir="ltr" placeholder="نام تاپیک، 09123456789، شناسه کاربر یا توکن FCM" />
						<p class="description">برای «همه دستگاه‌های فعال» خالی بگذارید. برای موبایل با فرمت <code>09123456789</code> و برای تاپیک مثلاً <code>${phpString(config.defaultTopic)}</code> بنویسید.</p>
					</td>
				</tr>
				<tr>
					<th><label for="link_type">نوع رویداد Deep Link</label></th>
					<td>
						<select name="link_type" id="link_type">
							<option value="general">باز کردن صفحه اصلی اپ</option>
							<option value="product">باز کردن محصول</option>
							<option value="category">باز کردن دسته‌بندی</option>
							<option value="order">باز کردن سفارش</option>
							<option value="wallet">باز کردن کیف پول</option>
							<option value="post">باز کردن نوشته / مقاله</option>
							<option value="url">باز کردن لینک دلخواه</option>
						</select>
						<p class="description">مشخص می‌کند بعد از لمس نوتیفیکیشن توسط کاربر، اپ کدام صفحه را باز کند.</p>
					</td>
				</tr>
				<tr>
					<th><label for="post_id">شناسه / اسلاگ مقصد</label></th>
					<td>
						<input type="text" id="post_id" name="post_id" class="regular-text" dir="ltr" placeholder="مثلاً 1842 یا dairy" />
						<p class="description">برای محصول/سفارش/نوشته: فقط عدد ID (مثلاً <code>1842</code>)؛ برای دسته‌بندی: اسلاگ دسته؛ برای صفحه اصلی/کیف‌پول: خالی بگذارید.</p>
					</td>
				</tr>
				<tr>
					<th><label for="custom_url">آدرس لینک (URL)</label></th>
					<td>
						<input type="url" id="custom_url" name="custom_url" class="regular-text" dir="ltr" placeholder="https://..." />
						<p class="description">فقط وقتی نوع رویداد روی «لینک دلخواه» است آدرس کامل با https وارد کنید؛ در بقیه حالت‌ها خالی بگذارید.</p>
					</td>
				</tr>
			</table>

			<?php submit_button( 'ارسال فوری پوش نوتیفیکیشن', 'primary' ); ?>
		</form>

		<script>
		jQuery(function($) {
			$('#${prefix}_pick_image').on('click', function(e) {
				e.preventDefault();
				var frame = wp.media({ title: 'انتخاب تصویر اعلان', multiple: false });
				frame.on('select', function() {
					var attachment = frame.state().get('selection').first().toJSON();
					$('#push_image').val(attachment.url);
				});
				frame.open();
			});
		});
		</script>
		<?php
	}

	private function render_devices_tab(): void {
		global $wpdb;
		$table      = $wpdb->prefix . '${prefix}_devices';
		$table_ok   = $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $table ) ) === $table;
		$devices    = $table_ok ? $wpdb->get_results( "SELECT * FROM {$table} ORDER BY updated_at DESC LIMIT 100", ARRAY_A ) : array();
		$last_debug = get_option( '${prefix}_last_reg_debug', array() );
		$reg_url    = rest_url( '${phpString(restNs)}/${phpString(regRoute)}' );
		?>
		<div class="card" style="padding:14px 16px;margin-bottom:16px;max-width:100%;">
			<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
				<div>
					<strong>وضعیت اتصال دستگاه‌ها:</strong>
					<span>جدول دیتابیس: <?php echo $table_ok ? '<span style="color:#059669;">سالم</span>' : '<span style="color:#dc2626;">یافت نشد</span>'; ?></span>
					| <span>مسیر ثبت توکن اپ: <code dir="ltr"><?php echo esc_html( $reg_url ); ?></code></span>
					<?php if ( ! empty( $last_debug['time'] ) ) : ?>
						<div style="margin-top:4px;font-size:12px;color:#475569;">
							آخرین درخواست ثبت از اپ: <code dir="ltr"><?php echo esc_html( $last_debug['time'] ); ?></code> — <?php echo esc_html( $last_debug['message'] ?? '' ); ?>
						</div>
					<?php else : ?>
						<div style="margin-top:4px;font-size:12px;color:#b45309;">
							هنوز هیچ درخواستی از اپلیکیشن به مسیر ثبت توکن نرسیده است (در این حالت ارسال همگانی از طریق Topic انجام می‌شود).
						</div>
					<?php endif; ?>
				</div>
				<form method="post">
					<?php wp_nonce_field( '${prefix}_repair_tables_nonce' ); ?>
					<input type="hidden" name="${prefix}_action" value="repair_tables" />
					<button type="submit" class="button">بررسی و ساخت مجدد جدول دیتابیس</button>
				</form>
			</div>
		</div>

		<table class="wp-list-table widefat fixed striped">
			<thead>
				<tr>
					<th>شناسه</th>
					<th>شماره موبایل / کاربر</th>
					<th>شناسه دستگاه</th>
					<th>نسخه اپ</th>
					<th>تاپیک</th>
					<th>وضعیت</th>
					<th>آخرین بروزرسانی</th>
					<th>عملیات</th>
				</tr>
			</thead>
			<tbody>
				<?php if ( empty( $devices ) ) : ?>
					<tr><td colspan="8">هنوز هیچ دستگاه اندرویدی توکن خود را به مسیر ثبت نفرستاده است.</td></tr>
				<?php else : ?>
					<?php foreach ( $devices as $row ) : ?>
						<tr>
							<td><?php echo (int) $row['id']; ?></td>
							<td>
								<?php
								if ( ! empty( $row['phone'] ) ) {
									echo '<code dir="ltr">' . esc_html( $row['phone'] ) . '</code>';
								}
								echo $row['user_id'] ? ' (#' . (int) $row['user_id'] . ')' : ( empty( $row['phone'] ) ? 'مهمان' : '' );
								?>
							</td>
							<td><code><?php echo esc_html( $row['device_id'] ?: '-' ); ?></code></td>
							<td><?php echo esc_html( $row['app_version'] ?: '-' ); ?></td>
							<td><?php echo esc_html( $row['topic'] ); ?></td>
							<td><?php echo (int) $row['is_active'] === 1 ? 'فعال' : 'غیرفعال'; ?></td>
							<td><?php echo esc_html( $row['updated_at'] ); ?></td>
							<td>
								<form method="post" style="display:inline;">
									<?php wp_nonce_field( '${prefix}_delete_device_nonce' ); ?>
									<input type="hidden" name="${prefix}_action" value="delete_device" />
									<input type="hidden" name="device_row_id" value="<?php echo (int) $row['id']; ?>" />
									<button type="submit" class="button button-small">حذف</button>
								</form>
							</td>
						</tr>
					<?php endforeach; ?>
				<?php endif; ?>
			</tbody>
		</table>
		<?php
	}

	private function render_logs_tab(): void {
		global $wpdb;
		$table = $wpdb->prefix . '${prefix}_logs';
		$logs  = $wpdb->get_results( "SELECT * FROM {$table} ORDER BY id DESC LIMIT 50", ARRAY_A );
		?>
		<table class="wp-list-table widefat fixed striped">
			<thead>
				<tr>
					<th>شناسه</th>
					<th>عنوان</th>
					<th>هدف</th>
					<th>موفق / ناموفق</th>
					<th>باز شدن</th>
					<th>وضعیت</th>
					<th>زمان</th>
				</tr>
			</thead>
			<tbody>
				<?php if ( empty( $logs ) ) : ?>
					<tr><td colspan="7">هنوز اعلانی ارسال نشده است.</td></tr>
				<?php else : ?>
					<?php foreach ( $logs as $log ) : ?>
						<tr>
							<td><?php echo (int) $log['id']; ?></td>
							<td>
								<strong><?php echo esc_html( $log['title'] ); ?></strong>
								<div style="font-size:12px;color:#64748b;"><?php echo esc_html( wp_trim_words( $log['body'], 12 ) ); ?></div>
							</td>
							<td><?php echo esc_html( $log['target_type'] . ( $log['target_value'] ? ': ' . $log['target_value'] : '' ) ); ?></td>
							<td><?php echo (int) $log['sent_count']; ?> / <?php echo (int) $log['failed_count']; ?></td>
							<td><?php echo (int) $log['open_count']; ?></td>
							<td><?php echo esc_html( $log['status'] ); ?></td>
							<td><?php echo esc_html( $log['created_at'] ); ?></td>
						</tr>
					<?php endforeach; ?>
				<?php endif; ?>
			</tbody>
		</table>
		<?php
	}

	private function render_settings_tab(): void {
		$settings  = ${classPrefix}_Plugin::get_settings();
		$sa        = json_decode( (string) $settings['service_account_json'], true );
		$has_sa    = is_array( $sa ) && ! empty( $sa['project_id'] );
		$rest_base = rest_url( '${phpString(restNs)}' );
		?>
		<form method="post" class="card" style="padding: 20px; max-width: 780px;">
			<?php wp_nonce_field( '${prefix}_save_settings_nonce' ); ?>
			<input type="hidden" name="${prefix}_action" value="save_settings" />

			<h3>اتصال Firebase (FCM HTTP v1)</h3>
			<p>
				وضعیت کلید:
				<strong><?php echo $has_sa ? esc_html( 'متصل به پروژه ' . $sa['project_id'] ) : 'تنظیم نشده'; ?></strong>
			</p>

			<table class="form-table">
				<tr>
					<th><label for="service_account_json">محتوای Service Account JSON</label></th>
					<td>
						<textarea id="service_account_json" name="service_account_json" rows="5" class="large-text code" placeholder="<?php echo $has_sa ? 'برای جایگزینی، JSON جدید را اینجا قرار دهید...' : '{ &quot;type&quot;: &quot;service_account&quot;, ... }'; ?>"></textarea>
						<p class="description">از کنسول Firebase بخش Project Settings &gt; Service Accounts فایل JSON را تولید و محتوای آن را اینجا جای‌گذاری کنید.</p>
					</td>
				</tr>
				<tr>
					<th><label for="channel_id">شناسه کانال اندروید (Channel ID)</label></th>
					<td><input type="text" id="channel_id" name="channel_id" value="<?php echo esc_attr( $settings['channel_id'] ); ?>" class="regular-text" /></td>
				</tr>
				<tr>
					<th><label for="default_topic">تاپیک پیش‌فرض</label></th>
					<td><input type="text" id="default_topic" name="default_topic" value="<?php echo esc_attr( $settings['default_topic'] ); ?>" class="regular-text" /></td>
				</tr>
				<tr>
					<th><label for="send_strategy">استراتژی ارسال همگانی</label></th>
					<td>
						<select name="send_strategy" id="send_strategy">
							<option value="tokens_and_topic" <?php selected( $settings['send_strategy'], 'tokens_and_topic' ); ?>>ارسال به توکن‌ها (و تاپیک در صورت نبود توکن)</option>
							<option value="tokens_only" <?php selected( $settings['send_strategy'], 'tokens_only' ); ?>>فقط توکن‌های ثبت‌شده در دیتابیس</option>
							<option value="topic_only" <?php selected( $settings['send_strategy'], 'topic_only' ); ?>>فقط ارسال به Topic</option>
						</select>
					</td>
				</tr>
				<tr>
					<th>امنیت REST API</th>
					<td>
						<label><input type="checkbox" name="require_api_secret" value="1" <?php checked( (int) $settings['require_api_secret'], 1 ); ?> /> بررسی هدر <code>${phpString(config.apiSecretHeader)}</code> در درخواست‌های اپ اندروید</label>
					</td>
				</tr>
				<tr>
					<th><label for="api_secret">کلید امنیتی اپلیکیشن</label></th>
					<td><input type="text" id="api_secret" name="api_secret" value="<?php echo esc_attr( $settings['api_secret'] ); ?>" class="regular-text code" /></td>
				</tr>
				<tr>
					<th>ارسال خودکار</th>
					<td>
						<label style="display:block;margin-bottom:6px;"><input type="checkbox" name="auto_send_post" value="1" <?php checked( (int) $settings['auto_send_post'], 1 ); ?> /> ارسال خودکار هنگام انتشار نوشته جدید</label>
						<label style="display:block;margin-bottom:6px;"><input type="checkbox" name="include_featured_img" value="1" <?php checked( (int) $settings['include_featured_img'], 1 ); ?> /> پیوست کردن تصویر شاخص نوشته/محصول به نوتیفیکیشن</label>
						<label style="display:block;margin-bottom:6px;"><input type="checkbox" name="enable_woo_product" value="1" <?php checked( (int) $settings['enable_woo_product'], 1 ); ?> /> ارسال خودکار هنگام انتشار محصول جدید ووکامرس</label>
						<label style="display:block;"><input type="checkbox" name="enable_woo_order" value="1" <?php checked( (int) $settings['enable_woo_order'], 1 ); ?> /> اطلاع‌رسانی تغییر وضعیت سفارش ووکامرس به مشتری (با User ID و شماره موبایل)</label>
					</td>
				</tr>
			</table>

			<hr />
			<h3>آدرس‌های REST API برای اپ اندروید</h3>
			<p><code>POST <?php echo esc_html( $rest_base . '/${phpString(regRoute)}' ); ?></code></p>
			<p><code>POST <?php echo esc_html( $rest_base . '/${phpString(unregRoute)}' ); ?></code></p>
			<p><code>GET  <?php echo esc_html( $rest_base . '/${phpString(inboxRoute)}' ); ?></code></p>
			<p><code>POST <?php echo esc_html( $rest_base . '/${phpString(trackRoute)}' ); ?></code></p>

			<?php submit_button( 'ذخیره تنظیمات', 'primary' ); ?>
		</form>
		<?php
	}
}
`;

  const triggersClassFile = `<?php
defined( 'ABSPATH' ) || exit;

/**
 * Automatic Push Triggers for WordPress Posts & WooCommerce Orders
 */
class ${classPrefix}_Triggers {

	/** @var ${classPrefix}_Triggers|null */
	private static $instance = null;

	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		add_action( 'transition_post_status', array( $this, 'on_post_publish' ), 10, 3 );
		${config.enablePostMetabox ? `add_action( 'add_meta_boxes', array( $this, 'register_metabox' ) );\n\t\tadd_action( 'save_post', array( $this, 'save_metabox_preference' ) );` : '// Post metabox disabled in plugin generator.'}
		add_action( 'woocommerce_order_status_changed', array( $this, 'on_woo_order_status_changed' ), 10, 4 );
	}

	public function register_metabox(): void {
		add_meta_box(
			'${prefix}_push_metabox',
			'ارسال پوش نوتیفیکیشن اندروید',
			array( $this, 'render_metabox' ),
			array( 'post', 'product' ),
			'side',
			'high'
		);
	}

	public function render_metabox( WP_Post $post ): void {
		$already_sent = (bool) get_post_meta( $post->ID, '_${prefix}_push_sent', true );
		$settings     = ${classPrefix}_Plugin::get_settings();
		$default_key  = 'product' === $post->post_type ? 'enable_woo_product' : 'auto_send_post';
		$default_send = ! $already_sent && ! empty( $settings[ $default_key ] );

		wp_nonce_field( '${prefix}_metabox_nonce', '${prefix}_metabox_nonce_field' );
		?>
		<label style="display:flex;align-items:center;gap:6px;">
			<input type="checkbox" name="${prefix}_send_on_publish" value="1" <?php checked( $default_send ); ?> />
			<span>ارسال اعلان هنگام انتشار/بروزرسانی</span>
		</label>
		<?php if ( $already_sent ) : ?>
			<p style="margin-top:8px;color:#059669;font-size:12px;">اعلان این مطلب قبلاً ارسال شده است.</p>
		<?php endif; ?>
		<?php
	}

	public function save_metabox_preference( int $post_id ): void {
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}
		if ( ! isset( $_POST['${prefix}_metabox_nonce_field'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['${prefix}_metabox_nonce_field'] ) ), '${prefix}_metabox_nonce' ) ) {
			return;
		}
		$flag = isset( $_POST['${prefix}_send_on_publish'] ) ? '1' : '0';
		update_post_meta( $post_id, '_${prefix}_should_send', $flag );
	}

	public function on_post_publish( string $new_status, string $old_status, WP_Post $post ): void {
		if ( 'publish' !== $new_status || wp_is_post_revision( $post->ID ) ) {
			return;
		}

		$settings = ${classPrefix}_Plugin::get_settings();
		$is_post  = 'post' === $post->post_type;
		$is_prod  = 'product' === $post->post_type;

		if ( ! $is_post && ! $is_prod ) {
			return;
		}

		if ( $is_post && empty( $settings['auto_send_post'] ) ) {
			return;
		}

		if ( $is_prod && empty( $settings['enable_woo_product'] ) ) {
			return;
		}

		$explicit_flag = get_post_meta( $post->ID, '_${prefix}_should_send', true );
		$already_sent  = (bool) get_post_meta( $post->ID, '_${prefix}_push_sent', true );

		if ( 'publish' === $old_status && '1' !== $explicit_flag ) {
			return;
		}
		if ( $already_sent && '1' !== $explicit_flag ) {
			return;
		}

		$image_url = '';
		if ( ! empty( $settings['include_featured_img'] ) && has_post_thumbnail( $post->ID ) ) {
			$image_url = (string) get_the_post_thumbnail_url( $post->ID, 'large' );
		}

		$excerpt = wp_strip_all_tags( get_the_excerpt( $post ) );
		if ( '' === $excerpt ) {
			$excerpt = wp_trim_words( wp_strip_all_tags( $post->post_content ), 24 );
		}

		${classPrefix}_FCM::send(
			array(
				'title'        => wp_strip_all_tags( get_the_title( $post ) ),
				'body'         => $excerpt ?: ( $is_prod ? 'محصول جدید در فروشگاه موجود شد.' : 'مطلب جدید منتشر شد.' ),
				'image'        => $image_url,
				'target_type'  => 'all',
				'data'         => array(
					'${phpString(config.dataKeyType)}'   => $is_prod ? 'product' : 'post',
					'${phpString(config.dataKeyPostId)}' => (string) $post->ID,
					'${phpString(config.dataKeyUrl)}'    => get_permalink( $post->ID ),
				),
			)
		);

		update_post_meta( $post->ID, '_${prefix}_push_sent', current_time( 'mysql' ) );
		delete_post_meta( $post->ID, '_${prefix}_should_send' );
	}

	public function on_woo_order_status_changed( int $order_id, string $old_status, string $new_status, $order ): void {
		$settings = ${classPrefix}_Plugin::get_settings();
		if ( empty( $settings['enable_woo_order'] ) || ! is_object( $order ) ) {
			return;
		}

		$customer_id = method_exists( $order, 'get_customer_id' ) ? (int) $order->get_customer_id() : 0;
		$phone       = method_exists( $order, 'get_billing_phone' ) ? ${classPrefix}_Plugin::normalize_phone( (string) $order->get_billing_phone() ) : '';

		if ( $customer_id <= 0 && '' === $phone ) {
			return;
		}

		$status_label = function_exists( 'wc_get_order_status_name' ) ? wc_get_order_status_name( $new_status ) : $new_status;
		$target_type  = $customer_id > 0 ? 'user' : 'phone';
		$target_value = $customer_id > 0 ? (string) $customer_id : $phone;

		${classPrefix}_FCM::send(
			array(
				'title'        => sprintf( 'بروزرسانی وضعیت سفارش #%d', $order_id ),
				'body'         => sprintf( 'وضعیت سفارش شما به «%s» تغییر یافت.', $status_label ),
				'target_type'  => $target_type,
				'target_value' => $target_value,
				'data'         => array(
					'${phpString(config.dataKeyType)}'   => 'order',
					'${phpString(config.dataKeyPostId)}' => (string) $order_id,
					'${phpString(config.dataKeyUrl)}'    => method_exists( $order, 'get_view_order_url' ) ? $order->get_view_order_url() : '',
				),
			)
		);
	}
}
`;

  const readmeFile = `=== ${config.pluginName} ===
Contributors: ${config.authorName}
Requires at least: 5.8
Tested up to: 6.7
Requires PHP: 7.4
Stable tag: ${config.version}
License: GPLv2 or later

${config.description}

== نصب و راه‌اندازی ==
1. فایل ZIP افزونه را از بخش «افزونه‌ها > افزودن > بارگذاری افزونه» در وردپرس نصب و فعال کنید.
2. وارد منوی «پوش اندروید > تنظیمات Firebase» شوید.
3. از کنسول Firebase بخش Project Settings > Service Accounts فایل JSON جدید بسازید و محتوای آن را در تنظیمات افزونه ذخیره کنید.
4. در اپلیکیشن اندروید خود، توکن FCM را به آدرس زیر ارسال کنید:
   POST /wp-json/${restNs}/${regRoute}

== REST API Endpoints ==
* POST /wp-json/${restNs}/${regRoute}
* POST /wp-json/${restNs}/${unregRoute}
* GET  /wp-json/${restNs}/${inboxRoute}
* POST /wp-json/${restNs}/${trackRoute}
`;

  return [
    {
      path: `${slug}/${slug}.php`,
      label: `${slug}.php`,
      language: 'php',
      content: mainFile,
      summary: 'فایل اصلی افزونه، نرمال‌سازی شماره ایران و ساخت جدول‌های دیتابیس',
    },
    {
      path: `${slug}/includes/class-${slug}-fcm.php`,
      label: `includes/class-${slug}-fcm.php`,
      language: 'php',
      content: fcmClassFile,
      summary: 'ارسال FCM HTTP v1 با RS256، هدف‌گیری موبایل/کاربر/تاپیک و غیرفعال‌سازی توکن‌های منقضی',
    },
    {
      path: `${slug}/includes/class-${slug}-rest.php`,
      label: `includes/class-${slug}-rest.php`,
      language: 'php',
      content: restClassFile,
      summary: 'اندپوینت‌های REST، همگام‌سازی خودکار با X-Zabilo-Token و هدرهای CORS کپاسیتور',
    },
    {
      path: `${slug}/includes/class-${slug}-admin.php`,
      label: `includes/class-${slug}-admin.php`,
      language: 'php',
      content: adminClassFile,
      summary: 'پنل مدیریت فارسی در پیشخوان وردپرس (ارسال دستی، دستگاه‌ها، لاگ‌ها و تنظیمات)',
    },
    {
      path: `${slug}/includes/class-${slug}-triggers.php`,
      label: `includes/class-${slug}-triggers.php`,
      language: 'php',
      content: triggersClassFile,
      summary: 'اطلاع‌رسانی سفارش ووکامرس با شماره موبایل مشتری، محصول جدید و متاباکس نوشته',
    },
    {
      path: `${slug}/readme.txt`,
      label: 'readme.txt',
      language: 'txt',
      content: readmeFile,
      summary: 'مستندات استاندارد وردپرس و لیست مسیرهای API',
    },
  ];
}

export function generateZabiloCapacitorSnippets(config: PluginConfig) {
  const restNs = sanitizePathSegment(config.restNamespace, 'zabilo/v1');
  const regRoute = sanitizePathSegment(config.registerEndpoint, 'push/register');
  const trackRoute = sanitizePathSegment(config.trackOpenEndpoint, 'push/track-open');

  const tsPushBridgeCode = `// src/lib/zabiloPush.ts — افزودن به پروژه sabkekar/zebilo-app
import { PushNotifications } from '@capacitor/push-notifications';
import { DEFAULT_WP_SITE_URL } from './zabiloApi';

export interface ZabiloPushDeepLink {
  type: string;
  targetId: string;
  url: string;
}

const FCM_TOKEN_CACHE_KEY = 'zabilo_fcm_token_v1';

export async function syncZabiloPushToken(
  fcmToken: string,
  sessionToken = '',
  customerPhone = ''
): Promise<boolean> {
  if (!fcmToken) return false;
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (sessionToken) {
      headers['Authorization'] = \`Bearer \${sessionToken}\`;
      headers['X-Zabilo-Token'] = sessionToken;
    }
    ${config.requireApiSecret ? `headers['${config.apiSecretHeader}'] = '${config.defaultApiSecret}';` : ''}

    const res = await fetch(\`\${DEFAULT_WP_SITE_URL}/wp-json/${restNs}/${regRoute}\`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ${config.fieldToken}: fcmToken,
        ${config.fieldPhone}: customerPhone,
        ${config.fieldPlatform}: 'android',
        topic: '${config.defaultTopic}',
      }),
    });
    return res.ok;
  } catch (err) {
    console.warn('Zabilo push register error:', err);
    return false;
  }
}

export async function initZabiloPush(
  sessionToken: string,
  customerPhone: string,
  onDeepLink: (link: ZabiloPushDeepLink) => void
): Promise<void> {
  const isCapacitor =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());

  if (!isCapacitor) return;

  // اگر توکن قبلاً کش شده، با ورود کاربر بلافاصله موبایل و توکن را همگام‌سازی کن
  const cachedToken = localStorage.getItem(FCM_TOKEN_CACHE_KEY) || '';
  if (cachedToken) {
    syncZabiloPushToken(cachedToken, sessionToken, customerPhone);
  }

  let perm = await PushNotifications.checkPermissions();
  if (perm.receive === 'prompt') {
    perm = await PushNotifications.requestPermissions();
  }
  if (perm.receive !== 'granted') return;

  await PushNotifications.createChannel({
    id: '${config.channelId}',
    name: '${config.androidAppName}',
    description: 'اطلاع‌رسانی سفارش‌ها و تخفیف‌ها',
    importance: 5,
    visibility: 1,
    sound: 'default',
  });

  await PushNotifications.removeAllListeners();

  await PushNotifications.addListener('registration', async (token) => {
    localStorage.setItem(FCM_TOKEN_CACHE_KEY, token.value);
    await syncZabiloPushToken(token.value, sessionToken, customerPhone);
  });

  await PushNotifications.addListener('registrationError', (err) => {
    console.warn('FCM registration error:', err);
  });

  await PushNotifications.addListener('pushNotificationActionPerformed', async (event) => {
    const data = (event.notification.data ?? {}) as Record<string, string>;
    if (data.notification_id) {
      fetch(\`\${DEFAULT_WP_SITE_URL}/wp-json/${restNs}/${trackRoute}\`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notification_id: Number(data.notification_id) }),
      }).catch(() => undefined);
    }

    onDeepLink({
      type: data['${config.dataKeyType}'] || 'general',
      targetId: data['${config.dataKeyPostId}'] || '',
      url: data['${config.dataKeyUrl}'] || '',
    });
  });

  await PushNotifications.register();
}`;

  const androidScriptPatch = `// 1) در مخزن sabkekar/zebilo-app فایل google-services.json (پروژه zebilo) را در مسیر زیر قرار دهید:
//    scripts/google-services.json
//
// 2) در .github/workflows/build-android-apk.yml پلاگین پوش نوتیفیکیشن را به خط نصب کپاسیتور اضافه کنید:
//    npm install --no-save --legacy-peer-deps @capacitor/core@^7 @capacitor/cli@^7 @capacitor/android@^7 @capacitor/preferences@^7 @capacitor/push-notifications@^7
//
// 3) قطعه زیر را به scripts/configure-android.mjs اضافه کنید تا در هر بیلد APK به صورت خودکار اعمال شود:

// کپی google-services.json به android/app/google-services.json
const gsSource = path.join(rootDir, 'scripts', 'google-services.json');
const gsDest = path.join(androidDir, 'app', 'google-services.json');
if (fs.existsSync(gsSource)) {
  fs.copyFileSync(gsSource, gsDest);
  console.log('Copied google-services.json for ${config.packageName}');
}

// افزودن مجوز اعلان اندروید 13+ در AndroidManifest.xml
if (!manifest.includes('android.permission.POST_NOTIFICATIONS')) {
  manifest = manifest.replace(
    '</manifest>',
    '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\\n</manifest>'
  );
  fs.writeFileSync(manifestPath, manifest, 'utf-8');
}

// افزودن پلاگین Google Services در android/build.gradle
const rootGradlePath = path.join(androidDir, 'build.gradle');
if (fs.existsSync(rootGradlePath)) {
  let rootGradle = fs.readFileSync(rootGradlePath, 'utf-8');
  if (!rootGradle.includes('com.google.gms:google-services')) {
    rootGradle = rootGradle.replace(
      /dependencies\\s*\\{/,
      "dependencies {\\n        classpath 'com.google.gms:google-services:4.4.2'"
    );
    fs.writeFileSync(rootGradlePath, rootGradle, 'utf-8');
  }
}

// اعمال پلاگین در android/app/build.gradle
if (fs.existsSync(appGradlePath)) {
  let appGradle = fs.readFileSync(appGradlePath, 'utf-8');
  if (!appGradle.includes('com.google.gms.google-services')) {
    appGradle += "\\napply plugin: 'com.google.gms.google-services'\\n";
    fs.writeFileSync(appGradlePath, appGradle, 'utf-8');
  }
}`;

  return { tsPushBridgeCode, androidScriptPatch };
}

export function buildFcmPayloadPreview(config: PluginConfig, preview: PreviewNotification) {
  return {
    message: {
      topic: config.defaultTopic,
      notification: {
        title: preview.title,
        body: preview.body,
        ...(preview.imageUrl ? { image: preview.imageUrl } : {}),
      },
      data: {
        title: preview.title,
        body: preview.body,
        [config.dataKeyType]: preview.type,
        [config.dataKeyPostId]: preview.postId,
        [config.dataKeyUrl]: preview.url,
        [config.dataKeyImage]: preview.imageUrl,
        notification_id: '42',
      },
      android: {
        priority: 'HIGH',
        notification: {
          channel_id: config.channelId,
          sound: 'default',
          click_action: config.clickAction,
          ...(preview.imageUrl ? { image: preview.imageUrl } : {}),
        },
      },
    },
  };
}
