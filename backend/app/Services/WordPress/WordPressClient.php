<?php

namespace App\Services\WordPress;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use InvalidArgumentException;
use RuntimeException;
use UnexpectedValueException;

class WordPressClient
{
    /**
     * Build a WordPress HTTP request with shared timeouts and optional Basic Auth.
     */
    private function baseHttp(): PendingRequest
    {
        $request = Http::connectTimeout(3)
            ->timeout(10);

        $username = (string) config('services.wordpress.basic_auth_username');
        $password = (string) config('services.wordpress.basic_auth_password');

        if ($username !== '' || $password !== '') {
            if ($username === '' || $password === '') {
                throw new RuntimeException(
                    'WordPress Basic Auth configuration is incomplete.'
                );
            }

            $request->withBasicAuth($username, $password);
            $request->withoutRedirecting();
        }

        return $request;
    }

    /**
     * Build a WordPress JSON HTTP request with optional Basic Auth.
     */
    private function http(): PendingRequest
    {
        return $this->baseHttp()->acceptJson();
    }

    /**
     * Retrieve a single media attachment record from WordPress REST API.
     */
    public function getMediaAttachment(int $mediaId): array
    {
        $baseUrl = $this->getBaseUrl();

        $response = $this->http()
            ->get("{$baseUrl}/wp-json/wp/v2/media/{$mediaId}")
            ->throw();

        $media = $response->json();

        if (! is_array($media) || array_is_list($media)) {
            throw new UnexpectedValueException(
                'Invalid WordPress media response.'
            );
        }

        return $media;
    }

    /**
     * Download binary media from the configured WordPress host with server-side auth.
     */
    public function downloadMediaBinary(string $sourceUrl): string
    {
        $baseHost = parse_url($this->getBaseUrl(), PHP_URL_HOST);
        $sourceHost = parse_url($sourceUrl, PHP_URL_HOST);

        if (! is_string($baseHost) || $sourceHost !== $baseHost) {
            throw new InvalidArgumentException(
                'Media source host does not match configured WordPress host.'
            );
        }

        $response = $this->baseHttp()
            ->timeout(15)
            ->withHeaders([
                'Accept' => 'image/webp,image/png,image/jpeg,image/gif;q=0.9,*/*;q=0.1',
            ])
            ->get($sourceUrl)
            ->throw();

        return $response->body();
    }

    /**
     * Retrieve a single product from WordPress.
     */
    public function getProduct(int $id): array
    {
        $baseUrl = $this->getBaseUrl();
        $response = $this->http()
            ->get(
                "{$baseUrl}/wp-json/wp/v2/ca_product/{$id}",
                ['_embed' => '1']
            )
            ->throw();

        $product = $response->json();

        if (! is_array($product) || array_is_list($product)) {
            throw new UnexpectedValueException(
                'Invalid WordPress product response.'
            );
        }

        return $product;
    }

    /**
     * Retrieve the first 10 products from WordPress.
     */
    public function getProducts(): array
    {
        $baseUrl = $this->getBaseUrl();

        $response = $this->http()
            ->get(
                "{$baseUrl}/wp-json/wp/v2/ca_product",
                [
                    '_embed' => '1',
                    'page' => 1,
                    'per_page' => 10,
                ]
            )
            ->throw();

        $products = $response->json();

        if (! is_array($products) || ! array_is_list($products)) {
            throw new UnexpectedValueException(
                'Invalid WordPress product collection.'
            );
        }

        foreach ($products as $product) {
            if (! is_array($product) || array_is_list($product)) {
                throw new UnexpectedValueException(
                    'Invalid WordPress product collection entry.'
                );
            }
        }

        return $products;
    }

    /**
     * Retrieve paginated products with optional filters.
     */
    public function getPaginatedProducts(
        int $page = 1,
        int $perPage = 10,
        array $filters = []
    ): array {
        if ($page < 1 || $perPage < 1 || $perPage > 100) {
            throw new InvalidArgumentException(
                'Invalid pagination parameters.'
            );
        }

        $baseUrl = $this->getBaseUrl();

        $query = [
            '_embed' => '1',
            'page' => $page,
            'per_page' => $perPage,
        ];

        // Filter by brand.
        if (isset($filters['brand'])) {
            $query['ca_brand'] = (int) $filters['brand'];
        }

        // Filter by product category.
        if (isset($filters['category'])) {
            $query['ca_product_category'] = (int) $filters['category'];
        }

        // Search products by keyword.
        if (isset($filters['search'])) {
            $search = trim((string) $filters['search']);

            if ($search !== '') {
                $query['search'] = $search;
            }
        }

        $response = $this->http()
            ->get(
                "{$baseUrl}/wp-json/wp/v2/ca_product",
                $query
            )
            ->throw();

        $products = $response->json();

        if (! is_array($products) || ! array_is_list($products)) {
            throw new UnexpectedValueException(
                'Invalid WordPress product collection.'
            );
        }

        foreach ($products as $product) {
            if (! is_array($product) || array_is_list($product)) {
                throw new UnexpectedValueException(
                    'Invalid WordPress product collection entry.'
                );
            }
        }

        $total = $response->header('X-WP-Total');
        $totalPages = $response->header('X-WP-TotalPages');

        if (
            ! ctype_digit((string) $total) ||
            ! ctype_digit((string) $totalPages)
        ) {
            throw new UnexpectedValueException(
                'Invalid WordPress pagination headers.'
            );
        }

        return [
            'products' => $products,
            'pagination' => [
                'page' => $page,
                'per_page' => $perPage,
                'total' => (int) $total,
                'total_pages' => (int) $totalPages,
            ],
        ];
    }

    /**
     * Retrieve the configured WordPress base URL.
     */
    private function getBaseUrl(): string
    {
        $baseUrl = rtrim(
            (string) config('services.wordpress.base_url'),
            '/'
        );

        if ($baseUrl === '') {
            throw new RuntimeException(
                'WordPress base URL is not configured.'
            );
        }

        return $baseUrl;
    }

    /**
     * Retrieve product filter options from WordPress.
     */
    public function getProductFilters(): array
    {
        $baseUrl = $this->getBaseUrl();

        $taxonomies = [
            'brands' => 'ca_brand',
            'categories' => 'ca_product_category',
        ];

        $filters = [];

        foreach ($taxonomies as $key => $taxonomy) {
            $terms = $this->getTaxonomyTerms($baseUrl, $taxonomy);

            $filters[$key] = array_map(
                function (mixed $term) use ($key): array {
                    if (
                        ! is_array($term) ||
                        ! isset($term['id'], $term['name'], $term['slug']) ||
                        ! is_int($term['id']) ||
                        $term['id'] <= 0 ||
                        ! is_string($term['name']) ||
                        ! is_string($term['slug'])
                    ) {
                        throw new UnexpectedValueException(
                            'Invalid WordPress taxonomy term.'
                        );
                    }

                    $option = [
                        'id' => $term['id'],
                        'name' => html_entity_decode($term['name'], ENT_QUOTES | ENT_HTML5, 'UTF-8'),
                        'slug' => $term['slug'],
                    ];

                    if ($key === 'brands') {
                        $logoId = $term['meta']['ca_brand_logo_id'] ?? null;

                        if (is_int($logoId) && $logoId > 0) {
                            $option['logo_url'] = url('/api/v1/media/'.$logoId);
                        } elseif (
                            is_string($logoId) &&
                            ctype_digit($logoId) &&
                            (int) $logoId > 0
                        ) {
                            $option['logo_url'] = url('/api/v1/media/'.((int) $logoId));
                        } else {
                            $logoUrl = $term['logo_url'] ?? null;

                            if (
                                $logoUrl !== null &&
                                (
                                    ! is_string($logoUrl) ||
                                    ! filter_var($logoUrl, FILTER_VALIDATE_URL)
                                )
                            ) {
                                throw new UnexpectedValueException(
                                    'Invalid WordPress brand logo URL.'
                                );
                            }

                            $option['logo_url'] = $logoUrl;
                        }
                    }

                    return $option;
                },
                $terms
            );
        }

        return $filters;
    }

    /**
     * Retrieve all pages of a WordPress taxonomy.
     */
    private function getTaxonomyTerms(
        string $baseUrl,
        string $taxonomy
    ): array {
        $terms = [];
        $page = 1;
        $totalPages = 1;

        do {
            $response = $this->http()
                ->get(
                    "{$baseUrl}/wp-json/wp/v2/{$taxonomy}",
                    [
                        'per_page' => 100,
                        'page' => $page,
                        'hide_empty' => 1,
                    ]
                )
                ->throw();

            $pageTerms = $response->json();

            if (! is_array($pageTerms) || ! array_is_list($pageTerms)) {
                throw new UnexpectedValueException(
                    'Invalid WordPress taxonomy response.'
                );
            }

            $header = $response->header('X-WP-TotalPages');

            if (
                ! ctype_digit((string) $header) ||
                (int) $header > 20
            ) {
                throw new UnexpectedValueException(
                    'Invalid WordPress taxonomy pagination headers.'
                );
            }

            $reportedPages = (int) $header;

            if ($page === 1) {
                $totalPages = $reportedPages;
            } elseif ($reportedPages !== $totalPages) {
                throw new UnexpectedValueException(
                    'Inconsistent WordPress taxonomy pagination.'
                );
            }

            if ($totalPages === 0 && $pageTerms !== []) {
                throw new UnexpectedValueException(
                    'Inconsistent WordPress taxonomy pagination.'
                );
            }

            $terms = array_merge($terms, $pageTerms);

            $page++;

        } while ($page <= $totalPages);

        return $terms;
    }
}
