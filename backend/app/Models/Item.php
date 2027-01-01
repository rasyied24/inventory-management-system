<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Item extends Model
{
    // current_stock sengaja tidak fillable
    protected $fillable = ['name', 'unit', 'minimum_stock', 'is_active', 'deactivation_reason'];

    protected $attributes = [
        'minimum_stock' => 0,
        'current_stock' => 0,
        'is_active' => true,
    ];

    protected function casts(): array
    {
        return [
            'minimum_stock' => 'decimal:2',
            'current_stock' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }
}
