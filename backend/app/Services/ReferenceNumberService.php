<?php

namespace App\Services;

use App\Models\Concern;

class ReferenceNumberService
{
    /**
     * Generate a unique BC-YYYY-XXXX reference number (Sequence Diagram Fig. 5 step 19).
     */
    public function generate(?int $year = null): string
    {
        $targetYear = $year ?? (int) now()->format('Y');
        $prefix = "BC-{$targetYear}-";

        $latest = Concern::query()
            ->where('reference_number', 'like', "{$prefix}%")
            ->orderByDesc('reference_number')
            ->value('reference_number');

        $nextSeq = 101;
        if ($latest && preg_match('/^BC-\d{4}-(\d{4,})$/', $latest, $matches)) {
            $nextSeq = max($nextSeq, ((int) $matches[1]) + 1);
        }

        do {
            $candidate = $prefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);
            $exists = Concern::query()->where('reference_number', $candidate)->exists();
            $nextSeq++;
        } while ($exists);

        return $candidate;
    }
}
