<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\HariModul;
use App\Models\SetFlashcard;
use App\Services\AksesFlashcardPenggunaService;
use App\Services\MojiGoiSessionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class MojiGoiController extends Controller
{
    public function show(
        Request $request,
        HariModul $moduleDay,
        string $focus,
        AksesFlashcardPenggunaService $aksesFlashcard,
        MojiGoiSessionService $mojiGoiSession
    ) {
        abort_unless(in_array($focus, ['kanji', 'kotoba'], true), 404);
        abort_unless($moduleDay->status === 'published', 404);

        $user = Auth::user();
        $moduleDay->loadMissing(['module.programPembelajaran', 'checkpointQuiz.questions']);

        $sets = SetFlashcard::query()
            ->with(['flashcards.vocabulary'])
            ->where('module_day_id', $moduleDay->id)
            ->where('status', 'published')
            ->orderBy('id')
            ->get();

        if ($sets->isNotEmpty()) {
            $aksesFlashcard->abortJikaTerkunci($user, $sets->first());
        }

        $allCards = $sets->flatMap(fn (SetFlashcard $set) => $set->flashcards)->unique('id')->values();
        $program = $moduleDay->module?->programPembelajaran;
        $roadmapUrl = $program
            ? route('user.modul.program', $program->slug)
            : route('user.kelas.index');

        $payload = $mojiGoiSession->buildSessionPayload($user, $moduleDay, $allCards, $focus, $roadmapUrl);

        return Inertia::render('User/Modul/SesiMojiGoi', $payload);
    }
}
