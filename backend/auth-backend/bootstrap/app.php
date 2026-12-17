<?php

use App\Http\Middleware\AttachCookieToken;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Prevent Laravel from encrypting the auth_token cookie
        $middleware->encryptCookies(except: [
            'auth_token',
        ]);

        // Attach the cookie token before auth:sanctum runs
        $middleware->api(prepend: [
            AttachCookieToken::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();