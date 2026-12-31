<?php

namespace App\Enums;

enum TransactionReason: string
{
    case OpeningStock = 'OPENING_STOCK';
    case Correction = 'CORRECTION';
    case StockOpname = 'STOCK_OPNAME';
    case Other = 'OTHER';
}
