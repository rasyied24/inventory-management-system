<?php

namespace App\Http\Controllers;

use App\Http\Requests\StockTransactionRequest;
use App\Models\StockTransaction;
use App\Services\StockTransactionService;
use Illuminate\Http\JsonResponse;

class StockTransactionController extends Controller
{
    private const RELATIONS = ['item:id,item_code,name,unit', 'user:id,name', 'corrects:id,transaction_number'];

    public function index()
    {
        return StockTransaction::with(self::RELATIONS)->latest('id')->paginate(10);
    }

    public function show(StockTransaction $transaction): StockTransaction
    {
        return $transaction->load(self::RELATIONS);
    }

    public function store(StockTransactionRequest $request, StockTransactionService $service): JsonResponse
    {
        $transaction = $service->record($request->user(), $request->validated());
        $status = $transaction->wasRecentlyCreated ? 201 : 200;

        return response()->json($transaction->load(self::RELATIONS), $status);
    }
}
