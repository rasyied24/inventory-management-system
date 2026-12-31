<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ItemRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->item_code)) {
            $this->merge(['item_code' => strtoupper(trim($this->item_code))]);
        }
    }

    public function rules(): array
    {
        return [
            'item_code' => ['required', 'string', 'max:30', Rule::unique('items')->ignore($this->route('item'))],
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
            'item_code.unique' => 'Kode barang sudah digunakan.',
            'minimum_stock.min' => 'Stok minimum tidak boleh negatif.',
            'minimum_stock.decimal' => 'Stok minimum maksimal 2 angka desimal.',
        ];
    }

    public function attributes(): array
    {
        return [
            'item_code' => 'Kode barang',
            'name' => 'Nama barang',
            'unit' => 'Satuan',
            'minimum_stock' => 'Stok minimum',
        ];
    }
}
