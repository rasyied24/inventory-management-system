<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MonthlyReportRequest extends FormRequest
{
    public function rules(): array
    {
        return ['month' => [
            'bail', 'required', 'date_format:Y-m',
            fn ($attribute, $value, $fail) => $value > now()->format('Y-m') && $fail('Periode belum berjalan.'),
        ]];
    }
}
