<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class UserService
{
    public function save(User $user, array $data, User $actor): User
    {
        // Mencegah owner mengunci dirinya sendiri
        if ($user->is($actor) && (! $data['is_active'] || $data['role'] !== UserRole::Owner->value)) {
            throw ValidationException::withMessages([
                'role' => 'Anda tidak bisa menonaktifkan atau menurunkan role akun sendiri.',
            ]);
        }

        if (empty($data['password'])) {
            unset($data['password']);
        }

        // Akun baru selalu staff
        if (! $user->exists) {
            $data['role'] = UserRole::Staff->value;
        }

        // Data sudah tervalidasi, dan route ini khusus owner
        $user->forceFill($data)->save();

        return $user;
    }
}
