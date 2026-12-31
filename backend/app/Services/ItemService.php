<?php

namespace App\Services;

use App\Models\Item;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class ItemService
{
    public function paginate(array $filters): LengthAwarePaginator
    {
        return Item::query()
            ->when($filters['search'] ?? null, function (Builder $query, string $search) {
                $term = '%'.addcslashes($search, '%_\\').'%';
                $query->where(fn (Builder $q) => $q->whereLike('name', $term)->orWhereLike('item_code', $term));
            })
            ->when($filters['status'] ?? null, fn (Builder $q, string $status) => $this->filterStatus($q, $status))
            ->when($filters['unit'] ?? null, fn (Builder $q, string $unit) => $q->where('unit', $unit))
            ->orderByRaw('length(item_code)')->orderBy('item_code')
            ->paginate(10);
    }

    public function summary(): array
    {
        $count = fn (string $status) => $this->filterStatus(Item::query(), $status)->count();

        return [
            'total' => Item::count(),
            'low_stock' => $count('low'),
            'empty_stock' => $count('empty'),
            'inactive' => $count('inactive'),
            'units' => Item::query()->distinct()->orderBy('unit')->pluck('unit'),
        ];
    }

    public function create(array $data): Item
    {
        $number = DB::scalar("SELECT nextval('item_code_seq')");

        $item = new Item($data);
        $item->item_code = sprintf('ATK-%03d', $number);
        $item->save();

        return $item;
    }

    public function update(Item $item, array $data): Item
    {
        $item->update($data);

        return $item;
    }

    private function filterStatus(Builder $query, string $status): Builder
    {
        if ($status === 'inactive') {
            return $query->where('is_active', false);
        }

        $query->where('is_active', true);

        return match ($status) {
            'empty' => $query->where('current_stock', 0),
            'low' => $query->where('current_stock', '>', 0)->whereColumn('current_stock', '<', 'minimum_stock'),
            'active' => $query->where('current_stock', '>', 0)->whereColumn('current_stock', '>=', 'minimum_stock'),
        };
    }
}
