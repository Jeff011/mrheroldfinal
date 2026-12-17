<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        $token = $user->createToken('react-native-app')->plainTextToken;

        return response()->json([
            'message' => 'Registration successful',
            'user' => $user,
        ], 201)->withCookie($this->makeAuthCookie($token));
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required'],
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $token = $user->createToken('react-native-app')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user' => $user,
        ])->withCookie($this->makeAuthCookie($token));
    }

    public function user(Request $request)
    {
        return response()->json([
            'user' => $request->user(),
        ]);
    }

    public function logout(Request $request)
    {
        // Revoke the current token from the database
        if ($request->user() && $request->user()->currentAccessToken()) {
            $request->user()->currentAccessToken()->delete();
        }

        // Expire the cookie on the client
        $forgetCookie = cookie()->forget('auth_token');

        return response()->json([
            'message' => 'Logged out successfully',
        ])->withCookie($forgetCookie);
    }

    private function makeAuthCookie(string $token)
    {
        return cookie(
            name: 'auth_token',
            value: $token,
            minutes: 60 * 24 * 7, // 7 days
            path: '/',
            domain: null,
            secure: false,        // Set to true when using HTTPS in production
            httpOnly: true,       // Prevents JavaScript access (XSS protection)
            raw: false,
            sameSite: 'Lax'
        );
    }
}