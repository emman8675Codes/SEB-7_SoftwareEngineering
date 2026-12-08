<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Concern;
use App\Models\ConcernHistory;
use App\Services\ReferenceNumberService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ConcernController extends Controller
{
    public function __construct(
        private readonly ReferenceNumberService $referenceNumbers
    ) {}

    /**
     * Submit a new concern (Sequence Diagram Fig. 5).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category' => ['required', Rule::in(Concern::CATEGORIES)],
            'description' => ['required', 'string', 'min:15', 'max:2000'],
            'photo' => ['nullable', 'image', 'max:5120'],
            'photo_name' => ['nullable', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:14.20,14.33'],
            'longitude' => ['required', 'numeric', 'between:121.05,121.20'],
            'barangay' => ['required', 'string', 'max:100'],
            'landmark' => ['nullable', 'string', 'max:255'],
        ]);

        $user = $request->user();
        $photoPath = $request->hasFile('photo')
            ? $request->file('photo')->store('concerns', 'public')
            : null;

        $concern = DB::transaction(function () use ($validated, $user, $photoPath, $request) {
            $refNumber = $this->referenceNumbers->generate();

            $created = Concern::create([
                'reference_number' => $refNumber,
                'resident_id' => $user->id,
                'category' => $validated['category'],
                'description' => $validated['description'],
                'photo_path' => $photoPath,
                'photo_name' => $validated['photo_name']
                    ?? ($request->hasFile('photo') ? $request->file('photo')->getClientOriginalName() : null),
                'latitude' => $validated['latitude'],
                'longitude' => $validated['longitude'],
                'barangay' => $validated['barangay'],
                'landmark' => $validated['landmark'] ?? null,
                'authenticity' => 'Pending Review',
                'status' => 'Submitted',
            ]);

            ConcernHistory::create([
                'concern_id' => $created->id,
                'action' => 'Submitted',
                'status' => 'Submitted',
                'actor' => $user->name,
                'remarks' => sprintf(
                    'Submitted with map coordinates (%.5f, %.5f).',
                    (float) $validated['latitude'],
                    (float) $validated['longitude']
                ),
                'created_at' => now(),
            ]);

            return $created->load(['resident:id,name,email,verification_status', 'histories']);
        });

        return response()->json([
            'message' => 'Concern submitted successfully.',
            'reference_number' => $concern->reference_number,
            'concern' => $concern,
        ], 201);
    }

    /**
     * Track concern status by reference number (Use Case Fig. 1).
     */
    public function track(string $referenceNumber): JsonResponse
    {
        $concern = Concern::query()
            ->with(['resident:id,name,verification_status', 'histories'])
            ->where('reference_number', strtoupper(trim($referenceNumber)))
            ->first();

        if (! $concern) {
            return response()->json([
                'message' => 'Reference number not found.',
            ], 404);
        }

        return response()->json([
            'concern' => $concern,
        ]);
    }

    /**
     * List concerns filed by the authenticated resident.
     */
    public function myConcerns(Request $request): JsonResponse
    {
        $concerns = Concern::query()
            ->where('resident_id', $request->user()->id)
            ->with('histories')
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'concerns' => $concerns,
        ]);
    }
}
