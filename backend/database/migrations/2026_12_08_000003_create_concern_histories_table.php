<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create concern_histories table to record audit trail for authenticity and status updates.
     */
    public function up(): void
    {
        Schema::create('concern_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('concern_id')->constrained('concerns')->cascadeOnDelete();
            $table->string('action', 100);
            $table->string('status', 30);
            $table->string('actor', 150);
            $table->text('remarks')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('concern_histories');
    }
};
