<?php

namespace Tests\Feature;

use App\Models\StockTransaction;
use App\Models\User;
use App\Services\ItemService;
use App\Services\StockTransactionService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class StockConcurrencyTest extends TestCase
{
    // Data harus benar-benar di-commit agar terlihat oleh koneksi kedua
    use DatabaseMigrations;

    public function test_transaction_waits_for_row_lock_held_by_another_connection(): void
    {
        $user = User::factory()->create();
        $item = app(ItemService::class)->create(['name' => 'Map', 'unit' => 'pcs', 'minimum_stock' => 0]);

        config(['database.connections.second' => config('database.connections.pgsql')]);
        $other = DB::connection('second');
        $other->beginTransaction();
        $other->table('items')->where('id', $item->id)->lockForUpdate()->first();

        DB::statement("SET lock_timeout = '500ms'");

        try {
            app(StockTransactionService::class)->record($user, [
                'idempotency_key' => (string) Str::uuid(),
                'item_id' => $item->id,
                'type' => 'IN',
                'quantity' => 1,
            ]);
            $this->fail('Transaksi seharusnya menunggu lock.');
        } catch (QueryException $e) {
            $this->assertSame('55P03', $e->getCode());
        } finally {
            $other->rollBack();
            DB::purge('second');
        }

        $this->assertSame(0, StockTransaction::count());
    }
}
