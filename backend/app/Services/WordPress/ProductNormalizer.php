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
        ];
    }

    private function decode(string $value): string
    {
        return html_entity_decode($value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
}
