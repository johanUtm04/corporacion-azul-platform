<?php

use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\V1\MediaController;
use App\Http\Controllers\Api\V1\ProductController;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/ping', fn (): JsonResponse => response()->json([
        'status' => 'ok',
        'application' => config('app.name'),
    ]));

    Route::get('/products', [ProductController::class, 'index']);

    Route::get('/products/{id}', [ProductController::class, 'show'])
        ->whereNumber('id');

    Route::post('/contact', ContactController::class)
        ->middleware('throttle:public-submissions');

    Route::get('/product-filters', [ProductController::class, 'filters']);

    Route::get('/media/{id}', MediaController::class)
        ->whereNumber('id');
});
