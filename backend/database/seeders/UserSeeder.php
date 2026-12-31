<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Akun demo hanya untuk development
        if (app()->isProduction()) {
            return;
        }

        $accounts = [
            ['Owner Toko', 'owner@tokoatk.test', UserRole::Owner],
            ['Staff Gudang', 'staff@tokoatk.test', UserRole::Staff],
        ];

        foreach ($accounts as [$name, $email, $role]) {
            User::firstOrNew(['email' => $email])
                ->forceFill([
                    'name' => $name,
                    'password' => 'password',
                    'role' => $role,
                    'is_active' => true,
                ])
                ->save();
        }
    }
}
