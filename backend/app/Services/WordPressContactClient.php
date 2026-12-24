<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class WordPressContactClient
{
    public function submit(array $data): array
    {
        $url = config('services.wordpress_contact.url');
        $token = config('services.wordpress_contact.token');

        if (empty($url) || empty($token)) {
            throw new RuntimeException(
                'WordPress Contact Bridge is not configured.'
            );
        }

        $username = (string) config('services.wordpress.basic_auth_username');
        $password = (string) config('services.wordpress.basic_auth_password');

        $request = Http::acceptJson()
            ->connectTimeout(3)
            ->timeout(20)
            ->withoutRedirecting();

        if ($username !== '' || $password !== '') {
            if ($username === '' || $password === '') {
                throw new RuntimeException(
                    'WordPress Basic Auth configuration is incomplete.'
                );
            }

            $request->withBasicAuth($username, $password)
                ->withHeaders([
                    'X-CAZ-Token' => $token,
                ]);
        } else {
            $request->withToken($token);
        }

        $response = $request->post($url, $data);

        $response->throw();

        $result = $response->json();

        if (! is_array($result) || array_is_list($result)) {
            return [];
        }

        return $result;
    }
}
