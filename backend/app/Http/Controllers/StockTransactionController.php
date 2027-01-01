<?php

namespace App\Http\Controllers;

use App\Http\Requests\StockTransactionRequest;
use App\Models\StockTransaction;
use App\Services\StockTransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StockTransactionController extends Controller
{
    private const RELATIONS = ['item:id,item_code,name,unit', 'user:id,name', 'corrects:id,transaction_number'];

    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => 'nullable|string|max:100',
            'type' => 'nullable|string|max:20',
            'item_id' => 'nullable|integer',
        ]);

        return StockTransaction::with(self::RELATIONS)
            ->filter($filters)
            ->when($filters['item_id'] ?? null, fn ($query, $itemId) => $query
                ->where('item_id', $itemId)
                ->orderByDesc('transaction_date')
                ->select('stock_transactions.*')
                // Saldo setelah tiap transaksi
                ->selectSub(DB::table('stock_transactions as s')
                    ->whereColumn('s.item_id', 'stock_transactions.item_id')
                    ->whereRaw('(s.transaction_date, s.id) <= (stock_transactions.transaction_date, stock_transactions.id)')
                    ->selectRaw("sum(case when s.type in ('IN','ADJUSTMENT_IN') then s.quantity else -s.quantity end)"), 'balance'))
            ->latest('id')
            ->paginate(10);
    }

    public function show(StockTransaction $transaction): StockTransaction
    {
        return $transaction->load([...self::RELATIONS, 'corrections']);
    }

    public function store(StockTransactionRequest $request, StockTransactionService $service): JsonResponse
    {
        $transaction = $service->record($request->user(), $request->validated());

        return response()->json($transaction->load(self::RELATIONS), $transaction->wasRecentlyCreated ? 201 : 200);
    }
}
