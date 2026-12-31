<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('DROP SEQUENCE IF EXISTS item_code_seq');
        DB::statement('CREATE SEQUENCE item_code_seq');

        // Lanjutkan dari nomor terbesar yang sudah ada
        DB::statement(<<<'SQL'
            SELECT setval('item_code_seq',
                COALESCE(MAX(substring(item_code from '^ATK-(\d+)$')::bigint), 0) + 1, false)
            FROM items
        SQL);
    }

    public function down(): void
    {
        DB::statement('DROP SEQUENCE item_code_seq');
    }
};
