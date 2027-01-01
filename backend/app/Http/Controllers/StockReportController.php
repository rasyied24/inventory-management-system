<?php

namespace App\Http\Controllers;

use App\Http\Requests\MonthlyReportRequest;
use App\Services\StockReportService;
use Illuminate\Support\Collection;

class StockReportController extends Controller
{
    public function monthly(MonthlyReportRequest $request, StockReportService $reports): Collection
    {
        return $reports->monthly($request->validated('month'));
    }
}
