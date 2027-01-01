<?php

namespace App\Models;

use App\Enums\TransactionReason;
use App\Enums\TransactionType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StockTransaction extends Model
{
    public const UPDATED_AT = null;

    protected $guarded = ['id'];

    protected $hidden = ['idempotency_key', 'request_hash'];

    protected function casts(): array
    {
        return [
            'type' => TransactionType::class,
            'reason' => TransactionReason::class,
            'quantity' => 'decimal:2',
            'transaction_date' => 'date:Y-m-d',
        ];
    }

    public function scopeFilter(Builder $query, array $filters): void
    {
        $query->when($filters['type'] ?? null, fn (Builder $q, string $type) => $q->where('type', $type))
            ->when($filters['search'] ?? null, function (Builder $q, string $search) {
                $term = '%'.addcslashes($search, '%_\\').'%';
                $q->where(fn (Builder $w) => $w->whereLike('transaction_number', $term)
                    ->orWhereHas('item', fn (Builder $i) => $i->whereLike('name', $term)->orWhereLike('item_code', $term)));
            });
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function corrects(): BelongsTo
    {
        return $this->belongsTo(self::class, 'corrects_transaction_id');
    }

    public function corrections(): HasMany
    {
        return $this->hasMany(self::class, 'corrects_transaction_id');
    }
}
