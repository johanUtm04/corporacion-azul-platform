
namespace App\Services;

<?php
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
        
// $response = Http::acceptJson()
// ->connectTimeout(3)
// ->timeout(20)
// ->withoutRedirecting();


            $username = (string) config('services.wordpress.basic_auth_username')
            
            $response->throw();
            
            return $response->json() ?? [];
            }
            }
        