<?php

namespace App\Services;

use App\Models\Item;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

class StockReportService
{
    public function monthly(string $month): Collection
    {
        $start = CarbonImmutable::createFromFormat('!Y-m', $month);
        $from = $start->toDateString();
        $until = $start->addMonth()->toDateString();

        $signed = "CASE WHEN t.type IN ('IN', 'ADJUSTMENT_IN') THEN t.quantity ELSE -t.quantity END";

        return Item::query()
            ->leftJoin('stock_transactions as t', fn ($join) => $join
                ->on('t.item_id', '=', 'items.id')
                ->where('t.transaction_date', '<', $until))
            ->groupBy('items.id')
            ->havingRaw('count(t.id) > 0 OR (items.is_active AND items.created_at < ?)', [$until])
            ->orderBy('items.item_code')
            ->select('items.id', 'items.item_code', 'items.name', 'items.unit')
            ->selectRaw("COALESCE(SUM($signed) FILTER (WHERE t.transaction_date < ?), 0) AS opening", [$from])
            ->selectRaw("COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_date >= ? AND t.type IN ('IN', 'ADJUSTMENT_IN')), 0) AS incoming", [$from])
            ->selectRaw("COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_date >= ? AND t.type IN ('OUT', 'ADJUSTMENT_OUT')), 0) AS outgoing", [$from])
            ->selectRaw("COALESCE(SUM($signed), 0) AS closing")
            ->toBase()
            ->get();
    }
}
