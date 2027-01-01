<?php

namespace App\Http\Requests;

use App\Enums\TransactionReason;
use App\Enums\TransactionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StockTransactionRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge(['idempotency_key' => $this->header('Idempotency-Key')]);
    }

    public function messages(): array
    {
        return ['transaction_date.before_or_equal' => 'Tanggal tidak boleh melewati hari ini.'];
    }

    public function rules(): array
    {
        $adjustment = in_array($this->input('type'), ['ADJUSTMENT_IN', 'ADJUSTMENT_OUT'], true);
        $correction = $this->input('reason') === 'CORRECTION';

        return [
            'idempotency_key' => ['required', 'uuid'],
            'item_id' => ['required', 'integer', 'exists:items,id'],
            'type' => ['required', Rule::enum(TransactionType::class)],
            'quantity' => ['required', 'numeric', 'decimal:0,2', 'gt:0', 'max:9999999999.99'],
            'known_corrections' => ['nullable', 'integer', 'min:0'],
            'transaction_date' => [Rule::prohibitedIf($correction), 'nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'reason' => [Rule::requiredIf($adjustment), Rule::prohibitedIf(! $adjustment), 'nullable', Rule::enum(TransactionReason::class)],
            'corrects_transaction_id' => [Rule::requiredIf($correction), Rule::prohibitedIf(! $correction), 'nullable', 'integer', 'exists:stock_transactions,id'],
            'correction_reason' => [Rule::requiredIf($correction), 'nullable', 'string', 'max:255'],
            'supplier_name' => ['nullable', 'string', 'max:150'],
            'destination' => ['nullable', 'string', 'max:150'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
