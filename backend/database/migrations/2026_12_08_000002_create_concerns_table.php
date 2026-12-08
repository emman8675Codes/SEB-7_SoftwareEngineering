<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create concerns table aligned with BarangayConnect Submit, Manage, Track, and Report sequences.
     */
    public function up(): void
    {
        Schema::create('concerns', function (Blueprint $table) {
            $table->id();
            $table->string('reference_number', 32)->unique();
            $table->foreignId('resident_id')->constrained('users')->cascadeOnDelete();
            $table->string('category', 60);
            $table->text('description');
            $table->string('photo_path')->nullable();
            $table->string('photo_name')->nullable();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->string('barangay', 100);
            $table->string('landmark', 255)->nullable();
            $table->string('authenticity', 30)->default('Pending Review');
            $table->string('status', 30)->default('Submitted');
            $table->string('assigned_personnel')->nullable();
            $table->text('remarks')->nullable();
            $table->text('closure_reason')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['category', 'status', 'authenticity']);
            $table->index('barangay');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('concerns');
    }
};
