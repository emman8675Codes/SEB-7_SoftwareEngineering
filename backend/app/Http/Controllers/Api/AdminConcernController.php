<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Concern;
use App\Services\ConcernWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use InvalidArgumentException;

class AdminConcernController extends Controller
{
    public function __construct(
        private readonly ConcernWorkflowService $workflow
    ) {}

    /**
     * List concerns with category, status, authenticity, date, and search filters (Sequence Diagram Fig. 6 steps 1-5).
     */
    public function index(Request $request): JsonResponse
    {
        $concerns = Concern::query()
            ->with(['resident:id,name,email,barangay,verification_status', 'histories'])
            ->when($request->filled('category') && $request->string('category') !== 'All', fn ($q) => $q->where('category', $request->string('category')))
            ->when($request->filled('status') && $request->string('status') !== 'All', fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('authenticity') && $request->string('authenticity') !== 'All', fn ($q) => $q->where('authenticity', $request->string('authenticity')))
            ->when($request->filled('date_from'), fn ($q) => $q->whereDate('created_at', '>=', $request->string('date_from')))
            ->when($request->filled('date_to'), fn ($q) => $q->whereDate('created_at', '<=', $request->string('date_to')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $term = '%'.$request->string('search').'%';
                $q->where(function ($sub) use ($term) {
                    $sub->where('reference_number', 'like', $term)
                        ->orWhere('description', 'like', $term)
                        ->orWhere('barangay', 'like', $term)
                        ->orWhere('landmark', 'like', $term);
                });
            })
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'concerns' => $concerns,
        ]);
    }

    /**
     * Get full concern details including photo, coordinates, and resident verification status (Sequence Diagram Fig. 6 steps 6-10).
     */
    public function show(Concern $concern): JsonResponse
    {
        return response()->json([
            'concern' => $concern->load(['resident:id,name,email,contact,barangay,address,verification_status', 'histories']),
        ]);
    }

    /**
     * Mark concern authenticity flag and close if Duplicate/Invalid (Sequence Diagram Fig. 6 steps 11-17).
     */
    public function checkAuthenticity(Request $request, Concern $concern): JsonResponse
    {
        $validated = $request->validate([
            'authenticity' => ['required', Rule::in(['Verified', 'Duplicate', 'Invalid'])],
            'remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $flag = $validated['authenticity'];
        $remarks = trim($validated['remarks'] ?? '');

        if (in_array($flag, ['Duplicate', 'Invalid'], true) && strlen($remarks) < 6) {
            return response()->json([
                'message' => "Closure remarks of at least 6 characters are required when flagging as {$flag}.",
            ], 422);
        }

        if ($remarks === '' && $flag === 'Verified') {
            $remarks = 'Verified authentic community concern.';
        }

        $updated = $this->workflow->applyAuthenticityFlag(
            $concern,
            $flag,
            $remarks,
            $request->user()->name
        );

        return response()->json([
            'message' => in_array($flag, ['Duplicate', 'Invalid'], true)
                ? "Concern flagged as {$flag} and closed."
                : 'Concern marked as Verified.',
            'concern' => $updated,
        ]);
    }

    /**
     * Enforce strict progression order and update concern status (Sequence Diagram Fig. 6 steps 18-25).
     */
    public function updateStatus(Request $request, Concern $concern): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(Concern::ALLOWED_PROGRESSION)],
            'assigned_personnel' => ['required', 'string', 'max:150'],
            'remarks' => ['required', 'string', 'max:1000'],
        ]);

        try {
            $updated = $this->workflow->applyStatusUpdate(
                $concern,
                $validated['status'],
                $validated['assigned_personnel'],
                $validated['remarks'],
                $request->user()->name
            );
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }

        return response()->json([
            'message' => "Concern {$updated->reference_number} updated to {$updated->status}.",
            'concern' => $updated,
        ]);
    }
}
