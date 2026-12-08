<?php

namespace App\Services;

use App\Models\Concern;
use App\Models\ConcernHistory;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class ConcernWorkflowService
{
    /**
     * Validate strict status progression order (Sequence Diagram Fig. 6 step 20).
     *
     * @return array{valid: bool, reason: string}
     */
    public function validateTransition(Concern $concern, string $nextStatus): array
    {
        if ($concern->status === 'Closed' || in_array($concern->authenticity, ['Duplicate', 'Invalid'], true)) {
            return [
                'valid' => false,
                'reason' => "Concern is closed ({$concern->authenticity}) and cannot advance.",
            ];
        }

        if ($concern->authenticity !== 'Verified') {
            return [
                'valid' => false,
                'reason' => 'Concern must be flagged as Verified before advancing status.',
            ];
        }

        $currentIndex = array_search($concern->status, Concern::ALLOWED_PROGRESSION, true);
        $nextIndex = array_search($nextStatus, Concern::ALLOWED_PROGRESSION, true);

        if ($nextIndex === false) {
            return ['valid' => false, 'reason' => "Invalid status '{$nextStatus}'."];
        }

        if ($currentIndex === false) {
            return ['valid' => false, 'reason' => "Unknown current status '{$concern->status}'."];
        }

        if ($nextIndex === $currentIndex) {
            return ['valid' => false, 'reason' => "Concern is already '{$concern->status}'."];
        }

        if ($nextIndex > $currentIndex + 1) {
            $expected = Concern::ALLOWED_PROGRESSION[$currentIndex + 1] ?? 'Resolved';

            return [
                'valid' => false,
                'reason' => "Invalid status order: next allowed step after '{$concern->status}' is '{$expected}'.",
            ];
        }

        if ($nextIndex < $currentIndex) {
            return [
                'valid' => false,
                'reason' => "Invalid status order: cannot revert '{$concern->status}' back to '{$nextStatus}'.",
            ];
        }

        return ['valid' => true, 'reason' => ''];
    }

    /**
     * Record authenticity decision and auto-close Duplicate/Invalid concerns (Sequence Diagram Fig. 6 steps 12-17).
     */
    public function applyAuthenticityFlag(Concern $concern, string $flag, string $remarks, string $actorName): Concern
    {
        if (! in_array($flag, ['Verified', 'Duplicate', 'Invalid'], true)) {
            throw new InvalidArgumentException("Unsupported authenticity flag '{$flag}'.");
        }

        return DB::transaction(function () use ($concern, $flag, $remarks, $actorName) {
            $isClosed = in_array($flag, ['Duplicate', 'Invalid'], true);
            $nextStatus = $isClosed
                ? 'Closed'
                : ($concern->status === 'Closed' ? 'Submitted' : $concern->status);

            $concern->update([
                'authenticity' => $flag,
                'status' => $nextStatus,
                'remarks' => $remarks,
                'closure_reason' => $isClosed ? $remarks : null,
                'assigned_personnel' => $concern->assigned_personnel ?: $actorName,
            ]);

            ConcernHistory::create([
                'concern_id' => $concern->id,
                'action' => $isClosed ? "Flagged {$flag} & Closed" : 'Authenticity Verified',
                'status' => $nextStatus,
                'actor' => $actorName,
                'remarks' => $remarks,
                'created_at' => now(),
            ]);

            return $concern->fresh(['resident', 'histories']);
        });
    }

    /**
     * Apply validated status update (Sequence Diagram Fig. 6 steps 18-25).
     */
    public function applyStatusUpdate(
        Concern $concern,
        string $nextStatus,
        string $assignedPersonnel,
        string $remarks,
        string $actorName
    ): Concern {
        $check = $this->validateTransition($concern, $nextStatus);
        if (! $check['valid']) {
            throw new InvalidArgumentException($check['reason']);
        }

        return DB::transaction(function () use ($concern, $nextStatus, $assignedPersonnel, $remarks, $actorName) {
            $concern->update([
                'status' => $nextStatus,
                'assigned_personnel' => $assignedPersonnel,
                'remarks' => $remarks,
                'resolved_at' => $nextStatus === 'Resolved' ? now() : $concern->resolved_at,
            ]);

            ConcernHistory::create([
                'concern_id' => $concern->id,
                'action' => 'Status Updated',
                'status' => $nextStatus,
                'actor' => $actorName,
                'remarks' => "[Assigned: {$assignedPersonnel}] {$remarks}",
                'created_at' => now(),
            ]);

            return $concern->fresh(['resident', 'histories']);
        });
    }
}
