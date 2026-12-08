<?php

use App\Http\Controllers\Api\AdminConcernController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ConcernController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ResidentVerificationController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| BarangayConnect API Routes (Prepared Backend — Not Connected to UI Yet)
|--------------------------------------------------------------------------
| Maps directly to Use Case Diagram (Fig. 1) and Sequence Diagrams (Figs. 5-7).
*/

Route::prefix('v1')->group(function () {
    // Shared Use Case: Register and log in
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);

    // Resident Use Case: Public/Resident tracking by reference number
    Route::get('/concerns/track/{referenceNumber}', [ConcernController::class, 'track']);

    Route::middleware('auth')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Resident Use Case & Sequence Diagram Fig. 5: Submit a concern
        Route::post('/concerns', [ConcernController::class, 'store']);
        Route::get('/concerns/mine', [ConcernController::class, 'myConcerns']);

        // Barangay Admin / Staff Use Cases & Sequence Diagrams Fig. 6 & Fig. 7
        Route::middleware('admin_or_staff')->prefix('admin')->group(function () {
            // Verify resident accounts
            Route::get('/residents', [ResidentVerificationController::class, 'index']);
            Route::patch('/residents/{resident}/verification', [ResidentVerificationController::class, 'updateStatus']);

            // Monitor concerns, check authenticity, and update status
            Route::get('/concerns', [AdminConcernController::class, 'index']);
            Route::get('/concerns/{concern}', [AdminConcernController::class, 'show']);
            Route::patch('/concerns/{concern}/authenticity', [AdminConcernController::class, 'checkAuthenticity']);
            Route::patch('/concerns/{concern}/status', [AdminConcernController::class, 'updateStatus']);

            // View data analysis & authenticity report + printable/download export
            Route::get('/reports', [ReportController::class, 'generate']);
            Route::get('/reports/download', [ReportController::class, 'download']);
        });
    });
});
