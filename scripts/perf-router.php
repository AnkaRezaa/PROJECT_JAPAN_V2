<?php

// Local performance tests only. Never expose this router via a public listener.
if (PHP_SAPI !== 'cli-server' || $_SERVER['REMOTE_ADDR'] !== '127.0.0.1' || getenv('APP_ENV') !== 'testing') {
    http_response_code(403);
    exit;
}

$root = dirname(__DIR__);
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($path !== '/' && is_file($root.'/public'.$path)) {
    return false;
}
define('LARAVEL_START', microtime(true));
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
$kernel->bootstrap();
if (! $app->environment('testing') || config('database.default') !== 'mysql'
    || $app['db']->connection()->getDatabaseName() !== 'Project_japan_test') {
    throw new RuntimeException('Requires an isolated test database.');
}
app(Illuminate\Foundation\Vite::class)->useHotFile($root.'/storage/framework/perf-no-hot');
$count = 0;
$ms = 0;
Illuminate\Support\Facades\DB::listen(function ($query) use (&$count, &$ms) {
    $count++;
    $ms += $query->time;
});
$request = Illuminate\Http\Request::capture();
$response = $kernel->handle($request);
$response->headers->set('Server-Timing', sprintf('db;dur=%.1f, queries;desc="%d", laravel;dur=%.1f', $ms, $count, 1000 * (microtime(true) - LARAVEL_START)));
$response->send();
$kernel->terminate($request, $response);
