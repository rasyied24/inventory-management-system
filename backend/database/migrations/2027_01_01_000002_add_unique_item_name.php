<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('CREATE UNIQUE INDEX items_name_lower_unique ON items (lower(name))');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX items_name_lower_unique');
    }
};
