<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ItemController;
use App\Http\Controllers\StockReportController;
use App\Http\Controllers\StockTransactionController;
use App\Http\Controllers\UserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/ping', fn () => response()->json(['message' => 'pong']));

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::get('/user', fn (Request $request) => $request->user());
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/dashboard', DashboardController::class);
    Route::get('/reports/monthly', [StockReportController::class, 'monthly']);

    Route::get('/transactions', [StockTransactionController::class, 'index']);
    Route::post('/transactions', [StockTransactionController::class, 'store']);
    Route::get('/transactions/{transaction}', [StockTransactionController::class, 'show'])->whereNumber('transaction');

    Route::get('/items', [ItemController::class, 'index']);
    Route::get('/items/summary', [ItemController::class, 'summary']);
    Route::get('/items/options', [ItemController::class, 'options']);
    Route::get('/items/{item}', [ItemController::class, 'show'])->whereNumber('item');

    Route::middleware('role:owner')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::put('/users/{user}', [UserController::class, 'update'])->whereNumber('user');
        Route::post('/items', [ItemController::class, 'store']);
        Route::put('/items/{item}', [ItemController::class, 'update'])->whereNumber('item');
    });
});
