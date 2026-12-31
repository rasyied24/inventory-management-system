<?php

namespace App\Models;

use App\Enums\TransactionReason;
use App\Enums\TransactionType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
}
