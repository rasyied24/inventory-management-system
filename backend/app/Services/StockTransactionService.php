<?php

namespace App\Services;

use App\Enums\TransactionType;
use App\Models\Item;
use App\Models\StockTransaction;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StockTransactionService
{
    public function record(User $user, array $data): StockTransaction
    {
        $key = $data['idempotency_key'];
        $hash = $this->hash($user, $data);

        if ($existing = $this->replay($key, $hash)) {
            return $existing;
        }

        try {
            return DB::transaction(function () use ($user, $data, $key, $hash) {
                // Kunci baris barang: transaksi lain untuk barang ini harus antre
                $item = Item::lockForUpdate()->findOrFail($data['item_id']);

                // Cek ulang: request kembar mungkin selesai saat kita menunggu lock
                if ($existing = $this->replay($key, $hash)) {
                    return $existing;
                }

                $type = TransactionType::from($data['type']);
                $this->guardRules($item, $data);
                $this->guardRepeatCorrection($data);

                $sign = $type->increasesStock() ? 1 : -1;
                $balance = $this->cents($item->current_stock) + $sign * $this->cents($data['quantity']);

                if ($balance < 0) {
                    $this->fail('quantity', 'Stok tidak cukup. Tersedia: '.rtrim(rtrim(number_format((float) $item->current_stock, 2, ',', '.'), '0'), ',').' '.$item->unit.'.');
                }
                if ($balance > 999999999999) {
                    $this->fail('quantity', 'Stok melebihi batas maksimum.');
                }

                $date = $data['transaction_date'] ?? today()->toDateString();

                if ($sign < 0) {
                    $available = $this->availableFrom($item, $date);

                    if ($this->cents($data['quantity']) > $available) {
                        $this->fail('quantity', 'Stok pada tanggal tersebut atau sesudahnya tidak cukup. Maksimal: '.str_replace('.', ',', (string) ($available / 100)).' '.$item->unit.'.');
                    }
                }

                $number = DB::scalar("SELECT nextval('transaction_number_seq')");

                $transaction = StockTransaction::create([
                    ...Arr::except($data, 'known_corrections'),
                    'transaction_number' => sprintf('TRX-%s-%06d', now()->format('Ymd'), $number),
                    'user_id' => $user->id,
                    'request_hash' => $hash,
                    'transaction_date' => $date,
                ]);

                $item->current_stock = number_format($balance / 100, 2, '.', '');
                $item->save();

                return $transaction;
            });
        } catch (UniqueConstraintViolationException $e) {
            // Key sama dipakai bersamaan untuk barang berbeda
            return $this->replay($key, $hash) ?? throw $e;
        }
    }

    // Saldo terendah sejak tanggal tersebut, dalam satuan sen
    private function availableFrom(Item $item, string $date): int
    {
        $balance = 0;
        $atDate = 0;
        $lowestAfter = PHP_INT_MAX;

        $rows = StockTransaction::where('item_id', $item->id)
            ->orderBy('transaction_date')->orderBy('id')
            ->toBase()->get(['type', 'quantity', 'transaction_date']);

        foreach ($rows as $row) {
            $sign = TransactionType::from($row->type)->increasesStock() ? 1 : -1;
            $balance += $sign * $this->cents($row->quantity);

            if ($row->transaction_date <= $date) {
                $atDate = $balance;
            } else {
                $lowestAfter = min($lowestAfter, $balance);
            }
        }

        return min($atDate, $lowestAfter);
    }

    private function replay(string $key, string $hash): ?StockTransaction
    {
        $existing = StockTransaction::where('idempotency_key', $key)->first();

        if ($existing) {
            abort_unless(hash_equals($existing->request_hash, $hash), 409, 'Idempotency key sudah dipakai untuk data berbeda.');
        }

        return $existing;
    }

    private function guardRules(Item $item, array $data): void
    {
        $reason = $data['reason'] ?? null;

        if (! $item->is_active && $reason !== 'CORRECTION') {
            $this->fail('item_id', 'Barang nonaktif tidak bisa ditransaksikan.');
        }

        if ($reason === 'OPENING_STOCK' && ($data['type'] !== 'ADJUSTMENT_IN'
            || StockTransaction::where('item_id', $item->id)->exists())) {
            $this->fail('reason', 'Stok awal hanya untuk ADJUSTMENT_IN pada barang tanpa riwayat.');
        }

        if ($reason === 'CORRECTION' && StockTransaction::whereKey($data['corrects_transaction_id'])
            ->where('item_id', $item->id)->doesntExist()) {
            $this->fail('corrects_transaction_id', 'Transaksi asal harus untuk barang yang sama.');
        }
    }

    // Tolak jika ada koreksi lain yang belum dilihat petugas
    private function guardRepeatCorrection(array $data): void
    {
        if (($data['reason'] ?? null) !== 'CORRECTION') {
            return;
        }

        $count = StockTransaction::where('corrects_transaction_id', $data['corrects_transaction_id'])->count();

        if ($count !== (int) ($data['known_corrections'] ?? 0)) {
            $this->fail('corrects_transaction_id', 'Transaksi ini sudah dikoreksi. Buka ulang detailnya sebelum mengoreksi lagi.');
        }
    }

    private function hash(User $user, array $data): string
    {
        unset($data['idempotency_key']);
        $data['quantity'] = $this->cents($data['quantity']);
        $data['item_id'] = (int) $data['item_id'];
        $data = array_filter($data, fn ($value) => $value !== null);
        ksort($data);

        return hash('sha256', json_encode([$user->id, $data]));
    }

    private function cents(mixed $value): int
    {
        return (int) round((float) $value * 100);
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
