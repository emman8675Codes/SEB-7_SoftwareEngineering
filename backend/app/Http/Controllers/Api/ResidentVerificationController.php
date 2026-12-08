<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ResidentVerificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $residents = User::query()
            ->where('role', 'Resident')
            ->withCount('concerns')
            ->when($request->filled('verification_status') && $request->string('verification_status') !== 'All', function ($q) use ($request) {
                $q->where('verification_status', $request->string('verification_status'));
            })
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'residents' => $residents,
        ]);
    }

    public function updateStatus(Request $request, User $resident): JsonResponse
    {
        $validated = $request->validate([
            'verification_status' => ['required', Rule::in(['Pending', 'Verified'])],
        ]);

        $status = $validated['verification_status'];
        $resident->update([
            'verification_status' => $status,
            'verified_at' => $status === 'Verified' ? now() : null,
            'verified_by' => $status === 'Verified' ? $request->user()->name : null,
        ]);

        return response()->json([
            'message' => "Resident {$resident->name} marked as {$status}.",
            'resident' => $resident->fresh(),
        ]);
    }
}
