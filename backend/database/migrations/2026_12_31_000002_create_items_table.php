<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->string('item_code', 30)->unique();
            $table->string('name', 150);
            $table->string('unit', 20);
            $table->decimal('minimum_stock', 12, 2)->default(0);
            $table->decimal('current_stock', 12, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        DB::statement('ALTER TABLE items ADD CONSTRAINT items_minimum_stock_check CHECK (minimum_stock >= 0)');
        DB::statement('ALTER TABLE items ADD CONSTRAINT items_current_stock_check CHECK (current_stock >= 0)');
    }

    public function down(): void
    {
        Schema::dropIfExists('items');
    }
};
