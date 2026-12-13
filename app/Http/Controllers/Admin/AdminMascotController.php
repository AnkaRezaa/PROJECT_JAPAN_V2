<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TokuMascot;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminMascotController extends Controller
{
    public const CHARACTER_KEYS = ['toku_sensei', 'toku_san', 'other'];

    public function index(Request $request): Response
    {
        $characterKey = $request->string('character_key')->toString();
        $category = $request->string('category')->toString();
        $search = trim($request->string('search')->toString());

        $query = TokuMascot::query()
            ->when(in_array($characterKey, self::CHARACTER_KEYS, true), fn ($q) => $q->where('character_key', $characterKey))
            ->when($category !== '', fn ($q) => $q->where('category', $category))
            ->when($search !== '', fn ($q) => $q->where('name', 'like', '%' . $search . '%'))
            ->orderByDesc('is_default')
            ->orderBy('sort_order')
            ->orderByDesc('id');

        $mascots = $query->paginate(20)->withQueryString();

        $categories = TokuMascot::query()
            ->whereNotNull('category')
            ->where('category', '!=', '')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->values();

        $counts = [
            'all' => TokuMascot::count(),
            'toku_sensei' => TokuMascot::where('character_key', 'toku_sensei')->count(),
            'toku_san' => TokuMascot::where('character_key', 'toku_san')->count(),
            'other' => TokuMascot::where('character_key', 'other')->count(),
        ];

        return Inertia::render('Admin/Mascots/Index', [
            'mascots' => $mascots,
            'categories' => $categories,
            'counts' => $counts,
            'filters' => [
                'character_key' => $characterKey,
                'category' => $category,
                'search' => $search,
            ],
        ]);
    }

    public function library(Request $request): JsonResponse
    {
        $characterKey = $request->string('character_key')->toString();
        $category = $request->string('category')->toString();
        $search = trim($request->string('search')->toString());

        $mascots = TokuMascot::query()
            ->where('is_active', true)
            ->when(in_array($characterKey, self::CHARACTER_KEYS, true), fn ($q) => $q->where('character_key', $characterKey))
            ->when($category !== '', fn ($q) => $q->where('category', $category))
            ->when($search !== '', fn ($q) => $q->where('name', 'like', '%' . $search . '%'))
            ->orderByDesc('is_default')
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->paginate(20);

        $defaults = TokuMascot::query()
            ->where('is_active', true)
            ->orderByDesc('is_default')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->groupBy('character_key')
            ->map(fn ($items) => $items->first());

        return response()->json([
            'mascots' => $mascots,
            'defaults' => $defaults,
        ]);
    }

    public function store(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'file' => ['required_without:files', 'nullable', 'file', 'mimes:webp,gif,png,jpg,jpeg,avif', 'max:5120'],
            'files' => ['required_without:file', 'nullable', 'array', 'max:20'],
            'files.*' => ['required', 'file', 'mimes:webp,gif,png,jpg,jpeg,avif', 'max:5120'],
            'name' => ['nullable', 'string', 'max:120'],
            'character_key' => ['required', 'string', Rule::in(self::CHARACTER_KEYS)],
            'category' => ['nullable', 'string', 'max:60'],
            'is_default' => ['nullable', 'boolean'],
        ], [
            'file.mimes' => 'Format maskot harus berupa WEBP, GIF, PNG, JPG/JPEG, atau AVIF.',
            'file.max' => 'Ukuran file maskot maksimal 5 MB.',
            'files.*.mimes' => 'Semua file maskot harus berupa WEBP, GIF, PNG, JPG/JPEG, atau AVIF.',
            'files.*.max' => 'Ukuran setiap file maskot maksimal 5 MB.',
        ]);

        $uploadedFiles = [];
        if ($request->hasFile('files')) {
            $uploadedFiles = $request->file('files');
        } elseif ($request->hasFile('file')) {
            $uploadedFiles = [$request->file('file')];
        }

        $isBatch = count($uploadedFiles) > 1;
        $isDefault = ! $isBatch && (bool) ($validated['is_default'] ?? false);
        $characterKey = $validated['character_key'];
        $category = isset($validated['category']) && trim((string) $validated['category']) !== ''
            ? trim((string) $validated['category'])
            : null;

        $created = DB::transaction(function () use ($uploadedFiles, $validated, $isBatch, $isDefault, $characterKey, $category) {
            if ($isDefault) {
                TokuMascot::where('character_key', $characterKey)->update(['is_default' => false]);
            }

            $rows = [];
            foreach ($uploadedFiles as $file) {
                $baseName = pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME);
                $cleanFilename = trim(preg_replace('/[-_]+/', ' ', (string) $baseName)) ?: 'Pose Maskot';
                $name = (! $isBatch && ! empty($validated['name']))
                    ? trim((string) $validated['name'])
                    : mb_substr($cleanFilename, 0, 120);

                $storedPath = $file->store('mascots', 'public');

                $rows[] = TokuMascot::create([
                    'name' => $name,
                    'character_key' => $characterKey,
                    'category' => $category,
                    'file_path' => $storedPath,
                    'mime_type' => $file->getMimeType(),
                    'file_size' => (int) $file->getSize(),
                    'is_default' => $isDefault,
                    'is_active' => true,
                ]);
            }

            return $rows;
        });

        $message = count($created) > 1
            ? count($created) . ' maskot berhasil diunggah ke Pustaka Maskot.'
            : 'Maskot "' . $created[0]->name . '" berhasil ditambahkan.';

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'mascots' => $created,
            ], 201);
        }

        return redirect()->back()->with('success', $message);
    }

    public function update(Request $request, TokuMascot $mascot): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'character_key' => ['required', 'string', Rule::in(self::CHARACTER_KEYS)],
            'category' => ['nullable', 'string', 'max:60'],
            'is_default' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'file' => ['nullable', 'file', 'mimes:webp,gif,png,jpg,jpeg,avif', 'max:5120'],
        ]);

        $oldPath = $mascot->file_path;
        $newPath = null;

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $newPath = $file->store('mascots', 'public');
            $validated['file_path'] = $newPath;
            $validated['mime_type'] = $file->getMimeType();
            $validated['file_size'] = (int) $file->getSize();
        }

        $isDefault = (bool) ($validated['is_default'] ?? $mascot->is_default);
        $characterKey = $validated['character_key'];

        DB::transaction(function () use ($mascot, $validated, $isDefault, $characterKey) {
            if ($isDefault) {
                TokuMascot::where('character_key', $characterKey)
                    ->where('id', '!=', $mascot->id)
                    ->update(['is_default' => false]);
            }

            $mascot->update([
                'name' => trim($validated['name']),
                'character_key' => $characterKey,
                'category' => isset($validated['category']) && trim((string) $validated['category']) !== ''
                    ? trim((string) $validated['category'])
                    : null,
                'is_default' => $isDefault,
                'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : $mascot->is_active,
                'sort_order' => $validated['sort_order'] ?? $mascot->sort_order,
                ...($validated['file_path'] ?? null ? [
                    'file_path' => $validated['file_path'],
                    'mime_type' => $validated['mime_type'],
                    'file_size' => $validated['file_size'],
                ] : []),
            ]);
        });

        if ($newPath && $oldPath && $oldPath !== $newPath) {
            Storage::disk('public')->delete($oldPath);
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Maskot berhasil diperbarui.',
                'mascot' => $mascot->fresh(),
            ]);
        }

        return redirect()->back()->with('success', 'Maskot berhasil diperbarui.');
    }

    public function destroy(Request $request, TokuMascot $mascot): JsonResponse|RedirectResponse
    {
        $filePath = $mascot->file_path;
        $mascot->delete();

        if ($filePath && ! str_starts_with($filePath, 'http') && ! str_starts_with($filePath, '/')) {
            Storage::disk('public')->delete($filePath);
        }

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Maskot berhasil dihapus.']);
        }

        return redirect()->back()->with('success', 'Maskot berhasil dihapus.');
    }
}
