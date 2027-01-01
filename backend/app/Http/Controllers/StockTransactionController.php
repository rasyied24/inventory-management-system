<?php

namespace App\Http\Controllers;

use App\Http\Requests\StockTransactionRequest;
use App\Models\StockTransaction;
use App\Services\StockTransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StockTransactionController extends Controller
{
    private const RELATIONS = ['item:id,item_code,name,unit', 'user:id,name', 'corrects:id,transaction_number'];

    public function index(Request $request)
    {
        $filters = $request->validate(['search' => 'nullable|string|max:100', 'type' => 'nullable|string|max:20']);

        return StockTransaction::with(self::RELATIONS)->filter($filters)->latest('id')->paginate(10);
    }

    public function show(StockTransaction $transaction): StockTransaction
    {
        return $transaction->load([...self::RELATIONS, 'corrections']);
    }

    public function store(StockTransactionRequest $request, StockTransactionService $service): JsonResponse
    {
        $transaction = $service->record($request->user(), $request->validated());
        $status = $transaction->wasRecentlyCreated ? 201 : 200;

        return response()->json($transaction->load(self::RELATIONS), $status);
    }
}
