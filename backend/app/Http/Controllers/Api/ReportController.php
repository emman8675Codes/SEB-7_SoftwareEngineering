<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ReportGeneratorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(
        private readonly ReportGeneratorService $reportGenerator
    ) {}

    /**
     * Generate data analysis, monthly trends, authenticity counts, and hotspot data (Sequence Diagram Fig. 7).
     */
    public function generate(Request $request): JsonResponse
    {
        $report = $this->reportGenerator->buildReport(
            dateFrom: $request->string('date_from')->toString() ?: null,
            dateTo: $request->string('date_to')->toString() ?: null,
            area: $request->string('area')->toString() ?: null,
            category: $request->string('category')->toString() ?: null,
        );

        return response()->json([
            'report_type' => $request->string('report_type')->toString() ?: 'Comprehensive Overview',
            'filters' => [
                'date_from' => $request->string('date_from')->toString() ?: null,
                'date_to' => $request->string('date_to')->toString() ?: null,
                'area' => $request->string('area')->toString() ?: 'All',
                'category' => $request->string('category')->toString() ?: 'All',
            ],
            'data' => $report,
        ]);
    }

    /**
     * Export downloadable CSV report (Sequence Diagram Fig. 7 Opt: Download report).
     */
    public function download(Request $request): StreamedResponse
    {
        $concerns = $this->reportGenerator->filteredQuery(
            dateFrom: $request->string('date_from')->toString() ?: null,
            dateTo: $request->string('date_to')->toString() ?: null,
            area: $request->string('area')->toString() ?: null,
            category: $request->string('category')->toString() ?: null,
        )->with('resident:id,name,verification_status')->orderByDesc('created_at')->get();

        $filename = 'barangayconnect-cabuyao-report-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($concerns) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, [
                'Reference Number',
                'Category',
                'Barangay',
                'Landmark',
                'Latitude',
                'Longitude',
                'Resident',
                'Resident Verification',
                'Authenticity',
                'Status',
                'Assigned Personnel',
                'Created At',
                'Resolved At',
            ]);

            foreach ($concerns as $c) {
                fputcsv($handle, [
                    $c->reference_number,
                    $c->category,
                    $c->barangay,
                    $c->landmark,
                    $c->latitude,
                    $c->longitude,
                    $c->resident?->name ?? 'Unknown',
                    $c->resident?->verification_status ?? 'Pending',
                    $c->authenticity,
                    $c->status,
                    $c->assigned_personnel ?? 'Unassigned',
                    $c->created_at?->toIso8601String(),
                    $c->resolved_at?->toIso8601String(),
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
