<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('transaction_number', 30)->unique();
            $table->foreignId('item_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('corrects_transaction_id')->nullable()->index()
                ->constrained('stock_transactions')->restrictOnDelete();
            $table->string('idempotency_key', 64)->unique();
            $table->char('request_hash', 64);
            $table->string('type', 20);
            $table->decimal('quantity', 12, 2);
            $table->date('transaction_date')->index();
            $table->string('supplier_name', 150)->nullable();
            $table->string('destination', 150)->nullable();
            $table->string('reason', 20)->nullable();
            $table->string('correction_reason')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['item_id', 'transaction_date']);
        });

        $checks = [
            'type' => "type IN ('IN', 'OUT', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT')",
            'quantity' => 'quantity > 0',
            'reason' => "reason IN ('OPENING_STOCK', 'CORRECTION', 'STOCK_OPNAME', 'OTHER')",
            'adjustment' => "type IN ('IN', 'OUT') OR reason IS NOT NULL",
            'correction' => "(reason IS NOT DISTINCT FROM 'CORRECTION') = (corrects_transaction_id IS NOT NULL)",
        ];

        foreach ($checks as $name => $rule) {
            DB::statement("ALTER TABLE stock_transactions ADD CONSTRAINT stock_transactions_{$name}_check CHECK ({$rule})");
        }

        DB::statement('DROP SEQUENCE IF EXISTS transaction_number_seq');
        DB::statement('CREATE SEQUENCE transaction_number_seq');

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION forbid_stock_transaction_change() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'Transaksi stok tidak boleh diubah atau dihapus';
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER stock_transactions_immutable
                BEFORE UPDATE OR DELETE ON stock_transactions
                FOR EACH ROW EXECUTE FUNCTION forbid_stock_transaction_change();
        SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_transactions');
        DB::statement('DROP SEQUENCE IF EXISTS transaction_number_seq');
        DB::statement('DROP FUNCTION IF EXISTS forbid_stock_transaction_change()');
    }
};
