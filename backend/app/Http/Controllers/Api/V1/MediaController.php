<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\WordPress\WordPressClient;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\Response;
use UnexpectedValueException;

class MediaController extends Controller
{
    private const CACHE_TTL_SECONDS = 86400; // 24 hours

    private const MAX_BYTES = 8388608; // 8 MB guard

    private const ALLOWED_MIME_TYPES = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
    ];

    /**
     * Proxy a whitelisted WordPress media image through Laravel (server-side Basic Auth + file cache).
     */
    public function __invoke(WordPressClient $client, int $id): Response
    {
        if ($id < 1 || $id > 99999999) {
            return response()->json(['message' => 'Media not found.'], 404);
        }

        $cacheKey = 'ca_wp_media_v1_'.$id;
        $cached = Cache::get($cacheKey);

        if (
            is_array($cached) &&
            isset($cached['body'], $cached['mime']) &&
            is_string($cached['body']) &&
            is_string($cached['mime'])
        ) {
            return $this->imageResponse(base64_decode($cached['body'], true) ?: '', $cached['mime']);
        }

        try {
            $meta = $client->getMediaAttachment($id);
        } catch (ConnectionException) {
            return $this->unavailable(503);
        } catch (RequestException $exception) {
            if ($exception->response->status() === 404) {
                return response()->json(['message' => 'Media not found.'], 404);
            }

            report($exception);

            return $this->unavailable(502);
        } catch (UnexpectedValueException $exception) {
            report($exception);

            return $this->unavailable(502);
        }

        $mime = $meta['mime_type'] ?? null;
        $sourceUrl = $meta['source_url'] ?? null;

        if (
            ! is_string($mime) ||
            ! in_array($mime, self::ALLOWED_MIME_TYPES, true) ||
            ! is_string($sourceUrl) ||
            ! filter_var($sourceUrl, FILTER_VALIDATE_URL)
        ) {
            return response()->json(['message' => 'Media type not supported.'], 404);
        }

        try {
            $binary = $client->downloadMediaBinary($sourceUrl);
        } catch (InvalidArgumentException $exception) {
            report($exception);

            return response()->json(['message' => 'Media not found.'], 404);
        } catch (ConnectionException) {
            return $this->unavailable(503);
        } catch (RequestException $exception) {
            report($exception);

            return $this->unavailable(502);
        }

        $length = strlen($binary);

        if ($length === 0 || $length > self::MAX_BYTES) {
            return $this->unavailable(502);
        }

        // Only cache successful validated image payloads.
        Cache::put($cacheKey, [
            'body' => base64_encode($binary),
            'mime' => $mime,
        ], self::CACHE_TTL_SECONDS);

        return $this->imageResponse($binary, $mime);
    }

    private function imageResponse(string $binary, string $mime): Response
    {
        return response($binary, 200, [
            'Content-Type' => $mime,
            'Cache-Control' => 'public, max-age='.self::CACHE_TTL_SECONDS,
            'Content-Security-Policy' => "default-src 'none'",
        ]);
    }

    private function unavailable(int $status): Response
    {
        return response()->json([
            'message' => 'Media is temporarily unavailable.',
        ], $status, [
            'Cache-Control' => 'no-store',
            'Retry-After' => '30',
        ]);
    }
}
