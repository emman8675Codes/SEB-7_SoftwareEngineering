<?php

namespace App\Services;

use App\Models\Concern;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class ReportGeneratorService
{
    /**
     * Build filtered concern query for Reports & Data Analysis (Sequence Diagram Fig. 7 steps 6-16).
     */
    public function filteredQuery(?string $dateFrom = null, ?string $dateTo = null, ?string $area = null, ?string $category = null): Builder
    {
        return Concern::query()
            ->when($dateFrom, fn (Builder $q) => $q->whereDate('created_at', '>=', $dateFrom))
            ->when($dateTo, fn (Builder $q) => $q->whereDate('created_at', '<=', $dateTo))
            ->when($area && $area !== 'All', fn (Builder $q) => $q->where('barangay', $area))
            ->when($category && $category !== 'All', fn (Builder $q) => $q->where('category', $category));
    }

    /**
     * Generate structured summary counts, resolution times, monthly trends, authenticity breakdown, and hotspots.
     *
     * @return array<string, mixed>
     */
    public function buildReport(?string $dateFrom = null, ?string $dateTo = null, ?string $area = null, ?string $category = null): array
    {
        /** @var Collection<int, Concern> $concerns */
        $concerns = $this->filteredQuery($dateFrom, $dateTo, $area, $category)
            ->with('resident:id,name,verification_status')
            ->orderByDesc('created_at')
            ->get();

        $byCategory = $concerns->groupBy('category')->map(fn (Collection $items, string $key) => [
            'category' => $key,
            'total' => $items->count(),
            'resolved' => $items->where('status', 'Resolved')->count(),
        ])->values();

        $byArea = $concerns->groupBy('barangay')->map(fn (Collection $items, string $key) => [
            'barangay' => $key,
            'total' => $items->count(),
            'verified' => $items->where('authenticity', 'Verified')->count(),
            'resolved' => $items->where('status', 'Resolved')->count(),
            'flagged' => $items->whereIn('authenticity', ['Duplicate', 'Invalid'])->count(),
        ])->sortByDesc('total')->values();

        $byStatus = collect(['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Closed'])
            ->map(fn (string $st) => [
                'status' => $st,
                'count' => $concerns->where('status', $st)->count(),
            ])->values();

        $authenticityCounts = collect(Concern::AUTHENTICITY_FLAGS)
            ->mapWithKeys(fn (string $flag) => [
                $flag => $concerns->where('authenticity', $flag)->count(),
            ]);

        $resolutionHours = $concerns
            ->filter(fn (Concern $c) => $c->resolved_at && $c->created_at)
            ->map(fn (Concern $c) => round($c->created_at->diffInMinutes($c->resolved_at) / 60, 1))
            ->values();

        $avgResolutionHours = $resolutionHours->isNotEmpty()
            ? round($resolutionHours->avg(), 1)
            : null;

        $monthlyTrends = $concerns
            ->groupBy(fn (Concern $c) => $c->created_at->format('Y-m'))
            ->sortKeys()
            ->map(fn (Collection $items, string $month) => [
                'month' => $month,
                'submitted' => $items->count(),
                'resolved' => $items->where('status', 'Resolved')->count(),
                'flagged' => $items->whereIn('authenticity', ['Duplicate', 'Invalid'])->count(),
            ])->values();

        $hotspots = $concerns->map(fn (Concern $c) => [
            'id' => $c->id,
            'reference_number' => $c->reference_number,
            'category' => $c->category,
            'barangay' => $c->barangay,
            'landmark' => $c->landmark,
            'latitude' => $c->latitude,
            'longitude' => $c->longitude,
            'status' => $c->status,
            'authenticity' => $c->authenticity,
        ])->values();

        return [
            'summary' => [
                'total' => $concerns->count(),
                'avg_resolution_hours' => $avgResolutionHours,
                'authenticity' => $authenticityCounts,
            ],
            'by_category' => $byCategory,
            'by_area' => $byArea,
            'by_status' => $byStatus,
            'monthly_trends' => $monthlyTrends,
            'hotspots' => $hotspots,
        ];
    }
}
