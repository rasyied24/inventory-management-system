<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ItemRequest extends FormRequest
{

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'unit' => ['required', 'string', 'max:20'],
            'minimum_stock' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'minimum_stock.min' => 'Stok minimum tidak boleh negatif.',
            'minimum_stock.decimal' => 'Stok minimum maksimal 2 angka desimal.',
        ];
    }

    public function attributes(): array
    {
        return [
            'name' => 'Nama barang',
            'unit' => 'Satuan',
            'minimum_stock' => 'Stok minimum',
        ];
    }
}
