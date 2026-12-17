<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Note;
use Illuminate\Http\Request;

class NoteController extends Controller
{
    // GET /api/notes -> 200 OK
    public function index(Request $request)
    {
        $notes = $request->user()->notes()->latest()->get();

        return response()->json([
            'data' => $notes,
        ], 200);
    }

    // POST /api/notes -> 201 Created (422 Unprocessable Entity on invalid input)
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['nullable', 'string'],
        ]);

        $note = $request->user()->notes()->create($validated);

        return response()->json([
            'message' => 'Note created successfully',
            'data' => $note,
        ], 201);
    }

    // GET /api/notes/{id} -> 200 OK (401/403 if not owner, 404 if not found)
    public function show(Request $request, string $id)
    {
        $note = Note::find($id);

        if (!$note) {
            return response()->json([
                'message' => 'Note not found',
            ], 404);
        }

        if ($note->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 401);
        }

        return response()->json([
            'data' => $note,
        ], 200);
    }

    // PUT or PATCH /api/notes/{id} -> 200 OK (422 on invalid input)
    public function update(Request $request, string $id)
    {
        $note = Note::find($id);

        if (!$note) {
            return response()->json([
                'message' => 'Note not found',
            ], 404);
        }

        if ($note->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 401);
        }

        // 'sometimes' lets both PUT (full payload) and PATCH (partial payload) work cleanly
        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'content' => ['sometimes', 'nullable', 'string'],
        ]);

        $note->update($validated);

        return response()->json([
            'message' => 'Note updated successfully',
            'data' => $note->fresh(),
        ], 200);
    }

    // DELETE /api/notes/{id} -> 200 OK
    public function destroy(Request $request, string $id)
    {
        $note = Note::find($id);

        if (!$note) {
            return response()->json([
                'message' => 'Note not found',
            ], 404);
        }

        if ($note->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 401);
        }

        $note->delete();

        return response()->json([
            'message' => 'Note deleted successfully',
        ], 200);
    }
}