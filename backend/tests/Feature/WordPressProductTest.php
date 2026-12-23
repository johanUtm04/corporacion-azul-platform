<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WordPressProductTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set(
            'services.wordpress.base_url',
            'http://wordpress.test'
        );

        Http::preventStrayRequests();
    }

    public function test_it_returns_a_normalized_product(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                'id' => 10,
                'slug' => 'cemento-cruz-azul',
                'title' => [
                    'rendered' => 'Cemento Cruz Azul',
                ],
                '_embedded' => [
                    'wp:term' => [
                        [
                            [
                                'name' => 'Cruz Azul',
                                'taxonomy' => 'ca_brand',
                            ],
                        ],
                        [
                            [
                                'name' => 'Cement and Lime',
                                'taxonomy' => 'ca_product_category',
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertOk()
            ->assertJsonPath('id', 10)
            ->assertJsonPath('name', 'Cemento Cruz Azul')
            ->assertJsonPath('brand', 'Cruz Azul')
            ->assertJsonPath('categories.0', 'Cement and Lime');

        Http::assertSentCount(1);
    }

    public function test_it_returns_404_for_a_missing_product(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response(
                ['message' => 'Not found'],
                404
            ),
        ]);

        $this->getJson('/api/v1/products/99999')
            ->assertNotFound()
            ->assertJson([
                'message' => 'Product not found.',
            ]);
    }

    public function test_it_handles_wordpress_server_errors(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([], 500),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertStatus(502)
            ->assertJson([
                'message' => 'Product information is temporarily unavailable.',
            ]);
    }

    public function test_it_handles_connection_failures(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::failedConnection(),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertStatus(503)
            ->assertJson([
                'message' => 'Product information is temporarily unavailable.',
            ]);
    }



    public function test_it_returns_a_normalized_product_collection(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                [
                    'id' => 10,
                    'slug' => 'cemento-cruz-azul',
                    'title' => ['rendered' => 'Cemento Cruz Azul'],
                    '_embedded' => [
                        'wp:term' => [
                            [
                                ['name' => 'Cruz Azul', 'taxonomy' => 'ca_brand'],
                            ],
                            [
                                ['name' => 'Cement and Lime', 'taxonomy' => 'ca_product_category'],
                            ],
                        ],
                    ],
                ],
                [
                    'id' => 11,
                    'slug' => 'adhesivo-cemix',
                    'title' => ['rendered' => 'Adhesivo Cemix'],
                    '_embedded' => [
                        'wp:term' => [
                            [
                                ['name' => 'Cemix', 'taxonomy' => 'ca_brand'],
                            ],
                        ],
                    ],
                ],
            ], 200, [
                'X-WP-Total' => '2',
                'X-WP-TotalPages' => '1',
            ]),
        ]);

        $this->getJson('/api/v1/products?page=1&per_page=10')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', 'Cemento Cruz Azul')
            ->assertJsonPath('data.1.brand', 'Cemix')
            ->assertJsonPath('pagination.page', 1)
            ->assertJsonPath('pagination.per_page', 10)
            ->assertJsonPath('pagination.total', 2)
            ->assertJsonPath('pagination.total_pages', 1);

        Http::assertSentCount(1);
    }

    public function test_it_returns_an_empty_product_collection(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([], 200, [
                'X-WP-Total' => '0',
                'X-WP-TotalPages' => '0',
            ]),
        ]);

        $this->getJson('/api/v1/products')
            ->assertOk()
            ->assertExactJson([
                'data' => [],
                'pagination' => [
                    'page' => 1,
                    'per_page' => 10,
                    'total' => 0,
                    'total_pages' => 0,
                ],
            ]);
    }

    public function test_it_handles_collection_server_errors(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([], 500),
        ]);

        $this->getJson('/api/v1/products')
            ->assertStatus(502)
            ->assertJson([
                'message' => 'Product information is temporarily unavailable.',
            ]);
    }

    public function test_it_handles_collection_connection_failures(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::failedConnection(),
        ]);

        $this->getJson('/api/v1/products')
            ->assertStatus(503)
            ->assertJson([
                'message' => 'Product information is temporarily unavailable.',
            ]);
    }


    public function test_it_handles_out_of_range_product_pages(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                'code' => 'rest_post_invalid_page_number',
                'message' => 'The requested page is unavailable.',
                'data' => [
                    'status' => 400,
                ],
            ], 400),
        ]);

        $this->getJson('/api/v1/products?page=2&per_page=10')
            ->assertStatus(422)
            ->assertJsonPath(
                'message',
                'Requested page is outside the available range.'
            );
    }


    public function test_it_forwards_combined_filters_to_wordpress(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                [
                    'id' => 10,
                    'slug' => 'cemento-cruz-azul',
                    'title' => ['rendered' => 'Cemento Cruz Azul'],
                    '_embedded' => [
                        'wp:term' => [
                            [
                                ['name' => 'Cruz Azul', 'taxonomy' => 'ca_brand'],
                            ],
                            [
                                ['name' => 'Cement and Lime', 'taxonomy' => 'ca_product_category'],
                            ],
                        ],
                    ],
                ],
            ], 200, [
                'X-WP-Total' => '1',
                'X-WP-TotalPages' => '1',
            ]),
        ]);

        $this->getJson(
            '/api/v1/products?brand=2&category=3&search=cemento&page=1&per_page=10'
        )
            ->assertOk()
            ->assertJsonPath('data.0.brand', 'Cruz Azul')
            ->assertJsonPath('pagination.total', 1);

        Http::assertSent(function ($request): bool {
            parse_str(
                (string) parse_url($request->url(), PHP_URL_QUERY),
                $query
            );

            return ($query['ca_brand'] ?? null) === '2'
                && ($query['ca_product_category'] ?? null) === '3'
                && ($query['search'] ?? null) === 'cemento'
                && ($query['page'] ?? null) === '1'
                && ($query['per_page'] ?? null) === '10';
        });
    }

    public function test_it_returns_no_products_when_filters_do_not_match(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([], 200, [
                'X-WP-Total' => '0',
                'X-WP-TotalPages' => '0',
            ]),
        ]);

        $this->getJson('/api/v1/products?brand=9999')
            ->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonPath('pagination.total', 0);

        Http::assertSentCount(1);
    }

    public function test_it_rejects_an_invalid_brand_filter(): void
    {
        Http::fake();

        $this->getJson('/api/v1/products?brand=abc')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['brand']);

        Http::assertNothingSent();
    }
    public function test_it_returns_product_filter_options(): void
    {
        Http::fake([
            'http://wordpress.test/wp-json/wp/v2/ca_brand*' =>
                Http::response([
                    [
                        'id' => 2,
                        'name' => 'Cruz Azul',
                        'slug' => 'cruz-azul',
                    ],
                ], 200, [
                    'X-WP-TotalPages' => '1',
                ]),

            'http://wordpress.test/wp-json/wp/v2/ca_product_category*' =>
                Http::response([
                    [
                        'id' => 3,
                        'name' => 'Cement and Lime',
                        'slug' => 'cement-and-lime',
                    ],
                ], 200, [
                    'X-WP-TotalPages' => '1',
                ]),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertOk()
            ->assertJsonPath('brands.0.id', 2)
            ->assertJsonPath('brands.0.name', 'Cruz Azul')
            ->assertJsonPath('categories.0.id', 3)
            ->assertJsonPath('categories.0.name', 'Cement and Lime');

        Http::assertSentCount(2);
    }

    public function test_it_handles_product_filter_server_errors(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([], 500),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertStatus(502)
            ->assertJsonPath(
                'message',
                'Product filters are temporarily unavailable.'
            );
    }

    public function test_it_handles_product_filter_connection_failures(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::failedConnection(),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertStatus(503)
            ->assertJsonPath(
                'message',
                'Product filters are temporarily unavailable.'
            );
    }

    public function test_it_decodes_html_entities(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                'id' => 10,
                'title' => ['rendered' => 'Cemento &amp; Mortero'],
                'slug' => 'cemento-mortero',
                '_embedded' => [
                    'wp:term' => [
                        [
                            ['taxonomy' => 'ca_brand', 'name' => 'Construcci&oacute;n'],
                            ['taxonomy' => 'ca_product_category', 'name' => 'Cement &amp; Lime'],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertOk()
            ->assertJsonPath('name', 'Cemento & Mortero')
            ->assertJsonPath('brand', 'Construcción')
            ->assertJsonPath('categories.0', 'Cement & Lime');
    }

    public function test_it_decodes_filter_names(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                [
                    'id' => 1,
                    'name' => 'Cement &amp; Lime',
                    'slug' => 'cement-lime',
                ],
            ], 200, [
                'X-WP-TotalPages' => '1',
            ]),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertOk()
            ->assertJsonPath('brands.0.name', 'Cement & Lime')
            ->assertJsonPath('categories.0.name', 'Cement & Lime');
    }

    public function test_it_rejects_missing_product_fields(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                'id' => 10,
                'slug' => 'cemento-cruz-azul',
            ], 200, [
                'X-WP-TotalPages' => '1',
            ]),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertStatus(502)
            ->assertJsonPath('message', 'Invalid product data received.');
    }

    public function test_it_rejects_invalid_product_field_types(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                'id' => '10',
                'slug' => 'cemento-cruz-azul',
                'title' => ['rendered' => 'Cemento Cruz Azul'],
            ], 200),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertStatus(502)
            ->assertJsonPath('message', 'Invalid product data received.');
    }

    public function test_it_rejects_malformed_taxonomy_data(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                'id' => 10,
                'slug' => 'cemento-cruz-azul',
                'title' => ['rendered' => 'Cemento Cruz Azul'],
                '_embedded' => [
                    'wp:term' => 'invalid',
                ],
            ], 200),
        ]);

        $this->getJson('/api/v1/products/10')
            ->assertStatus(502)
            ->assertJsonPath('message', 'Invalid product data received.');
    }

    public function test_it_rejects_invalid_collection_entries(): void
    {
        Http::fake([
            'http://wordpress.test/*' => Http::response([
                'invalid-product',
            ], 200, [
                'X-WP-Total' => '1',
                'X-WP-TotalPages' => '1',
            ]),
        ]);

        $this->getJson('/api/v1/products')
            ->assertStatus(502)
            ->assertJsonPath(
                'message',
                'Product information is temporarily unavailable.'
            );
    }

    public function test_it_rejects_invalid_taxonomy_entries(): void
    {
        config()->set(
            'services.wordpress.base_url',
            'https://wordpress.test'
        );

        Http::preventStrayRequests();

        Http::fake([
            'https://wordpress.test/wp-json/wp/v2/ca_brand*' =>
                Http::response(['invalid-term'], 200, [
                    'X-WP-TotalPages' => '1',
                ]),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertStatus(502)
            ->assertJsonPath(
                'message',
                'Invalid product filter data received.'
            );

        Http::assertSentCount(1);
    }
    public function test_it_retrieves_multiple_taxonomy_pages(): void
    {
        config()->set(
            'services.wordpress.base_url',
            'https://wordpress.test'
        );

        Http::preventStrayRequests();

        $brands = array_map(
            fn (int $id): array => [
                'id' => $id,
                'name' => "Brand {$id}",
                'slug' => "brand-{$id}",
            ],
            range(1, 101)
        );

        Http::fake([
            'https://wordpress.test/wp-json/wp/v2/ca_brand*' =>
                Http::sequence()
                    ->push(array_slice($brands, 0, 100), 200, [
                        'X-WP-Total' => '101',
                        'X-WP-TotalPages' => '2',
                    ])
                    ->push(array_slice($brands, 100), 200, [
                        'X-WP-Total' => '101',
                        'X-WP-TotalPages' => '2',
                    ]),

            'https://wordpress.test/wp-json/wp/v2/ca_product_category*' =>
                Http::response([], 200, [
                    'X-WP-Total' => '0',
                    'X-WP-TotalPages' => '0',
                ]),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertOk()
            ->assertJsonCount(101, 'brands')
            ->assertJsonPath('brands.100.id', 101)
            ->assertJsonCount(0, 'categories');

        Http::assertSentCount(3);

        Http::assertSent(function ($request) {
            $url = parse_url($request->url());
            parse_str($url['query'] ?? '', $query);

            return str_ends_with($url['path'] ?? '', '/ca_brand')
                && ($query['page'] ?? null) === '2';
        });
    }

    public function test_it_rejects_missing_taxonomy_pagination_headers(): void
    {
        config()->set(
            'services.wordpress.base_url',
            'https://wordpress.test'
        );

        Http::preventStrayRequests();

        Http::fake([
            'https://wordpress.test/wp-json/wp/v2/ca_brand*' =>
                Http::response([], 200),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertStatus(502)
            ->assertJsonPath(
                'message',
                'Invalid product filter data received.'
            );

        Http::assertSentCount(1);
    }

    public function test_it_rejects_excessive_taxonomy_pages(): void
    {
        config()->set(
            'services.wordpress.base_url',
            'https://wordpress.test'
        );

        Http::preventStrayRequests();

        Http::fake([
            'https://wordpress.test/wp-json/wp/v2/ca_brand*' =>
                Http::response([], 200, [
                    'X-WP-TotalPages' => '21',
                ]),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertStatus(502)
            ->assertJsonPath(
                'message',
                'Invalid product filter data received.'
            );

        Http::assertSentCount(1);
    }

    public function test_it_handles_taxonomy_second_page_failure(): void
    {
        config()->set(
            'services.wordpress.base_url',
            'https://wordpress.test'
        );

        Http::preventStrayRequests();

        $brands = array_map(
            fn (int $id): array => [
                'id' => $id,
                'name' => "Brand {$id}",
                'slug' => "brand-{$id}",
            ],
            range(1, 100)
        );

        Http::fake([
            'https://wordpress.test/wp-json/wp/v2/ca_brand*' =>
                Http::sequence()
                    ->push($brands, 200, [
                        'X-WP-TotalPages' => '2',
                    ])
                    ->push(['message' => 'Server error'], 500),
        ]);

        $this->getJson('/api/v1/product-filters')
            ->assertStatus(502)
            ->assertJsonPath(
                'message',
                'Product filters are temporarily unavailable.'
            )
            ->assertJsonMissingPath('brands');

        Http::assertSentCount(2);
    }
}
