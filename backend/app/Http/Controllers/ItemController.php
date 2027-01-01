<?php

namespace App\Http\Controllers;

use App\Http\Requests\ItemIndexRequest;
use App\Http\Requests\ItemRequest;
use App\Models\Item;
use App\Services\ItemService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;

class ItemController extends Controller
{
    public function __construct(private ItemService $items) {}

    public function index(ItemIndexRequest $request): LengthAwarePaginator
    {
        return $this->items->paginate($request->validated());
    }

    public function options()
    {
        return Item::where('is_active', true)->orderBy('name')->get(['id', 'item_code', 'name', 'unit', 'current_stock']);
    }

    public function summary(): array
    {
        return $this->items->summary();
    }

    public function show(Item $item): Item
    {
        return $item;
    }

    public function store(ItemRequest $request): JsonResponse
    {
        return response()->json($this->items->create($request->validated()), 201);
    }

    public function update(ItemRequest $request, Item $item): Item
    {
        return $this->items->update($item, $request->validated());
    }
}
