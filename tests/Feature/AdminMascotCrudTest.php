<?php

namespace Tests\Feature;

use App\Models\Pengguna;
use App\Models\TokuMascot;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminMascotCrudTest extends TestCase
{
    use RefreshDatabase;

    private Pengguna $admin;
    private Pengguna $superadmin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = Pengguna::factory()->create([
            'role' => 'admin',
            'admin_scope' => 'global',
        ]);

        $this->superadmin = Pengguna::factory()->create([
            'role' => 'superadmin',
        ]);
    }

    public function test_superadmin_dapat_unggah_filter_update_dan_hapus_maskot(): void
    {
        Storage::fake('public');

        $file = UploadedFile::fake()->image('sensei-teaching.png', 200, 200);
        $createRes = $this->actingAs($this->superadmin)->postJson('/superadmin/mascots', [
            'file' => $file,
            'name' => 'Toku-Sensei Mengajar',
            'character_key' => 'toku_sensei',
            'category' => 'mengajar',
            'is_default' => true,
        ]);

        $createRes->assertCreated();
        $mascotId = $createRes->json('mascots.0.id');
        $this->assertNotNull($mascotId);

        $mascot = TokuMascot::findOrFail($mascotId);
        $this->assertTrue($mascot->is_default);
        Storage::disk('public')->assertExists($mascot->file_path);

        // Upload kedua dengan is_default = true harus menggantikan default sebelumnya
        $file2 = UploadedFile::fake()->image('sensei-point.gif', 200, 200);
        $createRes2 = $this->actingAs($this->superadmin)->postJson('/superadmin/mascots', [
            'file' => $file2,
            'name' => 'Toku-Sensei Menunjuk',
            'character_key' => 'toku_sensei',
            'is_default' => true,
        ]);
        $createRes2->assertCreated();
        $this->assertFalse($mascot->fresh()->is_default);

        // Filter library JSON tetap dapat diakses admin untuk editor dialog
        $libRes = $this->actingAs($this->admin)->getJson('/admin/mascots/library?character_key=toku_sensei&search=Menunjuk');
        $libRes->assertOk();
        $this->assertCount(1, $libRes->json('mascots.data'));
        $this->assertSame('Toku-Sensei Menunjuk', $libRes->json('mascots.data.0.name'));

        // Update nama
        $updateRes = $this->actingAs($this->superadmin)->postJson("/superadmin/mascots/{$mascotId}", [
            'name' => 'Toku-Sensei Papan Tulis',
            'character_key' => 'toku_sensei',
            'category' => 'mengajar',
            'is_default' => false,
            'is_active' => true,
        ]);
        $updateRes->assertOk();
        $this->assertSame('Toku-Sensei Papan Tulis', $mascot->fresh()->name);

        // Hapus maskot & file storage
        $oldPath = $mascot->file_path;
        $deleteRes = $this->actingAs($this->superadmin)->deleteJson("/superadmin/mascots/{$mascotId}");
        $deleteRes->assertOk();
        $this->assertDatabaseMissing('toku_mascots', ['id' => $mascotId]);
        Storage::disk('public')->assertMissing($oldPath);
    }

    public function test_upload_maskot_menolak_format_file_tidak_valid(): void
    {
        Storage::fake('public');

        $invalidFile = UploadedFile::fake()->create('script.php', 10, 'application/x-php');
        $response = $this->actingAs($this->superadmin)->postJson('/superadmin/mascots', [
            'file' => $invalidFile,
            'character_key' => 'toku_san',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['file']);
    }

    public function test_admin_biasa_ditolak_mengakses_crud_pustaka_maskot_superadmin(): void
    {
        $this->actingAs($this->admin)->get('/superadmin/mascots')->assertForbidden();
        $this->actingAs($this->admin)->postJson('/superadmin/mascots', [
            'character_key' => 'toku_san',
        ])->assertForbidden();
    }
}
