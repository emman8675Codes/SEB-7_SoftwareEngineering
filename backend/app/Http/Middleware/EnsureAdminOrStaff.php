<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminOrStaff
{
    /**
     * Enforce Barangay Admin or Staff authorization (Sequence Diagram Fig. 7 step 4-5).
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isAdminOrStaff()) {
            return response()->json([
                'message' => 'Access denied. Barangay Admin or Staff permission is required.',
            ], Response::HTTP_FORBIDDEN);
        }

        return $next($request);
    }
}
