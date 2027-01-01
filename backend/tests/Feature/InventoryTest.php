<?php

namespace Tests\Feature;

use App\Models\Item;
use App\Models\StockTransaction;
use App\Models\User;
use App\Services\ItemService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class InventoryTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role = 'owner'): User
    {
        $user = User::factory()->make();
        $user->forceFill(['role' => $role, 'is_active' => true])->save();

        return $user;
    }

    private function as(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }

    private function item(): Item
    {
        return app(ItemService::class)->create(['name' => 'Kertas '.Str::random(6), 'unit' => 'rim', 'minimum_stock' => 5]);
    }

    private function trx(User $user, Item $item, string $type, int $qty, array $extra = [], ?string $key = null)
    {
        return $this->as($user)->postJson('/api/transactions',
            ['item_id' => $item->id, 'type' => $type, 'quantity' => $qty, ...$extra],
            ['Idempotency-Key' => $key ?? (string) Str::uuid()]);
    }

    private function stock(Item $item): float
    {
        return (float) $item->fresh()->current_stock;
    }

    public function test_login_and_logout(): void
    {
        $user = $this->user();
        $this->withHeader('Origin', 'http://localhost:5173');

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertOk();
        $this->assertAuthenticatedAs($user, 'web');
        $this->postJson('/api/logout')->assertNoContent();
        $this->assertGuest('web');
    }

    public function test_only_owner_can_manage_items_and_users(): void
    {
        $data = ['name' => 'Pulpen', 'unit' => 'pcs', 'minimum_stock' => 1];
        $staff = $this->user('staff');

        $this->as($staff)->postJson('/api/items', $data)->assertForbidden();
        $this->as($staff)->getJson('/api/users')->assertForbidden();
        $this->as($this->user())->postJson('/api/items', $data)->assertCreated();
    }

    public function test_item_code_is_generated_and_unique(): void
    {
        $first = $this->item();
        $second = $this->item();
        $this->assertNotSame($first->item_code, $second->item_code);

        $this->expectException(QueryException::class);
        DB::table('items')->where('id', $second->id)->update(['item_code' => $first->item_code]);
    }

    public function test_stock_in_out_and_insufficient_stock(): void
    {
        $user = $this->user('staff');
        $item = $this->item();

        $this->trx($user, $item, 'IN', 10)->assertCreated();
        $this->trx($user, $item, 'OUT', 4)->assertCreated();
        $this->trx($user, $item, 'OUT', 7)->assertUnprocessable();
        $this->assertSame(6.0, $this->stock($item));
    }

    public function test_correction_references_original_transaction(): void
    {
        $user = $this->user();
        $item = $this->item();
        $this->trx($user, $item, 'IN', 30);
        $out = $this->trx($user, $item, 'OUT', 20)->json('id');

        $this->trx($user, $item, 'ADJUSTMENT_IN', 5, [
            'reason' => 'CORRECTION',
            'corrects_transaction_id' => $out,
            'correction_reason' => 'Salah hitung',
        ])->assertCreated()->assertJsonPath('corrects_transaction_id', $out);

        $this->assertSame(15.0, $this->stock($item));
    }

    public function test_idempotency(): void
    {
        $user = $this->user();
        $item = $this->item();
        $key = (string) Str::uuid();

        $this->trx($user, $item, 'IN', 10, key: $key)->assertCreated();
        $this->trx($user, $item, 'IN', 10, key: $key)->assertOk();
        $this->trx($user, $item, 'IN', 11, key: $key)->assertStatus(409);
        $this->assertSame(1, StockTransaction::count());
        $this->assertSame(10.0, $this->stock($item));
    }

    public function test_transaction_cannot_be_changed(): void
    {
        $user = $this->user();
        $id = $this->trx($user, $this->item(), 'IN', 10)->json('id');

        $this->as($user)->putJson("/api/transactions/$id")->assertMethodNotAllowed();
        $this->as($user)->deleteJson("/api/transactions/$id")->assertMethodNotAllowed();

        $this->expectException(QueryException::class);
        DB::table('stock_transactions')->where('id', $id)->delete();
    }

    public function test_monthly_report_balances(): void
    {
        $user = $this->user();
        $this->travelTo('2026-01-15');
        $item = $this->item();
        $this->trx($user, $item, 'IN', 10);
        $this->travelTo('2026-02-10');
        $this->trx($user, $item, 'OUT', 3);

        $january = $this->as($user)->getJson('/api/reports/monthly?month=2026-01')->json('0');
        $february = $this->as($user)->getJson('/api/reports/monthly?month=2026-02')->json('0');

        $this->assertEquals(10, $january['closing']);
        $this->assertEquals($january['closing'], $february['opening']);
        $this->assertEquals(3, $february['outgoing']);
        $this->assertEquals(7, $february['closing']);
    }

    public function test_item_with_stock_cannot_be_deactivated(): void
    {
        $user = $this->user();
        $item = $this->item();
        $this->trx($user, $item, 'IN', 1);

        $this->as($user)->putJson("/api/items/{$item->id}", [
            'name' => 'Kertas', 'unit' => 'rim', 'minimum_stock' => 5,
            'is_active' => false, 'deactivation_reason' => 'Tidak dijual',
        ])->assertUnprocessable()->assertJsonValidationErrors('is_active');
    }

    public function test_backdated_transaction_never_makes_past_balance_negative(): void
    {
        $user = $this->user();
        $item = $this->item();
        $date = fn (int $days) => ['transaction_date' => today()->addDays($days)->toDateString()];

        $this->trx($user, $item, 'IN', 10, $date(-3))->assertCreated();
        $this->trx($user, $item, 'OUT', 8, $date(-1))->assertCreated();
        $this->trx($user, $item, 'OUT', 5, $date(-2))->assertUnprocessable();
        $this->trx($user, $item, 'OUT', 1, $date(-4))->assertUnprocessable();
        $this->trx($user, $item, 'IN', 1, $date(1))->assertUnprocessable();
        $this->trx($user, $item, 'OUT', 2, $date(-2))->assertCreated();

        $this->assertSame(0.0, $this->stock($item));
    }

    public function test_item_name_must_be_unique(): void
    {
        $user = $this->user();
        $data = ['name' => 'Map Plastik', 'unit' => 'pcs', 'minimum_stock' => 1];

        $this->as($user)->postJson('/api/items', $data)->assertCreated();
        $this->as($user)->postJson('/api/items', [...$data, 'name' => 'map plastik'])
            ->assertJsonValidationErrors('name');
    }

    public function test_repeated_correction_requires_latest_data(): void
    {
        $user = $this->user();
        $item = $this->item();
        $id = $this->trx($user, $item, 'IN', 10)->json('id');
        $correction = ['reason' => 'CORRECTION', 'corrects_transaction_id' => $id, 'correction_reason' => 'Salah'];

        $this->trx($user, $item, 'ADJUSTMENT_OUT', 1, $correction)->assertCreated();
        $this->trx($user, $item, 'ADJUSTMENT_OUT', 1, $correction)->assertUnprocessable();
        $this->trx($user, $item, 'ADJUSTMENT_OUT', 1, [...$correction, 'known_corrections' => 1])->assertCreated();
    }
}
