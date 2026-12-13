<?php

namespace Tests\Feature;

use App\Models\HariModul;
use App\Models\LevelPembelajaran;
use App\Models\Modul;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use App\Models\TokuMascot;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TokuSenseiDialogTest extends TestCase
{
    use RefreshDatabase;

    private Pengguna $admin;
    private Pengguna $student;
    private Modul $module;
    private HariModul $day;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = Pengguna::factory()->create([
            'role' => 'admin',
            'admin_scope' => 'global',
        ]);

        $this->student = Pengguna::factory()->create([
            'role' => 'user',
        ]);

        $level = LevelPembelajaran::create([
            'level_name' => 'N4',
            'stage' => 1,
            'is_premium' => false,
        ]);

        $program = ProgramPembelajaran::create([
            'level_id' => $level->id,
            'title' => 'JLPT N4 Program',
            'slug' => 'jlpt-n4-toku-dialog',
            'description' => 'Test Program',
            'status' => 'published',
        ]);

        $this->module = Modul::create([
            'level_id' => $level->id,
            'program_pembelajaran_id' => $program->id,
            'title' => 'Minggu 1',
            'week_number' => 1,
            'status' => 'published',
        ]);

        $this->day = HariModul::create([
            'module_id' => $this->module->id,
            'day_number' => 1,
            'title' => 'Hari 1',
            'status' => 'published',
        ]);
    }

    public function test_admin_dapat_menyimpan_opening_dialog_multi_maskot_dan_siswa_mencatat_seen_idempoten(): void
    {
        $sensei = TokuMascot::create([
            'name' => 'Sensei Default',
            'character_key' => 'toku_sensei',
            'file_path' => 'mascots/sensei.webp',
            'is_default' => true,
            'is_active' => true,
        ]);

        $san = TokuMascot::create([
            'name' => 'Toku-san Default',
            'character_key' => 'toku_san',
            'file_path' => 'mascots/san.webp',
            'is_default' => true,
            'is_active' => true,
        ]);

        $res = $this->actingAs($this->admin)->putJson("/admin/modules/{$this->module->id}/opening-dialog", [
            'opening_dialog' => [
                'title' => 'Pembuka Minggu 1',
                'lines' => [
                    [
                        'speaker' => 'toku_sensei',
                        'text' => 'Selamat datang di Minggu 1!',
                        'characters' => [
                            ['mascot_id' => $sensei->id, 'role' => 'toku_sensei', 'x' => 150, 'y' => -10, 'scale' => 1.1, 'flip' => false, 'z_index' => 2],
                            ['mascot_id' => $san->id, 'role' => 'toku_san', 'x' => 76.5, 'y' => 100, 'scale' => 0.9, 'flip' => true, 'z_index' => 3],
                        ],
                    ],
                ],
            ],
        ]);

        $res->assertOk();
        $saved = $res->json('opening_dialog');
        $this->assertSame('Pembuka Minggu 1', $saved['title']);
        $this->assertSame(100, $saved['lines'][0]['characters'][0]['x']); // clamped max 100
        $this->assertSame(0, $saved['lines'][0]['characters'][0]['y']);   // clamped min 0
        $this->assertSame('/storage/mascots/sensei.webp', $saved['lines'][0]['characters'][0]['mascot_url']);

        // Siswa menandai pembuka minggu telah dilihat (idempoten)
        $seen1 = $this->actingAs($this->student)->postJson("/user/modules/{$this->module->id}/opening-dialog-seen");
        $seen1->assertOk();
        $seen2 = $this->actingAs($this->student)->postJson("/user/modules/{$this->module->id}/opening-dialog-seen");
        $seen2->assertOk();

        $this->assertDatabaseCount('user_module_dialog_views', 1);
        $this->assertDatabaseHas('user_module_dialog_views', [
            'user_id' => $this->student->id,
            'module_id' => $this->module->id,
        ]);

        // Kosongkan opening_dialog
        $clear = $this->actingAs($this->admin)->putJson("/admin/modules/{$this->module->id}/opening-dialog", [
            'opening_dialog' => ['title' => '', 'lines' => []],
        ]);
        $clear->assertOk();
        $this->assertNull($this->module->fresh()->opening_dialog);
    }

    public function test_grammar_lesson_explanation_dialog_terhidrasi_dan_aman_saat_maskot_dihapus(): void
    {
        $defaultSensei = TokuMascot::create([
            'name' => 'Sensei Fallback',
            'character_key' => 'toku_sensei',
            'file_path' => 'mascots/sensei-default.png',
            'is_default' => true,
            'is_active' => true,
        ]);

        $customSensei = TokuMascot::create([
            'name' => 'Sensei Spesial',
            'character_key' => 'toku_sensei',
            'file_path' => 'mascots/sensei-special.gif',
            'is_default' => false,
            'is_active' => true,
        ]);

        $payload = [
            'passing_score' => 70,
            'lesson' => [
                'level' => 'JLPT N4',
                'pattern' => '〜なければならない',
                'title' => 'Harus melakukan sesuatu',
                'meaning' => 'Harus',
                'formula' => 'V-ない - い + ければならない',
                'explanation' => 'Digunakan untuk kewajiban.',
                'examples' => [
                    ['japanese' => '行かなければならない', 'reading' => 'いかなければならない', 'translation' => 'Harus pergi'],
                ],
                'explanation_dialog' => [
                    'title' => 'Pola Kalimat — 〜なければならない',
                    'lines' => [
                        [
                            'speaker' => 'toku_sensei',
                            'text' => 'Hari ini kita belajar pola 〜なければならない.',
                            'board' => "POLA KALIMAT\n[coret]✗ 行くなければならない[/coret]\n[hijau]行かなければならない[/hijau]",
                            'characters' => [
                                ['mascot_id' => $customSensei->id, 'role' => 'toku_sensei', 'x' => 25, 'y' => 100, 'scale' => 1.0, 'flip' => false, 'z_index' => 2],
                            ],
                        ],
                    ],
                ],
            ],
            'stages' => [
                [
                    'id' => 'transformation',
                    'questions' => [[
                        'type' => 'transformation',
                        'prompt' => 'Ubah bentuknya',
                        'japanese' => '行く',
                        'choices' => ['行かなければならない', '行くなければならない'],
                        'correctAnswer' => '行かなければならない',
                        'explanation' => 'Lewat bentuk nai.',
                    ]],
                ],
                [
                    'id' => 'sentence_builder',
                    'questions' => [[
                        'type' => 'sentence_builder',
                        'prompt' => 'Susun kalimat',
                        'tokens' => [
                            ['id' => 't1', 'text' => '病院へ'],
                            ['id' => 't2', 'text' => '行かなければならない'],
                        ],
                        'correctOrder' => ['t1', 't2'],
                        'explanation' => 'Urutan benar.',
                    ]],
                ],
                [
                    'id' => 'context_choice',
                    'questions' => [[
                        'type' => 'context_choice',
                        'prompt' => 'Pilih jawaban tepat',
                        'choices' => ['行かなければならない', '行かない'],
                        'correctAnswer' => '行かなければならない',
                        'explanation' => 'Menyatakan keharusan.',
                    ]],
                ],
            ],
        ];

        $createRes = $this->actingAs($this->admin)->postJson("/admin/module-days/{$this->day->id}/grammar-quizzes", $payload);
        $createRes->assertCreated();

        $quizId = $createRes->json('lesson.id');
        $this->assertSame('/storage/mascots/sensei-special.gif', $createRes->json('lesson.explanation_dialog.lines.0.characters.0.mascot_url'));

        // Publish lesson agar dapat diakses siswa
        $this->actingAs($this->admin)
            ->patchJson("/admin/grammar-quizzes/{$quizId}/status", ['status' => 'published'])
            ->assertOk();

        // Hapus maskot custom -> siswa tetap aman mendapat fallback ke default pose
        $customSensei->delete();

        $studentRes = $this->actingAs($this->student)->getJson("/user/grammar-quizzes/{$quizId}");
        $studentRes->assertOk();
        $this->assertSame(
            $defaultSensei->url,
            $studentRes->json('lesson.explanation_dialog.lines.0.characters.0.mascot_url')
        );
    }

    public function test_admin_dapat_menyimpan_pembuka_kelas_dengan_feature_cards_dan_siswa_mencatat_seen_idempoten(): void
    {
        $sensei = TokuMascot::create([
            'name' => 'Sensei Kelas',
            'character_key' => 'toku_sensei',
            'file_path' => 'mascots/sensei-kelas.webp',
            'is_default' => true,
            'is_active' => true,
        ]);

        $program = $this->module->programPembelajaran;

        $res = $this->actingAs($this->admin)->putJson("/admin/programs/{$program->id}/opening-dialog", [
            'opening_dialog' => [
                'title' => 'Pembuka Kelas JLPT N4',
                'feature_cards' => [
                    ['key' => 'kanji', 'icon' => '漢', 'title' => 'Kanji · Moji-Goi', 'subtitle' => 'Kanji + kata turunan', 'color' => '#7C3AED'],
                    ['key' => 'grammar', 'icon' => '文', 'title' => 'Grammar', 'subtitle' => 'Pola kalimat baru', 'color' => '#0284C7'],
                ],
                'lines' => [
                    [
                        'speaker' => 'toku_sensei',
                        'text' => 'Setiap hari kita mulai dari Kanji dulu ya!',
                        'highlight_key' => 'kanji',
                        'characters' => [
                            ['mascot_id' => $sensei->id, 'role' => 'toku_sensei', 'x' => 82, 'y' => 100, 'scale' => 1.0, 'flip' => false, 'z_index' => 3],
                        ],
                    ],
                ],
            ],
        ]);

        $res->assertOk();
        $saved = $res->json('opening_dialog');
        $this->assertSame('Pembuka Kelas JLPT N4', $saved['title']);
        $this->assertCount(2, $saved['feature_cards']);
        $this->assertSame('kanji', $saved['lines'][0]['highlight_key']);
        $this->assertSame('/storage/mascots/sensei-kelas.webp', $saved['lines'][0]['characters'][0]['mascot_url']);

        // Siswa menandai pembuka kelas telah dilihat (idempoten)
        $this->actingAs($this->student)->postJson("/user/programs/{$program->id}/opening-dialog-seen")->assertOk();
        $this->actingAs($this->student)->postJson("/user/programs/{$program->id}/opening-dialog-seen")->assertOk();

        $this->assertDatabaseCount('user_program_dialog_views', 1);
        $this->assertDatabaseHas('user_program_dialog_views', [
            'user_id' => $this->student->id,
            'program_pembelajaran_id' => $program->id,
        ]);

        // Kosongkan opening_dialog kelas
        $clear = $this->actingAs($this->admin)->putJson("/admin/programs/{$program->id}/opening-dialog", [
            'opening_dialog' => ['title' => '', 'feature_cards' => [], 'lines' => []],
        ]);
        $clear->assertOk();
        $this->assertNull($program->fresh()->opening_dialog);
    }
}
