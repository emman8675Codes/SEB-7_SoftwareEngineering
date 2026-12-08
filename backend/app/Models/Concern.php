<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Concern extends Model
{
    public const CATEGORIES = [
        'Infrastructure',
        'Flooding',
        'Garbage',
        'Streetlight',
        'Peace and Order',
    ];

    public const ALLOWED_PROGRESSION = [
        'Submitted',
        'Under Review',
        'In Progress',
        'Resolved',
    ];

    public const AUTHENTICITY_FLAGS = [
        'Pending Review',
        'Verified',
        'Duplicate',
        'Invalid',
    ];

    protected $fillable = [
        'reference_number',
        'resident_id',
        'category',
        'description',
        'photo_path',
        'photo_name',
        'latitude',
        'longitude',
        'barangay',
        'landmark',
        'authenticity',
        'status',
        'assigned_personnel',
        'remarks',
        'closure_reason',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'resolved_at' => 'datetime',
        ];
    }

    public function resident(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resident_id');
    }

    public function histories(): HasMany
    {
        return $this->hasMany(ConcernHistory::class)->orderBy('created_at');
    }
}
