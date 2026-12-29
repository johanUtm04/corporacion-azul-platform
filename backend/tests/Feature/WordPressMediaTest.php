<?php

namespace Tests\Feature;

use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WordPressMediaTest extends TestCase
{
    private const FAKE_PNG = "\x89PNG\r\n\x1a\nfake-binary-payload";

    protected function setUp(): void
    {
        parent::setUp();

        config()->set('services.wordpress.base_url', 'http://wordpress.test');
        config()->set('services.wordpress.basic_auth_username', 'proxy-user');
        config()->set('services.wordpress.basic_auth_password', 'proxy-pass');
        config()->set('cache.default', 'array');

        Http::preventStrayRequests();
    }

    public function test_brand_filter_logo_url_uses_media_proxy_when_logo_id_meta_present(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/ca_brand*' => Http::response([
                [
                    'id' => 2,
                    'name' => 'Cruz Azul',
                    'slug' => 'cruz-azul',
                    'meta' => ['ca_brand_logo_id' => 45],
                ],
            ], 200, ['X-WP-TotalPages' => '1']),
            'http://wordpress.test/wp-json/wp/v2/ca_product_category*' => Http::response([
                [
                    'id' => 3,
                    'name' => 'Cementos y Morteros',
                    'slug' => 'cementos-y-morteros',
                ],
            ], 200, ['X-WP-TotalPages' => '1']),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertOk()
            ->assertJsonPath('brands.0.logo_url', url('/api/v1/media/45'))
            ->assertJsonPath('brands.0.name', 'Cruz Azul');
    }

    public function test_brand_filter_logo_url_is_null_when_no_logo_is_configured(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/ca_brand*' => Http::response([
                [
                    'id' => 2,
                    'name' => 'Cruz Azul',
                    'slug' => 'cruz-azul',
                    'logo_url' => null,
                    'meta' => ['ca_brand_logo_id' => 0],
                ],
            ], 200, ['X-WP-TotalPages' => '1']),
            'http://wordpress.test/wp-json/wp/v2/ca_product_category*' => Http::response([], 200, [
                'X-WP-TotalPages' => '1',
            ]),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertOk()
            ->assertJsonPath('brands.0.logo_url', null);
    }

    public function test_product_image_url_uses_featured_media_proxy_url(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/ca_product/10*' => Http::response([
                'id' => 10,
                'slug' => 'cemento-cruz-azul',
                'title' => ['rendered' => 'Cemento Cruz Azul'],
                'featured_media' => 77,
                '_embedded' => [
                    'wp:featuredmedia' => [
                        [
                            'id' => 77,
                            'source_url' => 'http://wordpress.test/wp-content/uploads/cemento.webp',
                        ],
                    ],
                    'wp:term' => [
                        [
                            ['taxonomy' => 'ca_brand', 'name' => 'Cruz Azul'],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertOk()
            ->assertJsonPath('image_url', url('/api/v1/media/77'))
            ->assertJsonPath('name', 'Cemento Cruz Azul');
    }

    public function test_product_without_featured_image_returns_null_image_url(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/ca_product/10*' => Http::response([
                'id' => 10,
                'slug' => 'sin-foto',
                'title' => ['rendered' => 'Sin foto'],
                'featured_media' => 0,
                '_embedded' => [
                    'wp:term' => [],
                ],
            ], 200),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertOk()
            ->assertJsonPath('image_url', null);
    }

    public function test_media_proxy_downloads_authenticated_image_and_serves_from_cache(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/media/45' => Http::response([
                'id' => 45,
                'mime_type' => 'image/png',
                'source_url' => 'http://wordpress.test/wp-content/uploads/logo.png',
            ], 200),
            'http://wordpress.test/wp-content/uploads/logo.png' => Http::response(
                self::FAKE_PNG,
                200,
                ['Content-Type' => 'image/png']
            ),
        ]);

        $this->get('/api/v1/media/45')
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png')
            ->assertHeader('Cache-Control', 'max-age=86400, public')
            ->assertContent(self::FAKE_PNG);

        // Second browser request must come from cache without hitting WordPress again.
        $this->get('/api/v1/media/45')
            ->assertOk()
            ->assertContent(self::FAKE_PNG);

        Http::assertSentCount(2);

        Http::assertSent(function (Request $request): bool {
            return str_starts_with($request->url(), 'http://wordpress.test/')
                && str_starts_with($request->header('Authorization')[0] ?? '', 'Basic ');
        });
    }

    public function test_media_proxy_rejects_non_allowed_mime_types_without_downloading_binary(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/media/50' => Http::response([
                'id' => 50,
                'mime_type' => 'application/pdf',
                'source_url' => 'http://wordpress.test/wp-content/uploads/ficha.pdf',
            ], 200),
        ]);

        $this->getJson('/api/v1/media/50')
            ->assertNotFound();

        // Only metadata request went to WP, PDF binary was never fetched.
        Http::assertSentCount(1);
    }

    public function test_media_proxy_rejects_svg_to_prevent_script_payloads(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/media/51' => Http::response([
                'id' => 51,
                'mime_type' => 'image/svg+xml',
                'source_url' => 'http://wordpress.test/wp-content/uploads/logo.svg',
            ], 200),
        ]);

        $this->getJson('/api/v1/media/51')
            ->assertNotFound();

        Http::assertSentCount(1);
    }

    public function test_media_proxy_refuses_source_urls_outside_wordpress_host(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/media/52' => Http::response([
                'id' => 52,
                'mime_type' => 'image/png',
                'source_url' => 'http://evil.example.com/steal.png',
            ], 200),
        ]);

        $this->getJson('/api/v1/media/52')
            ->assertNotFound();

        Http::assertSentCount(1);
    }

    public function test_media_proxy_returns_404_for_missing_wp_media_and_non_numeric_ids(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/media/999*' => Http::response([
                'message' => 'Not found',
            ], 404),
        ]);

        $this->getJson('/api/v1/media/999')->assertNotFound();
        $this->getJson('/api/v1/media/abc')->assertNotFound();
        $this->getJson('/api/v1/media/0')->assertNotFound();

        Http::assertSentCount(1);
    }

    public function test_media_proxy_connection_errors_return_503_and_are_not_cached(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/media/60*' => Http::failedConnection(),
        ]);

        $this->getJson('/api/v1/media/60')
            ->assertStatus(503)
            ->assertHeader('Cache-Control', 'no-store, private');

        $this->getJson('/api/v1/media/60')
            ->assertStatus(503);

        // Retried against WordPress instead of serving cached failure.
        Http::assertSentCount(2);
    }
}
