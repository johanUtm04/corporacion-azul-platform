<?php

namespace App\Services\WordPress;

use UnexpectedValueException;

class ProductNormalizer
{
    public function normalize(array $product): array
    {
        $brand = null;
        if (
            ! isset($product['id'], $product['title']['rendered'], $product['slug']) ||
            ! is_int($product['id']) ||
            $product['id'] <= 0 ||
            ! is_string($product['title']['rendered']) ||
            ! is_string($product['slug'])
        ) {
            throw new UnexpectedValueException(
                'Invalid WordPress product data.'
            );
        }
        $categories = [];

        $termGroups = $product['_embedded']['wp:term'] ?? [];

        if (! is_array($termGroups) || ! array_is_list($termGroups)) {
            throw new UnexpectedValueException(
                'Invalid WordPress taxonomy structure.'
            );
        }

        foreach ($termGroups as $terms) {
            if (! is_array($terms) || ! array_is_list($terms)) {
                throw new UnexpectedValueException(
                    'Invalid WordPress taxonomy group.'
                );
            }

            foreach ($terms as $term) {
                if (
                    ! is_array($term) ||
                    ! isset($term['taxonomy'], $term['name']) ||
                    ! is_string($term['taxonomy']) ||
                    ! is_string($term['name'])
                ) {
                    throw new UnexpectedValueException(
                        'Invalid WordPress taxonomy term.'
                    );
                }

                if ($term['taxonomy'] === 'ca_brand') {
                    $brand = $this->decode($term['name']);
                }

                if ($term['taxonomy'] === 'ca_product_category') {
                    $categories[] = $this->decode($term['name']);
                }
            }
        }

        return [
            'id' => $product['id'],
            'name' => $this->decode($product['title']['rendered']),
            'slug' => $product['slug'],
            'brand' => $brand,
            'categories' => $categories,
            'image_url' => $this->resolveImageUrl($product),
        ];
    }

    /**
     * Resolve featured media proxy URL (served by Laravel to avoid WP Basic Auth on <img>).
     */
    private function resolveImageUrl(array $product): ?string
    {
        $mediaId = null;

        $embedded = $product['_embedded']['wp:featuredmedia'][0] ?? null;
        if (
            is_array($embedded) &&
            isset($embedded['id']) &&
            is_int($embedded['id']) &&
            $embedded['id'] > 0
        ) {
            $mediaId = $embedded['id'];
        } elseif (
            isset($product['featured_media']) &&
            is_int($product['featured_media']) &&
            $product['featured_media'] > 0
        ) {
            $mediaId = $product['featured_media'];
        }

        return $mediaId !== null ? url('/api/v1/media/'.$mediaId) : null;
    }

    private function decode(string $value): string
    {
        return html_entity_decode($value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
}
