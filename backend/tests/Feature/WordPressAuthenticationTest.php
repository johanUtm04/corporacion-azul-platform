<?php

namespace Tests\Feature;

use App\Services\WordPress\WordPressClient;
use App\Services\WordPressContactClient;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class WordPressAuthenticationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.wordpress.base_url' => 'https://wordpress.test',
            'services.wordpress.basic_auth_username' => 'test-user',
            'services.wordpress.basic_auth_password' => 'test-password',
            'services.wordpress_contact.url' => 'https://wordpress.test/wp-json/ca/v1/contact',
            'services.wordpress_contact.token' => 'test-token',
        ]);

        Http::preventStrayRequests();
    }

    public function test_products_use_basic_auth(): void
    {
        Http::fake([
            'https://wordpress.test/*' => Http::response([], 200),
        ]);

        app(WordPressClient::class)->getProducts();

        Http::assertSent(function (Request $request) {
            return $request->method() === 'GET'
                && $request->hasHeader(
                    'Authorization',
                    'Basic '.base64_encode('test-user:test-password')
                );
        });
    }

    public function test_staging_contact_uses_basic_auth_and_bridge_token(): void
    {
        Http::fake([
            'https://wordpress.test/wp-json/ca/v1/contact' =>
                Http::response(['success' => true, 'entry_id' => 1], 201),
        ]);

        app(WordPressContactClient::class)->submit([
            'message' => 'Test message',
        ]);

        Http::assertSent(function (Request $request) {
            return $request->method() === 'POST'
                && $request->hasHeader(
                    'Authorization',
                    'Basic '.base64_encode('test-user:test-password')
                )
                && $request->hasHeader('X-CAZ-Token', 'test-token');
        });
    }

    public function test_local_contact_uses_bearer_token(): void
    {
        config([
            'services.wordpress.basic_auth_username' => '',
            'services.wordpress.basic_auth_password' => '',
        ]);

        Http::fake([
            'https://wordpress.test/wp-json/ca/v1/contact' =>
                Http::response(['success' => true, 'entry_id' => 1], 201),
        ]);

        app(WordPressContactClient::class)->submit([
            'message' => 'Test message',
        ]);

        Http::assertSent(function (Request $request) {
            return $request->method() === 'POST'
                && $request->hasHeader(
                    'Authorization',
                    'Bearer test-token'
                )
                && ! $request->hasHeader('X-CAZ-Token');
        });
    }

    public function test_incomplete_basic_auth_rejects_request(): void
    {
        config([
            'services.wordpress.basic_auth_password' => '',
        ]);

        Http::fake();

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage(
            'WordPress Basic Auth configuration is incomplete.'
        );

        try {
            app(WordPressContactClient::class)->submit([
                'message' => 'Test message',
            ]);
        } finally {
            Http::assertNothingSent();
        }
    }
}