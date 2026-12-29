<?php
/**
 * Idempotent catalog seeder for Corporación Azul (WordPress CMS -> Laravel API -> React).
 *
 * Creates/updates:
 * - 6 brand terms (ca_brand) with their logo attachment (meta ca_brand_logo_id used by CAZ Content Model).
 * - 8 product category terms (ca_product_category).
 * - 24 product posts (ca_product) with taxonomy terms and featured image.
 *
 * SAFE EXECUTION:
 * - Runs ONLY under PHP CLI (Plesk Scheduled Task -> "Run a PHP script"). HTTP requests get 403.
 * - Uses pure WordPress PHP APIs (no exec, shell_exec, system, proc_open, or passthru).
 * - Idempotent: can be run multiple times without creating duplicate terms, posts, or media.
 *
 * PLACEMENT:
 * - Upload this folder (containing seed-ca-catalog.php, catalog-data.json and seed-assets/) anywhere
 *   inside the WordPress root directory (e.g. wp-root/.ca-seed/) and run via Plesk Scheduled Task.
 * - Report is written to ca-seed-report.json next to this script and echoed to STDOUT.
 * - Delete the uploaded folder and Plesk scheduled task after a successful run.
 */

if (!in_array(PHP_SAPI, ['cli', 'phpdbg'], true)) {
    http_response_code(403);
    exit('Forbidden: run this seeder via PHP CLI (Plesk Scheduled Task: Run a PHP script).' . PHP_EOL);
}

error_reporting(E_ALL & ~E_DEPRECATED);
ini_set('memory_limit', '512M');
@set_time_limit(300);

/**
 * Locate wp-load.php starting from script dir and current working directory upwards.
 */
function ca_seed_find_wp_load(): ?string
{
    $starts = array_filter([__DIR__, getcwd()], static fn ($p) => is_string($p) && $p !== '');

    foreach ($starts as $start) {
        $dir = $start;
        for ($i = 0; $i < 6; $i++) {
            $candidate = rtrim($dir, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'wp-load.php';
            if (is_file($candidate)) {
                return $candidate;
            }
            $parent = dirname($dir);
            if ($parent === $dir) {
                break;
            }
            $dir = $parent;
        }
    }

    return null;
}

/**
 * Create a WP media attachment from a local file, deduplicated by _ca_seed_key meta.
 * Reuses existing attachment ID when assetKey was already imported.
 */
function ca_seed_ensure_attachment(string $filePath, string $title, string $assetKey, array &$stats): int
{
    $existing = get_posts([
        'post_type' => 'attachment',
        'post_status' => 'inherit',
        'posts_per_page' => 1,
        'fields' => 'ids',
        'meta_key' => '_ca_seed_key',
        'meta_value' => $assetKey,
        'suppress_filters' => true,
    ]);

    if (!empty($existing) && is_numeric($existing[0]) && (int) $existing[0] > 0) {
        $stats['attachments_reused']++;
        return (int) $existing[0];
    }

    if (!is_file($filePath)) {
        throw new RuntimeException('Missing image file: ' . $filePath);
    }

    $bytes = file_get_contents($filePath);
    if ($bytes === false || $bytes === '') {
        throw new RuntimeException('Unable to read image file: ' . $filePath);
    }

    $ext = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
    $mimeMap = [
        'png' => 'image/png',
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'webp' => 'image/webp',
    ];
    if (!isset($mimeMap[$ext])) {
        throw new RuntimeException('Unsupported image extension: ' . $filePath);
    }

    $cleanName = preg_replace('/[^a-z0-9\-]/i', '-', strtolower($assetKey));
    $filename = trim(preg_replace('/-+/', '-', (string) $cleanName), '-') . '.' . $ext;

    $upload = wp_upload_bits($filename, null, $bytes);
    if (!is_array($upload) || !empty($upload['error']) || empty($upload['file'])) {
        $message = is_array($upload) && !empty($upload['error']) ? (string) $upload['error'] : 'Unknown upload error';
        throw new RuntimeException('wp_upload_bits failed for ' . $filename . ': ' . $message);
    }

    $attachmentId = wp_insert_attachment([
        'post_title' => $title,
        'post_mime_type' => $mimeMap[$ext],
        'post_status' => 'inherit',
    ], $upload['file']);

    if (is_wp_error($attachmentId) || (int) $attachmentId <= 0) {
        $reason = is_wp_error($attachmentId) ? $attachmentId->get_error_message() : 'Invalid attachment ID';
        throw new RuntimeException('wp_insert_attachment failed for ' . $filename . ': ' . $reason);
    }

    if (is_file(ABSPATH . 'wp-admin/includes/image.php')) {
        require_once ABSPATH . 'wp-admin/includes/image.php';
    }
    if (function_exists('wp_generate_attachment_metadata')) {
        $meta = wp_generate_attachment_metadata($attachmentId, $upload['file']);
        if (!empty($meta) && is_array($meta)) {
            wp_update_attachment_metadata($attachmentId, $meta);
        }
    }

    update_post_meta($attachmentId, '_wp_attachment_image_alt', $title);
    update_post_meta($attachmentId, '_ca_seed_key', $assetKey);

    $stats['attachments_created']++;
    return (int) $attachmentId;
}

$stats = [
    'started_at_utc' => gmdate('c'),
    'brands_created' => 0,
    'brands_reused' => 0,
    'categories_created' => 0,
    'categories_reused' => 0,
    'products_created' => 0,
    'products_updated' => 0,
    'attachments_created' => 0,
    'attachments_reused' => 0,
    'brand_ids' => [],
    'category_ids' => [],
    'product_ids' => [],
    'errors' => [],
];

$wpLoad = ca_seed_find_wp_load();
if ($wpLoad === null) {
    fwrite(STDERR, "ERROR: Could not find wp-load.php. Place this folder inside the WordPress installation root.\n");
    exit(2);
}

require_once $wpLoad;

foreach (['ca_product'] as $postType) {
    if (!function_exists('post_type_exists') || !post_type_exists($postType)) {
        fwrite(STDERR, "ERROR: Post type '{$postType}' is not registered. Activate the CAZ Content Model plugin first.\n");
        exit(3);
    }
}
foreach (['ca_brand', 'ca_product_category'] as $taxonomy) {
    if (!function_exists('taxonomy_exists') || !taxonomy_exists($taxonomy)) {
        fwrite(STDERR, "ERROR: Taxonomy '{$taxonomy}' is not registered. Activate the CAZ Content Model plugin first.\n");
        exit(3);
    }
}

$dataFile = __DIR__ . DIRECTORY_SEPARATOR . 'catalog-data.json';
$assetsDir = __DIR__ . DIRECTORY_SEPARATOR . 'seed-assets';
if (!is_file($dataFile)) {
    fwrite(STDERR, "ERROR: catalog-data.json not found next to seeder.\n");
    exit(2);
}

$data = json_decode((string) file_get_contents($dataFile), true);
if (!is_array($data) || !isset($data['brands'], $data['categories'], $data['products'])) {
    fwrite(STDERR, "ERROR: catalog-data.json has invalid structure.\n");
    exit(2);
}

// 1. Brands (ca_brand)
foreach ($data['brands'] as $brand) {
    $slug = (string) ($brand['slug'] ?? '');
    $name = (string) ($brand['name'] ?? '');
    if ($slug === '' || $name === '') {
        $stats['errors'][] = 'Skipped brand with missing name or slug.';
        continue;
    }

    try {
        $term = get_term_by('slug', $slug, 'ca_brand');
        if ($term && !is_wp_error($term)) {
            $termId = (int) $term->term_id;
            $stats['brands_reused']++;
        } else {
            $inserted = wp_insert_term($name, 'ca_brand', ['slug' => $slug]);
            if (is_wp_error($inserted)) {
                throw new RuntimeException('wp_insert_term brand failed: ' . $inserted->get_error_message());
            }
            $termId = (int) $inserted['term_id'];
            $stats['brands_created']++;
        }

        $logoPath = $assetsDir . DIRECTORY_SEPARATOR . 'logos' . DIRECTORY_SEPARATOR . $slug . '.png';
        $attachmentId = ca_seed_ensure_attachment($logoPath, 'Logo ' . $name, 'brand-logo-' . $slug, $stats);
        update_term_meta($termId, 'ca_brand_logo_id', $attachmentId);

        $stats['brand_ids'][$slug] = $termId;
    } catch (Throwable $e) {
        $stats['errors'][] = 'Brand ' . $slug . ': ' . $e->getMessage();
    }
}

// 2. Categories (ca_product_category)
foreach ($data['categories'] as $category) {
    $slug = (string) ($category['slug'] ?? '');
    $name = (string) ($category['name'] ?? '');
    if ($slug === '' || $name === '') {
        $stats['errors'][] = 'Skipped category with missing name or slug.';
        continue;
    }

    try {
        $term = get_term_by('slug', $slug, 'ca_product_category');
        if ($term && !is_wp_error($term)) {
            $termId = (int) $term->term_id;
            $stats['categories_reused']++;
        } else {
            $inserted = wp_insert_term($name, 'ca_product_category', ['slug' => $slug]);
            if (is_wp_error($inserted)) {
                throw new RuntimeException('wp_insert_term category failed: ' . $inserted->get_error_message());
            }
            $termId = (int) $inserted['term_id'];
            $stats['categories_created']++;
        }

        $stats['category_ids'][$slug] = $termId;
    } catch (Throwable $e) {
        $stats['errors'][] = 'Category ' . $slug . ': ' . $e->getMessage();
    }
}

// 3. Products (ca_product)
foreach ($data['products'] as $product) {
    $slug = (string) ($product['slug'] ?? '');
    $name = (string) ($product['name'] ?? '');
    $brandSlug = (string) ($product['brand'] ?? '');
    $catSlug = (string) ($product['category'] ?? '');

    try {
        if ($slug === '' || $name === '') {
            throw new RuntimeException('Missing slug or name.');
        }
        if (!isset($stats['brand_ids'][$brandSlug], $stats['category_ids'][$catSlug])) {
            throw new RuntimeException('Missing mapped brand or category term for ' . $brandSlug . ' / ' . $catSlug);
        }

        $photoPath = $assetsDir . DIRECTORY_SEPARATOR . 'products' . DIRECTORY_SEPARATOR . $slug . '.jpg';
        $attachmentId = ca_seed_ensure_attachment(
            $photoPath,
            $name,
            'product-photo-' . $slug,
            $stats
        );

        $postData = [
            'post_type' => 'ca_product',
            'post_title' => $name,
            'post_name' => $slug,
            'post_excerpt' => (string) ($product['excerpt'] ?? ''),
            'post_content' => (string) ($product['content'] ?? ''),
            'post_status' => 'publish',
        ];

        $found = get_posts([
            'post_type' => 'ca_product',
            'name' => $slug,
            'post_status' => 'any',
            'posts_per_page' => 1,
            'fields' => 'ids',
            'suppress_filters' => true,
        ]);

        if (!empty($found)) {
            $postId = wp_update_post(array_merge(['ID' => (int) $found[0]], $postData), true);
            if (!is_wp_error($postId)) {
                $stats['products_updated']++;
            }
        } else {
            $postId = wp_insert_post($postData, true);
            if (!is_wp_error($postId)) {
                $stats['products_created']++;
            }
        }

        if (is_wp_error($postId) || (int) $postId <= 0) {
            $reason = is_wp_error($postId) ? $postId->get_error_message() : 'Invalid product post ID';
            throw new RuntimeException('Post save failed: ' . $reason);
        }

        wp_set_object_terms($postId, [(int) $stats['brand_ids'][$brandSlug]], 'ca_brand', false);
        wp_set_object_terms($postId, [(int) $stats['category_ids'][$catSlug]], 'ca_product_category', false);
        set_post_thumbnail($postId, $attachmentId);

        $stats['product_ids'][$slug] = (int) $postId;
    } catch (Throwable $e) {
        $stats['errors'][] = 'Product ' . $slug . ': ' . $e->getMessage();
    }
}

$stats['completed_at_utc'] = gmdate('c');
$stats['total_errors'] = count($stats['errors']);
$stats['status'] = $stats['total_errors'] === 0 ? 'success' : 'completed_with_errors';

$reportFile = __DIR__ . DIRECTORY_SEPARATOR . 'ca-seed-report.json';
file_put_contents(
    $reportFile,
    json_encode($stats, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . PHP_EOL
);

echo "=== Corporación Azul Catalog Seeder ===\n";
echo 'Status: ' . $stats['status'] . PHP_EOL;
echo "Brands: {$stats['brands_created']} created, {$stats['brands_reused']} reused\n";
echo "Categories: {$stats['categories_created']} created, {$stats['categories_reused']} reused\n";
echo "Products: {$stats['products_created']} created, {$stats['products_updated']} updated\n";
echo "Attachments: {$stats['attachments_created']} uploaded, {$stats['attachments_reused']} reused\n";
echo "Errors: {$stats['total_errors']}\n";
foreach ($stats['errors'] as $err) {
    echo '  - ' . $err . PHP_EOL;
}
echo 'Full report written to: ' . $reportFile . PHP_EOL;

exit($stats['total_errors'] === 0 ? 0 : 1);
