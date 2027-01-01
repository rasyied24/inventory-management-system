<?php

namespace App\Services;

use App\Models\Item;
use App\Models\StockTransaction;

class DashboardService
{
    public function summary(): array
    {
        $low = Item::where('is_active', true)->whereColumn('current_stock', '<', 'minimum_stock');
        $columns = ['id', 'name', 'unit', 'current_stock', 'minimum_stock'];
        $from = today()->subDays(6);

        $daily = StockTransaction::query()
            ->where('transaction_date', '>=', $from->toDateString())
            ->groupBy('transaction_date')
            ->selectRaw("transaction_date,
                count(*) filter (where type in ('IN', 'ADJUSTMENT_IN')) as incoming,
                count(*) filter (where type in ('OUT', 'ADJUSTMENT_OUT')) as outgoing")
            ->toBase()->get()->keyBy('transaction_date');

        return [
            'total_items' => Item::where('is_active', true)->count(),
            'total_stock' => Item::sum('current_stock'),
            'low_count' => (clone $low)->count(),
            'today_count' => StockTransaction::where('transaction_date', today()->toDateString())->count(),
            'week' => collect(range(0, 6))->map(function (int $i) use ($from, $daily) {
                $date = $from->copy()->addDays($i)->toDateString();

                return [
                    'date' => $date,
                    'incoming' => (int) ($daily[$date]->incoming ?? 0),
                    'outgoing' => (int) ($daily[$date]->outgoing ?? 0),
                ];
            }),
            'top' => Item::where('is_active', true)->orderByDesc('current_stock')->limit(5)->get($columns),
            'alerts' => $low->orderBy('current_stock')->limit(5)->get($columns),
            'recent' => StockTransaction::with('item:id,name,unit', 'user:id,name')->latest('id')->limit(5)->get(),
        ];
    }
}
