<?php

namespace App\Http\Controllers;

use App\Http\Requests\UserRequest;
use App\Models\User;
use App\Services\UserService;
use Illuminate\Http\JsonResponse;

class UserController extends Controller
{
    public function __construct(private UserService $users) {}

    public function index()
    {
        return User::orderBy('name')->get();
    }

    public function store(UserRequest $request): JsonResponse
    {
        return response()->json($this->users->save(new User, $request->validated(), $request->user()), 201);
    }

    public function update(UserRequest $request, User $user): User
    {
        return $this->users->save($user, $request->validated(), $request->user());
    }
}
