<?php

namespace App\Services;

use App\Models\Item;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ItemService
{
    public function paginate(?string $search, ?string $status): LengthAwarePaginator
    {
        return Item::query()
            ->when($search, function ($query, $search) {
                $term = '%'.addcslashes($search, '%_\\').'%';
                $query->where(fn ($q) => $q->whereLike('name', $term)->orWhereLike('item_code', $term));
            })
            ->when($status, fn ($query) => $query->where('is_active', $status === 'active'))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(10);
    }

    public function create(array $data): Item
    {
        return Item::create($data);
    }

    public function update(Item $item, array $data): Item
    {
        $item->update($data);

        return $item;
    }
}
