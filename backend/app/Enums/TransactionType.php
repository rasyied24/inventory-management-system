<?php

namespace App\Enums;

enum TransactionType: string
{
    case In = 'IN';
    case Out = 'OUT';
    case AdjustmentIn = 'ADJUSTMENT_IN';
    case AdjustmentOut = 'ADJUSTMENT_OUT';

    public function increasesStock(): bool
    {
        return in_array($this, [self::In, self::AdjustmentIn], true);
    }
}
