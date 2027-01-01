<?php

use App\Models\Pengguna;

it('keeps the manual and its sources outside the public directory', function () {
    expect(public_path('docs/panduan_tokuup.pdf'))->not->toBeFile()
        ->and(public_path('docs/panduan_template.html'))->not->toBeFile()
        ->and(public_path('docs/screenshots'))->not->toBeDirectory();

    $this->get(route('admin.manual'))->assertRedirect(route('login'));
    $this->actingAs(Pengguna::factory()->create(['role' => 'user']))
        ->get(route('admin.manual'))->assertForbidden();
});

it('serves the manual inline only to staff without caching it', function (string $role) {
    $response = $this->actingAs(Pengguna::factory()->create(['role' => $role]))
        ->get(route('admin.manual'))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf')
        ->assertHeader('Content-Disposition', 'inline; filename="panduan_tokuup.pdf"');

    expect($response->headers->hasCacheControlDirective('private'))->toBeTrue()
        ->and($response->headers->hasCacheControlDirective('no-store'))->toBeTrue();
})->with(['admin', 'superadmin']);
