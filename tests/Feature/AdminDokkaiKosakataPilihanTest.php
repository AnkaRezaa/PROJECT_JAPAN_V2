<?php

namespace Tests\Feature;

use App\Models\DokkaiVocabulary;
use App\Models\HariModul;
use App\Models\Kuis;
use App\Models\LevelPembelajaran;
use App\Models\Modul;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDokkaiKosakataPilihanTest extends TestCase
{
    use RefreshDatabase;

    private Pengguna $admin;
    private Pengguna $student;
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
            'level_name' => 'N3',
            'stage' => 1,
            'is_premium' => false,
        ]);

        $program = ProgramPembelajaran::create([
            'level_id' => $level->id,
            'title' => 'JLPT N3 Program',
            'slug' => 'jlpt-n3-dokkai-test',
            'description' => 'Test Program',
            'status' => 'published',
        ]);

        $module = Modul::create([
            'level_id' => $level->id,
            'program_pembelajaran_id' => $program->id,
            'title' => 'Minggu 1',
            'week_number' => 1,
            'status' => 'published',
        ]);

        $this->day = HariModul::create([
            'module_id' => $module->id,
            'day_number' => 1,
            'title' => 'Hari 1',
            'status' => 'published',
        ]);
    }

    private function basePayload(array $vocabularies = [], string $title = 'Wacana Uji Kosakata'): array
    {
        return [
            'passing_score' => 70,
            'time_limit' => 300,
            'passage' => [
                'title' => $title,
                'theme_category' => 'Budaya & Tradisi',
                'jlpt_level' => 'N3',
                'estimated_reading_time' => 5,
                'xp_reward' => 80,
            ],
            'paragraphs' => [
                [
                    'paragraph_number' => 1,
                    'label' => 'Paragraf 1',
                    'content_raw' => '日本の桜はとても美しいです。春になると多くの人が花見を楽しみます。',
                ],
            ],
            'vocabularies' => $vocabularies,
            'questions' => [
                [
                    'question_number' => 1,
                    'question_text' => '春に何が咲きますか。',
                    'evidence_paragraph_number' => 1,
                    'options' => [
                        ['option_label' => 'A', 'option_text' => '桜', 'is_correct' => true],
                        ['option_label' => 'B', 'option_text' => '梅', 'is_correct' => false],
                    ],
                ],
            ],
        ];
    }

    public function test_admin_dapat_menyimpan_wacana_dokkai_dengan_kosakata_pilihan_kosong(): void
    {
        $response = $this->actingAs($this->admin)
            ->postJson("/admin/module-days/{$this->day->id}/dokkai-quizzes", $this->basePayload([]));

        $response->assertCreated();
        $quizId = $response->json('lesson.quiz.id');
        $this->assertNotNull($quizId);
        $this->assertDatabaseCount('dokkai_vocabularies', 0);

        $studentPayload = $this->actingAs($this->student)
            ->getJson("/user/dokkai-quizzes/{$quizId}");

        $studentPayload->assertOk();
        $this->assertSame([], $studentPayload->json('vocabularies'));
    }

    public function test_admin_dapat_menyimpan_dan_memperbarui_kosakata_pilihan_tiga_field(): void
    {
        $createRes = $this->actingAs($this->admin)
            ->postJson("/admin/module-days/{$this->day->id}/dokkai-quizzes", $this->basePayload([
                ['word' => '桜', 'furigana' => 'さくら', 'meaning' => 'Bunga sakura'],
                ['word' => '花見', 'furigana' => 'はなみ', 'meaning' => 'Menikmati bunga sakura'],
            ]));

        $createRes->assertCreated();
        $quizId = $createRes->json('lesson.quiz.id');
        $createdVocabs = $createRes->json('lesson.vocabularies');
        $this->assertCount(2, $createdVocabs);

        $updateRes = $this->actingAs($this->admin)
            ->putJson("/admin/dokkai-quizzes/{$quizId}", $this->basePayload([
                ['id' => $createdVocabs[0]['id'], 'word' => '桜', 'furigana' => 'さくら', 'meaning' => 'Bunga sakura (revisi)'],
                ['word' => '楽しむ', 'furigana' => 'たのしむ', 'meaning' => 'Menikmati'],
            ]));

        $updateRes->assertOk();
        $this->assertDatabaseCount('dokkai_vocabularies', 2);
        $this->assertDatabaseHas('dokkai_vocabularies', [
            'word' => '桜',
            'furigana' => 'さくら',
            'meaning' => 'Bunga sakura (revisi)',
        ]);
        $this->assertDatabaseMissing('dokkai_vocabularies', ['word' => '花見']);

        $studentPayload = $this->actingAs($this->student)
            ->getJson("/user/dokkai-quizzes/{$quizId}");

        $studentPayload->assertOk();
        $vocabs = $studentPayload->json('vocabularies');
        $this->assertCount(2, $vocabs);
        $this->assertSame('Bunga sakura (revisi)', $vocabs[0]['meaning']);
        $this->assertSame('さくら', $vocabs[0]['furigana']);
    }

    public function test_admin_dapat_mengosongkan_kembali_kosakata_pilihan_wacana_eksisting(): void
    {
        $createRes = $this->actingAs($this->admin)
            ->postJson("/admin/module-days/{$this->day->id}/dokkai-quizzes", $this->basePayload([
                ['word' => '桜', 'furigana' => 'さくら', 'meaning' => 'Bunga sakura'],
            ]));

        $createRes->assertCreated();
        $quizId = $createRes->json('lesson.quiz.id');
        $this->assertDatabaseCount('dokkai_vocabularies', 1);

        $updateRes = $this->actingAs($this->admin)
            ->putJson("/admin/dokkai-quizzes/{$quizId}", $this->basePayload([]));

        $updateRes->assertOk();
        $this->assertDatabaseCount('dokkai_vocabularies', 0);
        $this->assertSame([], $updateRes->json('lesson.vocabularies'));
    }

    public function test_validasi_menolak_kosakata_pilihan_dengan_field_wajib_kosong_atau_spasi(): void
    {
        $response = $this->actingAs($this->admin)
            ->postJson("/admin/module-days/{$this->day->id}/dokkai-quizzes", $this->basePayload([
                ['word' => '桜', 'furigana' => '   ', 'meaning' => 'Bunga sakura'],
            ]));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['vocabularies.0.furigana']);
    }

    public function test_validasi_menolak_kata_duplikat_dalam_satu_wacana(): void
    {
        $response = $this->actingAs($this->admin)
            ->postJson("/admin/module-days/{$this->day->id}/dokkai-quizzes", $this->basePayload([
                ['word' => '桜', 'furigana' => 'さくら', 'meaning' => 'Bunga sakura'],
                ['word' => ' 桜 ', 'furigana' => 'さくら', 'meaning' => 'Makna kedua'],
            ]));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['vocabularies.1.word']);
    }

    public function test_update_kosakata_tidak_dapat_menimpa_kosakata_milik_wacana_lain(): void
    {
        $resA = $this->actingAs($this->admin)
            ->postJson("/admin/module-days/{$this->day->id}/dokkai-quizzes", $this->basePayload([
                ['word' => '桜', 'furigana' => 'さくら', 'meaning' => 'Sakura milik A'],
            ], 'Wacana A'));
        $resA->assertCreated();
        $vocabAId = $resA->json('lesson.vocabularies.0.id');

        $resB = $this->actingAs($this->admin)
            ->postJson("/admin/module-days/{$this->day->id}/dokkai-quizzes", $this->basePayload([], 'Wacana B'));
        $resB->assertCreated();
        $quizBId = $resB->json('lesson.quiz.id');

        $updateB = $this->actingAs($this->admin)
            ->putJson("/admin/dokkai-quizzes/{$quizBId}", $this->basePayload([
                ['id' => $vocabAId, 'word' => '春', 'furigana' => 'はる', 'meaning' => 'Musim semi milik B'],
            ], 'Wacana B'));

        $updateB->assertOk();

        $vocabA = DokkaiVocabulary::find($vocabAId);
        $this->assertNotNull($vocabA);
        $this->assertSame('桜', $vocabA->word);
        $this->assertSame('Sakura milik A', $vocabA->meaning);

        $quizB = Kuis::with('dokkaiPassage.vocabularies')->findOrFail($quizBId);
        $this->assertCount(1, $quizB->dokkaiPassage->vocabularies);
        $this->assertNotSame($vocabAId, $quizB->dokkaiPassage->vocabularies->first()->id);
        $this->assertSame('春', $quizB->dokkaiPassage->vocabularies->first()->word);
    }
}
