<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'contact' => ['required', 'string', 'max:30'],
            'barangay' => ['required', 'string', 'max:100'],
            'address' => ['required', 'string', 'min:6', 'max:255'],
            'role' => ['sometimes', Rule::in(['Resident', 'Barangay Staff', 'Barangay Admin'])],
        ]);

        $role = $validated['role'] ?? 'Resident';
        $isResident = $role === 'Resident';

        $user = User::create([
            'name' => $validated['name'],
            'email' => strtolower($validated['email']),
            'password' => $validated['password'],
            'contact' => $validated['contact'],
            'barangay' => $validated['barangay'],
            'address' => $validated['address'],
            'role' => $role,
            'verification_status' => $isResident ? 'Pending' : 'Verified',
            'verified_at' => $isResident ? null : now(),
            'verified_by' => $isResident ? null : 'Barangay Desk Onboarding',
        ]);

        Auth::login($user);

        return response()->json([
            'message' => 'Account registered successfully.',
            'user' => $user,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt([
            'email' => strtolower($credentials['email']),
            'password' => $credentials['password'],
        ])) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 422);
        }

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Signed in successfully.',
            'user' => Auth::user(),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Signed out successfully.',
        ]);
    }
}
